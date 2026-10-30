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
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CrmService } from './crm.service';
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { QuickWalkInLeadDto } from './dto/quick-walkin-lead.dto';
import { AssignLeadDto } from './dto/assign-lead.dto';
import { UpdatePipelineStatusDto } from './dto/update-pipeline-status.dto';
import { CreateFollowUpDto } from './dto/create-follow-up.dto';
import { LeadQueryDto } from './dto/lead-query.dto';
import { CreateWishlistDto } from './dto/create-wishlist.dto';
import { CreateCustomerDto, UpdateCustomerDto } from './dto/customer-dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, CustomerClassification } from '@prisma/client';

/**
 * Controller untuk mengelola interaksi CRM, inquiries publik & admin digital,
 * pendaftaran kilat tamu showroom (+ Tamu Showroom), rotasi Round-Robin,
 * papan pipeline kanban, perlindungan data privasi UU PDP,
 * profil pelanggan 360°, dan pencocokan otomatis inventaris (Wishlist Matching).
 */
@ApiTags('Customer Relationship Management (CRM)')
@Controller('crm')
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  @Post('inquiries')
  @ApiOperation({
    summary: 'Menerima formulir inquiry pelanggan publik (Landing Page / Web Catalog)',
    description: 'Endpoint terbuka untuk publik tanpa autentikasi. Menghubungkan atau membuat Customer dan Lead secara otomatis.',
  })
  @ApiResponse({ status: 201, description: 'Inquiry berhasil dicatat ke antrean CRM.' })
  async createInquiry(@Body() dto: CreateInquiryDto) {
    return this.crmService.createInquiry(dto);
  }

  @Get('inquiries')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan daftar antrean pesan masuk digital (Submenu Pesan Masuk)' })
  async findAllInquiries(@Query('isAnswered') isAnswered?: string) {
    const filter = isAnswered !== undefined ? isAnswered === 'true' : undefined;
    return this.crmService.findAllInquiries(filter);
  }

  @Patch('inquiries/:id/answer')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menandai pesan inquiry telah dijawab oleh Staf' })
  async markInquiryAnswered(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.crmService.markInquiryAnswered(id, userId);
  }

  @Post('leads/walk-in')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Pendaftaran kilat tamu showroom (+ Tamu Showroom)',
    description: 'Input cepat 30 detik untuk Sales Counter. Sales penginput langsung menjadi PIC sah 100% komisi.',
  })
  @ApiResponse({ status: 201, description: 'Tamu showroom berhasil didaftarkan.' })
  async createQuickWalkIn(
    @Body() dto: QuickWalkInLeadDto,
    @CurrentUser('id') staffId: number,
  ) {
    return this.crmService.createQuickWalkInLead(dto, staffId);
  }

  @Post('leads')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendaftarkan prospek (Lead) baru secara manual oleh Staf' })
  async createLead(
    @Body() dto: CreateLeadDto,
    @CurrentUser('id') staffId: number,
  ) {
    return this.crmService.createLead(dto, staffId);
  }

  @Get('leads')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Mendapatkan daftar prospek dengan filter pipeline dan kontrol akses RBAC (UU PDP Masking)',
  })
  async findAllLeads(
    @Query() query: LeadQueryDto,
    @CurrentUser() currentUser: { id: number; role: UserRole },
  ) {
    return this.crmService.findAllLeads(query, currentUser);
  }

  @Get('pipeline-summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan ringkasan agregasi jumlah prospek dan total nilai estimasi per tahapan' })
  async getPipelineSummary(@CurrentUser() currentUser: { id: number; role: UserRole }) {
    return this.crmService.getPipelineSummary(currentUser);
  }

  @Get('leads/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan detail prospek, riwayat follow-up, dan inquiry' })
  async findLeadById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { id: number; role: UserRole },
  ) {
    return this.crmService.findLeadById(id, currentUser);
  }

  @Post('leads/:id/reveal-contact')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Membuka nomor kontak asli konsumen dengan pencatatan Audit Log (Kepatuhan UU PDP)',
  })
  async revealLeadContact(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { id: number; role: UserRole },
    @Req() req: any,
  ) {
    const ip = req.ip || req.connection?.remoteAddress;
    return this.crmService.revealLeadContact(id, currentUser, ip);
  }

  @Patch('leads/:id/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menugaskan staf sales representatif pada prospek secara manual' })
  async assignLead(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignLeadDto,
    @CurrentUser('id') managerId: number,
  ) {
    return this.crmService.assignLead(id, dto, managerId);
  }

  @Post('leads/:id/round-robin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Disposisi otomatis prospek online ke Staf Sales menggunakan rotasi Round-Robin berimbang',
  })
  async roundRobinAssignLead(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') executorId: number,
  ) {
    return this.crmService.roundRobinAssignLead(id, executorId);
  }

  @Patch('leads/:id/pipeline-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Memperbarui tahapan siklus sales pipeline prospek' })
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
  async createFollowUp(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateFollowUpDto,
    @CurrentUser() currentUser: { id: number; role: UserRole },
  ) {
    return this.crmService.createFollowUp(id, dto, currentUser);
  }

  @Patch('follow-ups/:id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menandai jadwal kontak follow-up selesai dengan hasil aktual' })
  async completeFollowUp(
    @Param('id', ParseIntPipe) id: number,
    @Body('outcomeNotes') outcomeNotes: string,
    @CurrentUser() currentUser: { id: number; role: UserRole },
  ) {
    return this.crmService.completeFollowUp(id, outcomeNotes || 'Selesai', currentUser);
  }

  @Get('activities')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan agenda harian kontak tim sales (Submenu Jadwal Kontak)' })
  async findAllActivities(
    @Query('scheduledDate') scheduledDate?: string,
    @Query('isCompleted') isCompleted?: string,
    @CurrentUser() currentUser?: { id: number; role: UserRole },
  ) {
    const completedFilter = isCompleted !== undefined ? isCompleted === 'true' : undefined;
    return this.crmService.findAllActivities({ scheduledDate, isCompleted: completedFilter }, currentUser!);
  }

  // ==========================================
  // CUSTOMER 360 & WISHLIST MATCHING
  // ==========================================

  @Get('customers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan daftar profil pelanggan (Submenu Data Pelanggan)' })
  async findAllCustomers(
    @Query('search') search?: string,
    @Query('classification') classification?: CustomerClassification,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.crmService.findAllCustomers({ search, classification, page, limit });
  }

  @Get('customers/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan profil 360° pelanggan lengkap dengan riwayat pembelian & wishlist' })
  async findCustomerById(@Param('id', ParseIntPipe) id: number) {
    return this.crmService.findCustomerById(id);
  }

  @Post('customers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendaftarkan pelanggan baru secara manual' })
  async createCustomer(
    @Body() dto: CreateCustomerDto,
    @CurrentUser('id') creatorId: number,
  ) {
    return this.crmService.createCustomer(dto, creatorId);
  }

  @Patch('customers/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Memperbarui profil pelanggan' })
  async updateCustomer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCustomerDto,
    @CurrentUser('id') updaterId: number,
  ) {
    return this.crmService.updateCustomer(id, dto, updaterId);
  }

  @Post('customers/:id/wishlist')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendaftarkan preferensi mobil impian konsumen (Wishlist)' })
  async createWishlist(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateWishlistDto,
    @CurrentUser('id') staffId: number,
  ) {
    dto.customerId = id;
    return this.crmService.createWishlist(dto, staffId);
  }

  @Get('wishlists/matches')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SALES, UserRole.SALES_MANAGER, UserRole.ADMIN, UserRole.MANAGEMENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Memindai kecocokan otomatis antara wishlist konsumen dan stok mobil Modul 01' })
  async findWishlistMatches(@Query('wishlistId') wishlistId?: number) {
    return this.crmService.findWishlistMatches(wishlistId ? Number(wishlistId) : undefined);
  }
}
