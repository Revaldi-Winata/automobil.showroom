import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateSparePartDto } from './dto/create-spare-part.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';

@Injectable()
export class SparePartsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query?: {
    categoryId?: number;
    lowStockOnly?: boolean;
    search?: string;
  }) {
    const where: any = {};

    if (query?.categoryId) {
      where.categoryId = Number(query.categoryId);
    }

    if (query?.search) {
      where.OR = [
        { name: { contains: query.search } },
        { partNumber: { contains: query.search } },
      ];
    }

    const parts = await this.prisma.sparePart.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: { name: 'asc' },
    });

    if (query?.lowStockOnly) {
      return parts.filter((part) => part.stockQuantity <= part.minStockThreshold);
    }

    return parts;
  }

  /**
   * Find parts whose stock is at or below the safety threshold (TC-WKS-03)
   */
  async findLowStock() {
    const parts = await this.prisma.sparePart.findMany({
      include: { category: true },
      orderBy: { stockQuantity: 'asc' },
    });
    return parts.filter((part) => part.stockQuantity <= part.minStockThreshold);
  }

  async findById(id: number) {
    const part = await this.prisma.sparePart.findUnique({
      where: { id },
      include: {
        category: true,
        stockHistories: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!part) {
      throw new NotFoundException(`Suku cadang #${id} tidak ditemukan`);
    }

    return part;
  }

  async create(data: CreateSparePartDto) {
    const existing = await this.prisma.sparePart.findUnique({
      where: { partNumber: data.partNumber },
    });

    if (existing) {
      throw new BadRequestException(
        `Nomor part OEM / SKU "${data.partNumber}" sudah terdaftar dalam katalog`,
      );
    }

    return this.prisma.sparePart.create({
      data: {
        partNumber: data.partNumber,
        name: data.name,
        categoryId: data.categoryId,
        stockQuantity: data.stockQuantity,
        minStockThreshold: data.minStockThreshold ?? 5,
        unitPrice: data.unitPrice,
        unitOfMeasure: data.unitOfMeasure ?? 'PCS',
      },
      include: { category: true },
    });
  }

  /**
   * Restock or manual stock adjustment with atomic history ledger
   */
  async adjustStock(id: number, data: AdjustStockDto) {
    return this.prisma.$transaction(async (tx) => {
      const part = await tx.sparePart.findUnique({
        where: { id },
      });

      if (!part) {
        throw new NotFoundException(`Suku cadang #${id} tidak ditemukan`);
      }

      const newBalance = part.stockQuantity + data.quantityDelta;

      if (newBalance < 0) {
        throw new BadRequestException(
          `Penyesuaian stok ditolak: kuantitas akhir tidak boleh bernilai negatif (Stok saat ini: ${part.stockQuantity}, penyesuaian: ${data.quantityDelta})`,
        );
      }

      const updatedPart = await tx.sparePart.update({
        where: { id },
        data: {
          stockQuantity: newBalance,
        },
        include: { category: true },
      });

      await tx.sparePartStockHistory.create({
        data: {
          sparePartId: id,
          type: data.type,
          quantityDelta: data.quantityDelta,
          balanceAfter: newBalance,
          referenceNote: data.referenceNote ?? 'Manual Stock Adjustment',
        },
      });

      return updatedPart;
    });
  }

  async findAllCategories() {
    return this.prisma.sparePartCategory.findMany({
      include: {
        _count: {
          select: { parts: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }
}
