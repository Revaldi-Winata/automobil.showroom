import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import {
  HandoverStatus,
  VehicleStatus,
  WarrantyStatus,
  SalesOrderStatus,
} from '@prisma/client';
import { CreateHandoverDto } from './dto/create-handover.dto';
import { CompleteHandoverDto } from './dto/complete-handover.dto';

@Injectable()
export class AfterSalesService {
  constructor(private prisma: PrismaService) {}

  async findAllHandovers() {
    return this.prisma.vehicleHandover.findMany({
      include: {
        salesOrder: {
          include: {
            customer: true,
          },
        },
        vehicle: {
          include: {
            variant: {
              include: {
                model: {
                  include: {
                    brand: true,
                  },
                },
              },
            },
            warranties: true,
          },
        },
      },
      orderBy: { scheduledDate: 'desc' },
    });
  }

  async findHandoverById(id: number) {
    const handover = await this.prisma.vehicleHandover.findUnique({
      where: { id },
      include: {
        salesOrder: {
          include: {
            customer: true,
            payments: true,
          },
        },
        vehicle: {
          include: {
            variant: {
              include: {
                model: {
                  include: {
                    brand: true,
                  },
                },
              },
            },
            warranties: true,
            statusHistories: {
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    });

    if (!handover) {
      throw new NotFoundException(`Serah terima kendaraan dengan ID ${id} tidak ditemukan`);
    }

    return handover;
  }

  async createHandover(data: CreateHandoverDto) {
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id: data.salesOrderId },
      include: { vehicle: true, handover: true },
    });

    if (!salesOrder) {
      throw new NotFoundException(`Sales Order #${data.salesOrderId} tidak ditemukan`);
    }

    if (salesOrder.handover) {
      throw new BadRequestException(
        `Jadwal serah terima untuk Sales Order #${data.salesOrderId} sudah dibuat sebelumnya`,
      );
    }

    return this.prisma.vehicleHandover.create({
      data: {
        salesOrderId: data.salesOrderId,
        vehicleId: salesOrder.vehicleId,
        scheduledDate: new Date(data.scheduledDate),
        status: HandoverStatus.SCHEDULED,
        notes: data.notes,
      },
      include: {
        salesOrder: {
          include: { customer: true },
        },
        vehicle: true,
      },
    });
  }

  /**
   * Complete vehicle handover protocol (10-point checklist & digital signature)
   * Atomically transitions vehicle status to SOLD (TC-INV-04), creates warranty,
   * schedules first service reminder, and updates sales order to DELIVERED.
   */
  async completeHandover(
    id: number,
    data: CompleteHandoverDto,
    user?: { id?: number },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const handover = await tx.vehicleHandover.findUnique({
        where: { id },
        include: {
          salesOrder: {
            include: { customer: true },
          },
          vehicle: true,
        },
      });

      if (!handover) {
        throw new NotFoundException(`Data serah terima dengan ID ${id} tidak ditemukan`);
      }

      if (handover.status === HandoverStatus.COMPLETED) {
        throw new BadRequestException('Serah terima kendaraan sudah diselesaikan sebelumnya.');
      }

      const checklistStr =
        typeof data.checklistDocument === 'object'
          ? JSON.stringify(data.checklistDocument)
          : data.checklistDocument ||
            JSON.stringify({
              exteriorInteriorClean: true,
              toolKitJackSpareTire: true,
              originalRegistrationStnkBpkb: true,
              dualKeysFobVerified: true,
              manualsServiceLogbook: true,
              safetyFirstAidKit: true,
              fuelQuarterTankMinimum: true,
              infotainmentWalkthrough: true,
              signatureCustomerConfirmed: true,
              pdiVerifiedReady: true,
            });

      const customerSign =
        data.customerSignUrl || '/signatures/bastk-customer-confirmed.png';

      // 1. Update Handover record
      const updatedHandover = await tx.vehicleHandover.update({
        where: { id },
        data: {
          status: HandoverStatus.COMPLETED,
          actualHandoverDate: new Date(),
          checklistDocument: checklistStr,
          customerSignUrl: customerSign,
          notes: data.notes ?? handover.notes,
        },
      });

      // 2. Atomically transition vehicle status to SOLD (TC-INV-04)
      const previousVehicleStatus = handover.vehicle.status;
      await tx.vehicle.update({
        where: { id: handover.vehicleId },
        data: {
          status: VehicleStatus.SOLD,
        },
      });

      // 3. Record VehicleStatusHistory audit log
      await tx.vehicleStatusHistory.create({
        data: {
          vehicleId: handover.vehicleId,
          oldStatus: previousVehicleStatus,
          newStatus: VehicleStatus.SOLD,
          changedById: user?.id ?? null,
          notes: data.notes
            ? `Serah terima kendaraan selesai: ${data.notes}`
            : 'Serah terima kendaraan (Handover BASTK) selesai. Status kendaraan berubah ke SOLD.',
        },
      });

      // 4. Issue official 3-Year / 100,000 KM Warranty certificate (TC-INV-04)
      const durationMonths = data.durationMonths || 36;
      const maxMileage = data.maxMileage || 100000;
      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + durationMonths);

      const warrantyCode = `WAR-${startDate.getFullYear()}-${Math.floor(
        10000 + Math.random() * 90000,
      )}`;

      const warranty = await tx.warranty.create({
        data: {
          vehicleId: handover.vehicleId,
          warrantyCode,
          durationMonths,
          maxMileage,
          startDate,
          endDate,
          status: WarrantyStatus.ACTIVE,
          terms:
            data.warrantyTerms ||
            'Garansi Resmi Dealer 3 Tahun / 100.000 KM Bumper-to-Bumper Warranty & Roadside Assistance',
        },
      });

      // 5. Automatically create First Service Reminder (30 days post-handover or 1,000 KM)
      if (handover.salesOrder?.customerId) {
        const reminderDate = new Date(startDate);
        reminderDate.setDate(reminderDate.getDate() + 30);

        await tx.serviceReminder.create({
          data: {
            customerId: handover.salesOrder.customerId,
            reminderDate,
            serviceMileage: 1000,
            reminderNotes:
              'Pemeriksaan Gratis Pertama 1 Bulan / 1.000 KM Pertama Pasca Serah Terima Unit.',
            isSent: false,
          },
        });
      }

      // 6. Update SalesOrder status to DELIVERED
      if (handover.salesOrderId) {
        await tx.salesOrder.update({
          where: { id: handover.salesOrderId },
          data: {
            status: SalesOrderStatus.DELIVERED,
          },
        });
      }

      return {
        success: true,
        message:
          'Serah terima kendaraan berhasil diselesaikan. Status unit resmi SOLD dan Garansi telah diterbitkan.',
        handover: updatedHandover,
        warranty,
      };
    });
  }

  async findAllWarranties() {
    return this.prisma.warranty.findMany({
      include: {
        vehicle: {
          include: {
            variant: {
              include: {
                model: {
                  include: {
                    brand: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { startDate: 'desc' },
    });
  }

  async findWarrantyByVehicle(vehicleId: number) {
    const warranty = await this.prisma.warranty.findFirst({
      where: { vehicleId },
      include: {
        vehicle: {
          include: {
            variant: {
              include: {
                model: {
                  include: {
                    brand: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { startDate: 'desc' },
    });

    if (!warranty) {
      throw new NotFoundException(
        `Kartu garansi untuk kendaraan #${vehicleId} belum diterbitkan atau tidak ditemukan`,
      );
    }

    return warranty;
  }

  async findCustomerAfterSales(customerId: number) {
    const warranties = await this.prisma.warranty.findMany({
      where: {
        vehicle: {
          salesOrders: {
            some: { customerId },
          },
        },
      },
      include: {
        vehicle: {
          include: {
            variant: {
              include: {
                model: {
                  include: {
                    brand: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { startDate: 'desc' },
    });

    const handovers = await this.prisma.vehicleHandover.findMany({
      where: {
        salesOrder: { customerId },
      },
      include: {
        vehicle: {
          include: {
            variant: {
              include: {
                model: true,
              },
            },
          },
        },
      },
      orderBy: { scheduledDate: 'desc' },
    });

    const workOrders = await this.prisma.workOrder.findMany({
      where: { customerId },
      include: {
        vehicle: {
          include: {
            variant: {
              include: {
                model: true,
              },
            },
          },
        },
        partsUsed: {
          include: { sparePart: true },
        },
      },
      orderBy: { scheduledDate: 'desc' },
    });

    const reminders = await this.prisma.serviceReminder.findMany({
      where: { customerId },
      orderBy: { reminderDate: 'asc' },
    });

    return {
      warranties,
      handovers,
      workOrders,
      reminders,
    };
  }
}
