import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { LeadStatus } from '@prisma/client';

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

  async createLead(data: {
    customerName: string;
    phone: string;
    email?: string;
    budgetRange?: number;
    notes?: string;
    assignedSalesId?: number;
  }) {
    let customer = await this.prisma.customer.findFirst({
      where: { phone: data.phone },
    });

    if (!customer) {
      customer = await this.prisma.customer.create({
        data: {
          fullName: data.customerName,
          phone: data.phone,
          email: data.email,
        },
      });
    }

    return this.prisma.lead.create({
      data: {
        customerId: customer.id,
        budgetRange: data.budgetRange,
        notes: data.notes,
        assignedSalesId: data.assignedSalesId,
        status: LeadStatus.LEAD,
      },
      include: {
        customer: true,
        assignedSales: { select: { id: true, fullName: true, email: true } },
      },
    });
  }

  async updateLeadStatus(id: number, status: LeadStatus) {
    return this.prisma.lead.update({
      where: { id },
      data: { status },
      include: {
        customer: true,
        assignedSales: { select: { id: true, fullName: true, email: true } },
      },
    });
  }
}
