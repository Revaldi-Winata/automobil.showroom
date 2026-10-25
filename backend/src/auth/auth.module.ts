import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul Autentikasi dan IAM AutoMobil IMS.
 * Menyediakan layanan otentikasi JWT, validasi kredensial, dan RBAC guards.
 */
@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        const nodeEnv = config.get<string>('NODE_ENV');
        // Validasi keamanan: Cegah booting di production jika JWT_SECRET default atau kosong
        if (nodeEnv === 'production' && (!secret || secret === 'automobil_super_secret_jwt_key_2026')) {
          throw new Error('SECURITY CRITICAL: JWT_SECRET wajib diatur dengan secret acak yang kuat pada mode production.');
        }
        return {
          secret: secret || 'automobil_super_secret_jwt_key_2026',
          signOptions: {
            expiresIn: (config.get<string>('JWT_EXPIRES_IN') || '7d') as any,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard, RolesGuard, PrismaService],
  exports: [AuthService, JwtStrategy, JwtAuthGuard, RolesGuard, PassportModule, JwtModule],
})
export class AuthModule {}
