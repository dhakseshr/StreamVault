import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../minio/minio.service';

@Injectable()
export class StreamingService {
  constructor(private prisma: PrismaService, private minio: MinioService) {}

  async getMasterPlaylist(videoId: string): Promise<string> {
    const variants = await this.prisma.videoVariant.findMany({ where: { videoId }, orderBy: { bandwidth: 'asc' } });
    if (!variants.length) throw new NotFoundException('No variants found');
    let m3u8 = '#EXTM3U\n#EXT-X-VERSION:3\n';
    for (const v of variants) {
      const [width, height] = this.resolutionDims(v.resolution);
      m3u8 += `#EXT-X-STREAM-INF:BANDWIDTH=${v.bandwidth},RESOLUTION=${width}x${height}\n`;
      m3u8 += `${v.resolution}.m3u8\n`;
    }
    return m3u8;
  }

  async getVariantPlaylist(videoId: string, resolution: string): Promise<NodeJS.ReadableStream> {
    const variant = await this.prisma.videoVariant.findFirst({ where: { videoId, resolution } });
    if (!variant) throw new NotFoundException('Variant not found');
    return this.minio.getObject('processed-videos', variant.playlistUrl);
  }

  async getSegment(videoId: string, resolution: string, segment: string): Promise<NodeJS.ReadableStream> {
    const key = `${videoId}/${resolution}/${segment}`;
    return this.minio.getObject('processed-videos', key);
  }

  async getPresignedUrl(videoId: string, resolution: string): Promise<string> {
    const variant = await this.prisma.videoVariant.findFirst({ where: { videoId, resolution } });
    if (!variant) throw new NotFoundException();
    return this.minio.presignedGetUrl('processed-videos', variant.playlistUrl);
  }

  private resolutionDims(res: string): [number, number] {
    const map: Record<string, [number, number]> = { '240p': [426, 240], '480p': [854, 480], '720p': [1280, 720], '1080p': [1920, 1080] };
    return map[res] || [1280, 720];
  }
}
