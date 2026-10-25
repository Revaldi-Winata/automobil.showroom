import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { CreateModelDto } from './dto/create-model.dto';
import { CreateVariantDto } from './dto/create-variant.dto';

/**
 * Service pengelola master data otomotif: Brand, Model, dan Varian Kendaraan.
 */
@Injectable()
export class MasterDataService {
  constructor(private prisma: PrismaService) {}

  // ================= BRAND =================
  async getBrands() {
    const brands = await this.prisma.brand.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { models: true } },
      },
    });
    return { success: true, statusCode: 200, data: brands };
  }

  async createBrand(dto: CreateBrandDto) {
    const existing = await this.prisma.brand.findUnique({
      where: { name: dto.name.trim() },
    });
    if (existing) {
      throw new ConflictException({
        statusCode: 409,
        message: `Brand dengan nama '${dto.name}' sudah ada.`,
      });
    }

    const brand = await this.prisma.brand.create({
      data: {
        name: dto.name.trim(),
        country: dto.country?.trim() || null,
        logoUrl: dto.logoUrl?.trim() || null,
      },
    });
    return { success: true, statusCode: 201, message: 'Brand berhasil ditambahkan.', data: brand };
  }

  // ================= MODEL =================
  async getModels(brandId?: number) {
    const where = brandId ? { brandId } : {};
    const models = await this.prisma.vehicleModel.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        brand: true,
        _count: { select: { variants: true } },
      },
    });
    return { success: true, statusCode: 200, data: models };
  }

  async createModel(dto: CreateModelDto) {
    const brand = await this.prisma.brand.findUnique({ where: { id: dto.brandId } });
    if (!brand) {
      throw new NotFoundException({
        statusCode: 404,
        message: `Brand dengan ID #${dto.brandId} tidak ditemukan.`,
      });
    }

    const model = await this.prisma.vehicleModel.create({
      data: {
        brandId: dto.brandId,
        name: dto.name.trim(),
        category: dto.category.trim(),
      },
    });
    return { success: true, statusCode: 201, message: 'Model kendaraan berhasil dibuat.', data: model };
  }

  // ================= VARIANT =================
  async getVariants(modelId?: number, isStaff = false) {
    const where = modelId ? { modelId } : {};
    const variants = await this.prisma.vehicleVariant.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        model: {
          include: { brand: true },
        },
      },
    });

    const safeVariants = variants.map((v) => {
      const { basePrice, ...publicVariant } = v;
      return isStaff ? { ...v, basePrice: Number(basePrice) } : publicVariant;
    });

    return { success: true, statusCode: 200, data: safeVariants };
  }

  async createVariant(dto: CreateVariantDto) {
    const model = await this.prisma.vehicleModel.findUnique({ where: { id: dto.modelId } });
    if (!model) {
      throw new NotFoundException({
        statusCode: 404,
        message: `Model dengan ID #${dto.modelId} tidak ditemukan.`,
      });
    }

    const variant = await this.prisma.vehicleVariant.create({
      data: {
        modelId: dto.modelId,
        name: dto.name.trim(),
        year: dto.year,
        engineCapacity: dto.engineCapacity || null,
        transmission: dto.transmission,
        fuelType: dto.fuelType,
        seatCapacity: dto.seatCapacity || 5,
        basePrice: dto.basePrice,
      },
    });
    return { success: true, statusCode: 201, message: 'Varian kendaraan berhasil dibuat.', data: variant };
  }
}
