import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../minio/minio.service';
import { BullService } from '../bull/bull.service';
import { RedisService } from '../redis/redis.service';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const MAX_FILE_SIZE = 5 * 1024 * 1024 * 1024; // 5GB
const ALLOWED_TYPES = ['video/mp4', 'video/x-matroska', 'video/quicktime', 'video/webm'];

@Injectable()
export class UploadService {
  constructor(
    private prisma: PrismaService,
    private minio: MinioService,
    private bull: BullService,
    private redis: RedisService,
  ) {}

  async initUpload(videoId: string, filename: string, totalChunks: number, fileSize: number) {
    if (fileSize > MAX_FILE_SIZE) throw new BadRequestException('File too large (max 5GB)');
    const uploadKey = `upload:${videoId}`;
    await this.redis.hset(uploadKey, { filename, totalChunks: totalChunks.toString(), fileSize: fileSize.toString(), uploaded: '0' });
    await this.redis.expire(uploadKey, 86400); // 24h TTL
    return { uploadId: videoId, totalChunks };
  }

  async uploadChunk(videoId: string, chunkIndex: number, data: Buffer) {
    const chunkKey = `upload:${videoId}:chunk:${chunkIndex}`;
    await this.redis.setex(chunkKey, 86400, data.toString('base64'));
    await this.redis.hincrby(`upload:${videoId}`, 'uploaded', 1);
    const meta = await this.redis.hgetall(`upload:${videoId}`);
    const uploaded = parseInt(meta.uploaded);
    const total = parseInt(meta.totalChunks);
    return { chunkIndex, uploaded, total, complete: uploaded >= total };
  }

  async finalizeUpload(videoId: string, mimeType: string) {
    if (!ALLOWED_TYPES.includes(mimeType)) throw new BadRequestException('Unsupported file type');
    const meta = await this.redis.hgetall(`upload:${videoId}`);
    const total = parseInt(meta.totalChunks);
    const tmpPath = path.join(os.tmpdir(), `${videoId}.tmp`);
    const writeStream = fs.createWriteStream(tmpPath);

    for (let i = 0; i < total; i++) {
      const chunkData = await this.redis.get(`upload:${videoId}:chunk:${i}`);
      if (!chunkData) throw new BadRequestException(`Missing chunk ${i}`);
      writeStream.write(Buffer.from(chunkData, 'base64'));
      await this.redis.del(`upload:${videoId}:chunk:${i}`);
    }
    writeStream.end();

    await new Promise((res, rej) => writeStream.on('finish', res).on('error', rej));

    const fileBuffer = fs.readFileSync(tmpPath);
    const objectName = `${videoId}/${meta.filename}`;
    await this.minio.putObject('raw-videos', objectName, fileBuffer, fileBuffer.length);
    fs.unlinkSync(tmpPath);
    await this.redis.del(`upload:${videoId}`);

    await this.prisma.video.update({ where: { id: videoId }, data: { status: 'PROCESSING' } });
    await this.bull.addJob('transcoding', 'transcode', { videoId, objectName, bucket: 'raw-videos' });

    return { message: 'Upload complete, transcoding started' };
  }

  async getUploadProgress(videoId: string) {
    const meta = await this.redis.hgetall(`upload:${videoId}`);
    if (!meta.totalChunks) return { progress: 0 };
    return { uploaded: parseInt(meta.uploaded), total: parseInt(meta.totalChunks), progress: Math.round((parseInt(meta.uploaded) / parseInt(meta.totalChunks)) * 100) };
  }
}
