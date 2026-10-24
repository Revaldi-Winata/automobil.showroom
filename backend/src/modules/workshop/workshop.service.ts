import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import {
  WorkOrderStatus,
  StockAdjustmentType,
} from '@prisma/client';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { AddWorkOrderPartDto } from './dto/add-work-order-part.dto';
import { CompleteWorkOrderDto } from './dto/complete-work-order.dto';

@Injectable()
export class WorkshopService {
  constructor(private prisma: PrismaService) {}

  async findAllWorkOrders(status?: WorkOrderStatus) {
    return this.prisma.workOrder.findMany({
      where: status ? { status } : undefined,
      include: {
        customer: true,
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
        assignedMechanic: { select: { id: true, fullName: true, role: true } },
        partsUsed: {
          include: {
            sparePart: {
              include: { category: true },
            },
          },
        },
      },
      orderBy: { scheduledDate: 'desc' },
    });
  }

  async findWorkOrderById(id: number) {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id },
      include: {
        customer: true,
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
        assignedMechanic: { select: { id: true, fullName: true, role: true, email: true } },
        partsUsed: {
          include: {
            sparePart: {
              include: { category: true },
            },
          },
        },
        payments: true,
      },
    });

    if (!workOrder) {
      throw new NotFoundException(`Surat Perintah Kerja (Work Order) #${id} tidak ditemukan`);
    }

    return workOrder;
  }

  async createWorkOrder(data: CreateWorkOrderDto) {
    let customerId = data.customerId;

    if (!customerId) {
      if (data.phone) {
        let cust = await this.prisma.customer.findFirst({
          where: { phone: data.phone },
        });
        if (!cust) {
          cust = await this.prisma.customer.create({
            data: {
              fullName: data.customerName || 'Klien Servis Bengkel',
              phone: data.phone,
            },
          });
        }
        customerId = cust.id;
      } else {
        const firstCust = await this.prisma.customer.findFirst();
        customerId = firstCust?.id || 1;
      }
    }

    let vehicleId = data.vehicleId;
    if (!vehicleId) {
      const firstVehicle = await this.prisma.vehicle.findFirst();
      vehicleId = firstVehicle?.id || 1;
    }

    const orderNumber = `WO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const initialLabor = data.laborCost ? Number(data.laborCost) : 0;

    return this.prisma.workOrder.create({
      data: {
        orderNumber,
        customerId,
        vehicleId,
        currentMileage: data.currentMileage || 5000,
        customerComplaint: data.customerComplaint,
        diagnosticResult: data.diagnosticResult,
        laborCost: initialLabor,
        partsCost: 0,
        totalCost: initialLabor,
        assignedMechanicId: data.assignedMechanicId,
        scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : new Date(),
        status: data.status || WorkOrderStatus.IN_PROGRESS,
      },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: { include: { model: true } },
          },
        },
        assignedMechanic: { select: { id: true, fullName: true } },
        partsUsed: {
          include: { sparePart: true },
        },
      },
    });
  }

  /**
   * Attach spare parts to Work Order and recalculate partsCost and totalCost
   */
  async addPartToWorkOrder(workOrderId: number, data: AddWorkOrderPartDto) {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: { partsUsed: true },
    });

    if (!workOrder) {
      throw new NotFoundException(`Work Order #${workOrderId} tidak ditemukan`);
    }

    if (workOrder.status === WorkOrderStatus.COMPLETED) {
      throw new BadRequestException('Tidak dapat menambah suku cadang pada Work Order yang sudah selesai (COMPLETED)');
    }

    const sparePart = await this.prisma.sparePart.findUnique({
      where: { id: data.sparePartId },
    });

    if (!sparePart) {
      throw new NotFoundException(`Suku cadang dengan ID ${data.sparePartId} tidak ditemukan`);
    }

    const unitPrice = data.unitPrice !== undefined ? Number(data.unitPrice) : Number(sparePart.unitPrice);
    const subtotal = unitPrice * data.quantity;

    // Check if part already exists in workOrder
    const existingPart = workOrder.partsUsed.find((p) => p.sparePartId === data.sparePartId);

    if (existingPart) {
      const newQty = existingPart.quantity + data.quantity;
      const newSubtotal = unitPrice * newQty;
      await this.prisma.workOrderPart.update({
        where: { id: existingPart.id },
        data: {
          quantity: newQty,
          unitPrice,
          subtotal: newSubtotal,
        },
      });
    } else {
      await this.prisma.workOrderPart.create({
        data: {
          workOrderId,
          sparePartId: data.sparePartId,
          quantity: data.quantity,
          unitPrice,
          subtotal,
        },
      });
    }

    // Recalculate partsCost & totalCost on WorkOrder
    const allParts = await this.prisma.workOrderPart.findMany({
      where: { workOrderId },
    });
    const partsCost = allParts.reduce((acc, p) => acc + Number(p.subtotal), 0);
    const laborCost = Number(workOrder.laborCost || 0);
    const totalCost = laborCost + partsCost;

    return this.prisma.workOrder.update({
      where: { id: workOrderId },
      data: {
        partsCost,
        totalCost,
      },
      include: {
        partsUsed: {
          include: { sparePart: true },
        },
        customer: true,
        vehicle: true,
      },
    });
  }

  async removePartFromWorkOrder(workOrderId: number, workOrderPartId: number) {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
    });

    if (!workOrder) {
      throw new NotFoundException(`Work Order #${workOrderId} tidak ditemukan`);
    }

    if (workOrder.status === WorkOrderStatus.COMPLETED) {
      throw new BadRequestException('Tidak dapat menghapus suku cadang pada Work Order yang sudah selesai');
    }

    await this.prisma.workOrderPart.delete({
      where: { id: workOrderPartId },
    });

    // Recalculate costs
    const allParts = await this.prisma.workOrderPart.findMany({
      where: { workOrderId },
    });
    const partsCost = allParts.reduce((acc, p) => acc + Number(p.subtotal), 0);
    const laborCost = Number(workOrder.laborCost || 0);
    const totalCost = laborCost + partsCost;

    return this.prisma.workOrder.update({
      where: { id: workOrderId },
      data: {
        partsCost,
        totalCost,
      },
      include: {
        partsUsed: {
          include: { sparePart: true },
        },
        customer: true,
        vehicle: true,
      },
    });
  }

  async assignMechanic(workOrderId: number, mechanicId: number) {
    const mechanic = await this.prisma.user.findUnique({
      where: { id: mechanicId },
    });

    if (!mechanic) {
      throw new NotFoundException(`Teknisi / Mekanik dengan ID ${mechanicId} tidak ditemukan`);
    }

    return this.prisma.workOrder.update({
      where: { id: workOrderId },
      data: { assignedMechanicId: mechanicId },
      include: {
        assignedMechanic: { select: { id: true, fullName: true, role: true } },
      },
    });
  }

  async updateStatus(id: number, status: WorkOrderStatus) {
    if (status === WorkOrderStatus.COMPLETED) {
      return this.completeWorkOrder(id);
    }

    return this.prisma.workOrder.update({
      where: { id },
      data: { status },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: { include: { model: true } },
          },
        },
        assignedMechanic: { select: { id: true, fullName: true } },
        partsUsed: {
          include: { sparePart: true },
        },
      },
    });
  }

  /**
   * Complete Work Order atomically (TC-WKS-01, TC-WKS-02):
   * Validates spare parts stock availability.
   * If stock is insufficient, rejects with BadRequestException (TC-WKS-02).
   * Atomically decrements inventory, creates stock history log, and sets status to COMPLETED.
   */
  async completeWorkOrder(id: number, data?: CompleteWorkOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      const workOrder = await tx.workOrder.findUnique({
        where: { id },
        include: {
          partsUsed: {
            include: { sparePart: true },
          },
          vehicle: true,
          customer: true,
          assignedMechanic: true,
        },
      });

      if (!workOrder) {
        throw new NotFoundException(`Work Order #${id} tidak ditemukan`);
      }

      if (workOrder.status === WorkOrderStatus.COMPLETED) {
        throw new BadRequestException('Work order is already completed');
      }

      // Validate stock for all parts before performing mutations (TC-WKS-02)
      for (const partItem of workOrder.partsUsed) {
        const sparePart = await tx.sparePart.findUnique({
          where: { id: partItem.sparePartId },
        });

        if (!sparePart) {
          throw new NotFoundException(`Suku cadang #${partItem.sparePartId} tidak ditemukan`);
        }

        if (sparePart.stockQuantity < partItem.quantity) {
          throw new BadRequestException(
            `Insufficient spare part stock: Suku cadang "${sparePart.name}" (${sparePart.partNumber}) memerlukan ${partItem.quantity} unit, namun stok tersedia hanya ${sparePart.stockQuantity} unit`,
          );
        }
      }

      // Atomically decrement stock and record SparePartStockHistory (TC-WKS-01)
      for (const partItem of workOrder.partsUsed) {
        const sparePart = await tx.sparePart.findUnique({
          where: { id: partItem.sparePartId },
        });

        if (sparePart) {
          const newBalance = sparePart.stockQuantity - partItem.quantity;

          await tx.sparePart.update({
            where: { id: sparePart.id },
            data: {
              stockQuantity: { decrement: partItem.quantity },
            },
          });

          await tx.sparePartStockHistory.create({
            data: {
              sparePartId: sparePart.id,
              type: StockAdjustmentType.CONSUMPTION_WORK_ORDER,
              quantityDelta: -partItem.quantity,
              balanceAfter: newBalance,
              referenceNote: `WO #${workOrder.orderNumber} - Selesai Pengerjaan Bengkel`,
            },
          });
        }
      }

      // Calculate total cost
      const laborCost =
        data?.laborCost !== undefined
          ? Number(data.laborCost)
          : Number(workOrder.laborCost || 0);

      const partsCost = workOrder.partsUsed.reduce(
        (sum, p) => sum + Number(p.subtotal),
        0,
      );
      const totalCost = laborCost + partsCost;

      // Update vehicle odometer if service mileage is higher
      if (workOrder.currentMileage && workOrder.vehicle) {
        if (workOrder.currentMileage > (workOrder.vehicle.odometer || 0)) {
          await tx.vehicle.update({
            where: { id: workOrder.vehicleId },
            data: { odometer: workOrder.currentMileage },
          });
        }
      }

      // Mark Work Order as COMPLETED
      return tx.workOrder.update({
        where: { id },
        data: {
          status: WorkOrderStatus.COMPLETED,
          completedAt: new Date(),
          laborCost,
          partsCost,
          totalCost,
          diagnosticResult: data?.diagnosticResult ?? workOrder.diagnosticResult,
          actionsTaken: data?.actionsTaken ?? workOrder.actionsTaken,
        },
        include: {
          customer: true,
          vehicle: {
            include: {
              variant: { include: { model: true } },
            },
          },
          assignedMechanic: { select: { id: true, fullName: true } },
          partsUsed: {
            include: { sparePart: true },
          },
        },
      });
    });
  }
}
