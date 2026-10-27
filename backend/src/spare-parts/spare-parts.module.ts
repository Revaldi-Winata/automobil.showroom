import { Module } from '@nestjs/common';
import { SparePartsService } from './spare-parts.service';
import { SparePartsController } from './spare-parts.controller';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul Suku Cadang & Inventaris Bengkel (Modul 10).
 */
@Module({
  controllers: [SparePartsController],
  providers: [SparePartsService, PrismaService],
  exports: [SparePartsService],
})
export class SparePartsModule {}
