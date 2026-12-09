import { Module } from '@nestjs/common';
import { AiLlmClient } from './ai-llm.client';
import { AiModelService } from './ai-model.service';
import {
  AiApiKeyController,
  AiChatRoleController,
  AiModelController,
} from './ai-model.controller';
import { AiKnowledgeService } from './ai-knowledge.service';
import {
  AiKnowledgeController,
  AiKnowledgeDocumentController,
  AiKnowledgeSegmentController,
} from './ai-knowledge.controller';
import { AiChatService } from './ai-chat.service';
import {
  AiChatConversationController,
  AiChatMessageController,
} from './ai-chat.controller';
import { AiCreationService } from './ai-creation.service';
import { AiImageController, AiWriteController } from './ai-creation.controller';

@Module({
  controllers: [
    AiApiKeyController,
    AiModelController,
    AiChatRoleController,
    AiKnowledgeController,
    AiKnowledgeDocumentController,
    AiKnowledgeSegmentController,
    AiChatConversationController,
    AiChatMessageController,
    AiWriteController,
    AiImageController,
  ],
  providers: [
    AiLlmClient,
    AiModelService,
    AiKnowledgeService,
    AiChatService,
    AiCreationService,
  ],
  exports: [
    AiLlmClient,
    AiModelService,
    AiKnowledgeService,
    AiChatService,
    AiCreationService,
  ],
})
export class AiModule {}
