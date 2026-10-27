import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateTradeInAppraisalDto } from './dto/create-trade-in-appraisal.dto';
import { ApproveTradeInDto } from './dto/approve-trade-in.dto';
import { TradeInQueryDto } from './dto/trade-in-query.dto';
import { Prisma, TradeInStatus, SalesOrderStatus } from '@prisma/client';

/**
 * Service pengelola modul Tukar Tambah / Trade-In (Modul 6.2).
 * Menegakkan Invariant TC-FIN-03: Rekonsiliasi atomik nilai appraisal mobil lama
 * ke dalam Sales Order (mengurangi outstanding balance secara terverifikasi).
 */
@Injectable()
export class TradeInService {
  constructor(private prisma: PrismaService) {}

  /**
   * Mencatat data inspeksi teknis dan nilai appraisal mobil bekas pelanggan.
   */
  async recordAppraisal(dto: CreateTradeInAppraisalDto) {
    // 1. Verifikasi eksistensi Sales Order terkait
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id: dto.salesOrderId },
      include: { tradeIn: true },
    });

    if (!salesOrder) {
      throw new NotFoundException(`Sales Order dengan ID #${dto.salesOrderId} tidak ditemukan.`);
    }

    if (salesOrder.tradeIn) {
      throw new ConflictException(
        `Catatan Trade-In untuk Sales Order #${dto.salesOrderId} sudah terdaftar.`,
      );
    }

    // 2. Simpan record appraisal awal berstatus APPRAISED
    const record = await this.prisma.tradeInRecord.create({
      data: {
        salesOrderId: dto.salesOrderId,
        vehicleBrand: dto.vehicleBrand,
        vehicleModel: dto.vehicleModel,
        manufactureYear: dto.manufactureYear,
        odometerReading: dto.odometerReading,
        licensePlate: dto.licensePlate.toUpperCase().trim(),
        overallCondition: dto.overallCondition,
        inspectionReport: dto.inspectionReport,
        appraisedValue: new Prisma.Decimal(dto.appraisedValue),
        status: TradeInStatus.APPRAISED,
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
      message: 'Data inspeksi appraisal kendaraan berhasil dicatat (menunggu persetujuan manager).',
      data: record,
    };
  }

  /**
   * Persetujuan / Penolakan appraisal mobil bekas oleh Sales Manager / Admin.
   * Menegakkan Invariant TC-FIN-03 dalam transaksi atomik:
   * Jika disetujui, nilai taksiran dikreditkan langsung ke `tradeInAllowance` pada Sales Order,
   * dan sisa piutang (`outstandingBalance`) dikalkulasi ulang secara akurat.
   */
  async approveAppraisal(id: number, dto: ApproveTradeInDto, currentUser: any) {
    return await this.prisma.$transaction(async (tx) => {
      // 1. Kunci dan ambil rekaman trade-in
      const tradeIn = await tx.tradeInRecord.findUnique({
        where: { id },
        include: { salesOrder: true },
      });

      if (!tradeIn) {
        throw new NotFoundException(`Data appraisal Trade-In dengan ID #${id} tidak ditemukan.`);
      }

      if (tradeIn.status === TradeInStatus.ACCEPTED) {
        throw new BadRequestException('Appraisal Trade-In ini sudah disetujui sebelumnya.');
      }

      const salesOrder = tradeIn.salesOrder;
      if (!salesOrder) {
        throw new NotFoundException(`Sales Order terkait tidak ditemukan.`);
      }

      if (dto.approved) {
        // --- KASUS: DISETUJUI ---
        const appraisedVal = Number(tradeIn.appraisedValue);
        const vehiclePrice = Number(salesOrder.vehiclePrice);
        const discountApplied = Number(salesOrder.discountApplied);
        const bookingFeeCredit = Number(salesOrder.bookingFeeCredit);
        const additionalCosts = Number(salesOrder.additionalCosts);
        const totalPaidAmount = Number(salesOrder.totalPaidAmount);

        // Rekonsiliasi harga Sales Order
        const newTotalOrderPrice = Math.max(
          0,
          vehiclePrice - discountApplied - appraisedVal + additionalCosts,
        );
        const newOutstandingBalance = Math.max(0, newTotalOrderPrice - totalPaidAmount);
        const newStatus =
          newOutstandingBalance <= 0 ? SalesOrderStatus.PAID : salesOrder.status;

        // Update SalesOrder dengan kredit allowance trade-in
        await tx.salesOrder.update({
          where: { id: salesOrder.id },
          data: {
            tradeInAllowance: new Prisma.Decimal(appraisedVal),
            totalOrderPrice: new Prisma.Decimal(newTotalOrderPrice),
            outstandingBalance: new Prisma.Decimal(newOutstandingBalance),
            status: newStatus,
          },
        });

        // Update status Trade-In ke ACCEPTED
        const updatedTradeIn = await tx.tradeInRecord.update({
          where: { id },
          data: {
            status: TradeInStatus.ACCEPTED,
            inspectionReport: dto.notes
              ? `${tradeIn.inspectionReport || ''}\n[Catatan Persetujuan]: ${dto.notes}`.trim()
              : tradeIn.inspectionReport,
          },
          include: {
            salesOrder: {
              include: { customer: true, vehicle: true },
            },
          },
        });

        return {
          success: true,
          statusCode: 200,
          message: `Appraisal Trade-In berhasil disetujui. Nilai Rp ${appraisedVal.toLocaleString('id-ID')} telah dikreditkan ke Sales Order #${salesOrder.orderNumber}.`,
          data: updatedTradeIn,
        };
      } else {
        // --- KASUS: DITOLAK ---
        const updatedTradeIn = await tx.tradeInRecord.update({
          where: { id },
          data: {
            status: TradeInStatus.REJECTED,
            inspectionReport: dto.notes
              ? `${tradeIn.inspectionReport || ''}\n[Alasan Penolakan]: ${dto.notes}`.trim()
              : tradeIn.inspectionReport,
          },
          include: {
            salesOrder: {
              include: { customer: true, vehicle: true },
            },
          },
        });

        return {
          success: true,
          statusCode: 200,
          message: 'Taksiran appraisal Trade-In telah ditolak.',
          data: updatedTradeIn,
        };
      }
    });
  }

  /**
   * Mengambil daftar seluruh appraisal trade-in dengan filter dan paginasi.
   */
  async findAll(query: TradeInQueryDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? query.limit : 10;
    const skip = (page - 1) * limit;

    const where: Prisma.TradeInRecordWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.salesOrderId) where.salesOrderId = query.salesOrderId;

    const [total, items] = await Promise.all([
      this.prisma.tradeInRecord.count({ where }),
      this.prisma.tradeInRecord.findMany({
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
   * Detail rekaman satu appraisal Trade-In.
   */
  async findById(id: number) {
    const record = await this.prisma.tradeInRecord.findUnique({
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

    if (!record) {
      throw new NotFoundException(`Data appraisal Trade-In dengan ID #${id} tidak ditemukan.`);
    }

    return {
      success: true,
      statusCode: 200,
      data: record,
    };
  }
}
