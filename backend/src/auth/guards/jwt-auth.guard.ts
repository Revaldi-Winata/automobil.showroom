import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard untuk memverifikasi stateless JWT bearer token pada incoming HTTP requests.
 * Menolak akses dengan HTTP 401 Unauthorized jika token tidak valid atau pengguna dinonaktifkan.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      throw err || new UnauthorizedException({
        statusCode: 401,
        message: 'Akses tidak sah. Silakan login terlebih dahulu dengan Bearer token yang valid.',
        error: 'Unauthorized',
      });
    }

    if (!user.isActive) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Akun Anda telah dinonaktifkan. Silakan hubungi Administrator.',
        error: 'AccountDeactivated',
      });
    }

    return user;
  }
}
