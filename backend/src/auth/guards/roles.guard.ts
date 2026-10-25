import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Guard untuk memverifikasi hak akses berdasarkan peran pengguna (RBAC).
 * Memeriksa apakah role pengguna aktif cocok dengan metadata @Roles() yang dideklarasikan.
 * Mengembalikan HTTP 401 jika unauthenticated, dan HTTP 403 jika role tidak mencukupi.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Jika handler tidak memiliki dekorator @Roles, izinkan akses default untuk authenticated user
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    // 1. Pastikan pengguna telah terautentikasi (Defense-in-depth: jika guard dipanggil tanpa JwtAuthGuard)
    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Akses tidak sah. Silakan login terlebih dahulu dengan Bearer token yang valid.',
        error: 'Unauthorized',
      });
    }

    // 2. Pastikan objek pengguna memiliki atribut peran (role)
    if (!user.role) {
      throw new ForbiddenException({
        statusCode: 403,
        message: 'Akses ditolak: Data peran pengguna tidak ditemukan.',
        error: 'Forbidden',
      });
    }

    // 3. Evaluasi apakah role pengguna termasuk dalam requiredRoles
    const hasRole = requiredRoles.includes(user.role);

    if (!hasRole) {
      throw new ForbiddenException({
        statusCode: 403,
        message: `Akses ditolak: Peran '${user.role}' tidak memiliki otorisasi untuk resource ini.`,
        error: 'ForbiddenRole',
        requiredRoles,
      });
    }

    return true;
  }
}
