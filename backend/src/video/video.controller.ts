import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Optional } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { VideoService } from './video.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateVideoDto } from './dto/create-video.dto';
import { UpdateVideoDto } from './dto/update-video.dto';

@ApiTags('videos')
@Controller('videos')
export class VideoController {
  constructor(private videos: VideoService) {}

  @Get()
  @ApiQuery({ name: 'page', required: false }) @ApiQuery({ name: 'limit', required: false })
  findAll(@Query('page') page = 1, @Query('limit') limit = 20) { return this.videos.findAll(+page, +limit); }

  @Get('trending')
  trending() { return this.videos.trending(); }

  @Get('search')
  @ApiQuery({ name: 'q', required: true })
  search(@Query('q') q: string, @Query('page') page = 1) { return this.videos.search(q, +page); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.videos.findOne(id); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateVideoDto) { return this.videos.create(user.sub, dto); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: UpdateVideoDto) { return this.videos.update(id, user.sub, dto); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) { return this.videos.remove(id, user.sub, user.role); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Post(':id/like')
  like(@Param('id') id: string, @CurrentUser() user: any) { return this.videos.like(id, user.sub); }

  @Post(':id/view')
  view(@Param('id') id: string, @Body() body: { userId?: string; ipHash: string; watchTime: number }) {
    return this.videos.recordView(id, body.userId, body.ipHash, body.watchTime);
  }

  @Get('creator/:creatorId')
  byCreator(@Param('creatorId') creatorId: string) { return this.videos.getByCreator(creatorId); }
}
