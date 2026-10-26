import { Module } from '@nestjs/common';
import { CrmController } from './crm.controller';
import { CrmService } from './crm.service';
import { PrismaService } from '../database/prisma.service';

/**
 * Modul CRM (Customer Relationship Management) AutoMobil IMS.
 * Mengintegrasikan controller dan service CRM untuk manajemen prospek komersial.
 */
@Module({
  controllers: [CrmController],
  providers: [CrmService, PrismaService],
  exports: [CrmService],
})
export class CrmModule {}
