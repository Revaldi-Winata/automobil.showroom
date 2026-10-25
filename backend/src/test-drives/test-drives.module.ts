import { Module } from '@nestjs/common';
import { TestDrivesController } from './test-drives.controller';
import { TestDrivesService } from './test-drives.service';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul Test Drive AutoMobil IMS.
 * Mengintegrasikan penegakan invariant TC-DRV-01 dan alur reservasi uji kendara.
 */
@Module({
  controllers: [TestDrivesController],
  providers: [TestDrivesService, PrismaService],
  exports: [TestDrivesService],
})
export class TestDrivesModule {}
