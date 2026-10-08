import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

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
}
