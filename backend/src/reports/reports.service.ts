import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ReportFilterDto } from './dto/report-filter.dto';

/**
 * Service untuk mengelola analitik bisnis, agregasi KPI eksekutif,
 * dan penyusunan 15 laporan operasional dealer terpadu (Modul 11).
 */
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper internal untuk memvalidasi dan memformat rentang tanggal Prisma (DateTime filter).
   */
  private buildDateFilter(startDate?: string, endDate?: string) {
    if (!startDate && !endDate) return undefined;
    const filter: { gte?: Date; lte?: Date } = {};
    if (startDate) {
      filter.gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.lte = end;
    }
    return filter;
  }

  /**
   * Mengambil ringkasan Executive KPI Telemetry untuk konsol dasbor eksekutif dan manajemen.
   * Mengonsolidasikan data dari penjualan, CRM pipeline, stok unit showroom, keuangan, dan bengkel.
   */
  async getExecutiveKpi(filter: ReportFilterDto) {
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);

    // 1. Agregasi Penjualan & Sales Orders
    const salesOrders = await this.prisma.salesOrder.findMany({
      where: {
        createdAt: dateFilter,
      },
      select: {
        id: true,
        totalOrderPrice: true,
        totalPaidAmount: true,
        outstandingBalance: true,
        status: true,
      },
    });

    const totalOrdersCount = salesOrders.length;
    const paidOrders = salesOrders.filter((o) => o.status === 'PAID' || o.status === 'DELIVERED');
    const totalSalesRevenue = paidOrders.reduce((sum, o) => sum + Number(o.totalOrderPrice), 0);
    const totalCollectedCash = salesOrders.reduce((sum, o) => sum + Number(o.totalPaidAmount), 0);
    const totalReceivables = salesOrders.reduce((sum, o) => sum + Number(o.outstandingBalance), 0);

    // 2. Telemetri Inventaris Kendaraan Fisik
    const vehicles = await this.prisma.vehicle.findMany({
      select: {
        id: true,
        status: true,
        price: true,
      },
    });
    const totalInventoryCount = vehicles.length;
    const availableUnitsCount = vehicles.filter((v) => v.status === 'AVAILABLE').length;
    const reservedUnitsCount = vehicles.filter((v) => v.status === 'RESERVED').length;
    const soldUnitsCount = vehicles.filter((v) => v.status === 'SOLD').length;
    const totalAssetValuation = vehicles
      .filter((v) => v.status === 'AVAILABLE' || v.status === 'RESERVED')
      .reduce((sum, v) => sum + Number(v.price), 0);

    // 3. Telemetri CRM Leads Funnel
    const leads = await this.prisma.lead.findMany({
      where: { createdAt: dateFilter },
      select: { status: true },
    });
    const totalLeadsCount = leads.length;
    const activeLeadsCount = leads.filter(
      (l) => l.status !== 'SOLD' && l.status !== 'LOST',
    ).length;
    const closedWonLeadsCount = leads.filter((l) => l.status === 'SOLD').length;
    const leadConversionRate =
      totalLeadsCount > 0 ? ((closedWonLeadsCount / totalLeadsCount) * 100).toFixed(1) : '0.0';

    // 4. Telemetri Bengkel (Workshop & Service Operations)
    const workOrders = await this.prisma.workOrder.findMany({
      where: { createdAt: dateFilter },
      select: {
        id: true,
        status: true,
        laborCost: true,
        totalCost: true,
      },
    });
    const totalWorkOrders = workOrders.length;
    const activeWorkOrders = workOrders.filter(
      (w) => w.status === 'IN_PROGRESS' || w.status === 'WAITING_PARTS',
    ).length;
    const completedWorkOrders = workOrders.filter((w) => w.status === 'COMPLETED').length;
    const workshopRevenue = workOrders
      .filter((w) => w.status === 'COMPLETED')
      .reduce((sum, w) => sum + Number(w.totalCost), 0);

    // 5. Telemetri Suku Cadang & Low Stock Alert
    const spareParts = await this.prisma.sparePart.findMany({
      select: {
        id: true,
        stockQuantity: true,
        minStockThreshold: true,
      },
    });
    const lowStockPartsCount = spareParts.filter(
      (p) => p.stockQuantity <= p.minStockThreshold,
    ).length;

    // 6. Test Drive & After-Sales Handovers
    const testDrivesCount = await this.prisma.testDrive.count({
      where: { scheduledDate: dateFilter },
    });
    const completedHandoversCount = await this.prisma.vehicleHandover.count({
      where: { status: 'COMPLETED', createdAt: dateFilter },
    });
    const activeWarrantiesCount = await this.prisma.warranty.count({
      where: { status: 'ACTIVE' },
    });

    return {
      kpi: {
        financial: {
          totalSalesRevenue,
          totalCollectedCash,
          totalReceivables,
          workshopRevenue,
          consolidatedRevenue: totalSalesRevenue + workshopRevenue,
        },
        sales: {
          totalOrdersCount,
          completedOrdersCount: paidOrders.length,
          conversionRatePercent: Number(leadConversionRate),
          totalLeadsCount,
          activeLeadsCount,
          closedWonLeadsCount,
          testDrivesCount,
        },
        inventory: {
          totalUnits: totalInventoryCount,
          availableUnits: availableUnitsCount,
          reservedUnits: reservedUnitsCount,
          soldUnits: soldUnitsCount,
          totalAssetValuation,
        },
        workshop: {
          totalWorkOrders,
          activeWorkOrders,
          completedWorkOrders,
          lowStockPartsCount,
        },
        afterSales: {
          completedHandoversCount,
          activeWarrantiesCount,
        },
      },
      generatedAt: new Date().toISOString(),
    };
  }

  // ==========================================
  // 15 OPERATIONAL REPORTS IMPLEMENTATION
  // ==========================================

  /**
   * 1. Laporan Transaksi Penjualan (Sales Transactions Report)
   */
  async getSalesReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.createdAt = dateFilter;
    if (filter.status) where.status = filter.status;
    if (filter.salesRepId) where.salesId = filter.salesRepId;
    if (filter.customerId) where.customerId = filter.customerId;

    const items = await this.prisma.salesOrder.findMany({
      where,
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
        sales: true,
      },
      orderBy: { createdAt: 'desc' },
      take: filter.limit || 50,
      skip: ((filter.page || 1) - 1) * (filter.limit || 50),
    });

    const total = await this.prisma.salesOrder.count({ where });

    return {
      reportType: 'sales',
      meta: { total, page: filter.page || 1, limit: filter.limit || 50 },
      data: items.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customer.fullName,
        customerPhone: o.customer.phone,
        vehicleName: `${o.vehicle.variant.model.brand.name} ${o.vehicle.variant.model.name} ${o.vehicle.variant.name}`,
        vin: o.vehicle.vin,
        salesRep: o.sales?.fullName || 'Belum Ditugaskan',
        totalPrice: Number(o.totalOrderPrice),
        paidAmount: Number(o.totalPaidAmount),
        balance: Number(o.outstandingBalance),
        status: o.status,
        date: o.createdAt.toISOString(),
      })),
    };
  }

  /**
   * 2. Laporan Kinerja Tenaga Penjual (Sales Performance Report)
   */
  async getSalesPerformanceReport(filter: ReportFilterDto) {
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);

    const salesUsers = await this.prisma.user.findMany({
      where: { role: 'SALES' },
      include: {
        assignedLeads: {
          where: dateFilter ? { createdAt: dateFilter } : undefined,
        },
        assignedTestDrives: {
          where: dateFilter ? { scheduledDate: dateFilter } : undefined,
        },
        salesOrders: {
          where: dateFilter ? { createdAt: dateFilter } : undefined,
        },
      },
    });

    const data = salesUsers.map((u) => {
      const totalLeads = u.assignedLeads.length;
      const closedDeals = u.salesOrders.filter((o) => o.status === 'PAID' || o.status === 'DELIVERED').length;
      const totalRevenue = u.salesOrders
        .filter((o) => o.status === 'PAID' || o.status === 'DELIVERED')
        .reduce((sum, o) => sum + Number(o.totalOrderPrice), 0);
      const conversionRate = totalLeads > 0 ? ((closedDeals / totalLeads) * 100).toFixed(1) : '0.0';

      return {
        salesRepId: u.id,
        salesName: u.fullName,
        email: u.email,
        totalLeadsHandled: totalLeads,
        testDrivesConducted: u.assignedTestDrives.length,
        ordersGenerated: u.salesOrders.length,
        closedDeals,
        conversionRatePercent: Number(conversionRate),
        totalRevenueGenerated: totalRevenue,
      };
    });

    return {
      reportType: 'sales-performance',
      meta: { total: data.length },
      data,
    };
  }

  /**
   * 3. Laporan Funnel Pipeline CRM (Sales Pipeline Funnel Report)
   */
  async getSalesPipelineReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.createdAt = dateFilter;
    if (filter.salesRepId) where.assignedSalesId = filter.salesRepId;

    const leads = await this.prisma.lead.findMany({
      where,
      include: {
        customer: true,
        assignedSales: true,
        inquiries: true,
        followUps: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const stageCounts: Record<string, number> = {
      LEAD: 0,
      INQUIRY: 0,
      CONTACTED: 0,
      INTERESTED: 0,
      NEGOTIATION: 0,
      BOOKING: 0,
      SOLD: 0,
      LOST: 0,
    };

    leads.forEach((l) => {
      if (stageCounts[l.status] !== undefined) {
        stageCounts[l.status]++;
      }
    });

    return {
      reportType: 'sales-pipeline',
      meta: { totalLeads: leads.length },
      funnelSummary: stageCounts,
      data: leads.slice(0, filter.limit || 50).map((l) => ({
        leadId: l.id,
        customerName: l.customer.fullName,
        customerPhone: l.customer.phone,
        status: l.status,
        source: l.source,
        estimatedBudget: l.budgetRange ? Number(l.budgetRange) : null,
        assignedSales: l.assignedSales?.fullName || 'Belum Ditugaskan',
        inquiriesCount: l.inquiries.length,
        followUpsCount: l.followUps.length,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }

  /**
   * 4. Laporan Stok & Perputaran Unit Showroom (Inventory Report)
   */
  async getInventoryReport(filter: ReportFilterDto) {
    const where: any = {};
    if (filter.status) where.status = filter.status;
    if (filter.brandId) where.variant = { model: { brandId: filter.brandId } };
    if (filter.modelId) where.variant = { modelId: filter.modelId };

    const vehicles = await this.prisma.vehicle.findMany({
      where,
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
      orderBy: { createdAt: 'desc' },
      take: filter.limit || 50,
      skip: ((filter.page || 1) - 1) * (filter.limit || 50),
    });

    const total = await this.prisma.vehicle.count({ where });

    return {
      reportType: 'inventory',
      meta: { total, page: filter.page || 1, limit: filter.limit || 50 },
      data: vehicles.map((v) => {
        const daysInInventory = Math.floor(
          (new Date().getTime() - new Date(v.createdAt).getTime()) / (1000 * 3600 * 24),
        );
        return {
          vehicleId: v.id,
          vin: v.vin,
          brand: v.variant.model.brand.name,
          model: v.variant.model.name,
          variant: v.variant.name,
          color: v.color,
          year: v.manufactureYear,
          status: v.status,
          price: Number(v.price),
          daysInInventory,
          odometerKm: v.odometer,
        };
      }),
    };
  }

  /**
   * 5. Laporan Data & Segmentasi Pelanggan (Customer Report)
   */
  async getCustomersReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.createdAt = dateFilter;

    const customers = await this.prisma.customer.findMany({
      where,
      include: {
        salesOrders: true,
        bookings: true,
        testDrives: true,
        workOrders: true,
      },
      orderBy: { createdAt: 'desc' },
      take: filter.limit || 50,
      skip: ((filter.page || 1) - 1) * (filter.limit || 50),
    });

    const total = await this.prisma.customer.count({ where });

    return {
      reportType: 'customers',
      meta: { total, page: filter.page || 1, limit: filter.limit || 50 },
      data: customers.map((c) => {
        const totalPurchases = c.salesOrders.reduce((sum, o) => sum + Number(o.totalPaidAmount), 0);
        const segment = totalPurchases > 1_000_000_000 ? 'VIP Platinum' : totalPurchases > 0 ? 'Active Buyer' : 'Prospect';
        return {
          customerId: c.id,
          fullName: c.fullName,
          email: c.email || '-',
          phone: c.phone,
          city: c.city || '-',
          segment,
          totalPurchases,
          ordersCount: c.salesOrders.length,
          bookingsCount: c.bookings.length,
          testDrivesCount: c.testDrives.length,
          workshopVisits: c.workOrders.length,
          joinedAt: c.createdAt.toISOString(),
        };
      }),
    };
  }

  /**
   * 6. Laporan Minat & Pertanyaan Masuk (Inquiries Report)
   */
  async getInquiriesReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.createdAt = dateFilter;

    const inquiries = await this.prisma.inquiry.findMany({
      where,
      include: {
        lead: {
          include: {
            customer: true,
            assignedSales: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: filter.limit || 50,
    });

    return {
      reportType: 'inquiries',
      meta: { total: inquiries.length },
      data: inquiries.map((i) => ({
        inquiryId: i.id,
        customerName: i.lead.customer.fullName,
        customerPhone: i.lead.customer.phone,
        leadSource: i.lead.source,
        inquiryNotes: i.inquiryNotes,
        isAnswered: i.isAnswered,
        assignedSales: i.lead.assignedSales?.fullName || 'Belum Ditugaskan',
        createdAt: i.createdAt.toISOString(),
      })),
    };
  }

  /**
   * 7. Laporan Pelaksanaan & Konversi Uji Kendara (Test Drive Report)
   */
  async getTestDrivesReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.scheduledDate = dateFilter;
    if (filter.status) where.status = filter.status;
    if (filter.salesRepId) where.assignedSalesId = filter.salesRepId;

    const testDrives = await this.prisma.testDrive.findMany({
      where,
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
        assignedSales: true,
      },
      orderBy: { scheduledDate: 'desc' },
    });

    const completed = testDrives.filter((t) => t.status === 'COMPLETED').length;
    const completionRate = testDrives.length > 0 ? ((completed / testDrives.length) * 100).toFixed(1) : '0.0';

    return {
      reportType: 'test-drives',
      meta: {
        total: testDrives.length,
        completed,
        completionRatePercent: Number(completionRate),
      },
      data: testDrives.map((t) => ({
        testDriveId: t.id,
        customerName: t.customer.fullName,
        vehicle: `${t.vehicle.variant.model.brand.name} ${t.vehicle.variant.model.name}`,
        scheduledDate: t.scheduledDate.toISOString(),
        status: t.status,
        licenseNumber: t.driverLicenseNo || '-',
        salesRep: t.assignedSales?.fullName || '-',
        customerFeedback: t.customerFeedback || '-',
      })),
    };
  }

  /**
   * 8. Laporan Pesanan & Perolehan Booking Fee (Bookings Report)
   */
  async getBookingsReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.bookingDate = dateFilter;
    if (filter.status) where.status = filter.status;

    const bookings = await this.prisma.booking.findMany({
      where,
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
      },
      orderBy: { bookingDate: 'desc' },
    });

    const totalBookingFees = bookings
      .filter((b) => b.status === 'CONFIRMED' || b.status === 'CONVERTED_TO_ORDER')
      .reduce((sum, b) => sum + Number(b.bookingFee), 0);

    return {
      reportType: 'bookings',
      meta: {
        total: bookings.length,
        totalBookingFeesCollected: totalBookingFees,
      },
      data: bookings.map((b) => ({
        bookingId: b.id,
        bookingNumber: b.bookingNumber,
        customerName: b.customer.fullName,
        vehicle: `${b.vehicle.variant.model.brand.name} ${b.vehicle.variant.model.name} (${b.vehicle.vin})`,
        bookingFee: Number(b.bookingFee),
        bookingDate: b.bookingDate.toISOString(),
        expiresAt: b.expiresAt ? b.expiresAt.toISOString() : null,
        status: b.status,
      })),
    };
  }

  /**
   * 9. Laporan Pengajuan & Persetujuan Pembiayaan Leasing (Financing Report)
   */
  async getFinancingReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.createdAt = dateFilter;
    if (filter.status) where.status = filter.status;

    const apps = await this.prisma.financingApplication.findMany({
      where,
      include: {
        salesOrder: {
          include: {
            customer: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalFinanced = apps.reduce((sum, a) => sum + Number(a.financedAmount), 0);
    const approvedCount = apps.filter((a) => a.status === 'APPROVED').length;
    const approvalRate = apps.length > 0 ? ((approvedCount / apps.length) * 100).toFixed(1) : '0.0';

    return {
      reportType: 'financing',
      meta: {
        totalApplications: apps.length,
        totalFinancedPrincipal: totalFinanced,
        approvalRatePercent: Number(approvalRate),
      },
      data: apps.map((a) => ({
        applicationId: a.id,
        salesOrderNumber: a.salesOrder.orderNumber,
        customerName: a.salesOrder.customer.fullName,
        provider: a.leasingProviderName,
        downPayment: Number(a.downPayment),
        loanAmount: Number(a.financedAmount),
        tenorMonths: a.tenorMonths,
        interestRatePercent: Number(a.annualInterestRate),
        monthlyInstallment: Number(a.estimatedMonthlyCost),
        approvalStatus: a.status,
        date: a.createdAt.toISOString(),
      })),
    };
  }

  /**
   * 10. Laporan Tukar Tambah & Hasil Penilaian (Trade-in Report)
   */
  async getTradeInReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.createdAt = dateFilter;
    if (filter.status) where.status = filter.status;

    const tradeIns = await this.prisma.tradeInRecord.findMany({
      where,
      include: {
        salesOrder: {
          include: {
            customer: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalAppraised = tradeIns.reduce((sum, t) => sum + Number(t.appraisedValue), 0);
    const acceptedCount = tradeIns.filter((t) => t.status === 'ACCEPTED').length;

    return {
      reportType: 'trade-in',
      meta: {
        totalTradeIns: tradeIns.length,
        totalAppraisedValuation: totalAppraised,
        acceptedCount,
      },
      data: tradeIns.map((t) => ({
        tradeInId: t.id,
        customerName: t.salesOrder?.customer.fullName || '-',
        salesOrderNumber: t.salesOrder?.orderNumber || '-',
        carDetails: `${t.vehicleBrand} ${t.vehicleModel} (${t.manufactureYear})`,
        licensePlate: t.licensePlate,
        odometerKm: t.odometerReading,
        condition: t.overallCondition,
        appraisedValue: Number(t.appraisedValue),
        status: t.status,
        inspectionDate: t.createdAt.toISOString(),
      })),
    };
  }

  /**
   * 11. Laporan Mutasi Penerimaan Pembayaran & Refund (Payment Report)
   */
  async getPaymentsReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.paidAt = dateFilter;
    if (filter.status) where.status = filter.status;

    const payments = await this.prisma.payment.findMany({
      where,
      include: {
        salesOrder: {
          include: {
            customer: true,
          },
        },
        refund: true,
      },
      orderBy: { paidAt: 'desc' },
    });

    const totalVerified = payments
      .filter((p) => p.status === 'VERIFIED')
      .reduce((sum, p) => sum + Number(p.amount), 0);

    return {
      reportType: 'payments',
      meta: {
        totalTransactions: payments.length,
        totalVerifiedAmount: totalVerified,
      },
      data: payments.map((p) => ({
        paymentId: p.id,
        paymentNumber: p.paymentNumber,
        salesOrderNumber: p.salesOrder?.orderNumber || '-',
        customerName: p.salesOrder?.customer.fullName || '-',
        paymentType: p.paymentType,
        paymentMethod: p.paymentMethod,
        amount: Number(p.amount),
        status: p.status,
        hasRefund: !!p.refund,
        paymentDate: p.paidAt.toISOString(),
      })),
    };
  }

  /**
   * 12. Laporan Konsolidasi Pendapatan Penjualan vs Bengkel (Revenue Report)
   */
  async getRevenueReport(filter: ReportFilterDto) {
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);

    const paidSales = await this.prisma.salesOrder.findMany({
      where: {
        status: { in: ['PAID', 'DELIVERED'] },
        createdAt: dateFilter,
      },
      select: {
        totalOrderPrice: true,
        createdAt: true,
      },
    });

    const completedWOs = await this.prisma.workOrder.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: dateFilter,
      },
      select: {
        totalCost: true,
        laborCost: true,
        createdAt: true,
      },
    });

    const carSalesRevenue = paidSales.reduce((sum, s) => sum + Number(s.totalOrderPrice), 0);
    const workshopLaborRevenue = completedWOs.reduce((sum, w) => sum + Number(w.laborCost), 0);
    const workshopTotalRevenue = completedWOs.reduce((sum, w) => sum + Number(w.totalCost), 0);
    const partsRevenue = workshopTotalRevenue - workshopLaborRevenue;
    const consolidatedTotal = carSalesRevenue + workshopTotalRevenue;

    return {
      reportType: 'revenue',
      summary: {
        consolidatedRevenue: consolidatedTotal,
        carSalesRevenue,
        workshopTotalRevenue,
        workshopLaborRevenue,
        partsRevenue,
        carSalesContributionPercent:
          consolidatedTotal > 0 ? ((carSalesRevenue / consolidatedTotal) * 100).toFixed(1) : '0.0',
        workshopContributionPercent:
          consolidatedTotal > 0 ? ((workshopTotalRevenue / consolidatedTotal) * 100).toFixed(1) : '0.0',
      },
      breakdown: {
        carSalesTransactionsCount: paidSales.length,
        workshopWorkOrdersCount: completedWOs.length,
      },
    };
  }

  /**
   * 13. Laporan Purna Jual, BASTK Serah Terima & Garansi Aktif (After-Sales Report)
   */
  async getAfterSalesReport(filter: ReportFilterDto) {
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);

    const handovers = await this.prisma.vehicleHandover.findMany({
      where: dateFilter ? { createdAt: dateFilter } : undefined,
      include: {
        salesOrder: {
          include: {
            customer: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const warranties = await this.prisma.warranty.findMany({
      include: {
        vehicle: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const reminders = await this.prisma.serviceReminder.findMany({
      include: {
        customer: true,
      },
      orderBy: { reminderDate: 'asc' },
    });

    return {
      reportType: 'after-sales',
      summary: {
        totalHandovers: handovers.length,
        completedHandovers: handovers.filter((h) => h.status === 'COMPLETED').length,
        activeWarrantiesCount: warranties.filter((w) => w.status === 'ACTIVE').length,
        pendingRemindersCount: reminders.filter((r) => !r.isSent).length,
      },
      handovers: handovers.map((h) => ({
        id: h.id,
        salesOrder: h.salesOrder.orderNumber,
        customer: h.salesOrder.customer.fullName,
        status: h.status,
        actualHandoverDate: h.actualHandoverDate ? h.actualHandoverDate.toISOString() : null,
      })),
      warranties: warranties.slice(0, 50).map((w) => ({
        id: w.id,
        warrantyCode: w.warrantyCode,
        vin: w.vehicle.vin,
        status: w.status,
        startDate: w.startDate.toISOString(),
        endDate: w.endDate.toISOString(),
        maxMileage: w.maxMileage,
      })),
      reminders: reminders.slice(0, 50).map((r) => ({
        id: r.id,
        customer: r.customer.fullName,
        reminderDate: r.reminderDate.toISOString(),
        mileage: r.serviceMileage,
        notes: r.reminderNotes,
        isSent: r.isSent,
      })),
    };
  }

  /**
   * 14. Laporan Produktivitas Servis & Jam Jasa Mekanik (Workshop Report)
   */
  async getWorkshopReport(filter: ReportFilterDto) {
    const where: any = {};
    const dateFilter = this.buildDateFilter(filter.startDate, filter.endDate);
    if (dateFilter) where.createdAt = dateFilter;
    if (filter.status) where.status = filter.status;

    const workOrders = await this.prisma.workOrder.findMany({
      where,
      include: {
        customer: true,
        vehicle: true,
        assignedMechanic: true,
        partsUsed: {
          include: {
            sparePart: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalLaborRevenue = workOrders.reduce((sum, w) => sum + Number(w.laborCost), 0);
    const totalPartsCost = workOrders.reduce((sum, w) => {
      const partsTotal = w.partsUsed.reduce((pSum, p) => pSum + Number(p.subtotal), 0);
      return sum + partsTotal;
    }, 0);

    return {
      reportType: 'workshop',
      meta: {
        totalWorkOrders: workOrders.length,
        completedCount: workOrders.filter((w) => w.status === 'COMPLETED').length,
        totalLaborRevenue,
        totalPartsCost,
        totalWorkshopRevenue: totalLaborRevenue + totalPartsCost,
      },
      data: workOrders.map((w) => ({
        workOrderId: w.id,
        orderNumber: w.orderNumber,
        customerName: w.customer.fullName,
        vehicleVin: w.vehicle.vin,
        mechanicName: w.assignedMechanic?.fullName || 'Belum Ditugaskan',
        currentMileageKm: w.currentMileage,
        complaints: w.customerComplaint,
        laborCost: Number(w.laborCost),
        partsCount: w.partsUsed.length,
        totalCost: Number(w.totalCost),
        status: w.status,
        date: w.createdAt.toISOString(),
      })),
    };
  }

  /**
   * 15. Laporan Penggunaan & Perputaran Suku Cadang (Spare Parts Report)
   */
  async getSparePartsReport(filter: ReportFilterDto) {
    const parts = await this.prisma.sparePart.findMany({
      include: {
        category: true,
        stockHistories: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { stockQuantity: 'asc' },
    });

    const filteredParts =
      filter.status === 'low-stock'
        ? parts.filter((p) => p.stockQuantity <= p.minStockThreshold)
        : parts;

    const totalInventoryValue = filteredParts.reduce(
      (sum, p) => sum + Number(p.unitPrice) * p.stockQuantity,
      0,
    );
    const lowStockCount = parts.filter((p) => p.stockQuantity <= p.minStockThreshold).length;

    return {
      reportType: 'spare-parts',
      meta: {
        totalItemsCount: filteredParts.length,
        lowStockItemsCount: lowStockCount,
        totalStockValuation: totalInventoryValue,
      },
      data: filteredParts.map((p) => ({
        id: p.id,
        partNumber: p.partNumber,
        name: p.name,
        category: p.category.name,
        stockQuantity: p.stockQuantity,
        minStockThreshold: p.minStockThreshold,
        isLowStock: p.stockQuantity <= p.minStockThreshold,
        unitPrice: Number(p.unitPrice),
        totalValuation: Number(p.unitPrice) * p.stockQuantity,
        unitOfMeasure: p.unitOfMeasure,
        recentMutationsCount: p.stockHistories.length,
      })),
    };
  }

  // ==========================================
  // EXPORT ENGINE (CSV / JSON STREAM GENERATOR)
  // ==========================================

  /**
   * Mengekspor laporan ke dalam format CSV berstandar tabel.
   * Menghasilkan teks CSV dengan header kolom yang sesuai dengan domain laporan.
   */
  async exportReport(reportType: string, filter: ReportFilterDto): Promise<string> {
    let reportData: any;

    switch (reportType) {
      case 'sales':
        reportData = await this.getSalesReport(filter);
        break;
      case 'sales-performance':
        reportData = await this.getSalesPerformanceReport(filter);
        break;
      case 'sales-pipeline':
        reportData = await this.getSalesPipelineReport(filter);
        break;
      case 'inventory':
        reportData = await this.getInventoryReport(filter);
        break;
      case 'customers':
        reportData = await this.getCustomersReport(filter);
        break;
      case 'inquiries':
        reportData = await this.getInquiriesReport(filter);
        break;
      case 'test-drives':
        reportData = await this.getTestDrivesReport(filter);
        break;
      case 'bookings':
        reportData = await this.getBookingsReport(filter);
        break;
      case 'financing':
        reportData = await this.getFinancingReport(filter);
        break;
      case 'trade-in':
        reportData = await this.getTradeInReport(filter);
        break;
      case 'payments':
        reportData = await this.getPaymentsReport(filter);
        break;
      case 'revenue':
        reportData = await this.getRevenueReport(filter);
        break;
      case 'after-sales':
        reportData = await this.getAfterSalesReport(filter);
        break;
      case 'workshop':
        reportData = await this.getWorkshopReport(filter);
        break;
      case 'spare-parts':
        reportData = await this.getSparePartsReport(filter);
        break;
      default:
        throw new BadRequestException(`Tipe laporan '${reportType}' tidak dikenali.`);
    }

    const rows: any[] = reportData.data || reportData.handovers || [];
    if (!rows || rows.length === 0) {
      return 'No data available for the selected period\n';
    }

    // Ambil keys dari item pertama sebagai header CSV
    const headers = Object.keys(rows[0]);
    const csvLines = [headers.join(',')];

    for (const row of rows) {
      const line = headers.map((key) => {
        const val = row[key];
        if (val === null || val === undefined) return '""';
        const strVal = String(val).replace(/"/g, '""');
        return `"${strVal}"`;
      });
      csvLines.push(line.join(','));
    }

    return csvLines.join('\n');
  }
}
