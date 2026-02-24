import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { JwtPayload } from '../decorators';

@Injectable()
export class CommunityAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<{
      user: JwtPayload;
    }>();

    const isAdmin =
      user.role === 'COMMUNITY_ADMIN' || user.role === 'SUPER_ADMIN';

    if (!isAdmin) {
      throw new ForbiddenException(
        'Akses ditolak. Hanya admin komunitas atau superadmin yang dapat mengakses.',
      );
    }

    return true;
  }
}
