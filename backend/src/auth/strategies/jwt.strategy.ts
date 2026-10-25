import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';

export interface JwtPayload {
  sub: number;
  email: string;
  role: string;
}

/**
 * Passport Strategy untuk memvalidasi JWT Access Token.
 * Menguraikan payload token dan mengambil snapshot data User terkini dari basis data MySQL.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const secret = configService.get<string>('JWT_SECRET') || 'automobil_super_secret_jwt_key_2026';
    const nodeEnv = configService.get<string>('NODE_ENV');
    if (nodeEnv === 'production' && secret === 'automobil_super_secret_jwt_key_2026') {
      throw new Error('SECURITY CRITICAL: JWT_SECRET wajib diatur dengan secret yang kuat pada environment production.');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        customerProfile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Pengguna tidak ditemukan dalam sistem.',
        error: 'UserNotFound',
      });
    }

    if (!user.isActive) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Akun telah dinonaktifkan oleh Administrator.',
        error: 'AccountDeactivated',
      });
    }

    // Mengembalikan user object tanpa menyertakan password hash
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }
}
