import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk manajemen staf internal dan akun pengguna oleh Administrator.
 */
@ApiTags('User & Staff Management (Admin)')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER)
  @ApiOperation({ summary: 'Mendapatkan daftar seluruh pengguna (Admin & Sales Manager)' })
  @ApiQuery({ name: 'search', required: false, description: 'Cari berdasarkan nama, email, atau telepon' })
  @ApiQuery({ name: 'role', required: false, enum: UserRole, description: 'Filter berdasarkan peran' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({ status: 200, description: 'Daftar pengguna berhasil diambil.' })
  @ApiResponse({ status: 403, description: 'Hanya Administrator yang memiliki akses.' })
  async findAll(
    @Query('search') search?: string,
    @Query('role') role?: UserRole,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.usersService.findAll({ search, role, page, limit });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Mendapatkan detail profil pengguna berdasarkan ID' })
  @ApiResponse({ status: 200, description: 'Data pengguna ditemukan.' })
  @ApiResponse({ status: 404, description: 'Pengguna tidak ditemukan.' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Membuat akun staf baru (Admin Only)' })
  @ApiResponse({ status: 201, description: 'Akun staf berhasil dibuat.' })
  @ApiResponse({ status: 409, description: 'Email staf sudah terdaftar.' })
  async create(
    @Body() dto: CreateUserDto,
    @CurrentUser('id') adminId: number,
  ) {
    return this.usersService.create(dto, adminId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Memperbarui data atau status keaktifan akun pengguna (Admin Only)' })
  @ApiResponse({ status: 200, description: 'Akun pengguna berhasil diperbarui.' })
  @ApiResponse({ status: 404, description: 'Pengguna tidak ditemukan.' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @CurrentUser('id') adminId: number,
  ) {
    return this.usersService.update(id, dto, adminId);
  }
}
