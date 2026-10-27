import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CalculateSimulationDto } from './dto/calculate-simulation.dto';
import { CreateFinancingApplicationDto } from './dto/create-financing-application.dto';
import { UpdateFinancingStatusDto } from './dto/update-financing-status.dto';
import { FinancingQueryDto } from './dto/financing-query.dto';
import { Prisma, FinancingStatus } from '@prisma/client';

/**
 * Service pengelola modul Financing & Simulasi Kredit (Modul 6).
 * Menyediakan mesin simulasi kredit matematis presisi dan pengajuan leasing mitra.
 */
@Injectable()
export class FinancingService {
  constructor(private prisma: PrismaService) {}

  /**
   * Menghitung simulasi kredit pembiayaan mobil berdasarkan rumus standar industri otomotif:
   * 1. Down Payment = vehiclePrice * (DP% / 100)
   * 2. Pokok Pembiayaan = vehiclePrice - Down Payment
   * 3. Total Bunga Flat = Pokok Pembiayaan * (Bunga Tahunan% / 100) * (Tenor Bulan / 12)
   * 4. Cicilan Bulanan = (Pokok Pembiayaan + Total Bunga) / Tenor Bulan
   */
  calculateSimulation(dto: CalculateSimulationDto) {
    const vehiclePrice = Number(dto.vehiclePrice);
    const dpPercent = Number(dto.downPaymentPercentage);
    const tenorMonths = Number(dto.tenorMonths);
    const annualRate = Number(dto.annualInterestRate);

    if (vehiclePrice <= 0 || dpPercent <= 0 || tenorMonths <= 0 || annualRate < 0) {
      throw new BadRequestException('Parameter input simulasi pembiayaan tidak valid.');
    }

    // 1. Hitung besaran Uang Muka (Down Payment)
    const downPaymentAmount = Math.round(vehiclePrice * (dpPercent / 100));

    // 2. Hitung Pokok Pinjaman (Financed Principal)
    const financedPrincipal = Math.max(0, vehiclePrice - downPaymentAmount);

    // 3. Hitung Total Bunga selama masa tenor (Flat Rate)
    const totalInterest = Math.round(financedPrincipal * (annualRate / 100) * (tenorMonths / 12));

    // 4. Hitung Total Beban Pembiayaan & Angsuran per Bulan
    const totalFinancedCost = financedPrincipal + totalInterest;
    const monthlyInstallment = Math.round(totalFinancedCost / tenorMonths);

    return {
      success: true,
      statusCode: 200,
      data: {
        vehiclePrice,
        downPaymentPercentage: dpPercent,
        downPaymentAmount,
        financedPrincipal,
        tenorMonths,
        annualInterestRate: annualRate,
        totalInterest,
        totalFinancedCost,
        monthlyInstallment,
      },
    };
  }

  /**
   * Merekam pengajuan aplikasi pembiayaan leasing untuk sebuah Sales Order.
   */
  async createApplication(dto: CreateFinancingApplicationDto) {
    // 1. Verifikasi eksistensi Sales Order
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id: dto.salesOrderId },
      include: { financing: true },
    });

    if (!salesOrder) {
      throw new NotFoundException(`Sales Order dengan ID #${dto.salesOrderId} tidak ditemukan.`);
    }

    if (salesOrder.financing) {
      throw new ConflictException(
        `Aplikasi pembiayaan kredit untuk Sales Order #${dto.salesOrderId} sudah terdaftar.`,
      );
    }

    // 2. Simpan record FinancingApplication
    const application = await this.prisma.financingApplication.create({
      data: {
        salesOrderId: dto.salesOrderId,
        leasingProviderName: dto.leasingProviderName,
        downPayment: new Prisma.Decimal(dto.downPayment),
        financedAmount: new Prisma.Decimal(dto.financedAmount),
        tenorMonths: dto.tenorMonths,
        annualInterestRate: new Prisma.Decimal(dto.annualInterestRate),
        estimatedMonthlyCost: new Prisma.Decimal(dto.estimatedMonthlyCost),
        status: FinancingStatus.SUBMITTED,
        approvalNotes: dto.approvalNotes,
      },
      include: {
        salesOrder: {
          include: {
            customer: true,
            vehicle: {
              include: {
                variant: { include: { model: { include: { brand: true } } } },
              },
            },
          },
        },
      },
    });

    return {
      success: true,
      statusCode: 201,
      message: 'Aplikasi pembiayaan leasing berhasil diajukan.',
      data: application,
    };
  }

  /**
   * Mengambil daftar seluruh aplikasi pembiayaan leasing dengan filter dan paginasi.
   */
  async findAll(query: FinancingQueryDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? query.limit : 10;
    const skip = (page - 1) * limit;

    const where: Prisma.FinancingApplicationWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.salesOrderId) where.salesOrderId = query.salesOrderId;

    const [total, items] = await Promise.all([
      this.prisma.financingApplication.count({ where }),
      this.prisma.financingApplication.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          salesOrder: {
            include: {
              customer: true,
              vehicle: {
                include: {
                  variant: { include: { model: { include: { brand: true } } } },
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      success: true,
      statusCode: 200,
      data: {
        items,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  }

  /**
   * Mengambil detail satu aplikasi pembiayaan leasing.
   */
  async findById(id: number) {
    const application = await this.prisma.financingApplication.findUnique({
      where: { id },
      include: {
        salesOrder: {
          include: {
            customer: true,
            vehicle: {
              include: {
                variant: { include: { model: { include: { brand: true } } } },
                photos: { where: { isPrimary: true }, take: 1 },
              },
            },
          },
        },
      },
    });

    if (!application) {
      throw new NotFoundException(`Aplikasi pembiayaan dengan ID #${id} tidak ditemukan.`);
    }

    return {
      success: true,
      statusCode: 200,
      data: application,
    };
  }

  /**
   * Mengupdate status hasil peninjauan aplikasi pembiayaan leasing.
   */
  async updateStatus(id: number, dto: UpdateFinancingStatusDto) {
    const application = await this.prisma.financingApplication.findUnique({
      where: { id },
    });

    if (!application) {
      throw new NotFoundException(`Aplikasi pembiayaan dengan ID #${id} tidak ditemukan.`);
    }

    const updated = await this.prisma.financingApplication.update({
      where: { id },
      data: {
        status: dto.status,
        approvalNotes: dto.approvalNotes !== undefined ? dto.approvalNotes : application.approvalNotes,
      },
      include: {
        salesOrder: {
          include: {
            customer: true,
            vehicle: {
              include: {
                variant: { include: { model: { include: { brand: true } } } },
              },
            },
          },
        },
      },
    });

    return {
      success: true,
      statusCode: 200,
      message: `Status aplikasi pembiayaan berhasil diperbarui menjadi '${dto.status}'.`,
      data: updated,
    };
  }
}
