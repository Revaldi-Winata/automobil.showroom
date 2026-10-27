import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { AddWorkOrderPartDto } from './dto/add-work-order-part.dto';
import { CompleteWorkOrderDto } from './dto/complete-work-order.dto';
import { WorkOrderQueryDto } from './dto/work-order-query.dto';
import {
  Prisma,
  WorkOrderStatus,
  StockAdjustmentType,
  UserRole,
} from '@prisma/client';

/**
 * Service pengelola modul Bengkel & Surat Perintah Kerja / SPK (Modul 9).
 * Menegakkan Invariant TC-WKS-01 & TC-WKS-02:
 * 1. Pemotongan stok kuantitas suku cadang secara atomik saat pengerjaan servis dimulai (IN_PROGRESS).
 * 2. Validasi ketersediaan stok; melempar INSUFFICIENT_SPARE_PART_STOCK jika stok tidak cukup.
 * 3. Pemulihan stok suku cadang (reversal) secara otomatis jika Work Order yang sedang dikerjakan dibatalkan (CANCELLED).
 */
@Injectable()
export class WorkshopService {
  constructor(private prisma: PrismaService) {}

  /**
   * Membuat Work Order (SPK Servis) baru.
   */
  async createWorkOrder(dto: CreateWorkOrderDto) {
    const [customer, vehicle] = await Promise.all([
      this.prisma.customer.findUnique({ where: { id: dto.customerId } }),
      this.prisma.vehicle.findUnique({ where: { id: dto.vehicleId } }),
    ]);

    if (!customer) {
      throw new NotFoundException(`Customer dengan ID #${dto.customerId} tidak ditemukan.`);
    }
    if (!vehicle) {
      throw new NotFoundException(`Kendaraan dengan ID #${dto.vehicleId} tidak ditemukan.`);
    }

    if (dto.assignedMechanicId) {
      const mechanic = await this.prisma.user.findUnique({
        where: { id: dto.assignedMechanicId },
      });
      if (!mechanic) {
        throw new NotFoundException(`Mekanik dengan ID #${dto.assignedMechanicId} tidak ditemukan.`);
      }
    }

    // Generate unique Work Order number (e.g. WO-20261026-XXXX)
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `WO-${dateStr}-${randSuffix}`;

    return await this.prisma.workOrder.create({
      data: {
        orderNumber,
        customerId: dto.customerId,
        vehicleId: dto.vehicleId,
        assignedMechanicId: dto.assignedMechanicId,
        currentMileage: dto.currentMileage,
        customerComplaint: dto.customerComplaint,
        scheduledDate: dto.scheduledDate ? new Date(dto.scheduledDate) : now,
        status: WorkOrderStatus.REQUESTED,
        laborCost: new Prisma.Decimal(0),
        partsCost: new Prisma.Decimal(0),
        totalCost: new Prisma.Decimal(0),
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
        assignedMechanic: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        partsUsed: {
          include: { sparePart: true },
        },
      },
    });
  }

  /**
   * Menambahkan suku cadang ke dalam Work Order.
   */
  async addPartToWorkOrder(workOrderId: number, dto: AddWorkOrderPartDto) {
    return await this.prisma.$transaction(async (tx) => {
      const workOrder = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        include: { partsUsed: true },
      });

      if (!workOrder) {
        throw new NotFoundException(`Work Order dengan ID #${workOrderId} tidak ditemukan.`);
      }

      if (
        workOrder.status === WorkOrderStatus.COMPLETED ||
        workOrder.status === WorkOrderStatus.CANCELLED
      ) {
        throw new BadRequestException('Tidak dapat menambahkan suku cadang pada Work Order yang telah selesai atau dibatalkan.');
      }

      const sparePart = await tx.sparePart.findUnique({
        where: { id: dto.sparePartId },
      });

      if (!sparePart) {
        throw new NotFoundException(`Suku cadang dengan ID #${dto.sparePartId} tidak ditemukan.`);
      }

      // Jika Work Order sudah dalam status IN_PROGRESS, mutasi stok langsung dijalankan
      if (workOrder.status === WorkOrderStatus.IN_PROGRESS) {
        if (sparePart.stockQuantity < dto.quantity) {
          throw new ConflictException({
            code: 'INSUFFICIENT_SPARE_PART_STOCK',
            message: `Stok suku cadang '${sparePart.name}' (${sparePart.partNumber}) tidak mencukupi. Dibutuhkan: ${dto.quantity}, Tersedia: ${sparePart.stockQuantity}.`,
          });
        }

        const newStock = sparePart.stockQuantity - dto.quantity;
        await tx.sparePart.update({
          where: { id: sparePart.id },
          data: { stockQuantity: newStock },
        });

        await tx.sparePartStockHistory.create({
          data: {
            sparePartId: sparePart.id,
            type: StockAdjustmentType.CONSUMPTION_WORK_ORDER,
            quantityDelta: -dto.quantity,
            balanceAfter: newStock,
            referenceNote: `Penambahan suku cadang saat pengerjaan Work Order #${workOrder.orderNumber}`,
          },
        });
      }

      const unitPrice = sparePart.unitPrice;
      const subtotal = new Prisma.Decimal(unitPrice).mul(dto.quantity);

      // Buat atau tambahkan part ke daftar partsUsed
      await tx.workOrderPart.create({
        data: {
          workOrderId,
          sparePartId: dto.sparePartId,
          quantity: dto.quantity,
          unitPrice,
          subtotal,
        },
      });

      // Hitung ulang akumulasi partsCost dan totalCost
      const allParts = await tx.workOrderPart.findMany({
        where: { workOrderId },
      });

      const partsCost = allParts.reduce(
        (acc, p) => acc.add(new Prisma.Decimal(p.subtotal)),
        new Prisma.Decimal(0),
      );

      const totalCost = new Prisma.Decimal(workOrder.laborCost).add(partsCost);

      return await tx.workOrder.update({
        where: { id: workOrderId },
        data: {
          partsCost,
          totalCost,
        },
        include: {
          partsUsed: {
            include: { sparePart: true },
          },
        },
      });
    });
  }

  /**
   * Memulai pengerjaan Work Order (Status beralih ke IN_PROGRESS).
   * Menegakkan Invariant TC-WKS-01:
   * Pemotongan stok kuantitas suku cadang secara atomik dalam prisma.$transaction.
   */
  async startWorkOrder(id: number) {
    return await this.prisma.$transaction(async (tx) => {
      const workOrder = await tx.workOrder.findUnique({
        where: { id },
        include: {
          partsUsed: {
            include: { sparePart: true },
          },
        },
      });

      if (!workOrder) {
        throw new NotFoundException(`Work Order dengan ID #${id} tidak ditemukan.`);
      }

      if (workOrder.status === WorkOrderStatus.IN_PROGRESS) {
        throw new BadRequestException('Work Order ini sudah dalam status IN_PROGRESS.');
      }

      if (
        workOrder.status === WorkOrderStatus.COMPLETED ||
        workOrder.status === WorkOrderStatus.CANCELLED
      ) {
        throw new BadRequestException('Work Order yang telah selesai atau dibatalkan tidak dapat dimulai.');
      }

      // 1. Validasi kecukupan seluruh stok suku cadang yang dialokasikan
      for (const part of workOrder.partsUsed) {
        if (part.sparePart.stockQuantity < part.quantity) {
          throw new ConflictException({
            code: 'INSUFFICIENT_SPARE_PART_STOCK',
            message: `Stok suku cadang '${part.sparePart.name}' (${part.sparePart.partNumber}) tidak mencukupi. Dibutuhkan: ${part.quantity}, Tersedia: ${part.sparePart.stockQuantity}.`,
          });
        }
      }

      // 2. Potong stok suku cadang secara atomik dan catat audit log mutasi
      for (const part of workOrder.partsUsed) {
        const newBalance = part.sparePart.stockQuantity - part.quantity;

        await tx.sparePart.update({
          where: { id: part.sparePartId },
          data: { stockQuantity: newBalance },
        });

        await tx.sparePartStockHistory.create({
          data: {
            sparePartId: part.sparePartId,
            type: StockAdjustmentType.CONSUMPTION_WORK_ORDER,
            quantityDelta: -part.quantity,
            balanceAfter: newBalance,
            referenceNote: `Alokasi suku cadang untuk pengerjaan Work Order #${workOrder.orderNumber}`,
          },
        });
      }

      // 3. Mutasikan status Work Order menjadi IN_PROGRESS
      return await tx.workOrder.update({
        where: { id },
        data: { status: WorkOrderStatus.IN_PROGRESS },
        include: {
          customer: true,
          vehicle: {
            include: {
              variant: {
                include: { model: { include: { brand: true } } },
              },
            },
          },
          assignedMechanic: {
            select: { id: true, fullName: true, email: true, role: true },
          },
          partsUsed: {
            include: { sparePart: true },
          },
        },
      });
    });
  }

  /**
   * Menyelesaikan pengerjaan Work Order (Status beralih ke COMPLETED).
   * Menginput ongkos kerja (laborCost), hasil diagnosa, tindakan teknis, dan total biaya.
   */
  async completeWorkOrder(id: number, dto: CompleteWorkOrderDto) {
    return await this.prisma.$transaction(async (tx) => {
      const workOrder = await tx.workOrder.findUnique({
        where: { id },
        include: { partsUsed: true },
      });

      if (!workOrder) {
        throw new NotFoundException(`Work Order dengan ID #${id} tidak ditemukan.`);
      }

      if (workOrder.status === WorkOrderStatus.COMPLETED) {
        throw new BadRequestException('Work Order ini sudah selesai sebelumnya.');
      }

      if (workOrder.status === WorkOrderStatus.CANCELLED) {
        throw new BadRequestException('Tidak dapat menyelesaikan Work Order yang telah dibatalkan.');
      }

      const laborCost = new Prisma.Decimal(dto.laborCost ?? 0);
      const partsCost = workOrder.partsCost;
      const totalCost = laborCost.add(partsCost);

      return await tx.workOrder.update({
        where: { id },
        data: {
          status: WorkOrderStatus.COMPLETED,
          diagnosticResult: dto.diagnosticResult,
          actionsTaken: dto.actionsTaken,
          laborCost,
          totalCost,
          completedAt: new Date(),
          currentMileage: dto.finalMileage ?? workOrder.currentMileage,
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
          assignedMechanic: {
            select: { id: true, fullName: true, email: true, role: true },
          },
          partsUsed: {
            include: { sparePart: true },
          },
        },
      });
    });
  }

  /**
   * Membatalkan Work Order (Status beralih ke CANCELLED).
   * Menegakkan Invariant TC-WKS-02:
   * Jika pengerjaan sebelumnya berstatus IN_PROGRESS, pulihkan seluruh stok suku cadang secara atomik.
   */
  async cancelWorkOrder(id: number) {
    return await this.prisma.$transaction(async (tx) => {
      const workOrder = await tx.workOrder.findUnique({
        where: { id },
        include: {
          partsUsed: {
            include: { sparePart: true },
          },
        },
      });

      if (!workOrder) {
        throw new NotFoundException(`Work Order dengan ID #${id} tidak ditemukan.`);
      }

      if (workOrder.status === WorkOrderStatus.COMPLETED) {
        throw new BadRequestException('Work Order yang telah selesai tidak dapat dibatalkan.');
      }

      if (workOrder.status === WorkOrderStatus.CANCELLED) {
        throw new BadRequestException('Work Order ini sudah dalam status dibatalkan.');
      }

      // Jika sebelumnya berstatus IN_PROGRESS, pulihkan stok suku cadang (Reversal)
      if (workOrder.status === WorkOrderStatus.IN_PROGRESS) {
        for (const part of workOrder.partsUsed) {
          const freshPart = await tx.sparePart.findUnique({
            where: { id: part.sparePartId },
          });

          if (freshPart) {
            const restoredBalance = freshPart.stockQuantity + part.quantity;

            await tx.sparePart.update({
              where: { id: freshPart.id },
              data: { stockQuantity: restoredBalance },
            });

            await tx.sparePartStockHistory.create({
              data: {
                sparePartId: freshPart.id,
                type: StockAdjustmentType.RESTOCK,
                quantityDelta: part.quantity,
                balanceAfter: restoredBalance,
                referenceNote: `Pemulihan stok akibat pembatalan Work Order #${workOrder.orderNumber}`,
              },
            });
          }
        }
      }

      return await tx.workOrder.update({
        where: { id },
        data: { status: WorkOrderStatus.CANCELLED },
        include: {
          customer: true,
          vehicle: true,
          assignedMechanic: {
            select: { id: true, fullName: true, email: true, role: true },
          },
          partsUsed: {
            include: { sparePart: true },
          },
        },
      });
    });
  }

  /**
   * Mengambil daftar Work Order dengan filter.
   */
  async getWorkOrders(query: WorkOrderQueryDto) {
    const where: Prisma.WorkOrderWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }
    if (query.customerId) {
      where.customerId = query.customerId;
    }
    if (query.vehicleId) {
      where.vehicleId = query.vehicleId;
    }
    if (query.assignedMechanicId) {
      where.assignedMechanicId = query.assignedMechanicId;
    }

    return await this.prisma.workOrder.findMany({
      where,
      orderBy: { scheduledDate: 'desc' },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
          },
        },
        assignedMechanic: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        partsUsed: {
          include: { sparePart: true },
        },
      },
    });
  }

  /**
   * Mengambil detail spesifik Work Order.
   */
  async getWorkOrderById(id: number) {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: {
              include: { model: { include: { brand: true } } },
            },
          },
        },
        assignedMechanic: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        partsUsed: {
          include: { sparePart: true },
        },
      },
    });

    if (!workOrder) {
      throw new NotFoundException(`Work Order dengan ID #${id} tidak ditemukan.`);
    }

    return workOrder;
  }

  /**
   * Mengambil daftar staf teknisi / mekanik bengkel (UserRole: WORKSHOP_STAFF atau ADMIN).
   */
  async getMechanics() {
    return await this.prisma.user.findMany({
      where: {
        role: { in: [UserRole.WORKSHOP_STAFF, UserRole.ADMIN] },
        isActive: true,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        phone: true,
      },
      orderBy: { fullName: 'asc' },
    });
  }

  /**
   * Mengambil ringkasan metrik KPI operasional bengkel.
   */
  async getWorkshopSummary() {
    const [activeWorkOrders, completedWorkOrders, totalPartsCount] =
      await Promise.all([
        this.prisma.workOrder.count({
          where: {
            status: { in: [WorkOrderStatus.REQUESTED, WorkOrderStatus.IN_PROGRESS, WorkOrderStatus.WAITING_PARTS] },
          },
        }),
        this.prisma.workOrder.count({
          where: { status: WorkOrderStatus.COMPLETED },
        }),
        this.prisma.sparePart.count(),
      ]);

    const allParts = await this.prisma.sparePart.findMany({
      select: { stockQuantity: true, minStockThreshold: true },
    });
    const lowStockCount = allParts.filter((p) => p.stockQuantity <= p.minStockThreshold).length;

    return {
      activeWorkOrders,
      completedWorkOrders,
      totalPartsCount,
      lowStockCount,
    };
  }
}
