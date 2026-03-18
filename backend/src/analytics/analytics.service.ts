import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService, private redis: RedisService) {}

  async getVideoAnalytics(videoId: string, days = 30) {
    const from = new Date();
    from.setDate(from.getDate() - days);
    return this.prisma.videoAnalytic.findMany({
      where: { videoId, date: { gte: from } },
      orderBy: { date: 'asc' },
    });
  }

  async getCreatorAnalytics(creatorId: string) {
    const videos = await this.prisma.video.findMany({ where: { creatorId }, select: { id: true, title: true, viewCount: true, likeCount: true } });
    const totalViews = videos.reduce((s, v) => s + v.viewCount, 0);
    const totalLikes = videos.reduce((s, v) => s + v.likeCount, 0);
    const subscribers = await this.prisma.subscription.count({ where: { creatorId } });
    return { totalViews, totalLikes, subscribers, videoCount: videos.length, videos };
  }

  async getPlatformStats() {
    const [users, videos, views] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.video.count({ where: { status: 'READY' } }),
      this.prisma.view.count(),
    ]);
    return { users, videos, views };
  }

  async recordAnalytic(videoId: string, watchTime: number) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    await this.prisma.videoAnalytic.upsert({
      where: { videoId_date: { videoId, date: today } },
      create: { videoId, date: today, views: 1, watchTime },
      update: { views: { increment: 1 }, watchTime: { increment: watchTime } },
    });
  }
}
