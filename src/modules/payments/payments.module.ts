import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { DatabaseModule } from '../../database/database.module';
import { TicketsModule } from '../tickets/tickets.module';
import { AuthModule } from '../auth';

@Module({
  imports: [DatabaseModule, TicketsModule,AuthModule],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
