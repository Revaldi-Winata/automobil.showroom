import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateSparePartDto } from './dto/create-spare-part.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { SparePartQueryDto } from './dto/spare-part-query.dto';
import { Prisma, StockAdjustmentType } from '@prisma/client';

/**
 * Service pengelola inventaris Suku Cadang Bengkel (Modul 10).
 * Menangani pendaftaran master part, pelacakan mutasi audit log,
 * serta deteksi batas aman kuantitas (Safety Stock & Low Stock Alerts).
 */
@Injectable()
export class SparePartsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Mengambil daftar master kategori suku cadang beserta hitungan item.
   */
  async getCategories() {
    return await this.prisma.sparePartCategory.findMany({
      include: {
        _count: {
          select: { parts: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Menambahkan kategori suku cadang baru.
   */
  async createCategory(dto: CreateCategoryDto) {
    const existing = await this.prisma.sparePartCategory.findUnique({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException(`Kategori suku cadang '${dto.name}' sudah terdaftar.`);
    }

    return await this.prisma.sparePartCategory.create({
      data: {
        name: dto.name,
        description: dto.description,
      },
    });
  }

  /**
   * Mengambil katalog suku cadang dengan filter pencarian dan stok.
   */
  async getSpareParts(query: SparePartQueryDto) {
    const where: Prisma.SparePartWhereInput = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search } },
        { partNumber: { contains: query.search } },
      ];
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }

    const parts = await this.prisma.sparePart.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: { name: 'asc' },
    });

    if (query.lowStockOnly) {
      return parts.filter((p) => p.stockQuantity <= p.minStockThreshold);
    }

    return parts;
  }

  /**
   * Mengambil daftar suku cadang yang menipis di bawah ambang batas (Safety Stock Alert).
   */
  async getLowStockAlerts() {
    const allParts = await this.prisma.sparePart.findMany({
      include: { category: true },
      orderBy: { stockQuantity: 'asc' },
    });

    return allParts.filter((p) => p.stockQuantity <= p.minStockThreshold);
  }

  /**
   * Mengambil detail suku cadang beserta riwayat mutasi stok.
   */
  async getSparePartById(id: number) {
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
      throw new NotFoundException(`Suku cadang dengan ID #${id} tidak ditemukan.`);
    }

    return part;
  }

  /**
   * Mendaftarkan suku cadang baru dengan saldo stok awal.
   */
  async createSparePart(dto: CreateSparePartDto) {
    const existing = await this.prisma.sparePart.findUnique({
      where: { partNumber: dto.partNumber },
    });
    if (existing) {
      throw new ConflictException(`Suku cadang dengan Part Number '${dto.partNumber}' sudah terdaftar.`);
    }

    const initialStock = dto.initialStock ?? 0;

    return await this.prisma.$transaction(async (tx) => {
      const part = await tx.sparePart.create({
        data: {
          partNumber: dto.partNumber,
          name: dto.name,
          categoryId: dto.categoryId,
          stockQuantity: initialStock,
          minStockThreshold: dto.minStockThreshold ?? 5,
          unitPrice: new Prisma.Decimal(dto.unitPrice),
          unitOfMeasure: dto.unitOfMeasure ?? 'PCS',
        },
        include: { category: true },
      });

      if (initialStock > 0) {
        await tx.sparePartStockHistory.create({
          data: {
            sparePartId: part.id,
            type: StockAdjustmentType.RESTOCK,
            quantityDelta: initialStock,
            balanceAfter: initialStock,
            referenceNote: 'Stok awal saat pendaftaran item baru.',
          },
        });
      }

      return part;
    });
  }

  /**
   * Melakukan penyesuaian stok manual (Restock atau Koreksi Opname).
   */
  async adjustStock(id: number, dto: AdjustStockDto) {
    return await this.prisma.$transaction(async (tx) => {
      const part = await tx.sparePart.findUnique({
        where: { id },
      });

      if (!part) {
        throw new NotFoundException(`Suku cadang dengan ID #${id} tidak ditemukan.`);
      }

      const newBalance = part.stockQuantity + dto.quantityDelta;
      if (newBalance < 0) {
        throw new BadRequestException(
          `Pengurangan kuantitas sebanyak ${Math.abs(dto.quantityDelta)} melebihi sisa stok saat ini (${part.stockQuantity} ${part.unitOfMeasure}).`,
        );
      }

      const updatedPart = await tx.sparePart.update({
        where: { id },
        data: { stockQuantity: newBalance },
        include: { category: true },
      });

      const history = await tx.sparePartStockHistory.create({
        data: {
          sparePartId: id,
          type: dto.type,
          quantityDelta: dto.quantityDelta,
          balanceAfter: newBalance,
          referenceNote: dto.referenceNote || 'Penyesuaian stok manual.',
        },
      });

      return {
        part: updatedPart,
        history,
      };
    });
  }

  /**
   * Mengambil riwayat mutasi stok suku cadang.
   */
  async getStockHistories(sparePartId?: number) {
    const where: Prisma.SparePartStockHistoryWhereInput = {};
    if (sparePartId) {
      where.sparePartId = sparePartId;
    }

    return await this.prisma.sparePartStockHistory.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        sparePart: {
          select: {
            id: true,
            partNumber: true,
            name: true,
            unitOfMeasure: true,
          },
        },
      },
    });
  }
}
