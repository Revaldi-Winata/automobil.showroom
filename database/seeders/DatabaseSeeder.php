<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Customer;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use App\Models\VehiclePhoto;
use App\Models\VehicleVariant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Matikan Foreign Key Checks untuk membersihkan data lama secara bersih
        Schema::disableForeignKeyConstraints();

        DB::table('spare_part_stock_histories')->delete();
        DB::table('work_order_parts')->delete();
        DB::table('work_orders')->delete();
        DB::table('mechanics')->delete();
        DB::table('service_reminders')->delete();
        DB::table('warranties')->delete();
        DB::table('vehicle_handovers')->delete();
        DB::table('refunds')->delete();
        DB::table('payments')->delete();
        DB::table('financing_applications')->delete();
        DB::table('leasing_providers')->delete();
        DB::table('trade_in_records')->delete();
        DB::table('sales_orders')->delete();
        DB::table('quotations')->delete();
        DB::table('bookings')->delete();
        DB::table('test_drives')->delete();
        DB::table('follow_ups')->delete();
        DB::table('inquiries')->delete();
        DB::table('leads')->delete();
        DB::table('customer_wishlists')->delete();
        DB::table('customers')->delete();
        DB::table('vehicle_status_histories')->delete();
        DB::table('vehicle_photos')->delete();
        DB::table('vehicle_inbound_photos')->delete();
        DB::table('vehicle_inspection_checklist_items')->delete();
        DB::table('vehicle_inspection_orders')->delete();
        DB::table('vehicle_administrative_audits')->delete();
        DB::table('vehicle_inbound_procurements')->delete();
        DB::table('vehicles')->delete();
        DB::table('vehicle_variants')->delete();
        DB::table('vehicle_models')->delete();
        DB::table('brands')->delete();
        DB::table('spare_parts')->delete();
        DB::table('spare_part_categories')->delete();
        DB::table('audit_logs')->delete();
        DB::table('users')->delete();

        Schema::enableForeignKeyConstraints();

        // 2. Hash password default 'password123' untuk seluruh akun demo IAM
        $defaultPassword = Hash::make('password123');

        $usersData = [
            [
                'email' => 'admin@automobil.com',
                'full_name' => 'System Administrator',
                'phone' => '+62811000001',
                'role' => 'ADMIN',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
            [
                'email' => 'management@automobil.com',
                'full_name' => 'Bambang Soedirgo (Direksi)',
                'phone' => '+62811000002',
                'role' => 'MANAGEMENT',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
            [
                'email' => 'sales.manager@automobil.com',
                'full_name' => 'Hendrawan Wijaya (Sales Manager)',
                'phone' => '+62811000003',
                'role' => 'SALES_MANAGER',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
            [
                'email' => 'sales@automobil.com',
                'full_name' => 'Rian Pratama (Sales Executive)',
                'phone' => '+62811000004',
                'role' => 'SALES',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
            [
                'email' => 'inventory@automobil.com',
                'full_name' => 'Bagus Prasetyo (Inventory Officer)',
                'phone' => '+62811000005',
                'role' => 'INVENTORY_STAFF',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
            [
                'email' => 'finance@automobil.com',
                'full_name' => 'Siti Nurhaliza (Finance Officer)',
                'phone' => '+62811000006',
                'role' => 'FINANCE_STAFF',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
            [
                'email' => 'workshop@automobil.com',
                'full_name' => 'Agus Santoso (Service Advisor / Bengkel)',
                'phone' => '+62811000007',
                'role' => 'WORKSHOP_STAFF',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
            [
                'email' => 'sparepart@automobil.com',
                'full_name' => 'Dedi Kurniawan (Admin Gudang Sparepart)',
                'phone' => '+62811000008',
                'role' => 'SPARE_PART_STAFF',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
            [
                'email' => 'customer@automobil.com',
                'full_name' => 'Ahmad Zulkarnain',
                'phone' => '+6281234567890',
                'role' => 'CUSTOMER',
                'password' => $defaultPassword,
                'is_active' => true,
            ],
        ];

        $createdUsers = [];
        foreach ($usersData as $data) {
            $user = User::create($data);
            $createdUsers[$data['email']] = $user;
        }

        // 3. Profil Pelanggan Awal (Customer)
        $customerUser = $createdUsers['customer@automobil.com'];
        Customer::create([
            'user_id' => $customerUser->id,
            'identity_number' => '3271012304950001',
            'full_name' => $customerUser->full_name,
            'phone' => $customerUser->phone,
            'email' => $customerUser->email,
            'address' => 'Jl. Jenderal Sudirman Kav. 52-53, Kebayoran Baru',
            'city' => 'Jakarta Selatan',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        // 4. Master Merek (Brands)
        $toyota = Brand::create([
            'name' => 'Toyota',
            'country' => 'Japan',
            'logo_url' => 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=300&q=80',
        ]);

        $honda = Brand::create([
            'name' => 'Honda',
            'country' => 'Japan',
            'logo_url' => 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=300&q=80',
        ]);

        $bmw = Brand::create([
            'name' => 'BMW',
            'country' => 'Germany',
            'logo_url' => 'https://images.unsplash.com/photo-1555353540-64580b51c258?auto=format&fit=crop&w=300&q=80',
        ]);

        $hyundai = Brand::create([
            'name' => 'Hyundai',
            'country' => 'South Korea',
            'logo_url' => 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=300&q=80',
        ]);

        // 5. Model & Varian Kendaraan
        // Toyota Innova Zenix
        $modelZenix = VehicleModel::create([
            'brand_id' => $toyota->id,
            'name' => 'Kijang Innova Zenix',
            'category' => 'MPV',
        ]);

        $variantZenixHybrid = VehicleVariant::create([
            'model_id' => $modelZenix->id,
            'name' => '2.0 Q HV Modellista TSS',
            'year' => 2024,
            'engine_capacity' => 1987,
            'transmission' => 'CVT',
            'fuel_type' => 'HYBRID',
            'seat_capacity' => 7,
            'base_price' => 630600000,
        ]);

        // Toyota Fortuner
        $modelFortuner = VehicleModel::create([
            'brand_id' => $toyota->id,
            'name' => 'Fortuner',
            'category' => 'SUV',
        ]);

        $variantFortunerVRZ = VehicleVariant::create([
            'model_id' => $modelFortuner->id,
            'name' => '2.8 VRZ 4x2 AT GR Sport',
            'year' => 2024,
            'engine_capacity' => 2755,
            'transmission' => 'AUTOMATIC',
            'fuel_type' => 'DIESEL',
            'seat_capacity' => 7,
            'base_price' => 640000000,
        ]);

        // Honda Civic
        $modelCivic = VehicleModel::create([
            'brand_id' => $honda->id,
            'name' => 'Civic',
            'category' => 'Sedan',
        ]);

        $variantCivicRS = VehicleVariant::create([
            'model_id' => $modelCivic->id,
            'name' => 'RS 1.5L VTEC Turbo',
            'year' => 2024,
            'engine_capacity' => 1498,
            'transmission' => 'CVT',
            'fuel_type' => 'PETROL',
            'seat_capacity' => 5,
            'base_price' => 616800000,
        ]);

        // BMW 3 Series
        $modelBMW3 = VehicleModel::create([
            'brand_id' => $bmw->id,
            'name' => '3 Series',
            'category' => 'Sedan',
        ]);

        $variantBMW320i = VehicleVariant::create([
            'model_id' => $modelBMW3->id,
            'name' => '320i M Sport LCI',
            'year' => 2024,
            'engine_capacity' => 1998,
            'transmission' => 'AUTOMATIC',
            'fuel_type' => 'PETROL',
            'seat_capacity' => 5,
            'base_price' => 1145000000,
        ]);

        // Hyundai Ioniq 5
        $modelIoniq5 = VehicleModel::create([
            'brand_id' => $hyundai->id,
            'name' => 'Ioniq 5',
            'category' => 'EV Crossover',
        ]);

        $variantIoniq5Long = VehicleVariant::create([
            'model_id' => $modelIoniq5->id,
            'name' => 'Signature Long Range',
            'year' => 2024,
            'engine_capacity' => 0,
            'transmission' => 'AUTOMATIC',
            'fuel_type' => 'ELECTRIC',
            'seat_capacity' => 5,
            'base_price' => 895000000,
        ]);

        // 6. Unit Fisik Kendaraan (Showroom Inventory Units)
        $vehicle1 = Vehicle::create([
            'variant_id' => $variantZenixHybrid->id,
            'vin' => 'MHF11AZX8P0123456',
            'engine_number' => 'M20AFX1029384',
            'plate_number' => 'B 1284 SAZ',
            'color' => 'Platinum White Pearl',
            'odometer' => 15,
            'manufacture_year' => 2024,
            'price' => 630000000,
            'status' => 'AVAILABLE',
            'description' => 'Unit pameran flagship dealer. Lengkap panoramic roof, ottoman seats, dan Toyota Safety Sense 3.0.',
        ]);

        VehiclePhoto::create([
            'vehicle_id' => $vehicle1->id,
            'photo_url' => 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
            'is_primary' => true,
            'caption' => 'Front 3/4 Exterior View',
        ]);

        $vehicle2 = Vehicle::create([
            'variant_id' => $variantFortunerVRZ->id,
            'vin' => 'MHF11AFN8P0987654',
            'engine_number' => '1GD0892147',
            'plate_number' => 'B 2091 FTN',
            'color' => 'Attitude Black Mica',
            'odometer' => 25,
            'manufacture_year' => 2024,
            'price' => 640000000,
            'status' => 'AVAILABLE',
            'description' => 'SUV tangguh mesin diesel 2.800cc bertenaga 204 PS dengan paket aerokit GR Sport resmi.',
        ]);

        VehiclePhoto::create([
            'vehicle_id' => $vehicle2->id,
            'photo_url' => 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
            'is_primary' => true,
            'caption' => 'Front Angle Black Fortuner',
        ]);

        $vehicle3 = Vehicle::create([
            'variant_id' => $variantCivicRS->id,
            'vin' => 'MRHFL1884PP102938',
            'engine_number' => 'L15BG892102',
            'plate_number' => 'B 8831 CVC',
            'color' => 'Ignite Red Metallic',
            'odometer' => 12,
            'manufacture_year' => 2024,
            'price' => 616800000,
            'status' => 'AVAILABLE',
            'description' => 'Sedan sporty ikonik dengan Honda SENSING, twin exhaust finisher, dan interior suede beraksen merah.',
        ]);

        VehiclePhoto::create([
            'vehicle_id' => $vehicle3->id,
            'photo_url' => 'https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=1200&q=80',
            'is_primary' => true,
            'caption' => 'Sporty Red Sedan Profile',
        ]);

        $vehicle4 = Vehicle::create([
            'variant_id' => $variantBMW320i->id,
            'vin' => 'WBA5R11030FM49201',
            'engine_number' => 'B48B20A91823',
            'plate_number' => 'B 320 BMW',
            'color' => 'Mineral White Metallic',
            'odometer' => 8,
            'manufacture_year' => 2024,
            'price' => 1145000000,
            'status' => 'AVAILABLE',
            'description' => 'Premium compact executive sedan dengan BMW Curved Display dan transmisi Steptronic Sport 8-percepatan.',
        ]);

        VehiclePhoto::create([
            'vehicle_id' => $vehicle4->id,
            'photo_url' => 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80',
            'is_primary' => true,
            'caption' => 'BMW Luxury White Sedan',
        ]);

        $vehicle5 = Vehicle::create([
            'variant_id' => $variantIoniq5Long->id,
            'vin' => 'KMHL841ABNU192834',
            'engine_number' => 'EM12849201',
            'plate_number' => 'B 1055 ION',
            'color' => 'Gravity Gold Matte',
            'odometer' => 5,
            'manufacture_year' => 2024,
            'price' => 895000000,
            'status' => 'AVAILABLE',
            'description' => 'Kendaraan listrik masa depan dengan arsitektur 800V ultra-fast charging dan fitur V2L (Vehicle-to-Load).',
        ]);

        VehiclePhoto::create([
            'vehicle_id' => $vehicle5->id,
            'photo_url' => 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
            'is_primary' => true,
            'caption' => 'Electric Vehicle Futuristic Profile',
        ]);

        // 7. Suku Cadang Bengkel (Spare Parts)
        $catLubricants = SparePartCategory::create([
            'name' => 'Engine Lubricants & Filters',
            'description' => 'Pelumas mesin sintetik dan filter oli bersertifikasi OEM',
        ]);

        $catBrakes = SparePartCategory::create([
            'name' => 'Braking System',
            'description' => 'Kampas rem cakram dan tromol standar keselamatan tinggi',
        ]);

        $catIgnition = SparePartCategory::create([
            'name' => 'Electrical & Ignition',
            'description' => 'Busi iridium, aki maintenance-free, dan sensor pengapian',
        ]);

        SparePart::create([
            'part_number' => '04152-YZZA6',
            'name' => 'Toyota Genuine Oil Filter Element',
            'category_id' => $catLubricants->id,
            'stock_quantity' => 45,
            'min_stock_threshold' => 10,
            'unit_price' => 85000,
            'unit_of_measure' => 'PCS',
        ]);

        SparePart::create([
            'part_number' => '08880-83389',
            'name' => 'Toyota Motor Oil 5W-30 Full Synthetic (4L)',
            'category_id' => $catLubricants->id,
            'stock_quantity' => 30,
            'min_stock_threshold' => 8,
            'unit_price' => 385000,
            'unit_of_measure' => 'BOTTLE',
        ]);

        SparePart::create([
            'part_number' => '04465-0K340',
            'name' => 'Front Brake Pad Kit (Fortuner/Innova)',
            'category_id' => $catBrakes->id,
            'stock_quantity' => 20,
            'min_stock_threshold' => 5,
            'unit_price' => 750000,
            'unit_of_measure' => 'SET',
        ]);

        SparePart::create([
            'part_number' => '90919-01275',
            'name' => 'Iridium Tough Spark Plug SC20HR11',
            'category_id' => $catIgnition->id,
            'stock_quantity' => 60,
            'min_stock_threshold' => 12,
            'unit_price' => 125000,
            'unit_of_measure' => 'PCS',
        ]);

        // 13. Data Master Mekanik Bengkel (Pekerja Fisik Non-Akun)
        \App\Models\Mechanic::create([
            'name' => 'Agus Santoso',
            'code' => 'MCH-001',
            'phone' => '+6281234111001',
            'specialization' => 'Master Engine & Transmisi',
            'status' => 'AVAILABLE',
            'notes' => 'Sertifikasi Toyota Master Technician Level 3, spesialis overhoul mesin & transmisi AT/CVT',
        ]);

        \App\Models\Mechanic::create([
            'name' => 'Dedi Kurniawan',
            'code' => 'MCH-002',
            'phone' => '+6281234111002',
            'specialization' => 'Kaki-kaki, Rem & Suspensi',
            'status' => 'AVAILABLE',
            'notes' => 'Ahli spooring, balancing 3D, sistem pengereman ABS dan rekondisi rack steer',
        ]);

        \App\Models\Mechanic::create([
            'name' => 'Hendra Pratama',
            'code' => 'MCH-003',
            'phone' => '+6281234111003',
            'specialization' => 'Kelistrikan, ECU & AC Mobil',
            'status' => 'AVAILABLE',
            'notes' => 'Spesialis scanner diagnostik OBD-II, wiring harness, flushing kompresor AC & evaporator',
        ]);

        \App\Models\Mechanic::create([
            'name' => 'Rahmat Hidayat',
            'code' => 'MCH-004',
            'phone' => '+6281234111004',
            'specialization' => 'Quick Service & Tune-Up Rutin',
            'status' => 'AVAILABLE',
            'notes' => 'Teknisi servis berkala 10.000 - 50.000 KM, flushing oli matic & carbon cleaner',
        ]);

        // 14. Demo Berkas SPK & Pembayaran Kasir Showroom (Integrasi Inventaris & Komisi)
        $salesUser = $createdUsers['sales@automobil.com'];
        $adminUser = $createdUsers['admin@automobil.com'];
        $financeUser = $createdUsers['finance@automobil.com'];

        // Customer Walk-in
        $custWalkIn = Customer::firstOrCreate(
            ['phone' => '+6281399887766'],
            [
                'identity_number' => '3171022405890002',
                'full_name' => 'Bambang Santoso (Tamu Showroom)',
                'email' => 'bambang.santoso@email.com',
                'address' => 'Jl. Radio Dalam No. 18, Gandaria Utara',
                'city' => 'Jakarta Selatan',
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        // SPK 1: Walk-In Murni (100% Komisi ke Sales Offline) - Lunas
        $soWalkIn = \App\Models\SalesOrder::create([
            'order_number' => 'SO-20261114-1001',
            'customer_id' => $custWalkIn->id,
            'vehicle_id' => $vehicle2->id,
            'sales_id' => $salesUser->id,
            'online_sales_id' => null,
            'offline_sales_id' => $salesUser->id,
            'channel_source' => 'OFFLINE_WALKIN',
            'vehicle_price' => 640000000,
            'discount_applied' => 0,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 10000000,
            'additional_costs' => 0,
            'total_order_price' => 640000000,
            'total_paid_amount' => 640000000,
            'outstanding_balance' => 0,
            'status' => 'PAID',
            'commission_rate' => 1.0,
            'commission_total' => 6400000,
            'commission_online_percent' => 0,
            'commission_offline_percent' => 100,
            'commission_online_amount' => 0,
            'commission_offline_amount' => 6400000,
            'commission_status' => 'ACCRUED', // Siap dicairkan kasir
            'order_date' => now()->subDays(2),
        ]);

        \App\Models\Payment::create([
            'payment_number' => 'PAY-20261114-001',
            'transaction_category' => 'SALES',
            'sales_order_id' => $soWalkIn->id,
            'amount' => 640000000,
            'payment_type' => 'SETTLEMENT',
            'payment_method' => 'BANK_TRANSFER',
            'reference_proof' => 'TRF-BCA-8880912345-001',
            'status' => 'VERIFIED',
            'paid_at' => now()->subDay(),
            'verified_by_id' => $financeUser->id,
        ]);

        // Customer Online (Web / WA Lead)
        $custOnline = Customer::firstOrCreate(
            ['phone' => '+6281288990011'],
            [
                'identity_number' => '3271021207920005',
                'full_name' => 'Maya Indah (Lead WhatsApp Web)',
                'email' => 'maya.indah@email.com',
                'address' => 'Apartemen Sudirman Park Tower B Lt 15',
                'city' => 'Jakarta Pusat',
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        // SPK 2: Online Lead (Split 20% Online BDC : 80% Offline Closer)
        $soOnline = \App\Models\SalesOrder::create([
            'order_number' => 'SO-20261114-1002',
            'customer_id' => $custOnline->id,
            'vehicle_id' => $vehicle3->id,
            'sales_id' => $salesUser->id,
            'online_sales_id' => $adminUser->id,
            'offline_sales_id' => $salesUser->id,
            'channel_source' => 'ONLINE_INQUIRY',
            'vehicle_price' => 616800000,
            'discount_applied' => 5000000,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 10000000,
            'additional_costs' => 0,
            'total_order_price' => 611800000,
            'total_paid_amount' => 10000000,
            'outstanding_balance' => 601800000,
            'status' => 'CONFIRMED',
            'commission_rate' => 1.0,
            'commission_total' => 6118000,
            'commission_online_percent' => 20,
            'commission_offline_percent' => 80,
            'commission_online_amount' => 1223600,
            'commission_offline_amount' => 4894400,
            'commission_status' => 'PENDING',
            'order_date' => now()->subHours(5),
        ]);

        // Pembayaran Uang Muka Pending Verifikasi di Kasir Showroom
        \App\Models\Payment::create([
            'payment_number' => 'PAY-20261114-002',
            'transaction_category' => 'SALES',
            'sales_order_id' => $soOnline->id,
            'amount' => 150000000,
            'payment_type' => 'DOWN_PAYMENT',
            'payment_method' => 'BANK_TRANSFER',
            'reference_proof' => 'TRF-BCA-SETORAN-DP-MAYA',
            'status' => 'PENDING_VERIFICATION',
            'paid_at' => now()->subHours(1),
        ]);

        // Seeder Pesan Masuk Web & Showroom Inquiry Bridge
        $this->call(WebChatSeeder::class);

        // Seeder Prospek & Pipeline Tamu Showroom (CRM)
        $this->call(CrmPipelineSeeder::class);

        // Seeder Data Analitik CRM (8 Prospek & 8 Follow-Up lintas saluran & status)
        $this->call(CrmAnalyticsSeeder::class);

        // Seeder Jadwal Kontak & Follow-Up CRM
        $this->call(FollowUpSeeder::class);

        // Seeder Jadwal Uji Kendara (Test Drive)
        $this->call(TestDriveSeeder::class);

        // Seeder Surat Penawaran Harga (Quotations)
        $this->call(QuotationSeeder::class);

        // Seeder Modul Gudang Suku Cadang (Inventaris, Mutasi, dan Valuasi)
        $this->call(SparePartSeeder::class);

        // Seeder Modul Inventaris Showroom (Pengadaan, Inspeksi, Stok)
        $this->call(InventoryShowroomSeeder::class);

        // Seeder Modul Serah Terima & Garansi (BASTK, Garansi, Pengingat Servis)
        $this->call(AfterSalesSeeder::class);

        // Seeder Direktori Pelanggan & Mobil Idaman (CRM)
        $this->call(CustomerSeeder::class);

        // Seeder 8 Skenario Kasir Showroom (Transfer Bank Tunggal & Bukti Mutasi)
        $this->call(ShowroomCashierSeeder::class);

        // Seeder 8 Skenario Kasir Workshop (5 Servis SPK + 3 Sparepart OTC)
        $this->call(WorkshopCashierSeeder::class);

        // Seeder 5 Mitra Leasing & 8 Aplikasi Leasing Lintas Status
        $this->call(LeasingSeeder::class);

        // Seeder 8 Skenario Tukar Tambah (Trade-In Appraisal & Modul 01 Bridge)
        $this->call(TradeInSeeder::class);

        // Seeder 8 Skenario Log Transaksi Kasir (Audit Read-Only Lintas Divisi)
        $this->call(CashierLogsSeeder::class);

        // Seeder Operasional Harian Dashboard RBAC (8 Skenario Lintas Role)
        $this->call(DashboardOverviewSeeder::class);

        // Seeder 6 Skenario Lengkap Customer Portal Dashboard
        $this->call(CustomerPortalSeeder::class);
    }
}
