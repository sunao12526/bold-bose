import { Module } from '@nestjs/common';
import { OaService } from './oa.service';
import { OaController } from './oa.controller';

@Module({
  controllers: [OaController],
  providers: [OaService],
  exports: [OaService],
})
export class OaModule {}
