import { Module } from '@nestjs/common';
import { WmsService } from './wms.service';
import { WmsController } from './wms.controller';

@Module({
  controllers: [WmsController],
  providers: [WmsService],
  exports: [WmsService],
})
export class WmsModule {}
