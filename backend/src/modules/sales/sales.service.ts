import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import {
  BookingStatus,
  VehicleStatus,
  UserRole,
  LeadStatus,
  QuotationStatus,
} from '@prisma/client';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { BookingQueryDto } from './dto/booking-query.dto';
import { CreateQuotationDto } from './dto/create-quotation.dto';

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  async findAllBookings(
    query?: BookingQueryDto,
    currentUser?: { id: number; role: UserRole },
  ) {
    const where: any = {};

    if (currentUser?.role === UserRole.CUSTOMER) {
      const customer = await this.prisma.customer.findUnique({
        where: { userId: currentUser.id },
      });
      if (!customer) {
        return [];
      }
      where.customerId = customer.id;
    } else {
      if (query?.customerId) where.customerId = query.customerId;
      if (query?.vehicleId) where.vehicleId = query.vehicleId;
    }

    if (query?.status) {
      where.status = query.status;
    }

    return this.prisma.booking.findMany({
      where,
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
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findBookingById(id: number) {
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
      },
    });

    if (!booking) {
      throw new NotFoundException(`Pemesanan Booking dengan ID ${id} tidak ditemukan`);
    }

    return booking;
  }

  async createBooking(
    dto: CreateBookingDto,
    currentUser?: { id: number; role: UserRole },
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch vehicle with status inspection
      const vehicle = await tx.vehicle.findUnique({
        where: { id: dto.vehicleId },
        include: { variant: true },
      });

      if (!vehicle) {
        throw new NotFoundException(`Kendaraan dengan ID ${dto.vehicleId} tidak ditemukan`);
      }

      // Acceptance Criteria TC-INV-01 & TC-INV-02:
      // Status mobil otomatis berubah menjadi RESERVED ketika booking dibuat (TC-INV-01).
      // Sistem menolak pemesanan ganda pada mobil berstatus RESERVED atau SOLD (TC-INV-02).
      if (vehicle.status !== VehicleStatus.AVAILABLE) {
        throw new BadRequestException(
          `Kendaraan tidak tersedia untuk pemesanan. Status unit saat ini: ${vehicle.status}`,
        );
      }

      const activeBooking = await tx.booking.findFirst({
        where: {
          vehicleId: dto.vehicleId,
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        },
      });

      if (activeBooking) {
        throw new BadRequestException(
          `Kendaraan sudah memiliki booking aktif (${activeBooking.bookingNumber})`,
        );
      }

      // 2. Resolve Customer record
      let customerId = dto.customerId;

      if (!customerId && currentUser?.role === UserRole.CUSTOMER) {
        let cust = await tx.customer.findUnique({
          where: { userId: currentUser.id },
        });
        if (!cust) {
          cust = await tx.customer.create({
            data: {
              userId: currentUser.id,
              fullName: dto.customerName || 'VIP Customer',
              phone: dto.phone || '081299998888',
              email: dto.email,
            },
          });
        }
        customerId = cust.id;
      }

      if (!customerId && dto.phone) {
        let cust = await tx.customer.findFirst({
          where: { phone: dto.phone },
        });
        if (!cust) {
          cust = await tx.customer.create({
            data: {
              fullName: dto.customerName || 'Customer Client',
              phone: dto.phone,
              email: dto.email,
            },
          });
        }
        customerId = cust.id;
      }

      if (!customerId) {
        const firstCust = await tx.customer.findFirst();
        if (firstCust) {
          customerId = firstCust.id;
        } else {
          const newCust = await tx.customer.create({
            data: {
              fullName: dto.customerName || 'VIP Customer',
              phone: dto.phone || '081299998888',
              email: dto.email || 'customer@automobil.local',
            },
          });
          customerId = newCust.id;
        }
      }

      // 3. Generate unique booking number
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const bookingNumber = `BK-${dateStr}-${randomSuffix}`;

      // Default reservation window: 7 days
      const expiresAt = dto.expiresAt
        ? new Date(dto.expiresAt)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const fee = dto.bookingFee ?? 5000000;

      // 4. Create Booking record
      const booking = await tx.booking.create({
        data: {
          bookingNumber,
          customerId,
          vehicleId: dto.vehicleId,
          quotationId: dto.quotationId,
          bookingFee: fee,
          status: BookingStatus.CONFIRMED,
          notes: dto.notes,
          expiresAt,
        },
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
        },
      });

      // 5. Atomic state lock: Update vehicle status to RESERVED (TC-INV-01)
      await tx.vehicle.update({
        where: { id: dto.vehicleId },
        data: { status: VehicleStatus.RESERVED },
      });

      // 6. Insert audit trail in VehicleStatusHistory
      await tx.vehicleStatusHistory.create({
        data: {
          vehicleId: dto.vehicleId,
          oldStatus: VehicleStatus.AVAILABLE,
          newStatus: VehicleStatus.RESERVED,
          changedById: currentUser?.id,
          notes: `Unit reserved via booking ${bookingNumber}. Booking fee: Rp ${Number(fee).toLocaleString('id-ID')}`,
        },
      });

      // 7. Advance CRM Lead progression if existing
      const lead = await tx.lead.findFirst({
        where: {
          customerId,
          status: { notIn: [LeadStatus.SOLD, LeadStatus.LOST] },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (lead) {
        await tx.lead.update({
          where: { id: lead.id },
          data: { status: LeadStatus.BOOKING },
        });

        await tx.followUp.create({
          data: {
            leadId: lead.id,
            scheduledDate: new Date(),
            actualDate: new Date(),
            notes: `SPK Booking fee Rp ${Number(fee).toLocaleString('id-ID')} terkunci (${bookingNumber}). Unit status dialihkan ke RESERVED.`,
            outcomeStatus: 'Unit Booking Confirmed',
          },
        });
      }

      return booking;
    });
  }

  async updateBookingStatus(
    id: number,
    dto: UpdateBookingStatusDto,
    currentUser?: { id: number; role: UserRole },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id },
        include: { vehicle: true },
      });

      if (!booking) {
        throw new NotFoundException(`Booking dengan ID ${id} tidak ditemukan`);
      }

      const updated = await tx.booking.update({
        where: { id },
        data: {
          status: dto.status,
          notes: dto.notes ?? booking.notes,
        },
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
        },
      });

      // If booking is cancelled or expired, atomically return vehicle to AVAILABLE
      if (
        (dto.status === BookingStatus.CANCELLED ||
          dto.status === BookingStatus.EXPIRED) &&
        booking.vehicle.status === VehicleStatus.RESERVED
      ) {
        await tx.vehicle.update({
          where: { id: booking.vehicleId },
          data: { status: VehicleStatus.AVAILABLE },
        });

        await tx.vehicleStatusHistory.create({
          data: {
            vehicleId: booking.vehicleId,
            oldStatus: VehicleStatus.RESERVED,
            newStatus: VehicleStatus.AVAILABLE,
            changedById: currentUser?.id,
            notes: `Booking ${booking.bookingNumber} diubah ke ${dto.status}. Unit dikembalikan ke AVAILABLE.`,
          },
        });
      }

      return updated;
    });
  }

  async findAllOrders() {
    return this.prisma.salesOrder.findMany({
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
        sales: { select: { id: true, fullName: true } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAllQuotations() {
    return this.prisma.quotation.findMany({
      include: {
        lead: {
          include: { customer: true },
        },
        bookings: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createQuotation(dto: CreateQuotationDto) {
    const lead = await this.prisma.lead.findUnique({ where: { id: dto.leadId } });
    if (!lead) {
      throw new NotFoundException(`Lead dengan ID ${dto.leadId} tidak ditemukan`);
    }

    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: dto.vehicleId },
    });
    if (!vehicle) {
      throw new NotFoundException(`Kendaraan dengan ID ${dto.vehicleId} tidak ditemukan`);
    }

    const discountAmount = dto.discountAmount ?? 0;
    const estimatedTradeIn = dto.estimatedTradeIn ?? 0;
    const vehiclePrice = Number(vehicle.price);
    const netQuotation = vehiclePrice - discountAmount - estimatedTradeIn;

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const quotationNumber = `QT-${dateStr}-${randomSuffix}`;

    const validUntil = dto.validUntil
      ? new Date(dto.validUntil)
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days default

    return this.prisma.quotation.create({
      data: {
        quotationNumber,
        leadId: dto.leadId,
        vehicleId: dto.vehicleId,
        vehiclePrice,
        discountAmount,
        estimatedTradeIn,
        netQuotation,
        status: QuotationStatus.ISSUED,
        validUntil,
        notes: dto.notes,
      },
      include: {
        lead: { include: { customer: true } },
      },
    });
  }
}
