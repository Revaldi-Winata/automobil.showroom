import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';

/**
 * Decorator untuk menetapkan batasan peran (Role-Based Access Control) pada endpoint handler.
 * Mengaitkan metadata daftar peran yang diizinkan mengakses resource.
 *
 * @param roles Daftar UserRole yang diizinkan
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
