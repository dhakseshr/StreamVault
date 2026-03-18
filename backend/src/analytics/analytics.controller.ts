import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private analytics: AnalyticsService) {}

  @Get('video/:videoId')
  videoAnalytics(@Param('videoId') videoId: string, @Query('days') days = 30) {
    return this.analytics.getVideoAnalytics(videoId, +days);
  }

  @Get('creator')
  creatorAnalytics(@CurrentUser() user: any) { return this.analytics.getCreatorAnalytics(user.sub); }

  @UseGuards(RolesGuard) @Roles('ADMIN')
  @Get('platform')
  platform() { return this.analytics.getPlatformStats(); }
}
