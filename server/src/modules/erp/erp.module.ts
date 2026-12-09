import { Module } from '@nestjs/common';
import { ErpBaseService } from './erp-base.service';
import { ErpStockTradeService } from './erp-stock-trade.service';
import { ErpBaseController, ErpStockTradeController } from './erp.controller';

@Module({
  controllers: [ErpBaseController, ErpStockTradeController],
  providers: [ErpBaseService, ErpStockTradeService],
  exports: [ErpBaseService, ErpStockTradeService],
})
export class ErpModule {}
