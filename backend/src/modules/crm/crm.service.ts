import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class CrmService {
  constructor(private prisma: PrismaService) {}

  async findAllLeads() {
    return this.prisma.lead.findMany({
      include: {
        customer: true,
        assignedSales: { select: { id: true, fullName: true, email: true } },
        inquiries: true,
        followUps: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
