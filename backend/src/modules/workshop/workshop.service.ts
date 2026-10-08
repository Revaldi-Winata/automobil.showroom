import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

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
}
