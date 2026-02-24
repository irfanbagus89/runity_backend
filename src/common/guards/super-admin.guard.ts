import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { JwtPayload } from '../decorators';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<{
      user: JwtPayload;
    }>();

    if (user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Akses ditolak. Hanya superadmin yang dapat mengakses.',
      );
    }

    return true;
  }
}
