import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ResponseDto, MessageDto } from '../dto';

interface HttpResponse {
  statusCode: number;
}

export interface Response<T> {
  Data: T;
  Message: MessageDto;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  Response<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    return next.handle().pipe(
      map((data: unknown) => {
        // If data is already in the correct format, return it as is
        if (
          data &&
          typeof data === 'object' &&
          'Data' in data &&
          'Message' in data
        ) {
          return data as Response<T>;
        }

        // Otherwise, wrap it in the standard response format
        const httpResponse = context.switchToHttp().getResponse<HttpResponse>();
        const response: ResponseDto<T> = {
          Data: data as T,
          Message: {
            code: httpResponse.statusCode || 200,
            message: 'Success',
          },
        };

        return response as Response<T>;
      }),
    );
  }
}
