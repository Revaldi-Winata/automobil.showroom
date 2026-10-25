import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterCustomerDto } from './dto/register-customer.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

/**
 * Controller untuk mengelola endpoint HTTP autentikasi dan sesi pengguna.
 */
@ApiTags('Identity & Access Management (Auth)')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrasi mandiri pelanggan publik baru' })
  @ApiResponse({ status: 201, description: 'Akun pelanggan berhasil didaftarkan.' })
  @ApiResponse({ status: 409, description: 'Email sudah terdaftar dalam sistem.' })
  async register(@Body() dto: RegisterCustomerDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autentikasi multi-peran (Customer & Backoffice Staff)' })
  @ApiResponse({ status: 200, description: 'Login berhasil, mengembalikan JWT token.' })
  @ApiResponse({ status: 401, description: 'Kredensial salah atau akun dinonaktifkan.' })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan data profil pengguna yang sedang login' })
  @ApiResponse({ status: 200, description: 'Profil pengguna berhasil didapatkan.' })
  @ApiResponse({ status: 401, description: 'Bearer token tidak sah atau kedaluwarsa.' })
  async getProfile(@CurrentUser('id') userId: number) {
    return this.authService.getProfile(userId);
  }
}
