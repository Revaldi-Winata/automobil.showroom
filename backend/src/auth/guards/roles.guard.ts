import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Guard untuk memverifikasi hak akses berdasarkan peran pengguna (RBAC).
 * Memeriksa apakah role pengguna aktif cocok dengan metadata @Roles() yang dideklarasikan.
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

    if (!user || !user.role) {
      throw new ForbiddenException({
        statusCode: 403,
        message: 'Akses ditolak: Data peran pengguna tidak ditemukan.',
        error: 'Forbidden',
      });
    }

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
