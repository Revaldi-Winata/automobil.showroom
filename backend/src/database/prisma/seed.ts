import { PrismaClient, UserRole, VehicleStatus, TransmissionType, FuelType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Database Seeding ---');

  // 1. Clean existing records (in reverse dependency order)
  console.log('Cleaning existing records...');
  await prisma.aIChatMessage.deleteMany({});
  await prisma.aIChatSession.deleteMany({});
  await prisma.sparePartStockHistory.deleteMany({});
  await prisma.workOrderPart.deleteMany({});
  await prisma.sparePart.deleteMany({});
  await prisma.sparePartCategory.deleteMany({});
  await prisma.serviceReminder.deleteMany({});
  await prisma.warranty.deleteMany({});
  await prisma.vehicleHandover.deleteMany({});
  await prisma.refund.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.tradeInRecord.deleteMany({});
  await prisma.financingApplication.deleteMany({});
  await prisma.salesOrder.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.quotation.deleteMany({});
  await prisma.followUp.deleteMany({});
  await prisma.inquiry.deleteMany({});
  await prisma.lead.deleteMany({});
  await prisma.testDrive.deleteMany({});
  await prisma.vehicleStatusHistory.deleteMany({});
  await prisma.vehiclePhoto.deleteMany({});
  await prisma.vehicle.deleteMany({});
  await prisma.vehicleVariant.deleteMany({});
  await prisma.vehicleModel.deleteMany({});
  await prisma.brand.deleteMany({});
  await prisma.customer.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Seed Users
  console.log('Seeding Users with hashed credentials...');
  const defaultPassword = await bcrypt.hash('SecretPassword123!', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'revaldi@automobil.local',
      fullName: 'Revaldi Winata',
      passwordHash: defaultPassword,
      role: UserRole.ADMIN,
      phone: '081198765432',
      isActive: true,
    },
  });

  const salesManager = await prisma.user.create({
    data: {
      email: 'manager@automobil.local',
      fullName: 'Dewi Lestari',
      passwordHash: defaultPassword,
      role: UserRole.SALES_MANAGER,
      phone: '081298765431',
      isActive: true,
    },
  });

  const sales = await prisma.user.create({
    data: {
      email: 'sales@automobil.local',
      fullName: 'Bambang Pamungkas',
      passwordHash: defaultPassword,
      role: UserRole.SALES,
      phone: '081398765432',
      isActive: true,
    },
  });

  const inventoryStaff = await prisma.user.create({
    data: {
      email: 'inventory@automobil.local',
      fullName: 'Doni Pratama',
      passwordHash: defaultPassword,
      role: UserRole.INVENTORY_STAFF,
      phone: '081498765433',
      isActive: true,
    },
  });

  const financeStaff = await prisma.user.create({
    data: {
      email: 'finance@automobil.local',
      fullName: 'Siti Rahmawati',
      passwordHash: defaultPassword,
      role: UserRole.FINANCE_STAFF,
      phone: '081598765434',
      isActive: true,
    },
  });

  const workshopStaff = await prisma.user.create({
    data: {
      email: 'workshop@automobil.local',
      fullName: 'Agus Santoso (Kepala Bengkel)',
      passwordHash: defaultPassword,
      role: UserRole.WORKSHOP_STAFF,
      phone: '081698765435',
      isActive: true,
    },
  });

  const customerUser = await prisma.user.create({
    data: {
      email: 'budi@gmail.com',
      fullName: 'Budi Hartono',
      passwordHash: defaultPassword,
      role: UserRole.CUSTOMER,
      phone: '081234567890',
      isActive: true,
    },
  });

  // 3. Seed Customer Profile
  const customerProfile = await prisma.customer.create({
    data: {
      userId: customerUser.id,
      identityNumber: '3171012345670001',
      fullName: 'Budi Hartono',
      phone: '081234567890',
      email: 'budi@gmail.com',
      address: 'Jl. Sudirman No. 45, Kebayoran Baru',
      city: 'Jakarta Selatan',
    },
  });

  // 4. Seed Brands, Models, and Variants
  console.log('Seeding Brands and Vehicles catalog...');
  const toyota = await prisma.brand.create({
    data: {
      name: 'Toyota',
      country: 'Jepang',
      logoUrl: 'https://cdn.iconscout.com/icon/free/png-256/free-toyota-logo-icon-download-in-svg-png-gif-file-formats--brand-social-media-pack-logos-icons-2673797.png',
    },
  });

  const honda = await prisma.brand.create({
    data: {
      name: 'Honda',
      country: 'Jepang',
      logoUrl: 'https://cdn.iconscout.com/icon/free/png-256/free-honda-logo-icon-download-in-svg-png-gif-file-formats--brand-social-media-pack-logos-icons-2673801.png',
    },
  });

  const hyundai = await prisma.brand.create({
    data: {
      name: 'Hyundai',
      country: 'Korea Selatan',
      logoUrl: 'https://cdn.iconscout.com/icon/free/png-256/free-hyundai-logo-icon-download-in-svg-png-gif-file-formats--brand-social-media-pack-logos-icons-2673803.png',
    },
  });

  // Toyota Models
  const avanza = await prisma.vehicleModel.create({
    data: {
      brandId: toyota.id,
      name: 'Avanza',
      category: 'MPV',
    },
  });

  const zenix = await prisma.vehicleModel.create({
    data: {
      brandId: toyota.id,
      name: 'Innova Zenix',
      category: 'MPV',
    },
  });

  // Honda Model
  const hrv = await prisma.vehicleModel.create({
    data: {
      brandId: honda.id,
      name: 'HR-V',
      category: 'SUV',
    },
  });

  // Hyundai Model
  const ioniq5 = await prisma.vehicleModel.create({
    data: {
      brandId: hyundai.id,
      name: 'Ioniq 5',
      category: 'Electric SUV',
    },
  });

  // Variants
  const avanzaG = await prisma.vehicleVariant.create({
    data: {
      modelId: avanza.id,
      name: '1.5 G CVT TSS',
      year: 2024,
      engineCapacity: 1496,
      transmission: TransmissionType.CVT,
      fuelType: FuelType.PETROL,
      seatCapacity: 7,
      basePrice: 298000000,
    },
  });

  const zenixHEV = await prisma.vehicleVariant.create({
    data: {
      modelId: zenix.id,
      name: '2.0 Q Hybrid TSS Modellista',
      year: 2024,
      engineCapacity: 1987,
      transmission: TransmissionType.CVT,
      fuelType: FuelType.HYBRID,
      seatCapacity: 7,
      basePrice: 624000000,
    },
  });

  const hrvRS = await prisma.vehicleVariant.create({
    data: {
      modelId: hrv.id,
      name: '1.5 Turbo RS',
      year: 2024,
      engineCapacity: 1498,
      transmission: TransmissionType.CVT,
      fuelType: FuelType.PETROL,
      seatCapacity: 5,
      basePrice: 540300000,
    },
  });

  const ioniq5LongRange = await prisma.vehicleVariant.create({
    data: {
      modelId: ioniq5.id,
      name: 'Signature Long Range',
      year: 2024,
      engineCapacity: 0,
      transmission: TransmissionType.AUTOMATIC,
      fuelType: FuelType.ELECTRIC,
      seatCapacity: 5,
      basePrice: 782000000,
    },
  });

  // 5. Seed Vehicles (Physical Inventory Units)
  const car1 = await prisma.vehicle.create({
    data: {
      variantId: avanzaG.id,
      vin: 'MHFBAAA1234567001',
      engineNumber: '2NR-FE-109283',
      plateNumber: 'B 1234 SOK',
      color: 'Platinum White Pearl',
      odometer: 10,
      manufactureYear: 2024,
      price: 298000000,
      status: VehicleStatus.AVAILABLE,
      description: 'Unit ready stock, include kaca film 3M dan talang air original.',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80',
            isPrimary: true,
            caption: 'Tampak Depan Tiga Perempat',
          },
        ],
      },
    },
  });

  const car2 = await prisma.vehicle.create({
    data: {
      variantId: zenixHEV.id,
      vin: 'MHFBAAA1234567002',
      engineNumber: 'M20A-FXS-981273',
      plateNumber: 'B 5678 SOK',
      color: 'Attitude Black Mica',
      odometer: 15,
      manufactureYear: 2024,
      price: 624000000,
      status: VehicleStatus.AVAILABLE,
      description: 'Innova Zenix Q Hybrid Modellista, Captain Seat dengan Ottoman dan Panoramic Roof.',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
            isPrimary: true,
            caption: 'Tampak Samping Eksterior',
          },
        ],
      },
    },
  });

  const car3 = await prisma.vehicle.create({
    data: {
      variantId: hrvRS.id,
      vin: 'MRHBAAA1234567003',
      engineNumber: 'L15B7-554433',
      plateNumber: 'B 9012 SOK',
      color: 'Ignite Red Metallic Dual Tone',
      odometer: 5,
      manufactureYear: 2024,
      price: 540300000,
      status: VehicleStatus.AVAILABLE,
      description: 'All New Honda HR-V RS Turbo 177 PS dengan Honda SENSING.',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80',
            isPrimary: true,
            caption: 'Tampak Depan Sporty',
          },
        ],
      },
    },
  });

  const car4 = await prisma.vehicle.create({
    data: {
      variantId: ioniq5LongRange.id,
      vin: 'KMHBAAA1234567004',
      engineNumber: 'EM07-EV-887766',
      plateNumber: 'B 8888 EV',
      color: 'Gravity Gold Matte',
      odometer: 1200,
      manufactureYear: 2024,
      price: 782000000,
      status: VehicleStatus.AVAILABLE,
      description: 'Hyundai Ioniq 5 Signature Long Range, V2L Ready, Jarak Tempuh hingga 481 KM.',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80',
            isPrimary: true,
            caption: 'Eksterior Futuristic',
          },
        ],
      },
    },
  });

  // 6. Seed Spare Parts Categories & Spare Parts
  console.log('Seeding Workshop Spare Parts...');
  const catOli = await prisma.sparePartCategory.create({
    data: {
      name: 'Oli & Pelumas Mesin',
      description: 'Pelumas sintetis mesin bensin, diesel, dan cairan transmisi',
    },
  });

  const catRem = await prisma.sparePartCategory.create({
    data: {
      name: 'Sistem Pengereman',
      description: 'Brake pads, disc rotor, dan minyak rem DOT 4',
    },
  });

  const catFilter = await prisma.sparePartCategory.create({
    data: {
      name: 'Filter Udara & Oli',
      description: 'Filter saringan oli mesin, kabin AC, dan intake udara',
    },
  });

  await prisma.sparePart.createMany({
    data: [
      {
        partNumber: '04152-YZZA6',
        name: 'Oil Filter Element Toyota Original',
        categoryId: catFilter.id,
        stockQuantity: 45,
        minStockThreshold: 10,
        unitPrice: 85000,
        unitOfMeasure: 'PCS',
      },
      {
        partNumber: '08880-83389',
        name: 'Toyota Motor Oil 0W-20 Full Synthetic (4 Liter)',
        categoryId: catOli.id,
        stockQuantity: 32,
        minStockThreshold: 8,
        unitPrice: 435000,
        unitOfMeasure: 'CAN',
      },
      {
        partNumber: '04465-0K360',
        name: 'Brake Pad Front Fortuner / Innova Reborn',
        categoryId: catRem.id,
        stockQuantity: 18,
        minStockThreshold: 5,
        unitPrice: 780000,
        unitOfMeasure: 'SET',
      },
      {
        partNumber: '17801-0M020',
        name: 'Air Filter Avanza / Veloz 2022+',
        categoryId: catFilter.id,
        stockQuantity: 28,
        minStockThreshold: 5,
        unitPrice: 135000,
        unitOfMeasure: 'PCS',
      },
    ],
  });

  console.log('--- Database Seeding Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Seeding Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
