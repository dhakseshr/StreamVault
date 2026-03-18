import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class RecommendationService {
  constructor(private prisma: PrismaService, private redis: RedisService) {}

  async getRecommendations(userId: string | null, limit = 20) {
    const cacheKey = `recommendations:${userId || 'anon'}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    let recommendations: any[];
    if (userId) {
      const history = await this.prisma.watchHistory.findMany({
        where: { userId }, take: 50, orderBy: { updatedAt: 'desc' },
        include: { video: { select: { tags: true } } },
      });
      const watchedIds = history.map(h => h.videoId);
      const tags = [...new Set(history.flatMap(h => h.video.tags))].slice(0, 10);

      recommendations = await this.prisma.video.findMany({
        where: {
          status: 'READY',
          id: { notIn: watchedIds },
          OR: tags.length ? [{ tags: { hasSome: tags } }] : undefined,
        },
        take: limit,
        orderBy: [{ viewCount: 'desc' }, { likeCount: 'desc' }],
        select: { id: true, title: true, thumbnailUrl: true, viewCount: true, duration: true, creator: { select: { username: true } } },
      });
    } else {
      recommendations = await this.prisma.video.findMany({
        where: { status: 'READY' }, take: limit,
        orderBy: [{ viewCount: 'desc' }, { createdAt: 'desc' }],
        select: { id: true, title: true, thumbnailUrl: true, viewCount: true, duration: true, creator: { select: { username: true } } },
      });
    }

    await this.redis.setex(cacheKey, 300, JSON.stringify(recommendations));
    return recommendations;
  }

  async getRelatedVideos(videoId: string, limit = 10) {
    const video = await this.prisma.video.findUnique({ where: { id: videoId }, select: { tags: true } });
    if (!video) return [];
    return this.prisma.video.findMany({
      where: { status: 'READY', id: { not: videoId }, tags: { hasSome: video.tags } },
      take: limit, orderBy: { viewCount: 'desc' },
      select: { id: true, title: true, thumbnailUrl: true, viewCount: true, duration: true, creator: { select: { username: true } } },
    });
  }
}
