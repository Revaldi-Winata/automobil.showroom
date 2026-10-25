import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserRole, Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

/**
 * Service pengelola data staf dan pengguna sistem AutoMobil IMS.
 * Menangani pembuatan akun internal, pembaruan hak akses, dan soft-deactivation oleh Admin.
 */
@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  /**
   * Mengambil daftar seluruh pengguna dengan filter pencarian, filter role, dan pagination.
   */
  async findAll(query: { search?: string; role?: UserRole; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};

    if (query.role) {
      where.role = query.role;
    }

    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search } },
        { email: { contains: query.search } },
        { phone: { contains: query.search } },
      ];
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          isActive: true,
          avatarUrl: true,
          createdAt: true,
          updatedAt: true,
          customerProfile: {
            select: { id: true, classification: true },
          },
        },
      }),
    ]);

    return {
      success: true,
      statusCode: 200,
      data: {
        items: users,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  }

  /**
   * Mengambil detail profil pengguna berdasarkan ID.
   */
  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        customerProfile: true,
      },
    });

    if (!user) {
      throw new NotFoundException({
        statusCode: 404,
        message: `Pengguna dengan ID #${id} tidak ditemukan.`,
        error: 'UserNotFound',
      });
    }

    return {
      success: true,
      statusCode: 200,
      data: user,
    };
  }

  /**
   * Membuat akun staf backoffice baru oleh Administrator.
   */
  async create(dto: CreateUserDto, currentAdminId: number) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (existing) {
      throw new ConflictException({
        statusCode: 409,
        message: 'Alamat email staf sudah terdaftar.',
        error: 'EmailAlreadyExists',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    return await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: dto.email.toLowerCase().trim(),
          passwordHash,
          fullName: dto.fullName.trim(),
          phone: dto.phone?.trim(),
          role: dto.role,
          isActive: dto.isActive !== undefined ? dto.isActive : true,
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      // Catat ke Audit Log trail
      await tx.auditLog.create({
        data: {
          userId: currentAdminId,
          action: 'CREATE_STAFF_ACCOUNT',
          module: 'IAM',
          recordId: user.id,
          payload: JSON.stringify({ email: user.email, role: user.role }),
        },
      });

      return {
        success: true,
        statusCode: 201,
        message: `Akun staf untuk '${user.fullName}' dengan peran '${user.role}' berhasil dibuat.`,
        data: user,
      };
    });
  }

  /**
   * Memperbarui informasi atau status keaktifan akun pengguna.
   */
  async update(id: number, dto: UpdateUserDto, currentAdminId: number) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException({
        statusCode: 404,
        message: `Pengguna dengan ID #${id} tidak ditemukan.`,
        error: 'UserNotFound',
      });
    }

    // Safeguard Keamanan: Cegah Administrator menonaktifkan akunnya sendiri (Lockout prevention)
    if (id === currentAdminId && dto.isActive === false) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Administrator tidak diizinkan menonaktifkan akun sendiri demi integritas sistem.',
        error: 'SelfDeactivationNotAllowed',
      });
    }

    // Safeguard Keamanan: Cegah Administrator mencabut peran ADMIN dari dirinya sendiri
    if (id === currentAdminId && dto.role && dto.role !== UserRole.ADMIN) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Administrator tidak diizinkan menurunkan peran (demote) akun sendiri.',
        error: 'SelfDemotionNotAllowed',
      });
    }

    const data: Prisma.UserUpdateInput = {};
    if (dto.fullName) data.fullName = dto.fullName.trim();
    if (dto.phone !== undefined) data.phone = dto.phone?.trim();
    if (dto.role) data.role = dto.role;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    if (dto.password) {
      const salt = await bcrypt.genSalt(10);
      data.passwordHash = await bcrypt.hash(dto.password, salt);
    }

    return await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data,
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          isActive: true,
          updatedAt: true,
        },
      });

      // Audit Log
      await tx.auditLog.create({
        data: {
          userId: currentAdminId,
          action: 'UPDATE_USER_ACCOUNT',
          module: 'IAM',
          recordId: id,
          payload: JSON.stringify({ changes: dto }),
        },
      });

      return {
        success: true,
        statusCode: 200,
        message: `Data pengguna '${updated.fullName}' berhasil diperbarui.`,
        data: updated,
      };
    });
  }
}
