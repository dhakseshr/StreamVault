import { PrismaClient } from '@prisma/client';
import { Queue, Worker, Job } from 'bullmq';
import * as Minio from 'minio';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const prisma = new PrismaClient();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const parsedUrl = new URL(redisUrl);
const connection = { host: parsedUrl.hostname, port: parseInt(parsedUrl.port || '6379') };

const minio = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',
  port: parseInt(process.env.MINIO_PORT || '9000'),
  useSSL: false,
  accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
});

const RESOLUTIONS = [
  { name: '240p', width: 426, height: 240, bitrate: '400k', audioBitrate: '64k' },
  { name: '480p', width: 854, height: 480, bitrate: '1200k', audioBitrate: '128k' },
  { name: '720p', width: 1280, height: 720, bitrate: '2500k', audioBitrate: '128k' },
  { name: '1080p', width: 1920, height: 1080, bitrate: '5000k', audioBitrate: '192k' },
];

async function downloadFromMinio(bucket: string, key: string, dest: string) {
  const stream = await minio.getObject(bucket, key);
  return new Promise<void>((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    stream.pipe(file);
    file.on('finish', resolve);
    file.on('error', reject);
  });
}

async function uploadToMinio(bucket: string, key: string, filePath: string) {
  const stat = fs.statSync(filePath);
  await minio.fPutObject(bucket, key, filePath, {});
}

async function uploadDirToMinio(bucket: string, prefix: string, dir: string) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    await uploadToMinio(bucket, `${prefix}/${file}`, path.join(dir, file));
  }
}

async function generateThumbnail(inputPath: string, videoId: string, tmpDir: string) {
  const thumbPath = path.join(tmpDir, 'thumb.jpg');
  execSync(`ffmpeg -i "${inputPath}" -ss 00:00:05 -vframes 1 -q:v 2 "${thumbPath}" -y`);
  if (fs.existsSync(thumbPath)) {
    const key = `${videoId}/thumbnail.jpg`;
    await uploadToMinio('thumbnails', key, thumbPath);
    return key;
  }
  return null;
}

async function transcode(inputPath: string, videoId: string, tmpDir: string) {
  const variants = [];
  for (const res of RESOLUTIONS) {
    const outDir = path.join(tmpDir, res.name);
    fs.mkdirSync(outDir, { recursive: true });
    const playlistPath = path.join(outDir, 'playlist.m3u8');

    const cmd = [
      `ffmpeg -i "${inputPath}"`,
      `-vf scale=${res.width}:${res.height}`,
      `-c:v libx264 -preset fast -crf 23`,
      `-b:v ${res.bitrate} -maxrate ${res.bitrate} -bufsize ${parseInt(res.bitrate) * 2}k`,
      `-c:a aac -b:a ${res.audioBitrate} -ar 44100`,
      `-hls_time 6 -hls_playlist_type vod`,
      `-hls_segment_filename "${outDir}/segment%03d.ts"`,
      `"${playlistPath}" -y`,
    ].join(' ');

    try {
      execSync(cmd, { stdio: 'pipe' });
      const playlistKey = `${videoId}/${res.name}/playlist.m3u8`;
      await uploadDirToMinio('processed-videos', `${videoId}/${res.name}`, outDir);

      const bandwidth = parseInt(res.bitrate) * 1000;
      variants.push({ resolution: res.name, bandwidth, playlistUrl: playlistKey, segmentPath: `${videoId}/${res.name}` });
    } catch (err) {
      console.error(`Failed to transcode ${res.name}:`, err.message);
    }
  }
  return variants;
}

async function getDuration(inputPath: string): Promise<number> {
  try {
    const out = execSync(`ffprobe -v quiet -print_format json -show_format "${inputPath}"`).toString();
    const data = JSON.parse(out);
    return parseFloat(data.format?.duration || '0');
  } catch { return 0; }
}

const worker = new Worker('transcoding', async (job: Job) => {
  const { videoId, objectName, bucket } = job.data;
  console.log(`[worker] Processing video ${videoId}`);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-'));
  const inputPath = path.join(tmpDir, 'input.mp4');

  try {
    await job.updateProgress(5);
    await downloadFromMinio(bucket, objectName, inputPath);
    await job.updateProgress(20);

    const duration = await getDuration(inputPath);
    const thumbKey = await generateThumbnail(inputPath, videoId, tmpDir);
    await job.updateProgress(30);

    const variants = await transcode(inputPath, videoId, tmpDir);
    await job.updateProgress(90);

    await prisma.videoVariant.createMany({ data: variants.map(v => ({ ...v, videoId })) });

    await prisma.video.update({
      where: { id: videoId },
      data: {
        status: variants.length > 0 ? 'READY' : 'FAILED',
        duration,
        thumbnailUrl: thumbKey ? `thumbnails/${thumbKey}` : null,
      },
    });

    await job.updateProgress(100);
    console.log(`[worker] Completed ${videoId}: ${variants.length} variants`);
  } catch (err) {
    console.error(`[worker] Failed ${videoId}:`, err);
    await prisma.video.update({ where: { id: videoId }, data: { status: 'FAILED' } });
    throw err;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}, { connection, concurrency: 2 });

worker.on('completed', (job) => console.log(`[worker] Job ${job.id} done`));
worker.on('failed', (job, err) => console.error(`[worker] Job ${job?.id} failed:`, err.message));

console.log('[worker] Transcoding worker started');

process.on('SIGTERM', async () => {
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
});
