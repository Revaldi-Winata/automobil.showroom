import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { AssignLeadDto } from './dto/assign-lead.dto';
import { UpdatePipelineStatusDto } from './dto/update-pipeline-status.dto';
import { CreateFollowUpDto } from './dto/create-follow-up.dto';
import { LeadQueryDto } from './dto/lead-query.dto';
import {
  LeadStatus,
  LeadSource,
  CustomerClassification,
  UserRole,
  Prisma,
} from '@prisma/client';

/**
 * Service pengelola modul CRM (Customer Relationship Management).
 * Menangani siklus penangkapan inquiry publik, registrasi lead, penugasan sales rep,
 * pelacakan tahapan sales pipeline, riwayat follow-up, dan agregasi metrik corong penjualan.
 */
@Injectable()
export class CrmService {
  constructor(private prisma: PrismaService) {}

  /**
   * Menerima formulir inquiry publik dari landing page atau detail katalog kendaraan.
   * Melakukan auto-link atau auto-generate profil Customer dan entitas Lead aktif.
   *
   * @param dto Data masukan formulir inquiry
   */
  async createInquiry(dto: CreateInquiryDto) {
    return await this.prisma.$transaction(async (tx) => {
      // 1. Identifikasi atau buat entitas Customer berdasarkan nomor telepon / email
      let customer = null;

      if (dto.customerId) {
        customer = await tx.customer.findUnique({
          where: { id: dto.customerId },
        });
      }

      if (!customer) {
        // Cari customer eksisting berdasarkan nomor telepon
        customer = await tx.customer.findFirst({
          where: { phone: dto.phone.trim() },
        });
      }

      if (!customer && dto.email) {
        // Cari customer eksisting berdasarkan alamat email
        customer = await tx.customer.findFirst({
          where: { email: dto.email.trim().toLowerCase() },
        });
      }

      // Jika belum terdaftar, lakukan auto-generate record Customer baru
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            fullName: dto.fullName.trim(),
            phone: dto.phone.trim(),
            email: dto.email ? dto.email.trim().toLowerCase() : null,
            classification: CustomerClassification.INDIVIDUAL_REGULAR,
          },
        });
      }

      // 2. Identifikasi apakah pelanggan memiliki Lead aktif yang belum selesai (bukan SOLD atau LOST)
      let activeLead = await tx.lead.findFirst({
        where: {
          customerId: customer.id,
          status: {
            notIn: [LeadStatus.SOLD, LeadStatus.LOST],
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // Jika tidak ada lead aktif, buat record Lead baru untuk menampung percakapan komersial
      if (!activeLead) {
        activeLead = await tx.lead.create({
          data: {
            customerId: customer.id,
            source: dto.source || LeadSource.WEBSITE_CATALOG,
            status: LeadStatus.INQUIRY,
            budgetRange: dto.budgetRange ? new Prisma.Decimal(dto.budgetRange) : null,
            notes: dto.notes || `Pesan awal: ${dto.inquiryNotes}`,
          },
        });
      }

      // 3. Rekam entitas Inquiry baru di bawah Lead terkait
      const inquiry = await tx.inquiry.create({
        data: {
          leadId: activeLead.id,
          inquiryNotes: dto.inquiryNotes.trim(),
          isAnswered: false,
        },
      });

      return {
        success: true,
        statusCode: 201,
        message: 'Inquiry prospek berhasil diterima dan ditautkan ke antrean CRM.',
        data: {
          inquiryId: inquiry.id,
          leadId: activeLead.id,
          customerId: customer.id,
          customerName: customer.fullName,
          phone: customer.phone,
          status: activeLead.status,
          createdAt: inquiry.createdAt,
        },
      };
    });
  }

  /**
   * Membuat record Lead baru secara manual oleh Staf Sales atau Admin.
   *
   * @param dto Data masukan registrasi lead
   * @param creatorId ID staf pembuat
   */
  async createLead(dto: CreateLeadDto, creatorId: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer dengan ID ${dto.customerId} tidak ditemukan.`);
    }

    if (dto.assignedSalesId) {
      const salesUser = await this.prisma.user.findUnique({
        where: { id: dto.assignedSalesId },
      });
      if (!salesUser || (salesUser.role !== UserRole.SALES && salesUser.role !== UserRole.SALES_MANAGER && salesUser.role !== UserRole.ADMIN)) {
        throw new BadRequestException('Pengguna yang ditugaskan harus berstatus Staf Sales atau Sales Manager.');
      }
    }

    const lead = await this.prisma.lead.create({
      data: {
        customerId: dto.customerId,
        assignedSalesId: dto.assignedSalesId || null,
        source: dto.source || LeadSource.WALK_IN,
        status: dto.status || LeadStatus.LEAD,
        budgetRange: dto.budgetRange ? new Prisma.Decimal(dto.budgetRange) : null,
        notes: dto.notes,
      },
      include: {
        customer: true,
        assignedSales: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
    });

    // Catat ke AuditLog
    await this.prisma.auditLog.create({
      data: {
        userId: creatorId,
        action: 'CREATE_LEAD',
        module: 'CRM',
        recordId: lead.id,
        payload: JSON.stringify({ customerId: dto.customerId, source: dto.source }),
      },
    });

    return {
      success: true,
      statusCode: 201,
      message: 'Prospek CRM berhasil didaftarkan.',
      data: lead,
    };
  }

  /**
   * Mengambil daftar prospek dengan aturan RBAC:
   * - SALES: hanya dapat melihat lead yang ditugaskan kepada dirinya.
   * - SALES_MANAGER & ADMIN: dapat melihat semua lead di showroom.
   *
   * @param query Parameter filter pencarian dan paginasi
   * @param currentUser Pengguna aktif yang sedang terotentikasi
   */
  async findAllLeads(query: LeadQueryDto, currentUser: { id: number; role: UserRole }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.LeadWhereInput = {};

    // 1. RBAC Isolation: Staf Sales hanya memiliki hak akses ke portofolio lead miliknya
    if (currentUser.role === UserRole.SALES) {
      where.assignedSalesId = currentUser.id;
    } else if (query.assignedSalesId) {
      where.assignedSalesId = query.assignedSalesId;
    }

    // 2. Filter status pipeline
    if (query.status) {
      where.status = query.status;
    }

    // 3. Filter kanal sumber lead
    if (query.source) {
      where.source = query.source;
    }

    // 4. Pencarian teks nama, telepon, atau email customer
    if (query.search) {
      const s = query.search.trim();
      where.customer = {
        OR: [
          { fullName: { contains: s } },
          { phone: { contains: s } },
          { email: { contains: s } },
        ],
      };
    }

    const [total, leads] = await Promise.all([
      this.prisma.lead.count({ where }),
      this.prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          customer: true,
          assignedSales: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
          _count: {
            select: {
              inquiries: true,
              followUps: true,
              quotations: true,
            },
          },
        },
      }),
    ]);

    return {
      success: true,
      statusCode: 200,
      data: {
        items: leads,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  }

  /**
   * Mengambil detail lengkap satu prospek beserta inquiries, follow-up log, dan penawaran (quotations).
   *
   * @param id ID prospek
   * @param currentUser Pengguna terotentikasi
   */
  async findLeadById(id: number, currentUser: { id: number; role: UserRole }) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        customer: true,
        assignedSales: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
        inquiries: {
          orderBy: { createdAt: 'desc' },
        },
        followUps: {
          orderBy: { scheduledDate: 'desc' },
        },
        quotations: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!lead) {
      throw new NotFoundException(`Data prospek dengan ID #${id} tidak ditemukan.`);
    }

    // Validasi otorisasi kepemilikan lead untuk Staf Sales
    if (currentUser.role === UserRole.SALES && lead.assignedSalesId !== currentUser.id) {
      throw new ForbiddenException('Akses ditolak: Anda tidak memiliki wewenang untuk melihat data prospek ini.');
    }

    return {
      success: true,
      statusCode: 200,
      data: lead,
    };
  }

  /**
   * Menugaskan Staf Sales untuk menangani prospek (Hanya Sales Manager dan Admin).
   *
   * @param id ID prospek
   * @param dto Payload penugasan sales
   * @param managerId ID user yang mengeksekusi penugasan
   */
  async assignLead(id: number, dto: AssignLeadDto, managerId: number) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) {
      throw new NotFoundException(`Data prospek dengan ID #${id} tidak ditemukan.`);
    }

    const salesUser = await this.prisma.user.findUnique({
      where: { id: dto.assignedSalesId },
    });

    if (!salesUser) {
      throw new NotFoundException(`Staf sales dengan ID #${dto.assignedSalesId} tidak ditemukan.`);
    }

    if (salesUser.role !== UserRole.SALES && salesUser.role !== UserRole.SALES_MANAGER && salesUser.role !== UserRole.ADMIN) {
      throw new BadRequestException('User tujuan penugasan harus memiliki peran SALES, SALES_MANAGER, atau ADMIN.');
    }

    const updated = await this.prisma.lead.update({
      where: { id },
      data: { assignedSalesId: dto.assignedSalesId },
      include: {
        customer: true,
        assignedSales: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: managerId,
        action: 'ASSIGN_LEAD',
        module: 'CRM',
        recordId: id,
        payload: JSON.stringify({ assignedSalesId: dto.assignedSalesId }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: `Prospek #${id} berhasil ditugaskan kepada ${salesUser.fullName}.`,
      data: updated,
    };
  }

  /**
   * Memperbarui tahapan siklus sales pipeline (LEAD -> INQUIRY -> CONTACTED -> INTERESTED -> NEGOTIATION -> BOOKING -> SOLD / LOST).
   *
   * @param id ID prospek
   * @param dto Status pipeline baru
   * @param currentUser Staf pengeksekusi
   */
  async updatePipelineStatus(
    id: number,
    dto: UpdatePipelineStatusDto,
    currentUser: { id: number; role: UserRole },
  ) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) {
      throw new NotFoundException(`Data prospek dengan ID #${id} tidak ditemukan.`);
    }

    if (currentUser.role === UserRole.SALES && lead.assignedSalesId !== currentUser.id) {
      throw new ForbiddenException('Akses ditolak: Anda hanya dapat memutasi prospek yang ditugaskan kepada Anda.');
    }

    const updatedNotes = dto.notes
      ? (lead.notes ? `${lead.notes}\n[Update ${new Date().toISOString()}] ${dto.notes}` : dto.notes)
      : lead.notes;

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        status: dto.status,
        notes: updatedNotes,
      },
      include: {
        customer: true,
        assignedSales: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'UPDATE_PIPELINE_STATUS',
        module: 'CRM',
        recordId: id,
        payload: JSON.stringify({ oldStatus: lead.status, newStatus: dto.status, notes: dto.notes }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: `Tahapan pipeline prospek #${id} berhasil diubah menjadi '${dto.status}'.`,
      data: updated,
    };
  }

  /**
   * Menambahkan riwayat atau agenda interaksi tindak lanjut (Follow-Up) untuk prospek.
   *
   * @param leadId ID prospek
   * @param dto Rincian agenda follow-up
   * @param currentUser Staf sales yang melakukan follow-up
   */
  async createFollowUp(
    leadId: number,
    dto: CreateFollowUpDto,
    currentUser: { id: number; role: UserRole },
  ) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) {
      throw new NotFoundException(`Data prospek dengan ID #${leadId} tidak ditemukan.`);
    }

    if (currentUser.role === UserRole.SALES && lead.assignedSalesId !== currentUser.id) {
      throw new ForbiddenException('Akses ditolak: Anda hanya dapat menambahkan follow-up pada prospek Anda.');
    }

    const followUp = await this.prisma.followUp.create({
      data: {
        leadId,
        scheduledDate: new Date(dto.scheduledDate),
        actualDate: dto.actualDate ? new Date(dto.actualDate) : null,
        notes: dto.notes.trim(),
        outcomeStatus: dto.outcomeStatus ? dto.outcomeStatus.trim() : null,
      },
    });

    return {
      success: true,
      statusCode: 201,
      message: 'Catatan interaksi follow-up berhasil disimpan.',
      data: followUp,
    };
  }

  /**
   * Mengagregasi metrik corong penjualan (Pipeline Funnel Summary) per tahapan.
   *
   * @param currentUser Pengguna terotentikasi
   */
  async getPipelineSummary(currentUser: { id: number; role: UserRole }) {
    const where: Prisma.LeadWhereInput = {};

    if (currentUser.role === UserRole.SALES) {
      where.assignedSalesId = currentUser.id;
    }

    const groupedCounts = await this.prisma.lead.groupBy({
      by: ['status'],
      where,
      _count: {
        _all: true,
      },
    });

    // Inisialisasi hitungan default 0 untuk setiap LeadStatus
    const summaryByStatus: Record<LeadStatus, number> = {
      [LeadStatus.LEAD]: 0,
      [LeadStatus.INQUIRY]: 0,
      [LeadStatus.CONTACTED]: 0,
      [LeadStatus.INTERESTED]: 0,
      [LeadStatus.NEGOTIATION]: 0,
      [LeadStatus.BOOKING]: 0,
      [LeadStatus.SOLD]: 0,
      [LeadStatus.LOST]: 0,
    };

    let total = 0;
    for (const group of groupedCounts) {
      summaryByStatus[group.status] = group._count._all;
      total += group._count._all;
    }

    return {
      success: true,
      statusCode: 200,
      data: {
        total,
        byStatus: summaryByStatus,
      },
    };
  }
}
