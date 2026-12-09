import { Module } from '@nestjs/common';
import { MesBaseService } from './mes-base.service';
import { MesProductionService } from './mes-production.service';
import { MesBaseController, MesProductionController } from './mes.controller';

@Module({
  controllers: [MesBaseController, MesProductionController],
  providers: [MesBaseService, MesProductionService],
  exports: [MesBaseService, MesProductionService],
})
export class MesModule {}
