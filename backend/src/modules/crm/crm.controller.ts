import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CrmService } from './crm.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadStatusDto } from './dto/update-lead-status.dto';
import { AssignLeadDto } from './dto/assign-lead.dto';
import { CreateFollowUpDto } from './dto/create-follow-up.dto';
import { LeadQueryDto } from './dto/lead-query.dto';

@ApiTags('Customer Relationship Management (CRM)')
@Controller('crm')
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  @Get('leads')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar semua prospek leads CRM dengan filter status/sales/search' })
  async findAllLeads(
    @Query() query: LeadQueryDto,
    @CurrentUser() user: { id: number; role: UserRole },
  ) {
    return this.crmService.findAllLeads(query, user);
  }

  @Get('leads/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Detail profil prospek lead CRM berdasarkan ID' })
  async findLeadById(@Param('id', ParseIntPipe) id: number) {
    return this.crmService.findLeadById(id);
  }

  @Post('leads')
  @ApiOperation({ summary: 'Tambah prospek lead baru ke CRM (Publik / Staff)' })
  async createLead(@Body() body: CreateLeadDto) {
    return this.crmService.createLead(body);
  }

  @Patch('leads/:id/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Penugasan Sales Advisor penanggung jawab prospek' })
  async assignLead(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AssignLeadDto,
  ) {
    return this.crmService.assignLead(id, body.assignedSalesId);
  }

  @Patch('leads/:id/pipeline-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Perbarui tahapan pipeline progression lead' })
  async updatePipelineStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadStatusDto,
  ) {
    return this.crmService.updateLeadStatus(id, body.status, body.notes);
  }

  @Patch('leads/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update status tahapan lead CRM (alias status)' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadStatusDto,
  ) {
    return this.crmService.updateLeadStatus(id, body.status, body.notes);
  }

  @Post(['leads/:id/follow-ups', 'leads/:id/activities'])
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Catat log follow-up / aktivitas interaksi prospek' })
  async createFollowUp(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CreateFollowUpDto,
  ) {
    return this.crmService.createFollowUp(id, body);
  }

  @Get(['leads/:id/follow-ups', 'leads/:id/activities'])
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SALES_MANAGER, UserRole.SALES)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Daftar riwayat follow-up / aktivitas lead' })
  async getFollowUps(@Param('id', ParseIntPipe) id: number) {
    return this.crmService.getFollowUps(id);
  }
}
