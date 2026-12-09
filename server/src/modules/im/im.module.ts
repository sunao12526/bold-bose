import { Module } from '@nestjs/common';
import { ImSocialService } from './im-social.service';
import { ImMessageService } from './im-message.service';
import { ImMessageController, ImSocialController } from './im.controller';

@Module({
  controllers: [ImSocialController, ImMessageController],
  providers: [ImSocialService, ImMessageService],
  exports: [ImSocialService, ImMessageService],
})
export class ImModule {}
