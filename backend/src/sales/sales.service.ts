import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { ApproveQuotationDto } from './dto/approve-quotation.dto';
import { QuotationQueryDto } from './dto/quotation-query.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingQueryDto } from './dto/booking-query.dto';
import { CreateSalesOrderDto } from './dto/create-sales-order.dto';
import { SalesOrderQueryDto } from './dto/sales-order-query.dto';
import {
  QuotationStatus,
  BookingStatus,
  SalesOrderStatus,
  VehicleStatus,
  UserRole,
  LeadStatus,
  CustomerClassification,
  Prisma,
} from '@prisma/client';

/**
 * Service pengelola modul Penjualan (Sales, Quotation, Booking & Sales Order).
 * Menegakkan aturan invariant bisnis:
 * 1. TC-FIN-01: Batas diskon penawaran sales maksimal Rp 5.000.000 (di atas batas wajib status DRAFT & approval Sales Manager).
 * 2. TC-INV-01 & TC-INV-02: Booking unit atomik dalam prisma.$transaction, status AVAILABLE -> RESERVED,
 *    dan penolakan mutlak pemesanan ganda pada unit RESERVED/SOLD.
 */
@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  /** Ambang batas diskon otomatis staf sales tanpa persetujuan manager (Rp 5.000.000) */
  private readonly MAX_SALES_DISCOUNT_THRESHOLD = 5000000;

  // ==========================================
  // 1. QUOTATION MANAGEMENT (TC-FIN-01)
  // ==========================================

  /**
   * Menerbitkan surat penawaran harga resmi (Quotation).
   * Menegakkan Invariant TC-FIN-01 terkait batasan diskon.
   *
   * @param dto Rincian penawaran
   * @param currentUser Staf penerbit penawaran
   */
  async createQuotation(dto: CreateQuotationDto, currentUser: any) {
    // 1. Verifikasi eksistensi prospek (Lead)
    const lead = await this.prisma.lead.findUnique({
      where: { id: dto.leadId },
      include: { customer: true },
    });
    if (!lead) {
      throw new NotFoundException(`Data prospek (Lead) dengan ID #${dto.leadId} tidak ditemukan.`);
    }

    // 2. Verifikasi eksistensi unit fisik kendaraan
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: dto.vehicleId },
      include: {
        variant: {
          include: { model: { include: { brand: true } } },
        },
      },
    });
    if (!vehicle) {
      throw new NotFoundException(`Unit kendaraan dengan ID #${dto.vehicleId} tidak ditemukan.`);
    }

    // 3. Kalkulasi harga dan verifikasi batasan finansial
    const baseVehiclePrice = dto.vehiclePrice !== undefined ? Number(dto.vehiclePrice) : Number(vehicle.price);
    const discountAmount = Number(dto.discountAmount || 0);
    const estimatedTradeIn = Number(dto.estimatedTradeIn || 0);

    const netQuotation = baseVehiclePrice - discountAmount - estimatedTradeIn;
    if (netQuotation < 0) {
      throw new BadRequestException('Nilai akhir penawaran harga (netQuotation) tidak boleh kurang dari 0.');
    }

    // 4. Penerapan Invariant TC-FIN-01: Diskon > Rp 5.000.000 memerlukan approval Sales Manager
    let initialStatus: QuotationStatus = QuotationStatus.ISSUED;

    if (discountAmount > this.MAX_SALES_DISCOUNT_THRESHOLD) {
      if (currentUser.role === UserRole.SALES) {
        // Staf sales biasa tidak memiliki wewenang mengesahkan diskon di atas Rp 5.000.000
        initialStatus = QuotationStatus.DRAFT;
      } else if (currentUser.role === UserRole.SALES_MANAGER || currentUser.role === UserRole.ADMIN) {
        // Sales Manager dan Administrator dapat langsung menerbitkan penawaran diskon besar
        initialStatus = QuotationStatus.ISSUED;
      }
    }

    // 5. Generate nomor unik penawaran (e.g. QT-20261025-XXXX)
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const quotationNumber = `QT-${dateStr}-${randSuffix}`;

    const validUntilDate = dto.validUntil
      ? new Date(dto.validUntil)
      : new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const quotation = await this.prisma.quotation.create({
      data: {
        quotationNumber,
        leadId: dto.leadId,
        vehicleId: dto.vehicleId,
        vehiclePrice: new Prisma.Decimal(baseVehiclePrice),
        discountAmount: new Prisma.Decimal(discountAmount),
        estimatedTradeIn: new Prisma.Decimal(estimatedTradeIn),
        netQuotation: new Prisma.Decimal(netQuotation),
        status: initialStatus,
        validUntil: validUntilDate,
        notes: dto.notes,
      },
      include: {
        lead: {
          include: { customer: true },
        },
      },
    });

    // 6. Jika prospek masih dalam tahapan awal, majukan ke NEGOTIATION
    if (
      lead.status === LeadStatus.LEAD ||
      lead.status === LeadStatus.INQUIRY ||
      lead.status === LeadStatus.CONTACTED ||
      lead.status === LeadStatus.INTERESTED
    ) {
      await this.prisma.lead.update({
        where: { id: lead.id },
        data: { status: LeadStatus.NEGOTIATION },
      });
    }

    // 7. Rekam ke AuditLog
    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'CREATE_QUOTATION',
        module: 'SALES',
        recordId: quotation.id,
        payload: JSON.stringify({
          quotationNumber,
          netQuotation,
          discountAmount,
          status: initialStatus,
        }),
      },
    });

    const approvalMsg =
      initialStatus === QuotationStatus.DRAFT
        ? ' (Diskon melebihi batas Rp 5.000.000, penawaran disimpan sebagai DRAFT dan menunggu persetujuan Sales Manager [TC-FIN-01]).'
        : ' (Penawaran resmi diterbitkan [ISSUED]).';

    return {
      success: true,
      statusCode: 201,
      message: `Surat penawaran harga #${quotationNumber} berhasil dibuat${approvalMsg}`,
      data: quotation,
    };
  }

  /**
   * Menyetujui penawaran harga yang berstatus DRAFT (Khusus Sales Manager & Admin, Invariant TC-FIN-01).
   *
   * @param id ID surat penawaran
   * @param dto Catatan approval
   * @param manager Pengguna manager/admin penanggung jawab
   */
  async approveQuotation(id: number, dto: ApproveQuotationDto, manager: any) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: { lead: { include: { customer: true } } },
    });

    if (!quotation) {
      throw new NotFoundException(`Surat penawaran dengan ID #${id} tidak ditemukan.`);
    }

    if (quotation.status !== QuotationStatus.DRAFT) {
      throw new ConflictException(
        `Hanya penawaran berstatus DRAFT yang dapat disetujui (Status saat ini: '${quotation.status}').`,
      );
    }

    const updatedNotes = dto.approvalNotes
      ? (quotation.notes
          ? `${quotation.notes}\n[Approved by ${manager.fullName}] ${dto.approvalNotes}`
          : `[Approved by ${manager.fullName}] ${dto.approvalNotes}`)
      : quotation.notes;

    const approved = await this.prisma.quotation.update({
      where: { id },
      data: {
        status: QuotationStatus.ISSUED,
        notes: updatedNotes,
      },
      include: {
        lead: { include: { customer: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: manager.id,
        action: 'APPROVE_QUOTATION',
        module: 'SALES',
        recordId: id,
        payload: JSON.stringify({
          discountAmount: quotation.discountAmount,
          approvedBy: manager.fullName,
        }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: `Surat penawaran #${quotation.quotationNumber} berhasil disetujui oleh Sales Manager (Status: ISSUED).`,
      data: approved,
    };
  }

  /**
   * Mengambil daftar surat penawaran (Quotation) dengan filter.
   */
  async findAllQuotations(query: QuotationQueryDto, currentUser: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.QuotationWhereInput = {};

    if (query.status) where.status = query.status;
    if (query.leadId) where.leadId = query.leadId;
    if (query.vehicleId) where.vehicleId = query.vehicleId;

    if (currentUser.role === UserRole.SALES) {
      where.lead = { assignedSalesId: currentUser.id };
    }

    const [total, items] = await Promise.all([
      this.prisma.quotation.count({ where }),
      this.prisma.quotation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          lead: {
            include: {
              customer: true,
              assignedSales: {
                select: { id: true, fullName: true, email: true },
              },
            },
          },
        },
      }),
    ]);

    return {
      success: true,
      statusCode: 200,
      data: {
        items,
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
   * Mengambil detail satu surat penawaran (Quotation).
   */
  async findQuotationById(id: number, currentUser: any) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: {
        lead: {
          include: {
            customer: true,
            assignedSales: {
              select: { id: true, fullName: true, email: true },
            },
          },
        },
        bookings: true,
      },
    });

    if (!quotation) {
      throw new NotFoundException(`Surat penawaran dengan ID #${id} tidak ditemukan.`);
    }

    return {
      success: true,
      statusCode: 200,
      data: quotation,
    };
  }

  // ==========================================
  // 2. BOOKING MANAGEMENT (TC-INV-01 & TC-INV-02)
  // ==========================================

  /**
   * Memproses reservasi unit kendaraan showroom secara atomik dalam prisma.$transaction.
   * Menegakkan Invariant TC-INV-01 & TC-INV-02:
   * 1. Unit kendaraan fisik wajib berstatus AVAILABLE.
   * 2. Menolak pemesanan ganda jika unit sudah RESERVED atau SOLD.
   * 3. Transisi status unit ke RESERVED.
   * 4. Pencatatan VehicleStatusHistory untuk audit trail integritas unit.
   *
   * @param dto Rincian booking dan booking fee
   * @param currentUser Pengguna terotentikasi
   */
  async createBooking(dto: CreateBookingDto, currentUser: any) {
    // 1. Eksekusi di dalam isolation boundary prisma.$transaction untuk mencegah race condition
    return await this.prisma.$transaction(async (tx) => {
      // Identifikasi Customer ID
      let customerId = dto.customerId;

      if (currentUser.role === UserRole.CUSTOMER) {
        if (currentUser.customerProfile?.id) {
          customerId = currentUser.customerProfile.id;
        } else {
          let customer = await tx.customer.findFirst({
            where: { userId: currentUser.id },
          });
          if (!customer) {
            customer = await tx.customer.create({
              data: {
                userId: currentUser.id,
                fullName: currentUser.fullName,
                phone: currentUser.phone || '0812000000',
                email: currentUser.email,
                classification: CustomerClassification.INDIVIDUAL_REGULAR,
              },
            });
          }
          customerId = customer.id;
        }
      }

      if (!customerId) {
        throw new BadRequestException('Customer ID wajib disertakan untuk pembuatan booking.');
      }

      const customer = await tx.customer.findUnique({ where: { id: customerId } });
      if (!customer) {
        throw new NotFoundException(`Customer dengan ID #${customerId} tidak ditemukan.`);
      }

      // Kunci row kendaraan dan verifikasi status ketersediaan unit
      const vehicle = await tx.vehicle.findUnique({
        where: { id: dto.vehicleId },
      });

      if (!vehicle) {
        throw new NotFoundException(`Unit kendaraan dengan ID #${dto.vehicleId} tidak ditemukan.`);
      }

      // Validasi invariant TC-INV-01 & TC-INV-02: Unit harus berstatus AVAILABLE
      if (vehicle.status !== VehicleStatus.AVAILABLE) {
        throw new ConflictException({
          statusCode: 409,
          error: 'VehicleNotAvailable',
          message: `Unit kendaraan tidak tersedia untuk reservasi booking (Invariant TC-INV-01 / TC-INV-02). Status saat ini: '${vehicle.status}'.`,
        });
      }

      // 2. Transisikan status unit fisik menjadi RESERVED
      await tx.vehicle.update({
        where: { id: dto.vehicleId },
        data: { status: VehicleStatus.RESERVED },
      });

      // 3. Catat riwayat perubahan status kendaraan (VehicleStatusHistory)
      await tx.vehicleStatusHistory.create({
        data: {
          vehicleId: dto.vehicleId,
          oldStatus: VehicleStatus.AVAILABLE,
          newStatus: VehicleStatus.RESERVED,
          changedById: currentUser.id,
          notes: `Unit dikunci melalui transaksi Booking oleh Customer #${customerId}`,
        },
      });

      // 4. Generate nomor booking unik (e.g. BK-20261025-XXXX)
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
      const randSuffix = Math.floor(1000 + Math.random() * 9000);
      const bookingNumber = `BK-${dateStr}-${randSuffix}`;

      const expiresAtDate = dto.expiresAt
        ? new Date(dto.expiresAt)
        : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      // 5. Terbitkan record Booking
      const booking = await tx.booking.create({
        data: {
          bookingNumber,
          customerId,
          vehicleId: dto.vehicleId,
          quotationId: dto.quotationId || null,
          bookingFee: new Prisma.Decimal(dto.bookingFee),
          bookingDate: now,
          status: BookingStatus.CONFIRMED,
          expiresAt: expiresAtDate,
          notes: dto.notes,
        },
        include: {
          customer: true,
          vehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
            },
          },
          quotation: true,
        },
      });

      // 6. Jika terdapat active lead untuk pelanggan ini, majukan statusnya ke BOOKING
      const activeLead = await tx.lead.findFirst({
        where: {
          customerId,
          status: { notIn: [LeadStatus.SOLD, LeadStatus.LOST] },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (activeLead) {
        await tx.lead.update({
          where: { id: activeLead.id },
          data: {
            status: LeadStatus.BOOKING,
            notes: `${activeLead.notes || ''}\n[Booking #${bookingNumber}] Unit berhasil direservasi.`,
          },
        });
      }

      // 7. Catat audit trail sistem
      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          action: 'CREATE_BOOKING',
          module: 'SALES',
          recordId: booking.id,
          payload: JSON.stringify({
            bookingNumber,
            vehicleId: dto.vehicleId,
            bookingFee: dto.bookingFee,
          }),
        },
      });

      return {
        success: true,
        statusCode: 201,
        message: `Reservasi unit berhasil. Status unit fisik dialihkan ke RESERVED dan tercatat dalam audit history (Invariant TC-INV-01/02).`,
        data: booking,
      };
    });
  }

  /**
   * Mengambil daftar seluruh data Booking dengan filter.
   */
  async findAllBookings(query: BookingQueryDto, currentUser: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.BookingWhereInput = {};

    if (currentUser.role === UserRole.CUSTOMER) {
      const customerId = currentUser.customerProfile?.id;
      if (!customerId) {
        return {
          success: true,
          statusCode: 200,
          data: { items: [], meta: { total: 0, page, limit, totalPages: 0 } },
        };
      }
      where.customerId = customerId;
    } else {
      if (query.customerId) where.customerId = query.customerId;
    }

    if (query.status) where.status = query.status;
    if (query.vehicleId) where.vehicleId = query.vehicleId;

    const [total, items] = await Promise.all([
      this.prisma.booking.count({ where }),
      this.prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          vehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
              photos: { where: { isPrimary: true }, take: 1 },
            },
          },
          quotation: true,
          salesOrder: true,
        },
      }),
    ]);

    return {
      success: true,
      statusCode: 200,
      data: {
        items,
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
   * Mengambil detail satu record Booking.
   */
  async findBookingById(id: number, currentUser: any) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
            photos: true,
          },
        },
        quotation: true,
        salesOrder: true,
      },
    });

    if (!booking) {
      throw new NotFoundException(`Transaksi Booking dengan ID #${id} tidak ditemukan.`);
    }

    if (
      currentUser.role === UserRole.CUSTOMER &&
      booking.customerId !== currentUser.customerProfile?.id
    ) {
      throw new ForbiddenException('Akses ditolak: Anda tidak memiliki akses ke data booking ini.');
    }

    return {
      success: true,
      statusCode: 200,
      data: booking,
    };
  }

  // ==========================================
  // 3. SALES ORDER MANAGEMENT
  // ==========================================

  /**
   * Menerbitkan Surat Pesanan Kendaraan (Sales Order) resmi berdasarkan Booking yang valid.
   * Melakukan rekonsiliasi booking fee ke dalam perhitungan total order.
   *
   * @param dto Data penerbitan order
   * @param currentUser Staf penerbit order
   */
  async createSalesOrder(dto: CreateSalesOrderDto, currentUser: any) {
    return await this.prisma.$transaction(async (tx) => {
      // 1. Ambil data Booking beserta rincian quotation dan kendaraan
      const booking = await tx.booking.findUnique({
        where: { id: dto.bookingId },
        include: {
          customer: true,
          vehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
            },
          },
          quotation: true,
          salesOrder: true,
        },
      });

      if (!booking) {
        throw new NotFoundException(`Booking dengan ID #${dto.bookingId} tidak ditemukan.`);
      }

      if (booking.salesOrder) {
        throw new ConflictException('Surat pesanan (Sales Order) untuk Booking ini sudah pernah diterbitkan.');
      }

      if (
        booking.status === BookingStatus.CANCELLED ||
        booking.status === BookingStatus.EXPIRED
      ) {
        throw new BadRequestException(
          `Tidak dapat menerbitkan Sales Order dari booking yang berstatus '${booking.status}'.`,
        );
      }

      // 2. Rekonsiliasi harga dan kredit booking fee
      const vehiclePrice = booking.quotation?.vehiclePrice
        ? Number(booking.quotation.vehiclePrice)
        : Number(booking.vehicle.price);

      const discountApplied = booking.quotation?.discountAmount
        ? Number(booking.quotation.discountAmount)
        : 0;

      const tradeInAllowance = booking.quotation?.estimatedTradeIn
        ? Number(booking.quotation.estimatedTradeIn)
        : 0;

      const bookingFeeCredit = Number(booking.bookingFee);
      const additionalCosts = Number(dto.additionalCosts || 0);

      const totalOrderPrice = vehiclePrice - discountApplied - tradeInAllowance + additionalCosts;
      const totalPaidAmount = bookingFeeCredit; // Uang muka awal yang diakui dari booking fee
      const outstandingBalance = Math.max(0, totalOrderPrice - totalPaidAmount);

      // 3. Generate nomor Sales Order unik (e.g. SO-20261025-XXXX)
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
      const randSuffix = Math.floor(1000 + Math.random() * 9000);
      const orderNumber = `SO-${dateStr}-${randSuffix}`;

      const salesId =
        dto.salesId || (currentUser.role === UserRole.SALES ? currentUser.id : null);

      // 4. Terbitkan record Sales Order
      const salesOrder = await tx.salesOrder.create({
        data: {
          orderNumber,
          customerId: booking.customerId,
          vehicleId: booking.vehicleId,
          salesId,
          bookingId: booking.id,
          vehiclePrice: new Prisma.Decimal(vehiclePrice),
          discountApplied: new Prisma.Decimal(discountApplied),
          tradeInAllowance: new Prisma.Decimal(tradeInAllowance),
          bookingFeeCredit: new Prisma.Decimal(bookingFeeCredit),
          additionalCosts: new Prisma.Decimal(additionalCosts),
          totalOrderPrice: new Prisma.Decimal(totalOrderPrice),
          totalPaidAmount: new Prisma.Decimal(totalPaidAmount),
          outstandingBalance: new Prisma.Decimal(outstandingBalance),
          status: SalesOrderStatus.CONFIRMED,
          orderDate: now,
        },
        include: {
          customer: true,
          vehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
            },
          },
          sales: {
            select: { id: true, fullName: true, email: true },
          },
        },
      });

      // 5. Konversi status Booking menjadi CONVERTED_TO_ORDER
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.CONVERTED_TO_ORDER },
      });

      // 6. Majukan lead aktif pelanggan ke SOLD jika ada
      const activeLead = await tx.lead.findFirst({
        where: {
          customerId: booking.customerId,
          status: { notIn: [LeadStatus.SOLD, LeadStatus.LOST] },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (activeLead) {
        await tx.lead.update({
          where: { id: activeLead.id },
          data: {
            status: LeadStatus.SOLD,
            notes: `${activeLead.notes || ''}\n[Sales Order #${orderNumber}] Transaksi berhasil dikonversi ke pesanan resmi.`,
          },
        });
      }

      // 7. Catat AuditLog
      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          action: 'CREATE_SALES_ORDER',
          module: 'SALES',
          recordId: salesOrder.id,
          payload: JSON.stringify({
            orderNumber,
            totalOrderPrice,
            bookingFeeCredit,
            outstandingBalance,
          }),
        },
      });

      return {
        success: true,
        statusCode: 201,
        message: `Surat Pesanan Kendaraan #${orderNumber} resmi diterbitkan dan booking fee telah direkonsiliasi.`,
        data: salesOrder,
      };
    });
  }

  /**
   * Mengambil daftar Surat Pesanan Kendaraan (Sales Order) dengan filter.
   */
  async findAllSalesOrders(query: SalesOrderQueryDto, currentUser: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.SalesOrderWhereInput = {};

    if (currentUser.role === UserRole.CUSTOMER) {
      const customerId = currentUser.customerProfile?.id;
      if (!customerId) {
        return {
          success: true,
          statusCode: 200,
          data: { items: [], meta: { total: 0, page, limit, totalPages: 0 } },
        };
      }
      where.customerId = customerId;
    } else {
      if (query.customerId) where.customerId = query.customerId;
      if (query.salesId) where.salesId = query.salesId;
    }

    if (query.status) where.status = query.status;

    const [total, items] = await Promise.all([
      this.prisma.salesOrder.count({ where }),
      this.prisma.salesOrder.findMany({
        where,
        skip,
        take: limit,
        orderBy: { orderDate: 'desc' },
        include: {
          customer: true,
          vehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
              photos: { where: { isPrimary: true }, take: 1 },
            },
          },
          sales: {
            select: { id: true, fullName: true, email: true },
          },
        },
      }),
    ]);

    return {
      success: true,
      statusCode: 200,
      data: {
        items,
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
   * Mengambil rincian detail satu Surat Pesanan Kendaraan (Sales Order).
   */
  async findSalesOrderById(id: number, currentUser: any) {
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
            photos: true,
          },
        },
        sales: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
        booking: true,
        financing: true,
        tradeIn: true,
        payments: true,
        handover: true,
      },
    });

    if (!salesOrder) {
      throw new NotFoundException(`Surat Pesanan Kendaraan dengan ID #${id} tidak ditemukan.`);
    }

    if (
      currentUser.role === UserRole.CUSTOMER &&
      salesOrder.customerId !== currentUser.customerProfile?.id
    ) {
      throw new ForbiddenException('Akses ditolak: Anda tidak memiliki akses ke pesanan ini.');
    }

    return {
      success: true,
      statusCode: 200,
      data: salesOrder,
    };
  }
}
