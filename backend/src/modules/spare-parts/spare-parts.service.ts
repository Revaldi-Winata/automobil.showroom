import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class SparePartsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.sparePart.findMany({
      include: {
        category: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findLowStock() {
    const parts = await this.prisma.sparePart.findMany({
      include: { category: true },
    });
    return parts.filter((part) => part.stockQuantity <= part.minStockThreshold);
  }
}
