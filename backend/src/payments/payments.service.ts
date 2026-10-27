import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto, PaymentVerificationDecision } from './dto/verify-payment.dto';
import { CreateRefundDto } from './dto/create-refund.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import {
  Prisma,
  PaymentStatus,
  PaymentType,
  SalesOrderStatus,
  VehicleStatus,
  BookingStatus,
} from '@prisma/client';

/**
 * Service pengelola modul Transaksi, Pembayaran, Pelunasan, dan Refund (Modul 7).
 * Menegakkan Invariant TC-FIN-04: Transaksi pelunasan atomik dalam prisma.$transaction,
 * penyesuaian outstanding balance, serta pembebasan unit fisik ke AVAILABLE saat refund booking fee.
 */
@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Mencatat data transaksi pembayaran baru (status awal: PENDING_VERIFICATION).
   */
  async recordPayment(dto: CreatePaymentDto, currentUser: any) {
    if (!dto.salesOrderId && !dto.workOrderId) {
      throw new BadRequestException('Pembayaran harus dikaitkan dengan Sales Order atau Work Order.');
    }

    // 1. Verifikasi eksistensi Sales Order jika pembayaran unit kendaraan
    if (dto.salesOrderId) {
      const salesOrder = await this.prisma.salesOrder.findUnique({
        where: { id: dto.salesOrderId },
      });
      if (!salesOrder) {
        throw new NotFoundException(`Sales Order dengan ID #${dto.salesOrderId} tidak ditemukan.`);
      }
      if (salesOrder.status === SalesOrderStatus.CANCELLED) {
        throw new BadRequestException('Tidak dapat mencatat pembayaran untuk pesanan yang telah dibatalkan.');
      }
    }

    // 2. Generate nomor unik pembayaran (e.g. PAY-20261026-XXXX)
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const paymentNumber = `PAY-${dateStr}-${randSuffix}`;

    const payment = await this.prisma.payment.create({
      data: {
        paymentNumber,
        salesOrderId: dto.salesOrderId,
        workOrderId: dto.workOrderId,
        amount: new Prisma.Decimal(dto.amount),
        paymentType: dto.paymentType,
        paymentMethod: dto.paymentMethod,
        referenceProof: dto.referenceProof,
        status: PaymentStatus.PENDING_VERIFICATION,
        paidAt: now,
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
      message: 'Transaksi pembayaran berhasil dicatat (menunggu verifikasi bagian keuangan).',
      data: payment,
    };
  }

  /**
   * Verifikasi bukti pembayaran oleh Finance Staff atau Admin.
   * Menegakkan Invariant TC-FIN-04:
   * Eksekusi atomik dalam prisma.$transaction:
   * 1. Ubah status payment menjadi VERIFIED.
   * 2. Akumulasikan SalesOrder.totalPaidAmount += payment.amount.
   * 3. Hitung sisa SalesOrder.outstandingBalance = totalOrderPrice - totalPaidAmount.
   * 4. Jika outstandingBalance <= 0, ubah SalesOrder.status menjadi PAID.
   */
  async verifyPayment(id: number, dto: VerifyPaymentDto, currentUser: any) {
    return await this.prisma.$transaction(async (tx) => {
      // 1. Kunci dan ambil rekaman pembayaran
      const payment = await tx.payment.findUnique({
        where: { id },
        include: { salesOrder: true },
      });

      if (!payment) {
        throw new NotFoundException(`Transaksi pembayaran dengan ID #${id} tidak ditemukan.`);
      }

      if (payment.status !== PaymentStatus.PENDING_VERIFICATION) {
        throw new BadRequestException(
          `Pembayaran dengan status '${payment.status}' tidak dapat diverifikasi ulang.`,
        );
      }

      if (dto.status === PaymentVerificationDecision.VERIFIED) {
        // --- KASUS: DIVERIFIKASI (VERIFIED) ---
        let updatedSalesOrder = null;

        if (payment.salesOrderId && payment.salesOrder) {
          const so = payment.salesOrder;
          const currentPaid = Number(so.totalPaidAmount);
          const paymentAmount = Number(payment.amount);
          const totalPrice = Number(so.totalOrderPrice);

          const newTotalPaid = currentPaid + paymentAmount;
          const newOutstanding = Math.max(0, totalPrice - newTotalPaid);
          const newStatus =
            newOutstanding <= 0 ? SalesOrderStatus.PAID : so.status;

          updatedSalesOrder = await tx.salesOrder.update({
            where: { id: so.id },
            data: {
              totalPaidAmount: new Prisma.Decimal(newTotalPaid),
              outstandingBalance: new Prisma.Decimal(newOutstanding),
              status: newStatus,
            },
          });
        }

        const updatedPayment = await tx.payment.update({
          where: { id },
          data: {
            status: PaymentStatus.VERIFIED,
            verifiedById: currentUser.id,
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
          message: `Pembayaran #${payment.paymentNumber} berhasil diverifikasi. Saldo piutang pesanan telah disesuaikan.`,
          data: {
            payment: updatedPayment,
            salesOrder: updatedSalesOrder,
          },
        };
      } else {
        // --- KASUS: DITOLAK (REJECTED) ---
        const updatedPayment = await tx.payment.update({
          where: { id },
          data: {
            status: PaymentStatus.REJECTED,
            verifiedById: currentUser.id,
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
          message: `Pembayaran #${payment.paymentNumber} ditolak oleh bagian keuangan.`,
          data: {
            payment: updatedPayment,
          },
        };
      }
    });
  }

  /**
   * Memproses Refund pengembalian dana pembayaran (khususnya Booking Fee).
   * Menegakkan Invariant Refund:
   * Eksekusi atomik dalam prisma.$transaction:
   * 1. Catat entri Refund.
   * 2. Ubah status Payment menjadi REFUNDED.
   * 3. Sesuaikan saldo SalesOrder.
   * 4. Jika booking fee, batalkan Booking dan kembalikan unit fisik mobil ke AVAILABLE.
   */
  async processRefund(id: number, dto: CreateRefundDto, currentUser: any) {
    return await this.prisma.$transaction(async (tx) => {
      // 1. Kunci dan verifikasi rekaman pembayaran
      const payment = await tx.payment.findUnique({
        where: { id },
        include: {
          refund: true,
          salesOrder: {
            include: {
              booking: true,
              vehicle: true,
            },
          },
        },
      });

      if (!payment) {
        throw new NotFoundException(`Pembayaran dengan ID #${id} tidak ditemukan.`);
      }

      if (payment.status !== PaymentStatus.VERIFIED) {
        throw new BadRequestException(
          `Hanya pembayaran berstatus VERIFIED yang dapat di-refund (status saat ini: '${payment.status}').`,
        );
      }

      if (payment.refund) {
        throw new ConflictException('Pembayaran ini sudah pernah di-refund sebelumnya.');
      }

      const refundAmount = Number(dto.refundAmount);
      if (refundAmount <= 0 || refundAmount > Number(payment.amount)) {
        throw new BadRequestException(
          `Nominal refund tidak valid (harus > 0 dan tidak melebihi nilai bayar Rp ${Number(payment.amount).toLocaleString('id-ID')}).`,
        );
      }

      // 2. Buat rekaman Refund
      const refund = await tx.refund.create({
        data: {
          paymentId: payment.id,
          refundAmount: new Prisma.Decimal(refundAmount),
          reason: dto.reason,
          isProcessed: true,
          processedAt: new Date(),
        },
      });

      // 3. Update status Payment menjadi REFUNDED
      const updatedPayment = await tx.payment.update({
        where: { id },
        data: { status: PaymentStatus.REFUNDED },
      });

      // 4. Koreksi saldo Sales Order & tangani pembebasan status unit
      let updatedVehicle = null;
      let updatedSalesOrder = null;

      if (payment.salesOrder) {
        const so = payment.salesOrder;
        const currentPaid = Number(so.totalPaidAmount);
        const totalPrice = Number(so.totalOrderPrice);

        const newTotalPaid = Math.max(0, currentPaid - refundAmount);
        const newOutstanding = Math.max(0, totalPrice - newTotalPaid);
        const newStatus =
          so.status === SalesOrderStatus.PAID ? SalesOrderStatus.CONFIRMED : so.status;

        updatedSalesOrder = await tx.salesOrder.update({
          where: { id: so.id },
          data: {
            totalPaidAmount: new Prisma.Decimal(newTotalPaid),
            outstandingBalance: new Prisma.Decimal(newOutstanding),
            status: newStatus,
          },
        });

        // Jika yang di-refund adalah BOOKING_FEE, lepaskan unit fisik mobil kembali ke AVAILABLE
        if (payment.paymentType === PaymentType.BOOKING_FEE) {
          if (so.bookingId) {
            await tx.booking.update({
              where: { id: so.bookingId },
              data: { status: BookingStatus.CANCELLED },
            });
          }

          if (so.vehicleId && so.vehicle) {
            updatedVehicle = await tx.vehicle.update({
              where: { id: so.vehicleId },
              data: { status: VehicleStatus.AVAILABLE },
            });

            // Catat audit trail riwayat status kendaraan
            await tx.vehicleStatusHistory.create({
              data: {
                vehicleId: so.vehicleId,
                oldStatus: so.vehicle.status,
                newStatus: VehicleStatus.AVAILABLE,
                changedById: currentUser?.id || null,
                notes: `Unit dikembalikan ke AVAILABLE akibat refund booking fee #${payment.paymentNumber} sebesar Rp ${refundAmount.toLocaleString('id-ID')}`,
              },
            });
          }
        }
      }

      return {
        success: true,
        statusCode: 200,
        message: `Refund sebesar Rp ${refundAmount.toLocaleString('id-ID')} berhasil diproses.${
          updatedVehicle ? ' Status kendaraan telah dibebaskan kembali ke AVAILABLE.' : ''
        }`,
        data: {
          refund,
          payment: updatedPayment,
          salesOrder: updatedSalesOrder,
          vehicle: updatedVehicle,
        },
      };
    });
  }

  /**
   * Mengambil daftar pembayaran dengan filter dan paginasi.
   */
  async findAll(query: PaymentQueryDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? query.limit : 10;
    const skip = (page - 1) * limit;

    const where: Prisma.PaymentWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.paymentType) where.paymentType = query.paymentType;
    if (query.paymentMethod) where.paymentMethod = query.paymentMethod;
    if (query.salesOrderId) where.salesOrderId = query.salesOrderId;

    const [total, items] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { paidAt: 'desc' },
        include: {
          refund: true,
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
   * Mengambil detail satu record transaksi pembayaran.
   */
  async findById(id: number) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        refund: true,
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

    if (!payment) {
      throw new NotFoundException(`Pembayaran dengan ID #${id} tidak ditemukan.`);
    }

    return {
      success: true,
      statusCode: 200,
      data: payment,
    };
  }

  /**
   * Menyajikan ringkasan metrik finansial dealer untuk Dashboard Keuangan.
   */
  async getFinancialSummary() {
    // 1. Agregasi total omset dari Sales Order aktif
    const salesOrders = await this.prisma.salesOrder.findMany({
      where: {
        status: { not: SalesOrderStatus.CANCELLED },
      },
      select: {
        totalOrderPrice: true,
        totalPaidAmount: true,
        outstandingBalance: true,
        status: true,
      },
    });

    let totalSalesVolume = 0;
    let totalReceived = 0;
    let totalOutstanding = 0;
    let paidOrdersCount = 0;

    for (const so of salesOrders) {
      totalSalesVolume += Number(so.totalOrderPrice);
      totalReceived += Number(so.totalPaidAmount);
      totalOutstanding += Number(so.outstandingBalance);
      if (so.status === SalesOrderStatus.PAID) {
        paidOrdersCount++;
      }
    }

    // 2. Hitung jumlah pembayaran pending verifikasi & total refund
    const [pendingCount, refunds] = await Promise.all([
      this.prisma.payment.count({
        where: { status: PaymentStatus.PENDING_VERIFICATION },
      }),
      this.prisma.refund.findMany({
        select: { refundAmount: true },
      }),
    ]);

    const totalRefunded = refunds.reduce((acc, r) => acc + Number(r.refundAmount), 0);

    // 3. Ambil 5 transaksi pembayaran terbaru
    const recentPayments = await this.prisma.payment.findMany({
      take: 5,
      orderBy: { paidAt: 'desc' },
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
      data: {
        totalSalesVolume,
        totalReceived,
        totalOutstanding,
        paidOrdersCount,
        activeOrdersCount: salesOrders.length,
        pendingVerificationsCount: pendingCount,
        totalRefundedAmount: totalRefunded,
        recentPayments,
      },
    };
  }
}
