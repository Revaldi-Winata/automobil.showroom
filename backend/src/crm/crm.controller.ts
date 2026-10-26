import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CrmService } from './crm.service';
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { AssignLeadDto } from './dto/assign-lead.dto';
import { UpdatePipelineStatusDto } from './dto/update-pipeline-status.dto';
import { CreateFollowUpDto } from './dto/create-follow-up.dto';
import { LeadQueryDto } from './dto/lead-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

/**
 * Controller untuk mengelola interaksi CRM, inquiries publik, manajemen prospek,
 * dan siklus tahapan Sales Pipeline.
 */
@ApiTags('Customer Relationship Management (CRM)')
@Controller('crm')
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  @Post('inquiries')
  @ApiOperation({
    summary: 'Menerima formulir inquiry pelanggan publik (Landing Page / Katalog)',
    description: 'Endpoint terbuka untuk publik tanpa autentikasi. Menghubungkan atau membuat Customer dan Lead secara otomatis.',
  })
  @ApiResponse({ status: 201, description: 'Inquiry berhasil dicatat ke antrean CRM.' })
  @ApiResponse({ status: 400, description: 'Data input tidak valid.' })
  async createInquiry(@Body() dto: CreateInquiryDto) {
    return this.crmService.createInquiry(dto);
  }

  @Post('leads')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendaftarkan prospek (Lead) baru secara manual oleh Staf' })
  @ApiResponse({ status: 201, description: 'Prospek berhasil didaftarkan.' })
  @ApiResponse({ status: 404, description: 'Customer tidak ditemukan.' })
  async createLead(
    @Body() dto: CreateLeadDto,
    @CurrentUser('id') staffId: number,
  ) {
    return this.crmService.createLead(dto, staffId);
  }

  @Get('leads')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Mendapatkan daftar prospek dengan filter pipeline dan kontrol akses RBAC',
    description: 'Staf SALES hanya melihat lead miliknya; SALES_MANAGER & ADMIN melihat semua portofolio showroom.',
  })
  @ApiResponse({ status: 200, description: 'Daftar prospek berhasil diambil.' })
  async findAllLeads(
    @Query() query: LeadQueryDto,
    @CurrentUser() currentUser: { id: number; role: UserRole },
  ) {
    return this.crmService.findAllLeads(query, currentUser);
  }

  @Get('pipeline-summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan ringkasan agregasi jumlah prospek per tahapan pipeline' })
  @ApiResponse({ status: 200, description: 'Ringkasan pipeline berhasil dihitung.' })
  async getPipelineSummary(@CurrentUser() currentUser: { id: number; role: UserRole }) {
    return this.crmService.getPipelineSummary(currentUser);
  }

  @Get('leads/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan detail prospek, riwayat follow-up, dan inquiry' })
  @ApiResponse({ status: 200, description: 'Detail prospek ditemukan.' })
  @ApiResponse({ status: 404, description: 'Prospek tidak ditemukan.' })
  @ApiResponse({ status: 403, description: 'Akses ditolak.' })
  async findLeadById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { id: number; role: UserRole },
  ) {
    return this.crmService.findLeadById(id, currentUser);
  }

  @Patch('leads/:id/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menugaskan staf sales representatif pada prospek (Sales Manager & Admin)' })
  @ApiResponse({ status: 200, description: 'Prospek berhasil ditugaskan.' })
  @ApiResponse({ status: 404, description: 'Prospek atau sales tidak ditemukan.' })
  async assignLead(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignLeadDto,
    @CurrentUser('id') managerId: number,
  ) {
    return this.crmService.assignLead(id, dto, managerId);
  }

  @Patch('leads/:id/pipeline-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Memperbarui tahapan siklus sales pipeline prospek' })
  @ApiResponse({ status: 200, description: 'Tahapan pipeline berhasil diperbarui.' })
  @ApiResponse({ status: 404, description: 'Prospek tidak ditemukan.' })
  async updatePipelineStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePipelineStatusDto,
    @CurrentUser() currentUser: { id: number; role: UserRole },
  ) {
    return this.crmService.updatePipelineStatus(id, dto, currentUser);
  }

  @Post('leads/:id/follow-ups')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mencatat agenda atau hasil kontak tindak lanjut (Follow-Up)' })
  @ApiResponse({ status: 201, description: 'Follow-up berhasil dicatat.' })
  @ApiResponse({ status: 404, description: 'Prospek tidak ditemukan.' })
  async createFollowUp(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateFollowUpDto,
    @CurrentUser() currentUser: { id: number; role: UserRole },
  ) {
    return this.crmService.createFollowUp(id, dto, currentUser);
  }
}
