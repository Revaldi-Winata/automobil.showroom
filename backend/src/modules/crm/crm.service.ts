import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { LeadStatus, LeadSource, UserRole } from '@prisma/client';
import { CreateLeadDto } from './dto/create-lead.dto';
import { CreateFollowUpDto } from './dto/create-follow-up.dto';
import { LeadQueryDto } from './dto/lead-query.dto';

@Injectable()
export class CrmService {
  constructor(private prisma: PrismaService) {}

  async findAllLeads(query?: LeadQueryDto, currentUser?: { id: number; role: UserRole }) {
    const where: any = {};

    if (query?.status) {
      where.status = query.status;
    }

    if (query?.source) {
      where.source = query.source;
    }

    if (query?.assignedSalesId) {
      where.assignedSalesId = query.assignedSalesId;
    } else if (currentUser?.role === UserRole.SALES) {
      // Sales reps see their assigned leads by default, or unassigned ones
      where.OR = [
        { assignedSalesId: currentUser.id },
        { assignedSalesId: null },
      ];
    }

    if (query?.search) {
      const q = query.search.trim();
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { customer: { fullName: { contains: q } } },
            { customer: { phone: { contains: q } } },
            { notes: { contains: q } },
          ],
        },
      ];
    }

    return this.prisma.lead.findMany({
      where,
      include: {
        customer: true,
        assignedSales: { select: { id: true, fullName: true, email: true, phone: true } },
        inquiries: true,
        followUps: { orderBy: { createdAt: 'desc' } },
        quotations: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findLeadById(id: number) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        customer: true,
        assignedSales: { select: { id: true, fullName: true, email: true, phone: true } },
        inquiries: true,
        followUps: { orderBy: { createdAt: 'desc' } },
        quotations: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead dengan ID ${id} tidak ditemukan`);
    }

    return lead;
  }

  async createLead(dto: CreateLeadDto) {
    let customerId = dto.customerId;

    if (!customerId && dto.phone) {
      let customer = await this.prisma.customer.findFirst({
        where: { phone: dto.phone },
      });

      if (!customer) {
        customer = await this.prisma.customer.create({
          data: {
            fullName: dto.customerName,
            phone: dto.phone,
            email: dto.email,
          },
        });
      }
      customerId = customer.id;
    }

    if (!customerId) {
      const newCustomer = await this.prisma.customer.create({
        data: {
          fullName: dto.customerName || 'VIP Prospect',
          phone: dto.phone || '081299998888',
          email: dto.email,
        },
      });
      customerId = newCustomer.id;
    }

    let assignedSalesId = dto.assignedSalesId;
    if (!assignedSalesId) {
      const defaultSales = await this.prisma.user.findFirst({
        where: { role: UserRole.SALES, isActive: true },
      });
      if (defaultSales) {
        assignedSalesId = defaultSales.id;
      }
    }

    const lead = await this.prisma.lead.create({
      data: {
        customerId,
        source: dto.source || LeadSource.WEBSITE_CATALOG,
        status: LeadStatus.LEAD,
        budgetRange: dto.budgetRange ? Number(dto.budgetRange) : undefined,
        notes: dto.notes,
        assignedSalesId,
      },
      include: {
        customer: true,
        assignedSales: { select: { id: true, fullName: true, email: true, phone: true } },
        inquiries: true,
        followUps: true,
      },
    });

    // Create initial inquiry record if notes provided
    if (dto.notes) {
      await this.prisma.inquiry.create({
        data: {
          leadId: lead.id,
          inquiryNotes: dto.notes,
          isAnswered: false,
        },
      });
    }

    return lead;
  }

  async assignLead(id: number, assignedSalesId: number) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) {
      throw new NotFoundException(`Lead dengan ID ${id} tidak ditemukan`);
    }

    const salesUser = await this.prisma.user.findUnique({
      where: { id: assignedSalesId },
    });
    if (!salesUser) {
      throw new NotFoundException(`Staff Sales dengan ID ${assignedSalesId} tidak ditemukan`);
    }

    return this.prisma.lead.update({
      where: { id },
      data: { assignedSalesId },
      include: {
        customer: true,
        assignedSales: { select: { id: true, fullName: true, email: true, phone: true } },
      },
    });
  }

  async updateLeadStatus(id: number, status: LeadStatus, notes?: string) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) {
      throw new NotFoundException(`Lead dengan ID ${id} tidak ditemukan`);
    }

    const updated = await this.prisma.lead.update({
      where: { id },
      data: { status },
      include: {
        customer: true,
        assignedSales: { select: { id: true, fullName: true, email: true, phone: true } },
      },
    });

    if (notes) {
      await this.prisma.followUp.create({
        data: {
          leadId: id,
          scheduledDate: new Date(),
          actualDate: new Date(),
          notes,
          outcomeStatus: `Tahapan diubah ke ${status}`,
        },
      });
    }

    return updated;
  }

  async createFollowUp(leadId: number, dto: CreateFollowUpDto) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) {
      throw new NotFoundException(`Lead dengan ID ${leadId} tidak ditemukan`);
    }

    return this.prisma.followUp.create({
      data: {
        leadId,
        scheduledDate: new Date(dto.scheduledDate),
        actualDate: dto.actualDate ? new Date(dto.actualDate) : undefined,
        notes: dto.notes,
        outcomeStatus: dto.outcomeStatus,
      },
    });
  }

  async getFollowUps(leadId: number) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) {
      throw new NotFoundException(`Lead dengan ID ${leadId} tidak ditemukan`);
    }

    return this.prisma.followUp.findMany({
      where: { leadId },
      orderBy: { scheduledDate: 'desc' },
    });
  }
}
