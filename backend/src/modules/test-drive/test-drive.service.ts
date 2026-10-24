import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { TestDriveStatus, VehicleStatus, UserRole, LeadStatus } from '@prisma/client';
import { CreateTestDriveDto } from './dto/create-test-drive.dto';
import { UpdateTestDriveStatusDto } from './dto/update-test-drive-status.dto';
import { CompleteTestDriveDto } from './dto/complete-test-drive.dto';
import { TestDriveQueryDto } from './dto/test-drive-query.dto';

@Injectable()
export class TestDriveService {
  constructor(private prisma: PrismaService) {}

  async findAll(query?: TestDriveQueryDto, currentUser?: { id: number; role: UserRole }) {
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
      if (query?.assignedSalesId) where.assignedSalesId = query.assignedSalesId;
    }

    if (query?.status) {
      where.status = query.status;
    }

    return this.prisma.testDrive.findMany({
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
        assignedSales: { select: { id: true, fullName: true, phone: true, email: true } },
      },
      orderBy: { scheduledDate: 'desc' },
    });
  }

  async findById(id: number) {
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
        assignedSales: { select: { id: true, fullName: true, phone: true, email: true } },
      },
    });

    if (!testDrive) {
      throw new NotFoundException(`Test Drive dengan ID ${id} tidak ditemukan`);
    }

    return testDrive;
  }

  async create(dto: CreateTestDriveDto, currentUser?: { id: number; role: UserRole }) {
    // 1. Prerequisite Check: Vehicle must exist and have status AVAILABLE
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: dto.vehicleId },
    });

    if (!vehicle) {
      throw new NotFoundException(`Kendaraan dengan ID ${dto.vehicleId} tidak ditemukan`);
    }

    if (vehicle.status !== VehicleStatus.AVAILABLE) {
      throw new BadRequestException(
        `Kendaraan tidak berstatus AVAILABLE untuk uji coba (status unit saat ini: ${vehicle.status})`,
      );
    }

    // 2. Conflict Avoidance: No 2 test drives on the exact same vehicle within 2-hour window
    const scheduled = new Date(dto.scheduledDate);
    if (isNaN(scheduled.getTime())) {
      throw new BadRequestException('Format scheduledDate tidak valid');
    }

    const twoHoursBefore = new Date(scheduled.getTime() - 2 * 60 * 60 * 1000);
    const twoHoursAfter = new Date(scheduled.getTime() + 2 * 60 * 60 * 1000);

    const conflict = await this.prisma.testDrive.findFirst({
      where: {
        vehicleId: dto.vehicleId,
        status: { in: [TestDriveStatus.CONFIRMED, TestDriveStatus.REQUESTED] },
        scheduledDate: {
          gte: twoHoursBefore,
          lte: twoHoursAfter,
        },
      },
    });

    if (conflict) {
      throw new BadRequestException(
        'Terdapat bentrok jadwal test drive pada unit ini dalam interval 2 jam. Silakan pilih waktu lain.',
      );
    }

    // 3. Resolve customer
    let customerId = dto.customerId;

    if (!customerId && currentUser?.role === UserRole.CUSTOMER) {
      let customer = await this.prisma.customer.findUnique({
        where: { userId: currentUser.id },
      });
      if (!customer) {
        customer = await this.prisma.customer.create({
          data: {
            userId: currentUser.id,
            fullName: dto.customerName || 'VIP Customer',
            phone: dto.phone || '081299998888',
            email: dto.email,
          },
        });
      }
      customerId = customer.id;
    }

    if (!customerId && dto.phone) {
      let customer = await this.prisma.customer.findFirst({
        where: { phone: dto.phone },
      });
      if (!customer) {
        customer = await this.prisma.customer.create({
          data: {
            fullName: dto.customerName || 'Customer Client',
            phone: dto.phone,
            email: dto.email,
          },
        });
      }
      customerId = customer.id;
    }

    if (!customerId) {
      const firstCustomer = await this.prisma.customer.findFirst();
      if (firstCustomer) {
        customerId = firstCustomer.id;
      } else {
        const newCust = await this.prisma.customer.create({
          data: {
            fullName: dto.customerName || 'VIP Customer',
            phone: dto.phone || '081299998888',
            email: dto.email || 'customer@automobil.local',
          },
        });
        customerId = newCust.id;
      }
    }

    // 4. Resolve sales rep assignment
    let assignedSalesId = dto.assignedSalesId;
    if (!assignedSalesId) {
      const defaultSales = await this.prisma.user.findFirst({
        where: { role: UserRole.SALES, isActive: true },
      });
      if (defaultSales) {
        assignedSalesId = defaultSales.id;
      }
    }

    // 5. Status logic
    const initialStatus =
      dto.driverLicenseNo && currentUser && currentUser.role !== UserRole.CUSTOMER
        ? TestDriveStatus.CONFIRMED
        : TestDriveStatus.REQUESTED;

    return this.prisma.testDrive.create({
      data: {
        customerId,
        vehicleId: dto.vehicleId,
        scheduledDate: scheduled,
        driverLicenseNo: dto.driverLicenseNo,
        salesNotes: dto.salesNotes,
        assignedSalesId,
        status: initialStatus,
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
        assignedSales: { select: { id: true, fullName: true, phone: true } },
      },
    });
  }

  async updateStatus(id: number, dto: UpdateTestDriveStatusDto) {
    const testDrive = await this.prisma.testDrive.findUnique({ where: { id } });
    if (!testDrive) {
      throw new NotFoundException(`Test Drive dengan ID ${id} tidak ditemukan`);
    }

    // Mandatory documentation: SIM A required before changing status to CONFIRMED
    if (dto.status === TestDriveStatus.CONFIRMED) {
      const license = dto.driverLicenseNo || testDrive.driverLicenseNo;
      if (!license) {
        throw new BadRequestException(
          'Nomor SIM A (driverLicenseNo) wajib diisi sebelum mengonfirmasi test drive',
        );
      }
    }

    return this.prisma.testDrive.update({
      where: { id },
      data: {
        status: dto.status,
        salesNotes: dto.salesNotes ?? testDrive.salesNotes,
        driverLicenseNo: dto.driverLicenseNo ?? testDrive.driverLicenseNo,
        completedAt: dto.status === TestDriveStatus.COMPLETED ? new Date() : undefined,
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
        assignedSales: { select: { id: true, fullName: true, phone: true } },
      },
    });
  }

  async completeTestDrive(id: number, dto: CompleteTestDriveDto) {
    const testDrive = await this.prisma.testDrive.findUnique({
      where: { id },
      include: { customer: true },
    });

    if (!testDrive) {
      throw new NotFoundException(`Test Drive dengan ID ${id} tidak ditemukan`);
    }

    const updated = await this.prisma.testDrive.update({
      where: { id },
      data: {
        status: TestDriveStatus.COMPLETED,
        customerFeedback: dto.customerFeedback,
        salesNotes: dto.salesNotes ?? testDrive.salesNotes,
        completedAt: new Date(),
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
        assignedSales: { select: { id: true, fullName: true, phone: true } },
      },
    });

    // If customer expresses high interest to proceed to quotation, advance lead
    if (dto.proceedToQuotation) {
      const lead = await this.prisma.lead.findFirst({
        where: {
          customerId: testDrive.customerId,
          status: { notIn: [LeadStatus.SOLD, LeadStatus.LOST] },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (lead) {
        await this.prisma.lead.update({
          where: { id: lead.id },
          data: { status: LeadStatus.INTERESTED },
        });

        await this.prisma.followUp.create({
          data: {
            leadId: lead.id,
            scheduledDate: new Date(),
            actualDate: new Date(),
            notes: `Test Drive unit ${updated.vehicle.variant.name} selesai. Feedback: "${dto.customerFeedback}". Prospek siap lanjut ke Quotation.`,
            outcomeStatus: 'Lanjut ke penawaran harga (Quotation)',
          },
        });
      }
    }

    return updated;
  }
}
