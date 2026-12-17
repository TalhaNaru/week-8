import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../entities/User.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    return ctx.switchToHttp().getRequest<{ user: User }>().user;
  },
);
