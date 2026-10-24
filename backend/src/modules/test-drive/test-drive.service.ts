import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { TestDriveStatus } from '@prisma/client';

@Injectable()
export class TestDriveService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.testDrive.findMany({
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: {
              include: { model: true },
            },
          },
        },
        assignedSales: { select: { id: true, fullName: true, phone: true } },
      },
      orderBy: { scheduledDate: 'desc' },
    });
  }

  async create(data: {
    vehicleId: number;
    scheduledDate: string | Date;
    customerName?: string;
    phone?: string;
    email?: string;
    driverLicenseNo?: string;
    salesNotes?: string;
    customerId?: number;
    userId?: number;
  }) {
    let customerId = data.customerId;

    if (!customerId && data.userId) {
      const customerByUser = await this.prisma.customer.findUnique({
        where: { userId: data.userId },
      });
      if (customerByUser) {
        customerId = customerByUser.id;
      }
    }

    if (!customerId && data.phone) {
      let customer = await this.prisma.customer.findFirst({
        where: { phone: data.phone },
      });
      if (!customer) {
        customer = await this.prisma.customer.create({
          data: {
            fullName: data.customerName || 'Customer Client',
            phone: data.phone,
            email: data.email,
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
            fullName: data.customerName || 'VIP Customer',
            phone: data.phone || '081299998888',
            email: data.email || 'customer@automobil.local',
          },
        });
        customerId = newCust.id;
      }
    }

    // Assign default sales representative if available
    const salesRep = await this.prisma.user.findFirst({
      where: { role: 'SALES' },
    });

    return this.prisma.testDrive.create({
      data: {
        customerId,
        vehicleId: Number(data.vehicleId),
        scheduledDate: new Date(data.scheduledDate),
        driverLicenseNo: data.driverLicenseNo || 'SIM-A-VERIFIED',
        salesNotes: data.salesNotes,
        assignedSalesId: salesRep?.id,
        status: TestDriveStatus.CONFIRMED,
      },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: {
              include: { model: true },
            },
          },
        },
        assignedSales: { select: { id: true, fullName: true, phone: true } },
      },
    });
  }

  async updateStatus(id: number, status: TestDriveStatus) {
    return this.prisma.testDrive.update({
      where: { id },
      data: {
        status,
        completedAt: status === TestDriveStatus.COMPLETED ? new Date() : undefined,
      },
      include: {
        customer: true,
        vehicle: {
          include: {
            variant: {
              include: { model: true },
            },
          },
        },
        assignedSales: { select: { id: true, fullName: true, phone: true } },
      },
    });
  }
}
