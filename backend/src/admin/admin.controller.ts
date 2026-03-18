import { Controller, Get, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private admin: AdminService) {}

  @Get('users')
  users(@Query('page') page = 1, @Query('limit') limit = 50) { return this.admin.getUsers(+page, +limit); }

  @Patch('users/:id/ban')
  ban(@Param('id') id: string, @Body('banned') banned: boolean) { return this.admin.banUser(id, banned); }

  @Patch('users/:id/role')
  role(@Param('id') id: string, @Body('role') role: 'USER' | 'CREATOR' | 'ADMIN') { return this.admin.setRole(id, role); }

  @Delete('videos/:id')
  deleteVideo(@Param('id') id: string) { return this.admin.deleteVideo(id); }

  @Delete('comments/:id')
  deleteComment(@Param('id') id: string) { return this.admin.deleteComment(id); }
}
