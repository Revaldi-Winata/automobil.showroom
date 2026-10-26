import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateTestDriveDto } from './dto/create-test-drive.dto';
import { UpdateTestDriveStatusDto } from './dto/update-test-drive-status.dto';
import { CompleteTestDriveDto } from './dto/complete-test-drive.dto';
import { TestDriveQueryDto } from './dto/test-drive-query.dto';
import {
  TestDriveStatus,
  VehicleStatus,
  UserRole,
  LeadStatus,
  CustomerClassification,
  Prisma,
} from '@prisma/client';

/**
 * Service pengelola modul Test Drive AutoMobil IMS.
 * Menegakkan aturan invariant bisnis TC-DRV-01:
 * 1. Armada kendaraan wajib berstatus AVAILABLE.
 * 2. Penjadwalan wajib menyisakan jeda buffer minimal 2 jam antar-sesi pada unit fisik yang sama.
 * 3. Verifikasi nomor SIM A pengemudi yang sah sebelum reservasi diterbitkan.
 */
@Injectable()
export class TestDrivesService {
  constructor(private prisma: PrismaService) {}

  /**
   * Helper internal untuk memvalidasi invariant buffer 2 jam antar-sesi pada armada yang sama.
   *
   * @param vehicleId ID unit fisik kendaraan
   * @param scheduledDate Waktu rencana pelaksanaan sesi
   * @param excludeId ID test drive yang dikecualikan (misal saat proses reschedule)
   */
  private async validateTwoHourBuffer(
    vehicleId: number,
    scheduledDate: Date,
    excludeId?: number,
  ): Promise<void> {
    const twoHoursInMs = 2 * 60 * 60 * 1000;
    const windowStart = new Date(scheduledDate.getTime() - twoHoursInMs);
    const windowEnd = new Date(scheduledDate.getTime() + twoHoursInMs);

    const conflictingSession = await this.prisma.testDrive.findFirst({
      where: {
        vehicleId,
        id: excludeId ? { not: excludeId } : undefined,
        status: {
          notIn: [TestDriveStatus.CANCELLED],
        },
        scheduledDate: {
          gte: windowStart,
          lte: windowEnd,
        },
      },
    });

    if (conflictingSession) {
      throw new ConflictException({
        statusCode: 409,
        error: 'TestDriveBufferConflict',
        message:
          'Jadwal test drive bentrok: Armada unit kendaraan ini wajib memiliki jeda buffer minimal 2 jam antar-sesi pengujian kendara (Invariant TC-DRV-01).',
        conflictingSessionDate: conflictingSession.scheduledDate,
      });
    }
  }

  /**
   * Membuat reservasi jadwal sesi Test Drive baru dengan validasi Invariant TC-DRV-01.
   *
   * @param dto Data masukan reservasi
   * @param currentUser Pengguna terotentikasi (Customer, Staf Sales, atau Admin)
   */
  async create(dto: CreateTestDriveDto, currentUser: any) {
    // 1. Verifikasi kelayakan identitas Customer
    let customerId = dto.customerId;

    if (currentUser.role === UserRole.CUSTOMER) {
      // Jika pemesan adalah akun Customer, tautkan otomatis ke profil customer miliknya
      if (currentUser.customerProfile?.id) {
        customerId = currentUser.customerProfile.id;
      } else {
        // Cari atau auto-generate profil customer jika belum ada
        let customer = await this.prisma.customer.findFirst({
          where: { userId: currentUser.id },
        });

        if (!customer) {
          customer = await this.prisma.customer.create({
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
      throw new BadRequestException('Customer ID wajib disertakan untuk pembuatan jadwal test drive.');
    }

    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer dengan ID #${customerId} tidak ditemukan.`);
    }

    // 2. Verifikasi nomor SIM A (Invariant TC-DRV-01)
    if (!dto.driverLicenseNo || dto.driverLicenseNo.trim().length < 5) {
      throw new BadRequestException(
        'Nomor Surat Izin Mengemudi (SIM A) yang valid wajib dilampirkan untuk pengujian unit (Invariant TC-DRV-01).',
      );
    }

    // 3. Verifikasi unit fisik kendaraan dan status operasionalnya (Invariant TC-DRV-01)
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

    if (vehicle.status !== VehicleStatus.AVAILABLE) {
      throw new ConflictException({
        statusCode: 409,
        error: 'VehicleNotAvailable',
        message: `Unit kendaraan sedang tidak dapat digunakan untuk test drive (Invariant TC-DRV-01). Status unit saat ini: '${vehicle.status}'.`,
      });
    }

    // 4. Verifikasi aturan buffer minimal 2 jam (Invariant TC-DRV-01)
    const scheduled = new Date(dto.scheduledDate);
    if (isNaN(scheduled.getTime())) {
      throw new BadRequestException('Format scheduledDate tidak valid.');
    }

    await this.validateTwoHourBuffer(dto.vehicleId, scheduled);

    // 5. Tentukan status awal: Staf/Admin dapat langsung membuat CONFIRMED, Customer berstatus REQUESTED
    const initialStatus =
      currentUser.role === UserRole.CUSTOMER
        ? TestDriveStatus.REQUESTED
        : TestDriveStatus.CONFIRMED;

    const testDrive = await this.prisma.testDrive.create({
      data: {
        customerId,
        vehicleId: dto.vehicleId,
        assignedSalesId: dto.assignedSalesId || (currentUser.role === UserRole.SALES ? currentUser.id : null),
        scheduledDate: scheduled,
        driverLicenseNo: dto.driverLicenseNo.trim(),
        status: initialStatus,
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
        assignedSales: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
      },
    });

    // 6. Catat audit log aktivitas
    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'CREATE_TEST_DRIVE',
        module: 'TEST_DRIVE',
        recordId: testDrive.id,
        payload: JSON.stringify({
          vehicleId: dto.vehicleId,
          scheduledDate: scheduled,
          driverLicenseNo: dto.driverLicenseNo,
        }),
      },
    });

    return {
      success: true,
      statusCode: 201,
      message: 'Jadwal sesi test drive berhasil diterbitkan dan mematuhi invariant buffer armada.',
      data: testDrive,
    };
  }

  /**
   * Mengambil daftar seluruh jadwal sesi Test Drive dengan filter dan aturan RBAC.
   *
   * @param query Parameter filter
   * @param currentUser Pengguna terotentikasi
   */
  async findAll(query: TestDriveQueryDto, currentUser: any) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.TestDriveWhereInput = {};

    // 1. RBAC Isolation: Customer hanya dapat melihat riwayat test drive miliknya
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
      if (query.assignedSalesId) where.assignedSalesId = query.assignedSalesId;
    }

    // 2. Filter status
    if (query.status) {
      where.status = query.status;
    }

    // 3. Filter unit kendaraan
    if (query.vehicleId) {
      where.vehicleId = query.vehicleId;
    }

    // 4. Filter tanggal pelaksanaan (YYYY-MM-DD)
    if (query.date) {
      const targetDate = new Date(query.date);
      if (!isNaN(targetDate.getTime())) {
        const startOfDay = new Date(targetDate.setUTCHours(0, 0, 0, 0));
        const endOfDay = new Date(targetDate.setUTCHours(23, 59, 59, 999));
        where.scheduledDate = {
          gte: startOfDay,
          lte: endOfDay,
        };
      }
    }

    const [total, items] = await Promise.all([
      this.prisma.testDrive.count({ where }),
      this.prisma.testDrive.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledDate: 'desc' },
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
          assignedSales: {
            select: { id: true, fullName: true, email: true, phone: true },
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
   * Mengambil detail satu sesi Test Drive.
   *
   * @param id ID sesi test drive
   * @param currentUser Pengguna terotentikasi
   */
  async findOne(id: number, currentUser: any) {
    const testDrive = await this.prisma.testDrive.findUnique({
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
        assignedSales: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
      },
    });

    if (!testDrive) {
      throw new NotFoundException(`Sesi Test Drive dengan ID #${id} tidak ditemukan.`);
    }

    if (
      currentUser.role === UserRole.CUSTOMER &&
      testDrive.customerId !== currentUser.customerProfile?.id
    ) {
      throw new ForbiddenException('Akses ditolak: Anda tidak memiliki akses ke sesi test drive ini.');
    }

    return {
      success: true,
      statusCode: 200,
      data: testDrive,
    };
  }

  /**
   * Memperbarui status sesi Test Drive (CONFIRMED, RESCHEDULED, CANCELLED).
   * Menegakkan kembali invariant buffer 2 jam jika terjadi penjadwalan ulang (RESCHEDULED).
   *
   * @param id ID sesi test drive
   * @param dto Status baru dan jadwal pengganti
   * @param currentUser Staf pelaksana
   */
  async updateStatus(id: number, dto: UpdateTestDriveStatusDto, currentUser: any) {
    const testDrive = await this.prisma.testDrive.findUnique({ where: { id } });
    if (!testDrive) {
      throw new NotFoundException(`Sesi Test Drive dengan ID #${id} tidak ditemukan.`);
    }

    let updatedScheduledDate = testDrive.scheduledDate;

    // Jika dijadwalkan ulang (RESCHEDULED), wajib memvalidasi jadwal baru terhadap buffer 2 jam
    if (dto.status === TestDriveStatus.RESCHEDULED) {
      if (!dto.rescheduledDate) {
        throw new BadRequestException('rescheduledDate wajib disertakan untuk status RESCHEDULED.');
      }
      const newSchedule = new Date(dto.rescheduledDate);
      if (isNaN(newSchedule.getTime())) {
        throw new BadRequestException('Format rescheduledDate tidak valid.');
      }
      await this.validateTwoHourBuffer(testDrive.vehicleId, newSchedule, id);
      updatedScheduledDate = newSchedule;
    }

    const updated = await this.prisma.testDrive.update({
      where: { id },
      data: {
        status: dto.status,
        scheduledDate: updatedScheduledDate,
        salesNotes: dto.salesNotes || testDrive.salesNotes,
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
        assignedSales: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'UPDATE_TEST_DRIVE_STATUS',
        module: 'TEST_DRIVE',
        recordId: id,
        payload: JSON.stringify({
          oldStatus: testDrive.status,
          newStatus: dto.status,
          rescheduledDate: dto.rescheduledDate,
        }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: `Status sesi test drive #${id} berhasil diperbarui menjadi '${dto.status}'.`,
      data: updated,
    };
  }

  /**
   * Menyelesaikan sesi Test Drive beserta pencatatan ulasan pelanggan dan tindak lanjut komersial.
   *
   * @param id ID sesi test drive
   * @param dto Feedback dan catatan penyelesaian
   * @param currentUser Staf pelaksana
   */
  async complete(id: number, dto: CompleteTestDriveDto, currentUser: any) {
    const testDrive = await this.prisma.testDrive.findUnique({
      where: { id },
      include: { customer: true },
    });

    if (!testDrive) {
      throw new NotFoundException(`Sesi Test Drive dengan ID #${id} tidak ditemukan.`);
    }

    if (testDrive.status === TestDriveStatus.COMPLETED) {
      throw new ConflictException('Sesi test drive ini sudah diselesaikan sebelumnya.');
    }

    const updated = await this.prisma.testDrive.update({
      where: { id },
      data: {
        status: TestDriveStatus.COMPLETED,
        completedAt: new Date(),
        customerFeedback: dto.customerFeedback.trim(),
        salesNotes: dto.salesNotes || testDrive.salesNotes,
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
        assignedSales: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    // Jika prospek sangat berminat (proceedToQuotation = true), majukan tahapan lead aktif menjadi NEGOTIATION
    if (dto.proceedToQuotation) {
      const activeLead = await this.prisma.lead.findFirst({
        where: {
          customerId: testDrive.customerId,
          status: { notIn: [LeadStatus.SOLD, LeadStatus.LOST] },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (activeLead && activeLead.status !== LeadStatus.NEGOTIATION && activeLead.status !== LeadStatus.BOOKING) {
        await this.prisma.lead.update({
          where: { id: activeLead.id },
          data: {
            status: LeadStatus.INTERESTED,
            notes: `${activeLead.notes || ''}\n[Test Drive #${id} Selesai] Pelanggan puas dan siap melanjutkan ke penawaran harga.`,
          },
        });
      }
    }

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'COMPLETE_TEST_DRIVE',
        module: 'TEST_DRIVE',
        recordId: id,
        payload: JSON.stringify({
          feedback: dto.customerFeedback,
          proceedToQuotation: dto.proceedToQuotation,
        }),
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: 'Sesi test drive berhasil diselesaikan dan feedback pelanggan telah terekam.',
      data: updated,
    };
  }
}
