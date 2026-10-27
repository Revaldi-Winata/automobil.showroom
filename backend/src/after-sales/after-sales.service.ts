import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateHandoverDto } from './dto/create-handover.dto';
import { CompleteHandoverDto } from './dto/complete-handover.dto';
import { HandoverQueryDto } from './dto/handover-query.dto';
import { CreateServiceReminderDto } from './dto/create-service-reminder.dto';
import {
  Prisma,
  HandoverStatus,
  WarrantyStatus,
  VehicleStatus,
  SalesOrderStatus,
} from '@prisma/client';

/**
 * Service pengelola modul After-Sales (Modul 8).
 * Menangani protokol serah terima kendaraan (BASTK 10-titik),
 * penerbitan garansi resmi 3 tahun / 100.000 KM secara atomik,
 * serta penjadwalan pengingat servis berkala (service reminders).
 */
@Injectable()
export class AfterSalesService {
  constructor(private prisma: PrismaService) {}

  /**
   * Menjadwalkan Serah Terima Kendaraan (BASTK) untuk Sales Order yang telah lunas.
   */
  async scheduleHandover(dto: CreateHandoverDto) {
    // 1. Verifikasi eksistensi dan status kelayakan Sales Order
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id: dto.salesOrderId },
      include: {
        vehicle: true,
        customer: true,
        handover: true,
      },
    });

    if (!salesOrder) {
      throw new NotFoundException(`Sales Order dengan ID #${dto.salesOrderId} tidak ditemukan.`);
    }

    if (salesOrder.status === SalesOrderStatus.CANCELLED) {
      throw new BadRequestException('Tidak dapat menjadwalkan serah terima untuk Sales Order yang dibatalkan.');
    }

    if (salesOrder.handover) {
      throw new ConflictException(
        `Jadwal serah terima kendaraan untuk Sales Order #${dto.salesOrderId} sudah pernah dibuat (Status: ${salesOrder.handover.status}).`,
      );
    }

    // 2. Transaksi atomik pembuatan jadwal BASTK dan update status unit fisik kendaraan
    return await this.prisma.$transaction(async (tx) => {
      const handover = await tx.vehicleHandover.create({
        data: {
          salesOrderId: dto.salesOrderId,
          vehicleId: salesOrder.vehicleId,
          scheduledDate: new Date(dto.scheduledDate),
          status: HandoverStatus.SCHEDULED,
          notes: dto.notes,
        },
        include: {
          salesOrder: {
            include: { customer: true },
          },
          vehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
            },
          },
        },
      });

      // Catat status riwayat persiapan serah terima jika belum SOLD
      if (salesOrder.vehicle.status !== VehicleStatus.SOLD) {
        await tx.vehicleStatusHistory.create({
          data: {
            vehicleId: salesOrder.vehicleId,
            oldStatus: salesOrder.vehicle.status,
            newStatus: salesOrder.vehicle.status,
            notes: `Unit dipersiapkan untuk jadwal serah terima BASTK pada ${new Date(dto.scheduledDate).toLocaleDateString('id-ID')}`,
          },
        });
      }

      return handover;
    });
  }

  /**
   * Mengambil daftar Serah Terima Kendaraan (BASTK) dengan filter.
   */
  async getHandovers(query: HandoverQueryDto) {
    const where: Prisma.VehicleHandoverWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }
    if (query.vehicleId) {
      where.vehicleId = query.vehicleId;
    }
    if (query.salesOrderId) {
      where.salesOrderId = query.salesOrderId;
    }

    return await this.prisma.vehicleHandover.findMany({
      where,
      orderBy: { scheduledDate: 'desc' },
      include: {
        salesOrder: {
          include: { customer: true },
        },
        vehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
          },
        },
      },
    });
  }

  /**
   * Mengambil detail spesifik Serah Terima Kendaraan berdasarkan ID.
   */
  async getHandoverById(id: number) {
    const handover = await this.prisma.vehicleHandover.findUnique({
      where: { id },
      include: {
        salesOrder: {
          include: { customer: true },
        },
        vehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
          },
        },
      },
    });

    if (!handover) {
      throw new NotFoundException(`Data Serah Terima Kendaraan dengan ID #${id} tidak ditemukan.`);
    }

    return handover;
  }

  /**
   * Menyelesaikan Serah Terima Kendaraan (BASTK).
   * Menjalankan transaksi atomik prisma.$transaction:
   * 1. Menyimpan checklist digital 10-titik inspeksi fisik & kelengkapan.
   * 2. Menandai status handover COMPLETED dan tanggal serah terima aktual.
   * 3. Menerbitkan record Warranty resmi (3 Tahun / 100.000 KM).
   * 4. Menjadwalkan pengingat servis (Service Reminder) berkala pertama (1.000 KM / 30 Hari).
   * 5. Memutasi status unit mobil menjadi SOLD secara permanen.
   */
  async completeHandover(id: number, dto: CompleteHandoverDto) {
    return await this.prisma.$transaction(async (tx) => {
      // 1. Ambil data handover aktif
      const handover = await tx.vehicleHandover.findUnique({
        where: { id },
        include: {
          salesOrder: true,
          vehicle: true,
        },
      });

      if (!handover) {
        throw new NotFoundException(`Data Serah Terima Kendaraan dengan ID #${id} tidak ditemukan.`);
      }

      if (handover.status === HandoverStatus.COMPLETED) {
        throw new BadRequestException('Serah terima kendaraan ini sudah selesai diproses sebelumnya.');
      }

      const actualDate = dto.actualHandoverDate
        ? new Date(dto.actualHandoverDate)
        : new Date();

      // 2. Perbarui data BASTK
      const updatedHandover = await tx.vehicleHandover.update({
        where: { id },
        data: {
          status: HandoverStatus.COMPLETED,
          actualHandoverDate: actualDate,
          checklistDocument: JSON.stringify(dto.checklist),
          customerSignUrl: dto.customerSignUrl,
          notes: dto.notes || handover.notes,
        },
      });

      // 3. Terbitkan Garansi 3 Tahun / 100.000 KM (Warranty)
      const warrantyEndDate = new Date(actualDate);
      warrantyEndDate.setFullYear(warrantyEndDate.getFullYear() + 3);

      const warrantyCode = `WAR-${handover.vehicle.vin.slice(-6)}-${actualDate.getFullYear()}${String(actualDate.getMonth() + 1).padStart(2, '0')}`;

      // Periksa apakah garansi untuk unit ini sudah ada
      let warranty = await tx.warranty.findFirst({
        where: { vehicleId: handover.vehicleId },
      });

      if (!warranty) {
        warranty = await tx.warranty.create({
          data: {
            vehicleId: handover.vehicleId,
            warrantyCode,
            durationMonths: 36,
            maxMileage: 100000,
            startDate: actualDate,
            endDate: warrantyEndDate,
            status: WarrantyStatus.ACTIVE,
            terms: 'Garansi resmi dealer & pabrikan 3 tahun atau 100.000 KM. Meliputi perbaikan komponen mesin, transmisi, dan kelistrikan standar showroom.',
          },
        });
      }

      // 4. Jadwalkan Pengingat Servis Pertama (1.000 KM / 30 Hari)
      const firstReminderDate = new Date(actualDate);
      firstReminderDate.setDate(firstReminderDate.getDate() + 30);

      const serviceReminder = await tx.serviceReminder.create({
        data: {
          customerId: handover.salesOrder.customerId,
          reminderDate: firstReminderDate,
          serviceMileage: 1000,
          reminderNotes: 'Pengingat Servis Berkala Pertama (1.000 KM / 1 Bulan) - Pemeriksaan menyeluruh awal pasca serah terima unit baru.',
          isSent: false,
        },
      });

      // 5. Ubah status kendaraan menjadi SOLD dan catat audit trail
      if (handover.vehicle.status !== VehicleStatus.SOLD) {
        await tx.vehicle.update({
          where: { id: handover.vehicleId },
          data: { status: VehicleStatus.SOLD },
        });

        await tx.vehicleStatusHistory.create({
          data: {
            vehicleId: handover.vehicleId,
            oldStatus: handover.vehicle.status,
            newStatus: VehicleStatus.SOLD,
            notes: `Serah terima kendaraan (BASTK) tuntas. Unit resmi diserahkan kepada konsumen (Customer #${handover.salesOrder.customerId}).`,
          },
        });
      }

      return {
        handover: updatedHandover,
        warranty,
        serviceReminder,
      };
    });
  }

  /**
   * Mengambil daftar Sertifikat Garansi unit kendaraan.
   */
  async getWarranties(vehicleId?: number) {
    const where: Prisma.WarrantyWhereInput = {};
    if (vehicleId) {
      where.vehicleId = vehicleId;
    }

    return await this.prisma.warranty.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        vehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
          },
        },
      },
    });
  }

  /**
   * Mengambil detail Garansi berdasarkan ID.
   */
  async getWarrantyById(id: number) {
    const warranty = await this.prisma.warranty.findUnique({
      where: { id },
      include: {
        vehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
          },
        },
      },
    });

    if (!warranty) {
      throw new NotFoundException(`Sertifikat Garansi dengan ID #${id} tidak ditemukan.`);
    }

    return warranty;
  }

  /**
   * Mengambil daftar Pengingat Servis Berkala (Service Reminders).
   */
  async getReminders(isSent?: boolean, customerId?: number) {
    const where: Prisma.ServiceReminderWhereInput = {};
    if (isSent !== undefined) {
      where.isSent = isSent;
    }
    if (customerId) {
      where.customerId = customerId;
    }

    return await this.prisma.serviceReminder.findMany({
      where,
      orderBy: { reminderDate: 'asc' },
      include: {
        customer: true,
      },
    });
  }

  /**
   * Menandai pengingat servis telah terkirim via WhatsApp / Email.
   */
  async markReminderSent(id: number) {
    const reminder = await this.prisma.serviceReminder.findUnique({
      where: { id },
    });

    if (!reminder) {
      throw new NotFoundException(`Pengingat Servis dengan ID #${id} tidak ditemukan.`);
    }

    return await this.prisma.serviceReminder.update({
      where: { id },
      data: { isSent: true },
    });
  }

  /**
   * Menambahkan pengingat servis secara manual oleh staf after-sales.
   */
  async createManualReminder(dto: CreateServiceReminderDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer dengan ID #${dto.customerId} tidak ditemukan.`);
    }

    return await this.prisma.serviceReminder.create({
      data: {
        customerId: dto.customerId,
        reminderDate: new Date(dto.reminderDate),
        serviceMileage: dto.serviceMileage,
        reminderNotes: dto.reminderNotes,
        isSent: false,
      },
    });
  }

  /**
   * Mengambil ringkasan metrik KPI After-Sales.
   */
  async getAfterSalesSummary() {
    const [totalCompleted, totalScheduled, activeWarranties, pendingReminders] =
      await Promise.all([
        this.prisma.vehicleHandover.count({
          where: { status: HandoverStatus.COMPLETED },
        }),
        this.prisma.vehicleHandover.count({
          where: { status: HandoverStatus.SCHEDULED },
        }),
        this.prisma.warranty.count({
          where: { status: WarrantyStatus.ACTIVE },
        }),
        this.prisma.serviceReminder.count({
          where: { isSent: false },
        }),
      ]);

    return {
      totalCompleted,
      totalScheduled,
      activeWarranties,
      pendingReminders,
    };
  }
}
