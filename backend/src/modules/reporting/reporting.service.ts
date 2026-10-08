import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class ReportingService {
  constructor(private prisma: PrismaService) {}

  async getExecutiveKpi() {
    const totalVehicles = await this.prisma.vehicle.count();
    const availableVehicles = await this.prisma.vehicle.count({
      where: { status: 'AVAILABLE' },
    });
    const totalOrders = await this.prisma.salesOrder.count();
    const totalLeads = await this.prisma.lead.count();
    const activeWorkOrders = await this.prisma.workOrder.count({
      where: { status: { in: ['REQUESTED', 'IN_PROGRESS', 'WAITING_PARTS'] } },
    });

    return {
      kpi: {
        totalVehicles,
        availableVehicles,
        totalOrders,
        totalLeads,
        activeWorkOrders,
      },
      recentActivity: [
        { title: 'New lead incoming', time: '10 menit lalu', type: 'lead' },
        { title: 'Test drive confirmed', time: '25 menit lalu', type: 'test-drive' },
        { title: 'Booking fee received', time: '1 jam lalu', type: 'finance' },
      ],
    };
  }
}
