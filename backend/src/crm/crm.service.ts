import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { QuickWalkInLeadDto } from './dto/quick-walkin-lead.dto';
import { AssignLeadDto } from './dto/assign-lead.dto';
import { UpdatePipelineStatusDto } from './dto/update-pipeline-status.dto';
import { CreateFollowUpDto } from './dto/create-follow-up.dto';
import { LeadQueryDto } from './dto/lead-query.dto';
import { CreateWishlistDto } from './dto/create-wishlist.dto';
import { CreateCustomerDto, UpdateCustomerDto } from './dto/customer-dto';
import {
  LeadStatus,
  LeadSource,
  CustomerClassification,
  UserRole,
  FollowUpMethod,
  Prisma,
} from '@prisma/client';

/**
 * Service pengelola modul CRM (Customer Relationship Management).
 * Mengatur alur prospek online (Admin CRM) dan tamu showroom (Sales Counter/Executive),
 * penomoran kode tiket atomik, rotasi Round-Robin, perlindungan data privasi UU PDP,
 * riwayat kontak tindak lanjut (Follow-Up), profil pelanggan 360°,
 * serta mesin pencocokan otomatis inventaris ke pembeli (Inventory-to-Lead Matching).
 */
@Injectable()
export class CrmService {
  constructor(private prisma: PrismaService) {}

  /**
   * Helper mask phone number untuk UU PDP & perlindungan anti-snatching prospek.
   */
  private maskPhone(phone: string): string {
    if (!phone || phone.length < 8) return phone || '';
    const clean = phone.trim();
    const prefix = clean.slice(0, 4);
    const suffix = clean.slice(-4);
    return `${prefix}-****-${suffix}`;
  }

  /**
   * Generator penomoran kode unik tiket prospek (LEAD-YYYYMM-XXXX).
   */
  private async generateLeadCode(tx: Prisma.TransactionClient): Promise<string> {
    const now = new Date();
    const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const prefix = `LEAD-${yearMonth}-`;
    const count = await tx.lead.count({
      where: { leadCode: { startsWith: prefix } },
    });
    return `${prefix}${String(count + 1).padStart(4, '0')}`;
  }

  /**
   * Menerima formulir inquiry publik dari landing page atau detail katalog kendaraan.
   * Melakukan auto-link atau auto-generate profil Customer dan entitas Lead aktif.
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
        customer = await tx.customer.findFirst({
          where: { phone: dto.phone.trim() },
        });
      }

      if (!customer && dto.email) {
        customer = await tx.customer.findFirst({
          where: { email: dto.email.trim().toLowerCase() },
        });
      }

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

      // 2. Identifikasi apakah pelanggan memiliki Lead aktif yang belum selesai
      let activeLead = await tx.lead.findFirst({
        where: {
          customerId: customer.id,
          status: {
            notIn: [LeadStatus.SOLD, LeadStatus.LOST],
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!activeLead) {
        const leadCode = await this.generateLeadCode(tx);
        activeLead = await tx.lead.create({
          data: {
            leadCode,
            customerId: customer.id,
            interestedVehicleId: dto.vehicleId || null,
            source: dto.source || LeadSource.WEBSITE_CATALOG,
            status: LeadStatus.INQUIRY,
            priorityScore: 2, // Inquiry spesifik dianggap Warm
            budgetRange: dto.budgetRange ? new Prisma.Decimal(dto.budgetRange) : null,
            notes: dto.notes || `Pesan awal: ${dto.inquiryNotes}`,
          },
        });
      }

      // 3. Rekam entitas Inquiry baru di bawah Lead terkait
      const inquiry = await tx.inquiry.create({
        data: {
          leadId: activeLead.id,
          subject: dto.notes || 'Pertanyaan Ketersediaan Stok Unit',
          inquiryNotes: dto.inquiryNotes.trim(),
          source: dto.source || LeadSource.WEBSITE_CATALOG,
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
          leadCode: activeLead.leadCode,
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
   * Pendaftaran kilat tamu showroom (+ Tamu Showroom) oleh Sales Counter / Staf.
   */
  async createQuickWalkInLead(dto: QuickWalkInLeadDto, staffId: number) {
    return await this.prisma.$transaction(async (tx) => {
      let customer = await tx.customer.findFirst({
        where: { phone: dto.phone.trim() },
      });

      if (!customer) {
        customer = await tx.customer.create({
          data: {
            fullName: dto.fullName.trim(),
            phone: dto.phone.trim(),
            email: dto.email ? dto.email.trim().toLowerCase() : null,
            occupation: dto.occupation ? dto.occupation.trim() : null,
            classification: CustomerClassification.INDIVIDUAL_REGULAR,
          },
        });
      } else if (dto.occupation && !customer.occupation) {
        customer = await tx.customer.update({
          where: { id: customer.id },
          data: { occupation: dto.occupation.trim() },
        });
      }

      const leadCode = await this.generateLeadCode(tx);

      // Staf sales yang menyambut tamu walk-in langsung menjadi penanggung jawab sah 100% komisi
      const lead = await tx.lead.create({
        data: {
          leadCode,
          customerId: customer.id,
          assignedSalesId: staffId,
          interestedVehicleId: dto.interestedVehicleId || null,
          source: dto.source || LeadSource.WALK_IN,
          status: LeadStatus.INTERESTED, // Tamu showroom langsung masuk tahapan INTERESTED
          priorityScore: dto.priorityScore || 2,
          budgetRange: dto.budgetRange ? new Prisma.Decimal(dto.budgetRange) : null,
          notes: dto.notes ? `[Tamu Showroom Walk-in] ${dto.notes}` : '[Tamu Showroom Walk-in] Berkunjung langsung ke showroom melihat unit.',
        },
        include: {
          customer: true,
          assignedSales: { select: { id: true, fullName: true, email: true, phone: true } },
          interestedVehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
              photos: { where: { isPrimary: true }, take: 1 },
            },
          },
        },
      });

      // Catat agenda awal follow-up kunjungan showroom
      await tx.followUp.create({
        data: {
          leadId: lead.id,
          salesStaffId: staffId,
          method: FollowUpMethod.SHOWROOM_VISIT,
          scheduledDate: new Date(),
          actualDate: new Date(),
          notes: 'Tamu berkunjung ke lantai pameran showroom untuk melihat unit dan konsultasi harga OTR.',
          outcomeStatus: 'Konsultasi showroom selesai, follow-up berikutnya dijadwalkan.',
          isCompleted: true,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: staffId,
          action: 'CREATE_WALKIN_LEAD',
          module: 'CRM',
          recordId: lead.id,
          payload: JSON.stringify({ leadCode, customerName: customer.fullName, phone: customer.phone }),
        },
      });

      return {
        success: true,
        statusCode: 201,
        message: `Tamu showroom ${customer.fullName} berhasil didaftarkan sebagai prospek aktif #${leadCode}.`,
        data: lead,
      };
    });
  }

  /**
   * Membuat record Lead baru secara manual oleh Staf Sales atau Admin.
   */
  async createLead(dto: CreateLeadDto, creatorId: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer dengan ID #${dto.customerId} tidak ditemukan.`);
    }

    if (dto.assignedSalesId) {
      const salesUser = await this.prisma.user.findUnique({
        where: { id: dto.assignedSalesId },
      });
      if (!salesUser || (salesUser.role !== UserRole.SALES && salesUser.role !== UserRole.SALES_MANAGER && salesUser.role !== UserRole.ADMIN)) {
        throw new BadRequestException('Pengguna yang ditugaskan harus berstatus Staf Sales atau Sales Manager.');
      }
    }

    return await this.prisma.$transaction(async (tx) => {
      const leadCode = await this.generateLeadCode(tx);

      const lead = await tx.lead.create({
        data: {
          leadCode,
          customerId: dto.customerId,
          assignedSalesId: dto.assignedSalesId || null,
          interestedVehicleId: dto.interestedVehicleId || null,
          source: dto.source || LeadSource.WALK_IN,
          status: dto.status || LeadStatus.LEAD,
          priorityScore: dto.priorityScore || 1,
          budgetRange: dto.budgetRange ? new Prisma.Decimal(dto.budgetRange) : null,
          notes: dto.notes,
        },
        include: {
          customer: true,
          assignedSales: {
            select: { id: true, fullName: true, email: true, role: true },
          },
          interestedVehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
              photos: { where: { isPrimary: true }, take: 1 },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          userId: creatorId,
          action: 'CREATE_LEAD',
          module: 'CRM',
          recordId: lead.id,
          payload: JSON.stringify({ leadCode, customerId: dto.customerId, source: dto.source }),
        },
      });

      return {
        success: true,
        statusCode: 201,
        message: `Prospek CRM #${leadCode} berhasil didaftarkan.`,
        data: lead,
      };
    });
  }

  /**
   * Mengambil daftar prospek dengan aturan RBAC dan masking UU PDP.
   */
  async findAllLeads(query: LeadQueryDto, currentUser: { id: number; role: UserRole }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.LeadWhereInput = {};

    // 1. RBAC Isolation: Staf Sales biasa hanya memiliki akses ke portofolio lead miliknya
    if (currentUser.role === UserRole.SALES) {
      where.assignedSalesId = currentUser.id;
    } else if (query.assignedSalesId) {
      where.assignedSalesId = query.assignedSalesId;
    }

    // 2. Filter status pipeline
    if (query.status) {
      where.status = query.status;
    }

    // 3. Filter kanal sumber lead atau kategori makro (ONLINE vs OFFLINE)
    if (query.source) {
      where.source = query.source;
    } else if (query.channelCategory === 'ONLINE') {
      where.source = {
        in: [
          LeadSource.WEBSITE_CATALOG,
          LeadSource.AI_ASSISTANT,
          LeadSource.WHATSAPP_INQUIRY,
          LeadSource.SOCIAL_MEDIA,
        ],
      };
    } else if (query.channelCategory === 'OFFLINE') {
      where.source = {
        in: [
          LeadSource.WALK_IN,
          LeadSource.PHONE_INQUIRY,
          LeadSource.EXHIBITION_EVENT,
          LeadSource.CORPORATE_OUTBOUND,
          LeadSource.REFERRAL,
        ],
      };
    }

    // 4. Pencarian teks nama, telepon, email, atau leadCode
    if (query.search) {
      const s = query.search.trim();
      where.OR = [
        { leadCode: { contains: s } },
        { customer: { fullName: { contains: s } } },
        { customer: { phone: { contains: s } } },
        { customer: { email: { contains: s } } },
      ];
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
          interestedVehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
              photos: { where: { isPrimary: true }, take: 1 },
            },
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

    // Format respon dengan UU PDP Masking jika pengguna bukan owner lead atau manajemen
    const sanitizedItems = leads.map((item) => {
      const isOwnerOrManager =
        currentUser.role === UserRole.ADMIN ||
        currentUser.role === UserRole.SALES_MANAGER ||
        currentUser.role === UserRole.MANAGEMENT ||
        item.assignedSalesId === currentUser.id;

      return {
        ...item,
        customer: {
          ...item.customer,
          phone: isOwnerOrManager ? item.customer.phone : this.maskPhone(item.customer.phone),
          isMasked: !isOwnerOrManager,
        },
      };
    });

    return {
      success: true,
      statusCode: 200,
      data: {
        items: sanitizedItems,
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
   * Mengambil detail lengkap satu prospek beserta inquiries, follow-ups, dan unit mobil inventaris.
   */
  async findLeadById(id: number, currentUser: { id: number; role: UserRole }) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        customer: {
          include: {
            wishlists: {
              include: {
                desiredBrand: true,
                desiredModel: true,
              },
            },
          },
        },
        assignedSales: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
        interestedVehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
            photos: true,
          },
        },
        inquiries: {
          orderBy: { createdAt: 'desc' },
        },
        followUps: {
          orderBy: { scheduledDate: 'desc' },
          include: {
            salesStaff: { select: { id: true, fullName: true } },
          },
        },
        quotations: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!lead) {
      throw new NotFoundException(`Data prospek dengan ID #${id} tidak ditemukan.`);
    }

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
   * Mengungkap nomor telepon asli dan mencatat audit log sesuai amanat UU PDP.
   */
  async revealLeadContact(id: number, currentUser: { id: number; role: UserRole }, ipAddress?: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: { customer: true },
    });

    if (!lead) {
      throw new NotFoundException(`Prospek #${id} tidak ditemukan.`);
    }

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'VIEW_CUSTOMER_PHONE',
        module: 'CRM_PDP',
        recordId: id,
        ipAddress: ipAddress || null,
        payload: JSON.stringify({ customerId: lead.customerId, customerName: lead.customer.fullName }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: 'Nomor kontak konsumen berhasil dibuka untuk keperluan follow-up resmi.',
      data: {
        phone: lead.customer.phone,
        fullName: lead.customer.fullName,
      },
    };
  }

  /**
   * Menugaskan Staf Sales secara manual (Sales Manager, Admin, Management).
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
          select: { id: true, fullName: true, email: true, phone: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: managerId,
        action: 'ASSIGN_LEAD',
        module: 'CRM',
        recordId: id,
        payload: JSON.stringify({ assignedSalesId: dto.assignedSalesId, salesName: salesUser.fullName }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: `Prospek #${lead.leadCode || id} berhasil ditugaskan kepada ${salesUser.fullName}.`,
      data: updated,
    };
  }

  /**
   * Disposisi prospek online ke Staf Sales menggunakan rotasi Round-Robin berimbang (Least Active Leads).
   */
  async roundRobinAssignLead(leadId: number, executorId: number) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) {
      throw new NotFoundException(`Data prospek dengan ID #${leadId} tidak ditemukan.`);
    }

    // Ambil seluruh staf sales aktif
    const salesList = await this.prisma.user.findMany({
      where: {
        role: { in: [UserRole.SALES, UserRole.SALES_MANAGER] },
        isActive: true,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        _count: {
          select: {
            assignedLeads: {
              where: {
                status: { notIn: [LeadStatus.SOLD, LeadStatus.LOST] },
              },
            },
          },
        },
      },
    });

    if (salesList.length === 0) {
      throw new BadRequestException('Tidak ada staf sales aktif yang dapat menerima penugasan Round-Robin.');
    }

    // Urutkan berdasarkan beban lead aktif paling sedikit
    salesList.sort((a, b) => a._count.assignedLeads - b._count.assignedLeads);
    const chosenSales = salesList[0];

    const updated = await this.prisma.lead.update({
      where: { id: leadId },
      data: { assignedSalesId: chosenSales.id },
      include: {
        customer: true,
        assignedSales: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: executorId,
        action: 'ROUND_ROBIN_ASSIGN',
        module: 'CRM',
        recordId: leadId,
        payload: JSON.stringify({ assignedSalesId: chosenSales.id, salesName: chosenSales.fullName }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: `Prospek #${lead.leadCode || leadId} berhasil didelegasikan kepada ${chosenSales.fullName} (Beban aktif: ${chosenSales._count.assignedLeads} prospek).`,
      data: updated,
    };
  }

  /**
   * Memperbarui tahapan siklus sales pipeline (LEAD -> INQUIRY -> CONTACTED -> INTERESTED -> NEGOTIATION -> BOOKING -> SOLD / LOST).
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

    // Validasi alasan pembatalan jika dipindahkan ke LOST
    if (dto.status === LeadStatus.LOST && !dto.lostReason) {
      throw new BadRequestException('Alasan pembatalan (lostReason) wajib disertakan saat memindahkan prospek ke kolom LOST.');
    }

    const updatedNotes = dto.notes
      ? (lead.notes ? `${lead.notes}\n[Update ${new Date().toISOString()}] ${dto.notes}` : dto.notes)
      : lead.notes;

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        status: dto.status,
        notes: updatedNotes,
        lostReason: dto.status === LeadStatus.LOST ? dto.lostReason : null,
        lostReasonDetails: dto.status === LeadStatus.LOST ? dto.lostReasonDetails : null,
        lostAt: dto.status === LeadStatus.LOST ? new Date() : null,
      },
      include: {
        customer: true,
        assignedSales: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'UPDATE_PIPELINE_STATUS',
        module: 'CRM',
        recordId: id,
        payload: JSON.stringify({
          oldStatus: lead.status,
          newStatus: dto.status,
          lostReason: dto.lostReason,
        }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: `Tahapan pipeline prospek #${lead.leadCode || id} berhasil diubah menjadi '${dto.status}'.`,
      data: updated,
    };
  }

  /**
   * Menambahkan riwayat atau agenda interaksi tindak lanjut (Follow-Up).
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
        salesStaffId: currentUser.id,
        method: dto.method || FollowUpMethod.WHATSAPP_CHAT,
        scheduledDate: new Date(dto.scheduledDate),
        actualDate: dto.actualDate ? new Date(dto.actualDate) : null,
        notes: dto.notes.trim(),
        outcomeStatus: dto.outcomeStatus ? dto.outcomeStatus.trim() : null,
        isCompleted: dto.isCompleted || false,
      },
      include: {
        salesStaff: { select: { id: true, fullName: true, email: true } },
      },
    });

    // Otomatis transisikan status LEAD -> CONTACTED jika masih berada di status awal
    if (lead.status === LeadStatus.LEAD || lead.status === LeadStatus.INQUIRY) {
      await this.prisma.lead.update({
        where: { id: leadId },
        data: { status: LeadStatus.CONTACTED },
      });
    }

    return {
      success: true,
      statusCode: 201,
      message: 'Catatan interaksi follow-up berhasil disimpan.',
      data: followUp,
    };
  }

  /**
   * Menyelesaikan status agenda follow-up.
   */
  async completeFollowUp(id: number, outcomeNotes: string, currentUser: { id: number; role: UserRole }) {
    const followUp = await this.prisma.followUp.findUnique({
      where: { id },
      include: { lead: true },
    });

    if (!followUp) {
      throw new NotFoundException(`Catatan follow-up #${id} tidak ditemukan.`);
    }

    if (currentUser.role === UserRole.SALES && followUp.lead.assignedSalesId !== currentUser.id) {
      throw new ForbiddenException('Akses ditolak.');
    }

    const updated = await this.prisma.followUp.update({
      where: { id },
      data: {
        isCompleted: true,
        actualDate: new Date(),
        outcomeStatus: outcomeNotes.trim(),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: 'Agenda follow-up berhasil ditandai selesai.',
      data: updated,
    };
  }

  /**
   * Mengambil seluruh agenda follow-up (Jadwal Kontak).
   */
  async findAllActivities(query: { scheduledDate?: string; isCompleted?: boolean }, currentUser: { id: number; role: UserRole }) {
    const where: Prisma.FollowUpWhereInput = {};

    if (currentUser.role === UserRole.SALES) {
      where.salesStaffId = currentUser.id;
    }

    if (query.isCompleted !== undefined) {
      where.isCompleted = query.isCompleted;
    }

    if (query.scheduledDate) {
      const targetDate = new Date(query.scheduledDate);
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
      where.scheduledDate = { gte: startOfDay, lte: endOfDay };
    }

    const activities = await this.prisma.followUp.findMany({
      where,
      orderBy: { scheduledDate: 'asc' },
      include: {
        lead: {
          include: {
            customer: true,
            interestedVehicle: {
              include: {
                variant: { include: { model: { include: { brand: true } } } },
              },
            },
          },
        },
        salesStaff: { select: { id: true, fullName: true, email: true } },
      },
    });

    return {
      success: true,
      statusCode: 200,
      data: activities,
    };
  }

  /**
   * Mengagregasi ringkasan corong pipeline (Funnel Summary).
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
      _sum: {
        budgetRange: true,
      },
    });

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

    const summaryByStatusValues: Record<LeadStatus, number> = {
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
      summaryByStatusValues[group.status] = group._sum.budgetRange ? Number(group._sum.budgetRange) : 0;
      total += group._count._all;
    }

    return {
      success: true,
      statusCode: 200,
      data: {
        total,
        byStatus: summaryByStatus,
        byStatusValues: summaryByStatusValues,
      },
    };
  }

  /**
   * Mengambil daftar pesan masuk (Inquiries) untuk Admin Digital / CRM.
   */
  async findAllInquiries(isAnswered?: boolean) {
    const where: Prisma.InquiryWhereInput = {};
    if (isAnswered !== undefined) {
      where.isAnswered = isAnswered;
    }

    const inquiries = await this.prisma.inquiry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        lead: {
          include: {
            customer: true,
            assignedSales: { select: { id: true, fullName: true } },
            interestedVehicle: {
              include: {
                variant: { include: { model: { include: { brand: true } } } },
                photos: { where: { isPrimary: true }, take: 1 },
              },
            },
          },
        },
        answeredBy: { select: { id: true, fullName: true } },
      },
    });

    return {
      success: true,
      statusCode: 200,
      data: inquiries,
    };
  }

  /**
   * Menandai pesan inquiry telah dijawab oleh Admin CRM.
   */
  async markInquiryAnswered(id: number, userId: number) {
    const inquiry = await this.prisma.inquiry.findUnique({ where: { id } });
    if (!inquiry) throw new NotFoundException('Inquiry tidak ditemukan.');

    const updated = await this.prisma.inquiry.update({
      where: { id },
      data: {
        isAnswered: true,
        answeredAt: new Date(),
        answeredById: userId,
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: 'Pesan inquiry berhasil ditandai telah dijawab.',
      data: updated,
    };
  }

  /**
   * Manajemen Data Master Pelanggan (Customer 360° Profile).
   */
  async findAllCustomers(query: { search?: string; classification?: CustomerClassification; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.CustomerWhereInput = {};
    if (query.classification) where.classification = query.classification;
    if (query.search) {
      const s = query.search.trim();
      where.OR = [
        { fullName: { contains: s } },
        { phone: { contains: s } },
        { email: { contains: s } },
        { identityNumber: { contains: s } },
      ];
    }

    const [total, customers] = await Promise.all([
      this.prisma.customer.count({ where }),
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          _count: {
            select: {
              leads: true,
              bookings: true,
              salesOrders: true,
              testDrives: true,
              wishlists: true,
            },
          },
        },
      }),
    ]);

    return {
      success: true,
      statusCode: 200,
      data: {
        items: customers,
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      },
    };
  }

  /**
   * Mengambil detail profil 360° pelanggan lengkap dengan riwayat pembelian & wishlist.
   */
  async findCustomerById(id: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        leads: {
          orderBy: { createdAt: 'desc' },
          include: {
            interestedVehicle: {
              include: {
                variant: { include: { model: { include: { brand: true } } } },
              },
            },
            assignedSales: { select: { id: true, fullName: true, phone: true } },
          },
        },
        wishlists: {
          orderBy: { createdAt: 'desc' },
          include: {
            desiredBrand: true,
            desiredModel: true,
            matchedVehicle: {
              include: {
                variant: { include: { model: { include: { brand: true } } } },
              },
            },
          },
        },
        testDrives: {
          orderBy: { scheduledDate: 'desc' },
          include: {
            vehicle: {
              include: { variant: { include: { model: { include: { brand: true } } } } },
            },
          },
        },
        bookings: {
          orderBy: { createdAt: 'desc' },
          include: {
            vehicle: {
              include: { variant: { include: { model: { include: { brand: true } } } } },
            },
          },
        },
        salesOrders: {
          orderBy: { createdAt: 'desc' },
          include: {
            vehicle: {
              include: { variant: { include: { model: { include: { brand: true } } } } },
            },
          },
        },
      },
    });

    if (!customer) throw new NotFoundException(`Customer #${id} tidak ditemukan.`);

    return {
      success: true,
      statusCode: 200,
      data: customer,
    };
  }

  /**
   * Membuat pelanggan baru.
   */
  async createCustomer(dto: CreateCustomerDto, creatorId: number) {
    const existing = await this.prisma.customer.findFirst({
      where: { phone: dto.phone.trim() },
    });
    if (existing) {
      throw new BadRequestException(`Nomor telepon ${dto.phone} sudah terdaftar atas nama ${existing.fullName}.`);
    }

    const customer = await this.prisma.customer.create({
      data: {
        fullName: dto.fullName.trim(),
        phone: dto.phone.trim(),
        email: dto.email ? dto.email.trim().toLowerCase() : null,
        identityNumber: dto.identityNumber ? dto.identityNumber.trim() : null,
        address: dto.address ? dto.address.trim() : null,
        city: dto.city ? dto.city.trim() : null,
        occupation: dto.occupation ? dto.occupation.trim() : null,
        classification: dto.classification || CustomerClassification.INDIVIDUAL_REGULAR,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: creatorId,
        action: 'CREATE_CUSTOMER',
        module: 'CRM',
        recordId: customer.id,
        payload: JSON.stringify({ fullName: customer.fullName, phone: customer.phone }),
      },
    });

    return {
      success: true,
      statusCode: 201,
      message: 'Data profil pelanggan berhasil dibuat.',
      data: customer,
    };
  }

  /**
   * Memperbarui profil pelanggan.
   */
  async updateCustomer(id: number, dto: UpdateCustomerDto, updaterId: number) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException(`Customer #${id} tidak ditemukan.`);

    const updated = await this.prisma.customer.update({
      where: { id },
      data: {
        fullName: dto.fullName?.trim(),
        phone: dto.phone?.trim(),
        email: dto.email?.trim().toLowerCase(),
        identityNumber: dto.identityNumber?.trim(),
        address: dto.address?.trim(),
        city: dto.city?.trim(),
        occupation: dto.occupation?.trim(),
        classification: dto.classification,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: updaterId,
        action: 'UPDATE_CUSTOMER',
        module: 'CRM',
        recordId: id,
        payload: JSON.stringify(dto),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: 'Profil pelanggan berhasil diperbarui.',
      data: updated,
    };
  }

  /**
   * Pendaftaran preferensi mobil idaman konsumen (Wishlist).
   */
  async createWishlist(dto: CreateWishlistDto, staffId: number) {
    const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException('Customer tidak ditemukan.');

    const wishlist = await this.prisma.customerWishlist.create({
      data: {
        customerId: dto.customerId,
        desiredBrandId: dto.desiredBrandId || null,
        desiredModelId: dto.desiredModelId || null,
        desiredYearMin: dto.desiredYearMin || null,
        desiredYearMax: dto.desiredYearMax || null,
        desiredColor: dto.desiredColor ? dto.desiredColor.trim() : null,
        desiredTransmission: dto.desiredTransmission || null,
        maxBudget: dto.maxBudget ? new Prisma.Decimal(dto.maxBudget) : null,
        notes: dto.notes ? dto.notes.trim() : null,
      },
      include: {
        customer: true,
        desiredBrand: true,
        desiredModel: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: staffId,
        action: 'CREATE_WISHLIST',
        module: 'CRM_WISHLIST',
        recordId: wishlist.id,
        payload: JSON.stringify(dto),
      },
    });

    return {
      success: true,
      statusCode: 201,
      message: 'Kriteria mobil impian konsumen berhasil didaftarkan ke sistem Wishlist.',
      data: wishlist,
    };
  }

  /**
   * Mesin Pencocokan Otomatis Stok ke Pembeli (Inventory-to-Lead Matching Engine).
   */
  async findWishlistMatches(wishlistId?: number) {
    const whereWishlist: Prisma.CustomerWishlistWhereInput = { isMatched: false };
    if (wishlistId) whereWishlist.id = wishlistId;

    const activeWishlists = await this.prisma.customerWishlist.findMany({
      where: whereWishlist,
      include: {
        customer: true,
        desiredBrand: true,
        desiredModel: true,
      },
    });

    const availableVehicles = await this.prisma.vehicle.findMany({
      where: { status: 'AVAILABLE' },
      include: {
        variant: {
          include: {
            model: {
              include: { brand: true },
            },
          },
        },
        photos: { where: { isPrimary: true }, take: 1 },
      },
    });

    const matches: Array<{
      wishlist: any;
      matchedVehicles: any[];
    }> = [];

    for (const w of activeWishlists) {
      const matched = availableVehicles.filter((v) => {
        if (w.desiredBrandId && v.variant.model.brandId !== w.desiredBrandId) return false;
        if (w.desiredModelId && v.variant.modelId !== w.desiredModelId) return false;
        if (w.desiredYearMin && v.manufactureYear < w.desiredYearMin) return false;
        if (w.desiredYearMax && v.manufactureYear > w.desiredYearMax) return false;
        if (w.desiredTransmission && v.variant.transmission !== w.desiredTransmission) return false;
        if (w.maxBudget && Number(v.price) > Number(w.maxBudget)) return false;
        if (w.desiredColor && !v.color.toLowerCase().includes(w.desiredColor.toLowerCase())) return false;
        return true;
      });

      if (matched.length > 0) {
        matches.push({
          wishlist: w,
          matchedVehicles: matched,
        });
      }
    }

    return {
      success: true,
      statusCode: 200,
      data: {
        totalMatches: matches.length,
        items: matches,
      },
    };
  }
}
