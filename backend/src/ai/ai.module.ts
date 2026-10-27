import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul AI Vehicle Assistant Google Gemini Flash (Modul 12).
 * Menyediakan kapabilitas asisten konsultasi otomotif dan komparator kendaraan.
 */
@Module({
  controllers: [AiController],
  providers: [AiService, PrismaService],
  exports: [AiService],
})
export class AiModule {}
