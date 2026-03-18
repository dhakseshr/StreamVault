import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const COMMENT_SELECT = {
  id: true, content: true, likeCount: true, createdAt: true, parentId: true,
  user: { select: { id: true, username: true, profilePicture: true } },
};

@Injectable()
export class CommentService {
  constructor(private prisma: PrismaService) {}

  async getVideoComments(videoId: string) {
    return this.prisma.comment.findMany({
      where: { videoId, parentId: null },
      include: { ...COMMENT_SELECT, replies: { select: COMMENT_SELECT } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(videoId: string, userId: string, content: string, parentId?: string) {
    return this.prisma.comment.create({
      data: { videoId, userId, content, parentId },
      select: COMMENT_SELECT,
    });
  }

  async update(id: string, userId: string, content: string) {
    const comment = await this.prisma.comment.findUnique({ where: { id } });
    if (!comment) throw new NotFoundException();
    if (comment.userId !== userId) throw new ForbiddenException();
    return this.prisma.comment.update({ where: { id }, data: { content }, select: COMMENT_SELECT });
  }

  async remove(id: string, userId: string, role: string) {
    const comment = await this.prisma.comment.findUnique({ where: { id } });
    if (!comment) throw new NotFoundException();
    if (comment.userId !== userId && role !== 'ADMIN') throw new ForbiddenException();
    await this.prisma.comment.delete({ where: { id } });
  }

  async likeComment(commentId: string, userId: string) {
    const existing = await this.prisma.commentLike.findUnique({ where: { commentId_userId: { commentId, userId } } });
    if (existing) {
      await this.prisma.commentLike.delete({ where: { commentId_userId: { commentId, userId } } });
      await this.prisma.comment.update({ where: { id: commentId }, data: { likeCount: { decrement: 1 } } });
      return { liked: false };
    }
    await this.prisma.commentLike.create({ data: { commentId, userId } });
    await this.prisma.comment.update({ where: { id: commentId }, data: { likeCount: { increment: 1 } } });
    return { liked: true };
  }
}
