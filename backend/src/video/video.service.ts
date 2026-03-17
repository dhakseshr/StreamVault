import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CreateVideoDto } from './dto/create-video.dto';
import { UpdateVideoDto } from './dto/update-video.dto';

const VIDEO_SELECT = {
  id: true, title: true, description: true, tags: true, status: true, duration: true,
  thumbnailUrl: true, viewCount: true, likeCount: true, createdAt: true,
  creator: { select: { id: true, username: true, profilePicture: true } },
  variants: { select: { resolution: true, bandwidth: true, playlistUrl: true } },
};

@Injectable()
export class VideoService {
  constructor(private prisma: PrismaService, private redis: RedisService) {}

  async create(creatorId: string, dto: CreateVideoDto) {
    return this.prisma.video.create({ data: { ...dto, creatorId }, select: VIDEO_SELECT });
  }

  async findAll(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [videos, total] = await Promise.all([
      this.prisma.video.findMany({ where: { status: 'READY' }, skip, take: limit, orderBy: { createdAt: 'desc' }, select: VIDEO_SELECT }),
      this.prisma.video.count({ where: { status: 'READY' } }),
    ]);
    return { videos, total, page, pages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const video = await this.prisma.video.findUnique({ where: { id }, select: VIDEO_SELECT });
    if (!video) throw new NotFoundException('Video not found');
    return video;
  }

  async update(id: string, userId: string, dto: UpdateVideoDto) {
    const video = await this.prisma.video.findUnique({ where: { id } });
    if (!video) throw new NotFoundException();
    if (video.creatorId !== userId) throw new ForbiddenException();
    return this.prisma.video.update({ where: { id }, data: dto, select: VIDEO_SELECT });
  }

  async remove(id: string, userId: string, role: string) {
    const video = await this.prisma.video.findUnique({ where: { id } });
    if (!video) throw new NotFoundException();
    if (video.creatorId !== userId && role !== 'ADMIN') throw new ForbiddenException();
    await this.prisma.video.delete({ where: { id } });
  }

  async search(query: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const videos = await this.prisma.video.findMany({
      where: {
        status: 'READY',
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { tags: { has: query } },
        ],
      },
      skip, take: limit, orderBy: { viewCount: 'desc' }, select: VIDEO_SELECT,
    });
    return videos;
  }

  async like(videoId: string, userId: string) {
    const existing = await this.prisma.like.findUnique({ where: { videoId_userId: { videoId, userId } } });
    if (existing) {
      await this.prisma.like.delete({ where: { videoId_userId: { videoId, userId } } });
      await this.prisma.video.update({ where: { id: videoId }, data: { likeCount: { decrement: 1 } } });
      return { liked: false };
    }
    await this.prisma.like.create({ data: { videoId, userId } });
    await this.prisma.video.update({ where: { id: videoId }, data: { likeCount: { increment: 1 } } });
    return { liked: true };
  }

  async recordView(videoId: string, userId: string | null, ipHash: string, watchTime: number) {
    const cacheKey = `view:${videoId}:${userId || ipHash}`;
    const alreadyViewed = await this.redis.get(cacheKey);
    if (!alreadyViewed) {
      await this.redis.setex(cacheKey, 3600, '1');
      await this.prisma.video.update({ where: { id: videoId }, data: { viewCount: { increment: 1 } } });
    }
    await this.prisma.view.create({ data: { videoId, userId, ipHash, watchTime } });
  }

  async getByCreator(creatorId: string) {
    return this.prisma.video.findMany({
      where: { creatorId }, orderBy: { createdAt: 'desc' }, select: VIDEO_SELECT,
    });
  }

  async trending() {
    const cacheKey = 'trending:videos';
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
    const videos = await this.prisma.video.findMany({
      where: { status: 'READY' }, take: 20,
      orderBy: [{ viewCount: 'desc' }, { likeCount: 'desc' }],
      select: VIDEO_SELECT,
    });
    await this.redis.setex(cacheKey, 300, JSON.stringify(videos));
    return videos;
  }
}
