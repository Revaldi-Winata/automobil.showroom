import { Controller, Get, Post, Patch, Body, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CrmService } from './crm.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole, LeadStatus } from '@prisma/client';

@ApiTags('Customer Relationship Management (CRM)')
@Controller('crm')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  @Get('leads')
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: 'Daftar semua prospek leads CRM internal' })
  async findAllLeads() {
    return this.crmService.findAllLeads();
  }

  @Post('leads')
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: 'Tambah prospek lead baru ke CRM' })
  async createLead(
    @Body()
    body: {
      customerName: string;
      phone: string;
      email?: string;
      budgetRange?: number;
      notes?: string;
      assignedSalesId?: number;
    },
  ) {
    return this.crmService.createLead(body);
  }

  @Patch('leads/:id/status')
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiOperation({ summary: 'Update status tahapan lead CRM' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: LeadStatus,
  ) {
    return this.crmService.updateLeadStatus(id, status);
  }
}
