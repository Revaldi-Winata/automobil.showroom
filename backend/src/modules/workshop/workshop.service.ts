import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { WorkOrderStatus } from '@prisma/client';

@Injectable()
export class WorkshopService {
  constructor(private prisma: PrismaService) {}

  async findAllWorkOrders() {
    return this.prisma.workOrder.findMany({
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
      orderBy: { scheduledDate: 'desc' },
    });
  }

  async createWorkOrder(data: {
    customerName?: string;
    phone?: string;
    vehicleId?: number;
    currentMileage?: number;
    customerComplaint: string;
    diagnosticResult?: string;
    assignedMechanicId?: number;
    scheduledDate?: string | Date;
  }) {
    let customerId = 1;
    if (data.phone) {
      let cust = await this.prisma.customer.findFirst({
        where: { phone: data.phone },
      });
      if (!cust) {
        cust = await this.prisma.customer.create({
          data: {
            fullName: data.customerName || 'Service Client',
            phone: data.phone,
          },
        });
      }
      customerId = cust.id;
    } else {
      const firstCust = await this.prisma.customer.findFirst();
      if (firstCust) customerId = firstCust.id;
    }

    let vehicleId = data.vehicleId;
    if (!vehicleId) {
      const firstVehicle = await this.prisma.vehicle.findFirst();
      vehicleId = firstVehicle?.id || 1;
    }

    const orderNumber = `WO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    return this.prisma.workOrder.create({
      data: {
        orderNumber,
        customerId,
        vehicleId,
        currentMileage: data.currentMileage || 1250,
        customerComplaint: data.customerComplaint,
        diagnosticResult: data.diagnosticResult,
        assignedMechanicId: data.assignedMechanicId,
        scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : new Date(),
        status: WorkOrderStatus.IN_PROGRESS,
      },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: { include: { model: true } },
          },
        },
        assignedMechanic: { select: { id: true, fullName: true } },
      },
    });
  }

  async updateStatus(id: number, status: WorkOrderStatus) {
    return this.prisma.workOrder.update({
      where: { id },
      data: {
        status,
        completedAt: status === WorkOrderStatus.COMPLETED ? new Date() : undefined,
      },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: { include: { model: true } },
          },
        },
        assignedMechanic: { select: { id: true, fullName: true } },
      },
    });
  }
}
