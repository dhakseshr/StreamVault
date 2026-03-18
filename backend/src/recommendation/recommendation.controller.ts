import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RecommendationService } from './recommendation.service';

@ApiTags('recommendations')
@Controller('recommendations')
export class RecommendationController {
  constructor(private rec: RecommendationService) {}

  @Get()
  forUser(@Query('userId') userId?: string, @Query('limit') limit = 20) {
    return this.rec.getRecommendations(userId || null, +limit);
  }

  @Get('related/:videoId')
  related(@Param('videoId') videoId: string) { return this.rec.getRelatedVideos(videoId); }
}
