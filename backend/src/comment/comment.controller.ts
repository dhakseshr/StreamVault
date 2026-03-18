import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CommentService } from './comment.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('comments')
@Controller('comments')
export class CommentController {
  constructor(private comments: CommentService) {}

  @Get('video/:videoId')
  getByVideo(@Param('videoId') videoId: string) { return this.comments.getVideoComments(videoId); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Post('video/:videoId')
  create(@Param('videoId') videoId: string, @CurrentUser() user: any, @Body() body: { content: string; parentId?: string }) {
    return this.comments.create(videoId, user.sub, body.content, body.parentId);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @CurrentUser() user: any, @Body('content') content: string) {
    return this.comments.update(id, user.sub, content);
  }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) { return this.comments.remove(id, user.sub, user.role); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Post(':id/like')
  like(@Param('id') id: string, @CurrentUser() user: any) { return this.comments.likeComment(id, user.sub); }
}
