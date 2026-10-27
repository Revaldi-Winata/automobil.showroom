import { Controller, Post, Get, Body, Param, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Request } from 'express';
import { AiService } from './ai.service';
import { ChatRequestDto } from './dto/chat-request.dto';
import { CompareRequestDto } from './dto/compare-request.dto';

/**
 * Controller untuk mengelola interaksi AI Vehicle Assistant Google Gemini Flash (Modul 12).
 * Melayani obrolan konsultasi rekomendasi mobil publik dan komparasi spesifikasi multi-unit.
 */
@ApiTags('AI Vehicle Assistant')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  @ApiOperation({
    summary: 'Konsultasi rekomendasi mobil cerdas dengan AI Vehicle Assistant',
    description:
      'Menerapkan context-grounding terhadap katalog unit AVAILABLE dan pengamanan guardrail TC-AI-01 s/d TC-AI-03.',
  })
  @ApiResponse({ status: 200, description: 'Balasan konsultasi AI berhasil didapatkan.' })
  async chat(@Body() dto: ChatRequestDto, @Req() req: Request) {
    const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.aiService.processChat(dto, clientIp);
  }

  @Post('compare')
  @ApiOperation({
    summary: 'Komparasi spesifikasi multi-unit kendaraan (2 sampai 4 unit)',
    description: 'Menghasilkan matriks komparasi teknis, harga, estimasi cicilan kredit, dan rekomendasi.',
  })
  @ApiResponse({ status: 200, description: 'Matriks komparasi berhasil disusun.' })
  async compare(@Body() dto: CompareRequestDto) {
    return this.aiService.compareVehicles(dto);
  }

  @Get('sessions/:id')
  @ApiOperation({ summary: 'Mengambil riwayat percakapan sesi chat tertentu' })
  @ApiResponse({ status: 200, description: 'Riwayat percakapan sesi berhasil dimuat.' })
  async getSession(@Param('id') id: string) {
    return this.aiService.getSession(id);
  }
}
