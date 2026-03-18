import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { StreamingService } from './streaming.service';

@ApiTags('streaming')
@Controller('stream')
export class StreamingController {
  constructor(private streaming: StreamingService) {}

  @Get(':videoId/master.m3u8')
  async master(@Param('videoId') videoId: string, @Res() res: Response) {
    const playlist = await this.streaming.getMasterPlaylist(videoId);
    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(playlist);
  }

  @Get(':videoId/:resolution.m3u8')
  async variant(@Param('videoId') videoId: string, @Param('resolution') resolution: string, @Res() res: Response) {
    const stream = await this.streaming.getVariantPlaylist(videoId, resolution);
    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Access-Control-Allow-Origin', '*');
    stream.pipe(res);
  }

  @Get(':videoId/:resolution/:segment')
  async segment(@Param('videoId') videoId: string, @Param('resolution') resolution: string, @Param('segment') segment: string, @Res() res: Response) {
    const stream = await this.streaming.getSegment(videoId, resolution, segment);
    res.setHeader('Content-Type', 'video/mp2t');
    res.setHeader('Access-Control-Allow-Origin', '*');
    stream.pipe(res);
  }
}
