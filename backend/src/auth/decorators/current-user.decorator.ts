import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Custom parameter decorator untuk mengekstraksi user payload yang terotentikasi
 * dari request context Express / Passport.
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
