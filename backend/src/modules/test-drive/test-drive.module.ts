import { Module } from '@nestjs/common';
import { TestDriveService } from './test-drive.service';
import { TestDriveController } from './test-drive.controller';
import { PrismaService } from '@/database/prisma.service';

@Module({
  controllers: [TestDriveController],
  providers: [TestDriveService, PrismaService],
  exports: [TestDriveService],
})
export class TestDriveModule {}
