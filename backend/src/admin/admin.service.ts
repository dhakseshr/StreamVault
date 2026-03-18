import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async banUser(userId: string, banned: boolean) {
    return this.prisma.user.update({ where: { id: userId }, data: { isBanned: banned } });
  }

  async deleteVideo(videoId: string) {
    await this.prisma.video.delete({ where: { id: videoId } });
  }

  async deleteComment(commentId: string) {
    await this.prisma.comment.delete({ where: { id: commentId } });
  }

  async getUsers(page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({ skip, take: limit, orderBy: { createdAt: 'desc' },
        select: { id: true, email: true, username: true, role: true, isBanned: true, createdAt: true } }),
      this.prisma.user.count(),
    ]);
    return { users, total };
  }

  async setRole(userId: string, role: 'USER' | 'CREATOR' | 'ADMIN') {
    return this.prisma.user.update({ where: { id: userId }, data: { role } });
  }
}
