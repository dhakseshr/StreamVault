import { Controller, Get, Patch, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(private users: UserService) {}

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: any) { return this.users.findById(user.sub); }

  @Get(':username')
  profile(@Param('username') username: string) { return this.users.findByUsername(username); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Patch('me')
  update(@CurrentUser() user: any, @Body() dto: UpdateProfileDto) { return this.users.updateProfile(user.sub, dto); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Post(':id/subscribe')
  subscribe(@CurrentUser() user: any, @Param('id') creatorId: string) { return this.users.subscribe(user.sub, creatorId); }

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Get('me/subscriptions')
  subscriptions(@CurrentUser() user: any) { return this.users.getSubscriptions(user.sub); }
}
