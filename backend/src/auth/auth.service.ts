import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service';
import { RegisterCustomerDto } from './dto/register-customer.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole, CustomerClassification } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

/**
 * Service pengelola logika bisnis autentikasi dan manajemen sesi identitas (IAM).
 * Mengimplementasikan registrasi pelanggan, otentikasi multi-peran, dan penerbitan stateless JWT.
 */
@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  /**
   * Mendaftarkan pelanggan publik baru dengan transaksi atomik ACID.
   * Membuat User dengan role CUSTOMER dan secara otomatis mengaitkan entitas profil Customer.
   *
   * @param dto Data formulir registrasi pelanggan
   */
  async register(dto: RegisterCustomerDto) {
    // 1. Cek duplikasi alamat email
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (existingUser) {
      throw new ConflictException({
        statusCode: 409,
        message: 'Alamat email ini telah terdaftar dalam sistem.',
        error: 'EmailAlreadyExists',
      });
    }

    // 2. Hash password menggunakan bcrypt dengan salt factor 10
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    // 3. Eksekusi atomik menggunakan prisma.$transaction untuk konsistensi User dan Customer record
    return await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: dto.email.toLowerCase().trim(),
          passwordHash,
          fullName: dto.fullName.trim(),
          phone: dto.phone.trim(),
          role: UserRole.CUSTOMER,
          isActive: true,
        },
      });

      const newCustomer = await tx.customer.create({
        data: {
          userId: newUser.id,
          fullName: newUser.fullName,
          email: newUser.email,
          phone: newUser.phone || '',
          identityNumber: dto.identityNumber ? dto.identityNumber.trim() : null,
          address: dto.address || null,
          city: dto.city || null,
          classification: CustomerClassification.INDIVIDUAL_REGULAR,
        },
      });

      // Catat ke dalam audit log trail
      await tx.auditLog.create({
        data: {
          userId: newUser.id,
          action: 'REGISTER_CUSTOMER',
          module: 'IAM',
          recordId: newUser.id,
          payload: JSON.stringify({ email: newUser.email, customerId: newCustomer.id }),
        },
      });

      return {
        success: true,
        statusCode: 201,
        message: 'Registrasi akun pelanggan berhasil.',
        data: {
          userId: newUser.id,
          email: newUser.email,
          fullName: newUser.fullName,
          role: newUser.role,
          customerId: newCustomer.id,
        },
      };
    });
  }

  /**
   * Melakukan validasi kredensial pengguna dan menerbitkan JWT bearer token.
   *
   * @param dto Email dan password pengguna
   */
  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();

    // 1. Ambil data pengguna beserta relasi customer profile
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        customerProfile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Email atau kata sandi yang Anda masukkan salah.',
        error: 'InvalidCredentials',
      });
    }

    // 2. Verifikasi status akun aktif
    if (!user.isActive) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Akun Anda dinonaktifkan. Hubungi Administrator dealer.',
        error: 'AccountDeactivated',
      });
    }

    // 3. Verifikasi kesesuaian bcrypt password hash
    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Email atau kata sandi yang Anda masukkan salah.',
        error: 'InvalidCredentials',
      });
    }

    // 4. Bangkitkan stateless JWT accessToken
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      success: true,
      statusCode: 200,
      message: 'Login berhasil.',
      data: {
        accessToken,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatarUrl: user.avatarUrl,
          customerProfile: user.customerProfile,
        },
      },
    };
  }

  /**
   * Mengambil snapshot profil lengkap pengguna yang sedang aktif (authenticated user).
   *
   * @param userId ID pengguna dari JWT session
   */
  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        customerProfile: true,
      },
    });

    if (!user) {
      throw new NotFoundException({
        statusCode: 404,
        message: 'Pengguna tidak ditemukan.',
        error: 'UserNotFound',
      });
    }

    const { passwordHash, ...safeUser } = user;
    return {
      success: true,
      statusCode: 200,
      data: safeUser,
    };
  }
}
