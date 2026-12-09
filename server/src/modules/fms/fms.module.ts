import { Module } from '@nestjs/common';
import { FmsService } from './fms.service';
import { FmsController } from './fms.controller';

@Module({
  controllers: [FmsController],
  providers: [FmsService],
  exports: [FmsService],
})
export class FmsModule {}
