import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, username: true, email: true, profilePicture: true, description: true, role: true, createdAt: true,
        _count: { select: { videos: true, subscribers: true, subscriptions: true } } },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByUsername(username: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, profilePicture: true, description: true, createdAt: true,
        _count: { select: { videos: true, subscribers: true } } },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: { id: true, username: true, email: true, profilePicture: true, description: true },
    });
  }

  async subscribe(subscriberId: string, creatorId: string) {
    const existing = await this.prisma.subscription.findUnique({
      where: { subscriberId_creatorId: { subscriberId, creatorId } },
    });
    if (existing) {
      await this.prisma.subscription.delete({ where: { subscriberId_creatorId: { subscriberId, creatorId } } });
      return { subscribed: false };
    }
    await this.prisma.subscription.create({ data: { subscriberId, creatorId } });
    return { subscribed: true };
  }

  async getSubscriptions(userId: string) {
    return this.prisma.subscription.findMany({
      where: { subscriberId: userId },
      include: { creator: { select: { id: true, username: true, profilePicture: true } } },
    });
  }
}
