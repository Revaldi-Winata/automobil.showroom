import { Module } from '@nestjs/common';
import { AIAssistantService } from './ai-assistant.service';
import { AIAssistantController } from './ai-assistant.controller';
import { PrismaService } from '@/database/prisma.service';

@Module({
  controllers: [AIAssistantController],
  providers: [AIAssistantService, PrismaService],
  exports: [AIAssistantService],
})
export class AIAssistantModule {}
