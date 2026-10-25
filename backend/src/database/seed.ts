/**
 * AutoMobil Integrated Dealer Management System (IMS)
 * Database Seeder Script
 *
 * Menginisialisasi data master awal dan akun dummy untuk 8 peran pengguna (IAM),
 * master merek, model, varian kendaraan, unit fisik showroom (Vehicle),
 * profil pelanggan, serta inventaris suku cadang bengkel.
 */

import {
  PrismaClient,
  UserRole,
  CustomerClassification,
  TransmissionType,
  FuelType,
  VehicleStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Memulai proses seeding basis data AutoMobil IMS...');

  // 1. Membersihkan data lama secara terurut untuk menghindari foreign key constraint error
  console.log('🧹 Membersihkan tabel-tabel transaksi dan katalog lama...');
  await prisma.aIChatMessage.deleteMany();
  await prisma.aIChatSession.deleteMany();
  await prisma.sparePartStockHistory.deleteMany();
  await prisma.workOrderPart.deleteMany();
  await prisma.workOrder.deleteMany();
  await prisma.serviceReminder.deleteMany();
  await prisma.warranty.deleteMany();
  await prisma.vehicleHandover.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.financingApplication.deleteMany();
  await prisma.tradeInRecord.deleteMany();
  await prisma.salesOrder.deleteMany();
  await prisma.quotation.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.testDrive.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.vehicleStatusHistory.deleteMany();
  await prisma.vehiclePhoto.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.vehicleVariant.deleteMany();
  await prisma.vehicleModel.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.sparePart.deleteMany();
  await prisma.sparePartCategory.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();

  // 2. Hash default password untuk seluruh akun demo
  const defaultPassword = 'Password123!';
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(defaultPassword, salt);

  console.log('👤 Menginisialisasi 8 akun pengguna (IAM Multi-role)...');
  const usersData = [
    {
      email: 'admin@automobil.com',
      fullName: 'System Administrator',
      phone: '+62811000001',
      role: UserRole.ADMIN,
      passwordHash,
    },
    {
      email: 'management@automobil.com',
      fullName: 'Bambang Soedirgo (Direksi)',
      phone: '+62811000002',
      role: UserRole.MANAGEMENT,
      passwordHash,
    },
    {
      email: 'sales.manager@automobil.com',
      fullName: 'Hendrawan Wijaya (Sales Manager)',
      phone: '+62811000003',
      role: UserRole.SALES_MANAGER,
      passwordHash,
    },
    {
      email: 'sales@automobil.com',
      fullName: 'Rian Pratama (Sales Executive)',
      phone: '+62811000004',
      role: UserRole.SALES,
      passwordHash,
    },
    {
      email: 'inventory@automobil.com',
      fullName: 'Bagus Prasetyo (Inventory Officer)',
      phone: '+62811000005',
      role: UserRole.INVENTORY_STAFF,
      passwordHash,
    },
    {
      email: 'finance@automobil.com',
      fullName: 'Siti Nurhaliza (Finance Officer)',
      phone: '+62811000006',
      role: UserRole.FINANCE_STAFF,
      passwordHash,
    },
    {
      email: 'workshop@automobil.com',
      fullName: 'Agus Santoso (Chief Mechanic)',
      phone: '+62811000007',
      role: UserRole.WORKSHOP_STAFF,
      passwordHash,
    },
    {
      email: 'customer@automobil.com',
      fullName: 'Ahmad Zulkarnain',
      phone: '+6281234567890',
      role: UserRole.CUSTOMER,
      passwordHash,
    },
  ];

  const createdUsers: Record<string, any> = {};
  for (const u of usersData) {
    const user = await prisma.user.create({ data: u });
    createdUsers[u.email] = user;
  }
  console.log(`✅ Berhasil membuat ${Object.keys(createdUsers).length} akun pengguna.`);

  // 3. Membuat profil pelanggan awal yang terhubung dengan akun CUSTOMER
  console.log('👥 Menginisialisasi profil pelanggan awal...');
  const customerUser = createdUsers['customer@automobil.com'];
  const sampleCustomer = await prisma.customer.create({
    data: {
      userId: customerUser.id,
      identityNumber: '3271012304950001',
      fullName: customerUser.fullName,
      phone: customerUser.phone,
      email: customerUser.email,
      address: 'Jl. Jenderal Sudirman Kav. 52-53, Kebayoran Baru',
      city: 'Jakarta Selatan',
      classification: CustomerClassification.INDIVIDUAL_REGULAR,
    },
  });
  console.log(`✅ Profil pelanggan dibuat untuk: ${sampleCustomer.fullName}`);

  // 4. Master Data Brand Kendaraan
  console.log('🚘 Menginisialisasi katalog Merek (Brand)...');
  const toyota = await prisma.brand.create({
    data: {
      name: 'Toyota',
      country: 'Japan',
      logoUrl: 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=300&q=80',
    },
  });

  const honda = await prisma.brand.create({
    data: {
      name: 'Honda',
      country: 'Japan',
      logoUrl: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=300&q=80',
    },
  });

  const bmw = await prisma.brand.create({
    data: {
      name: 'BMW',
      country: 'Germany',
      logoUrl: 'https://images.unsplash.com/photo-1555353540-64580b51c258?auto=format&fit=crop&w=300&q=80',
    },
  });

  const hyundai = await prisma.brand.create({
    data: {
      name: 'Hyundai',
      country: 'South Korea',
      logoUrl: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=300&q=80',
    },
  });

  // 5. Model & Varian Kendaraan
  console.log('📋 Menginisialisasi Model & Varian Kendaraan...');

  // Toyota Innova Zenix
  const modelZenix = await prisma.vehicleModel.create({
    data: {
      brandId: toyota.id,
      name: 'Kijang Innova Zenix',
      category: 'MPV',
    },
  });

  const variantZenixHybrid = await prisma.vehicleVariant.create({
    data: {
      modelId: modelZenix.id,
      name: '2.0 Q HV Modellista TSS',
      year: 2024,
      engineCapacity: 1987,
      transmission: TransmissionType.CVT,
      fuelType: FuelType.HYBRID,
      seatCapacity: 7,
      basePrice: 630600000,
    },
  });

  // Toyota Fortuner
  const modelFortuner = await prisma.vehicleModel.create({
    data: {
      brandId: toyota.id,
      name: 'Fortuner',
      category: 'SUV',
    },
  });

  const variantFortunerVRZ = await prisma.vehicleVariant.create({
    data: {
      modelId: modelFortuner.id,
      name: '2.8 VRZ 4x2 AT GR Sport',
      year: 2024,
      engineCapacity: 2755,
      transmission: TransmissionType.AUTOMATIC,
      fuelType: FuelType.DIESEL,
      seatCapacity: 7,
      basePrice: 640000000,
    },
  });

  // Honda Civic
  const modelCivic = await prisma.vehicleModel.create({
    data: {
      brandId: honda.id,
      name: 'Civic',
      category: 'Sedan',
    },
  });

  const variantCivicRS = await prisma.vehicleVariant.create({
    data: {
      modelId: modelCivic.id,
      name: 'RS 1.5L VTEC Turbo',
      year: 2024,
      engineCapacity: 1498,
      transmission: TransmissionType.CVT,
      fuelType: FuelType.PETROL,
      seatCapacity: 5,
      basePrice: 616800000,
    },
  });

  // BMW 3 Series
  const modelBMW3 = await prisma.vehicleModel.create({
    data: {
      brandId: bmw.id,
      name: '3 Series',
      category: 'Sedan',
    },
  });

  const variantBMW320i = await prisma.vehicleVariant.create({
    data: {
      modelId: modelBMW3.id,
      name: '320i M Sport LCI',
      year: 2024,
      engineCapacity: 1998,
      transmission: TransmissionType.AUTOMATIC,
      fuelType: FuelType.PETROL,
      seatCapacity: 5,
      basePrice: 1145000000,
    },
  });

  // Hyundai Ioniq 5
  const modelIoniq5 = await prisma.vehicleModel.create({
    data: {
      brandId: hyundai.id,
      name: 'Ioniq 5',
      category: 'EV Crossover',
    },
  });

  const variantIoniq5Long = await prisma.vehicleVariant.create({
    data: {
      modelId: modelIoniq5.id,
      name: 'Signature Long Range',
      year: 2024,
      engineCapacity: 0,
      transmission: TransmissionType.AUTOMATIC,
      fuelType: FuelType.ELECTRIC,
      seatCapacity: 5,
      basePrice: 895000000,
    },
  });

  // 6. Unit Fisik Kendaraan (Showroom Inventory Units)
  console.log('🏎️ Menginisialisasi Unit Fisik Kendaraan di Showroom...');

  const vehicle1 = await prisma.vehicle.create({
    data: {
      variantId: variantZenixHybrid.id,
      vin: 'MHF11AZX8P0123456',
      engineNumber: 'M20AFX1029384',
      plateNumber: 'B 1284 SAZ',
      color: 'Platinum White Pearl',
      odometer: 15,
      manufactureYear: 2024,
      price: 630000000,
      status: VehicleStatus.AVAILABLE,
      description: 'Unit pameran flagship dealer. Lengkap panoramic roof, ottoman seats, dan Toyota Safety Sense 3.0.',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
            isPrimary: true,
            caption: 'Front 3/4 Exterior View',
          },
        ],
      },
    },
  });

  const vehicle2 = await prisma.vehicle.create({
    data: {
      variantId: variantFortunerVRZ.id,
      vin: 'MHF11AFN8P0987654',
      engineNumber: '1GD0892147',
      plateNumber: 'B 2091 FTN',
      color: 'Attitude Black Mica',
      odometer: 25,
      manufactureYear: 2024,
      price: 640000000,
      status: VehicleStatus.AVAILABLE,
      description: 'SUV tangguh mesin diesel 2.800cc bertenaga 204 PS dengan paket aerokit GR Sport resmi.',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
            isPrimary: true,
            caption: 'Front Angle Black Fortuner',
          },
        ],
      },
    },
  });

  const vehicle3 = await prisma.vehicle.create({
    data: {
      variantId: variantCivicRS.id,
      vin: 'MRHFL1884PP102938',
      engineNumber: 'L15BG892102',
      plateNumber: 'B 8831 CVC',
      color: 'Ignite Red Metallic',
      odometer: 12,
      manufactureYear: 2024,
      price: 616800000,
      status: VehicleStatus.AVAILABLE,
      description: 'Sedan sporty ikonik dengan Honda SENSING, twin exhaust finisher, dan interior suede beraksen merah.',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=1200&q=80',
            isPrimary: true,
            caption: 'Sporty Red Sedan Profile',
          },
        ],
      },
    },
  });

  const vehicle4 = await prisma.vehicle.create({
    data: {
      variantId: variantBMW320i.id,
      vin: 'WBA5R11030FM49201',
      engineNumber: 'B48B20A91823',
      plateNumber: 'B 320 BMW',
      color: 'Mineral White Metallic',
      odometer: 8,
      manufactureYear: 2024,
      price: 1145000000,
      status: VehicleStatus.AVAILABLE,
      description: 'Premium compact executive sedan dengan BMW Curved Display dan transmisi Steptronic Sport 8-percepatan.',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80',
            isPrimary: true,
            caption: 'BMW Luxury White Sedan',
          },
        ],
      },
    },
  });

  const vehicle5 = await prisma.vehicle.create({
    data: {
      variantId: variantIoniq5Long.id,
      vin: 'KMHL841ABNU192834',
      engineNumber: 'EM12849201',
      plateNumber: 'B 1055 ION',
      color: 'Gravity Gold Matte',
      odometer: 5,
      manufactureYear: 2024,
      price: 895000000,
      status: VehicleStatus.AVAILABLE,
      description: 'Kendaraan listrik masa depan dengan arsitektur 800V ultra-fast charging dan fitur V2L (Vehicle-to-Load).',
      photos: {
        create: [
          {
            photoUrl: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
            isPrimary: true,
            caption: 'Electric Vehicle Futuristic Profile',
          },
        ],
      },
    },
  });

  console.log(`✅ Berhasil membuat 5 unit kendaraan showroom aktif.`);

  // 7. Suku Cadang Bengkel (Spare Parts)
  console.log('🔧 Menginisialisasi Kategori & Inventaris Suku Cadang...');

  const catLubricants = await prisma.sparePartCategory.create({
    data: {
      name: 'Engine Lubricants & Filters',
      description: 'Pelumas mesin sintetik dan filter oli bersertifikasi OEM',
    },
  });

  const catBrakes = await prisma.sparePartCategory.create({
    data: {
      name: 'Braking System',
      description: 'Kampas rem cakram dan tromol standar keselamatan tinggi',
    },
  });

  const catIgnition = await prisma.sparePartCategory.create({
    data: {
      name: 'Electrical & Ignition',
      description: 'Busi iridium, aki maintenance-free, dan sensor pengapian',
    },
  });

  await prisma.sparePart.createMany({
    data: [
      {
        partNumber: '04152-YZZA6',
        name: 'Toyota Genuine Oil Filter Element',
        categoryId: catLubricants.id,
        stockQuantity: 45,
        minStockThreshold: 10,
        unitPrice: 85000,
        unitOfMeasure: 'PCS',
      },
      {
        partNumber: '08880-83389',
        name: 'Toyota Motor Oil 5W-30 Full Synthetic (4L)',
        categoryId: catLubricants.id,
        stockQuantity: 30,
        minStockThreshold: 8,
        unitPrice: 385000,
        unitOfMeasure: 'BOTTLE',
      },
      {
        partNumber: '04465-0K340',
        name: 'Front Brake Pad Kit (Fortuner/Innova)',
        categoryId: catBrakes.id,
        stockQuantity: 20,
        minStockThreshold: 5,
        unitPrice: 750000,
        unitOfMeasure: 'SET',
      },
      {
        partNumber: '90919-01275',
        name: 'Iridium Tough Spark Plug SC20HR11',
        categoryId: catIgnition.id,
        stockQuantity: 60,
        minStockThreshold: 12,
        unitPrice: 125000,
        unitOfMeasure: 'PCS',
      },
    ],
  });

  console.log('✅ Inventaris suku cadang bengkel berhasil diinisiasi.');
  console.log('🎉 Seeding basis data AutoMobil IMS selesai dengan sukses!');
}

main()
  .catch((e) => {
    console.error('❌ Terjadi kesalahan saat proses seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
