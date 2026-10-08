import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AIAssistantService } from './ai-assistant.service';

@ApiTags('AI Vehicle Assistant')
@Controller('ai-assistant')
export class AIAssistantController {
  constructor(private readonly aiService: AIAssistantService) {}

  @Post('chat')
  @ApiOperation({ summary: 'Konsultasi mobil dan rekomendasi inventaris berbasis AI (Publik)' })
  async chat(@Body('message') message: string, @Body('sessionId') sessionId?: string) {
    return this.aiService.handleChatMessage(message, sessionId);
  }
}
