import { Module } from '@nestjs/common';
import { CrmBaseService } from './crm-base.service';
import { CrmDealService } from './crm-deal.service';
import {
  CrmClueController,
  CrmContactController,
  CrmCustomerController,
  CrmDealController,
  CrmProductController,
} from './crm.controller';

@Module({
  controllers: [
    CrmClueController,
    CrmCustomerController,
    CrmContactController,
    CrmProductController,
    CrmDealController,
  ],
  providers: [CrmBaseService, CrmDealService],
  exports: [CrmBaseService, CrmDealService],
})
export class CrmModule {}
