import { Controller, Post, Get, Param, Query, Body, UploadedFile, UseInterceptors, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { UploadService } from './upload.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';

@ApiTags('upload')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('upload')
export class UploadController {
  constructor(private upload: UploadService) {}

  @Post(':videoId/init')
  init(
    @Param('videoId') videoId: string,
    @Body() body: { filename: string; totalChunks: number; fileSize: number },
  ) { return this.upload.initUpload(videoId, body.filename, body.totalChunks, body.fileSize); }

  @Post(':videoId/chunk')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('chunk'))
  uploadChunk(
    @Param('videoId') videoId: string,
    @Query('index') index: number,
    @UploadedFile() file: Express.Multer.File,
  ) { return this.upload.uploadChunk(videoId, +index, file.buffer); }

  @Post(':videoId/finalize')
  finalize(@Param('videoId') videoId: string, @Body('mimeType') mimeType: string) {
    return this.upload.finalizeUpload(videoId, mimeType);
  }

  @Get(':videoId/progress')
  progress(@Param('videoId') videoId: string) { return this.upload.getUploadProgress(videoId); }
}
