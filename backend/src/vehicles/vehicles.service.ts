import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleStatusDto } from './dto/update-vehicle-status.dto';
import { VehicleQueryDto } from './dto/vehicle-query.dto';
import {
  VehicleStatus,
  Prisma,
  VehicleConditionType,
  BpkbLegalStatus,
  StnkStatus,
} from '@prisma/client';

/**
 * Service pengelola inventaris fisik kendaraan showroom AutoMobil IMS.
 * Menangani query katalog publik multi-kriteria, detail spesifikasi,
 * serta transisi status inventaris unit fisik dengan riwayat status atomik.
 */
@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  /**
   * Mengambil daftar inventaris kendaraan dengan filter multi-kriteria dan pagination.
   *
   * @param query Parameter filter pencarian
   * @param isStaff Apakah pemanggil adalah staf internal dealer (dapat melihat semua status)
   */
  async findAll(query: VehicleQueryDto, isStaff = false) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 12));
    const skip = (page - 1) * limit;

    const where: Prisma.VehicleWhereInput = {};

    // 1. Kebijakan status: Publik & Pelanggan secara ketat HANYA DAPAT melihat unit AVAILABLE.
    // Hanya staf backoffice yang diizinkan memfilter status lain (RESERVED, SOLD, INACTIVE).
    if (!isStaff) {
      where.status = VehicleStatus.AVAILABLE;
    } else if (query.status) {
      where.status = query.status;
    }

    // 2. Filter relasi hierarkis brand, model, dan varian
    const variantWhere: Prisma.VehicleVariantWhereInput = {};

    if (query.transmission) {
      variantWhere.transmission = query.transmission;
    }

    if (query.fuelType) {
      variantWhere.fuelType = query.fuelType;
    }

    if (query.brandId || query.modelId || query.category) {
      const modelWhere: Prisma.VehicleModelWhereInput = {};
      if (query.brandId) modelWhere.brandId = query.brandId;
      if (query.modelId) modelWhere.id = query.modelId;
      if (query.category) modelWhere.category = { contains: query.category };
      variantWhere.model = modelWhere;
    }

    if (Object.keys(variantWhere).length > 0) {
      where.variant = variantWhere;
    }

    // 3. Filter rentang harga (Decimal IDR)
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {};
      if (query.minPrice !== undefined) where.price.gte = new Prisma.Decimal(query.minPrice);
      if (query.maxPrice !== undefined) where.price.lte = new Prisma.Decimal(query.maxPrice);
    }

    // 3.1. Filter atribut pasar lokal Indonesia
    if (query.conditionType) {
      where.conditionType = query.conditionType;
    }
    if (query.platePolicy) {
      where.platePolicy = query.platePolicy;
    }
    if (query.bpkbStatus) {
      where.bpkbStatus = query.bpkbStatus;
    }

    // 4. Filter teks pencarian (search keyword)
    if (query.search) {
      const s = query.search.trim();
      where.OR = [
        { vin: { contains: s } },
        { color: { contains: s } },
        { plateNumber: { contains: s } },
        { variant: { name: { contains: s } } },
        { variant: { model: { name: { contains: s } } } },
        { variant: { model: { brand: { name: { contains: s } } } } },
      ];
    }

    // 5. Parameter pengurutan (Sorting)
    const orderBy: Prisma.VehicleOrderByWithRelationInput = {};
    const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';

    if (query.sortBy === 'price') {
      orderBy.price = sortOrder;
    } else if (query.sortBy === 'manufactureYear') {
      orderBy.manufactureYear = sortOrder;
    } else if (query.sortBy === 'odometer') {
      orderBy.odometer = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    const [total, vehicles] = await Promise.all([
      this.prisma.vehicle.count({ where }),
      this.prisma.vehicle.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          variant: {
            include: {
              model: {
                include: { brand: true },
              },
            },
          },
          photos: {
            orderBy: { isPrimary: 'desc' },
          },
        },
      }),
    ]);

    // Format output ramah untuk presentation layer
    const formattedItems = vehicles.map((v) => {
      const primaryPhoto = v.photos.find((p) => p.isPrimary)?.photoUrl || v.photos[0]?.photoUrl || null;
      return {
        id: v.id,
        vin: v.vin,
        engineNumber: v.engineNumber,
        plateNumber: v.plateNumber,
        color: v.color,
        odometer: v.odometer,
        manufactureYear: v.manufactureYear,
        price: Number(v.price),
        status: v.status,
        conditionType: v.conditionType,
        bpkbStatus: v.bpkbStatus,
        stnkStatus: v.stnkStatus,
        taxAnnualExpiryDate: v.taxAnnualExpiryDate,
        taxFiveYearExpiryYear: v.taxFiveYearExpiryYear,
        platePolicy: v.platePolicy,
        yardSlotLocation: v.yardSlotLocation,
        purchaseCost: isStaff ? (v.purchaseCost ? Number(v.purchaseCost) : null) : undefined,
        description: v.description,
        isTradeInStock: v.isTradeInStock,
        primaryPhoto,
        brand: v.variant.model.brand.name,
        brandLogo: v.variant.model.brand.logoUrl,
        model: v.variant.model.name,
        category: v.variant.model.category,
        variant: v.variant.name,
        transmission: v.variant.transmission,
        fuelType: v.variant.fuelType,
        seatCapacity: v.variant.seatCapacity,
        engineCapacity: v.variant.engineCapacity,
        createdAt: v.createdAt,
      };
    });

    return {
      success: true,
      statusCode: 200,
      data: {
        items: formattedItems,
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
   * Mengambil detail lengkap spesifikasi unit kendaraan fisik.
   * Riwayat status (statusHistories) dan internal base cost (basePrice)
   * secara ketat diproteksi dan hanya disajikan bagi staf internal backoffice.
   *
   * @param id ID kendaraan fisik
   * @param isStaff Apakah pemanggil adalah staf internal dealer terautentikasi
   */
  async findOne(id: number, isStaff = false) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        variant: {
          include: {
            model: {
              include: { brand: true },
            },
          },
        },
        photos: {
          orderBy: { isPrimary: 'desc' },
        },
        ...(isStaff
          ? {
              statusHistories: {
                orderBy: { createdAt: 'desc' },
                include: {
                  changedBy: {
                    select: { id: true, fullName: true, role: true },
                  },
                },
              },
            }
          : {}),
      },
    });

    if (!vehicle) {
      throw new NotFoundException({
        statusCode: 404,
        message: `Kendaraan dengan ID #${id} tidak ditemukan.`,
        error: 'VehicleNotFound',
      });
    }

    // Sanitasi internal pricing: basePrice pabrikan disembunyikan dari publik/customer
    const { basePrice, ...publicVariant } = vehicle.variant;
    const safeVariant = isStaff
      ? { ...publicVariant, basePrice: Number(basePrice) }
      : publicVariant;

    return {
      success: true,
      statusCode: 200,
      data: {
        ...vehicle,
        price: Number(vehicle.price),
        purchaseCost: isStaff ? (vehicle.purchaseCost ? Number(vehicle.purchaseCost) : null) : undefined,
        variant: safeVariant,
      },
    };
  }

  /**
   * Menambahkan unit fisik kendaraan baru ke dalam showroom dealer (INVENTORY_STAFF & ADMIN).
   *
   * @param dto Payload data kendaraan
   * @param staffId ID staf penginput
   */
  async create(dto: CreateVehicleDto, staffId: number) {
    // 1. Cek keunikan VIN dan Engine Number
    const existingVin = await this.prisma.vehicle.findUnique({
      where: { vin: dto.vin.trim() },
    });
    if (existingVin) {
      throw new ConflictException({
        statusCode: 409,
        message: `Nomor Rangka (VIN) '${dto.vin}' sudah terdaftar dalam sistem.`,
        error: 'DuplicateVin',
      });
    }

    const existingEngine = await this.prisma.vehicle.findUnique({
      where: { engineNumber: dto.engineNumber.trim() },
    });
    if (existingEngine) {
      throw new ConflictException({
        statusCode: 409,
        message: `Nomor Mesin '${dto.engineNumber}' sudah terdaftar dalam sistem.`,
        error: 'DuplicateEngineNumber',
      });
    }

    // 2. Verifikasi keberadaan varian
    const variant = await this.prisma.vehicleVariant.findUnique({
      where: { id: dto.variantId },
    });
    if (!variant) {
      throw new NotFoundException({
        statusCode: 404,
        message: `Varian kendaraan dengan ID #${dto.variantId} tidak ditemukan.`,
        error: 'VariantNotFound',
      });
    }

    // 3. Eksekusi atomik pembuatan vehicle, foto, dan status history awal
    return await this.prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.create({
        data: {
          variantId: dto.variantId,
          vin: dto.vin.trim(),
          engineNumber: dto.engineNumber.trim(),
          plateNumber: dto.plateNumber?.trim() || null,
          color: dto.color.trim(),
          odometer: dto.odometer || 0,
          manufactureYear: dto.manufactureYear,
          price: dto.price,
          status: VehicleStatus.AVAILABLE,
          conditionType: dto.conditionType || VehicleConditionType.BRAND_NEW,
          bpkbStatus: dto.bpkbStatus || BpkbLegalStatus.IN_HAND,
          stnkStatus: dto.stnkStatus || StnkStatus.ACTIVE,
          taxAnnualExpiryDate: dto.taxAnnualExpiryDate ? new Date(dto.taxAnnualExpiryDate) : null,
          taxFiveYearExpiryYear: dto.taxFiveYearExpiryYear || null,
          platePolicy: dto.platePolicy || null,
          yardSlotLocation: dto.yardSlotLocation || null,
          purchaseCost: dto.purchaseCost ? new Prisma.Decimal(dto.purchaseCost) : null,
          description: dto.description || null,
          isTradeInStock: dto.isTradeInStock || false,
        },
      });

      // Simpan foto jika dilampirkan
      if (dto.photos && dto.photos.length > 0) {
        const photoData = dto.photos.map((url, idx) => ({
          vehicleId: vehicle.id,
          photoUrl: url,
          isPrimary: idx === 0,
          caption: idx === 0 ? 'Primary Showroom Photo' : `Gallery photo #${idx + 1}`,
        }));

        await tx.vehiclePhoto.createMany({
          data: photoData,
        });
      }

      // Catat status awal ke riwayat
      await tx.vehicleStatusHistory.create({
        data: {
          vehicleId: vehicle.id,
          oldStatus: VehicleStatus.AVAILABLE,
          newStatus: VehicleStatus.AVAILABLE,
          changedById: staffId,
          notes: 'Unit fisik baru didaftarkan ke inventaris showroom',
        },
      });

      // Audit Log
      await tx.auditLog.create({
        data: {
          userId: staffId,
          action: 'CREATE_VEHICLE',
          module: 'INVENTORY',
          recordId: vehicle.id,
          payload: JSON.stringify({ vin: vehicle.vin, price: vehicle.price }),
        },
      });

      return {
        success: true,
        statusCode: 201,
        message: `Unit kendaraan dengan VIN '${vehicle.vin}' berhasil ditambahkan ke inventaris.`,
        data: vehicle,
      };
    });
  }

  /**
   * Memperbarui status unit fisik dengan transaksi atomik dan pencatatan audit status (TC-INV-01 & TC-INV-02).
   * Seluruh pembacaan dan mutasi state dieksekusi di dalam isolation boundary prisma.$transaction
   * guna menjamin ACID compliance dan mencegah race condition pada perubahan status bersamaan.
   *
   * @param id ID kendaraan
   * @param dto Status baru dan catatan
   * @param staffId ID staf pengubah status
   */
  async updateStatus(id: number, dto: UpdateVehicleStatusDto, staffId: number) {
    return await this.prisma.$transaction(async (tx) => {
      // 1. Eksekusi query di dalam transaksi untuk memperoleh status terkini tanpa risiko race condition
      const vehicle = await tx.vehicle.findUnique({ where: { id } });
      if (!vehicle) {
        throw new NotFoundException({
          statusCode: 404,
          message: `Kendaraan dengan ID #${id} tidak ditemukan.`,
          error: 'VehicleNotFound',
        });
      }

      // 2. Validasi invariant terminal state: unit SOLD tidak dapat dimutasi kembali secara sepihak
      if (vehicle.status === VehicleStatus.SOLD) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Unit kendaraan telah berstatus SOLD (terjual) dan tidak dapat dimutasi kembali.',
          error: 'TerminalVehicleStatusError',
        });
      }

      if (vehicle.status === dto.status) {
        return {
          success: true,
          statusCode: 200,
          message: `Status unit kendaraan sudah bernilai '${dto.status}'.`,
          data: vehicle,
        };
      }

      const oldStatus = vehicle.status;

      // 3. Mutasi status unit fisik kendaraan
      const updated = await tx.vehicle.update({
        where: { id },
        data: { status: dto.status },
      });

      // 4. Catat mutasi status ke riwayat audit VehicleStatusHistory
      await tx.vehicleStatusHistory.create({
        data: {
          vehicleId: id,
          oldStatus,
          newStatus: dto.status,
          changedById: staffId,
          notes: dto.notes || `Status diubah dari ${oldStatus} menjadi ${dto.status}`,
        },
      });

      // 5. Catat ke Audit Log trail sistem
      await tx.auditLog.create({
        data: {
          userId: staffId,
          action: 'UPDATE_VEHICLE_STATUS',
          module: 'INVENTORY',
          recordId: id,
          payload: JSON.stringify({ oldStatus, newStatus: dto.status, notes: dto.notes }),
        },
      });

      return {
        success: true,
        statusCode: 200,
        message: `Status kendaraan berhasil diperbarui menjadi '${dto.status}'.`,
        data: updated,
      };
    });
  }
}
