<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Mechanic;
use App\Models\WorkOrder;
use Illuminate\Database\Seeder;

class WorkshopSeeder extends Seeder
{
    public function run(): void
    {
        $defaultCustomer = Customer::first() ?? Customer::create([
            'full_name' => 'Pelanggan Bengkel Walk-In',
            'phone' => '081100009999',
            'email' => 'walkin-bengkel@automobil.com',
            'address' => 'Jakarta Selatan',
        ]);
        $mechanicsData = [
            ['code' => 'MCH-101', 'name' => 'Agus Pratama', 'phone' => '081234560101', 'specialization' => 'Master Engine & Transmisi', 'status' => 'AVAILABLE', 'kpi_points' => 120, 'completed_jobs_count' => 8, 'performance_rating' => 4.9],
            ['code' => 'MCH-102', 'name' => 'Bambang Sudrajat', 'phone' => '081234560102', 'specialization' => 'Servis Berkala & Tune Up', 'status' => 'ON_DUTY', 'kpi_points' => 95, 'completed_jobs_count' => 6, 'performance_rating' => 4.7],
            ['code' => 'MCH-103', 'name' => 'Cahyo Wibowo', 'phone' => '081234560103', 'specialization' => 'Sistem Rem & Kaki-kaki', 'status' => 'ON_DUTY', 'kpi_points' => 75, 'completed_jobs_count' => 5, 'performance_rating' => 4.6],
            ['code' => 'MCH-104', 'name' => 'Dedi Kurniawan', 'phone' => '081234560104', 'specialization' => 'Kelistrikan & AC Mobil', 'status' => 'AVAILABLE', 'kpi_points' => 60, 'completed_jobs_count' => 4, 'performance_rating' => 4.5],
            ['code' => 'MCH-105', 'name' => 'Eko Saputra', 'phone' => '081234560105', 'specialization' => 'Diagnosa Scanner OBD-II', 'status' => 'OFF', 'kpi_points' => 45, 'completed_jobs_count' => 3, 'performance_rating' => 4.4],
            ['code' => 'MCH-106', 'name' => 'Fajar Nugroho', 'phone' => '081234560106', 'specialization' => 'Servis Berkala & Tune Up', 'status' => 'AVAILABLE', 'kpi_points' => 30, 'completed_jobs_count' => 2, 'performance_rating' => 4.3],
        ];

        $mechanics = [];
        foreach ($mechanicsData as $item) {
            $mechanics[$item['code']] = Mechanic::updateOrCreate(['code' => $item['code']], $item);
        }

        $workOrdersData = [
            [
                'order_number' => 'WO-SEED-2026-001',
                'queue_number' => 'A-01',
                'intake_ticket_number' => 'TKT-SEED-001',
                'parking_bay_location' => 'Parkiran Antrean A',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'external_vehicle_name' => 'Honda HR-V 2022',
                'external_license_plate' => 'B 1234 XYZ',
                'current_mileage' => 24500,
                'customer_complaint' => 'Ganti oli mesin dan cek rem depan berbunyi.',
                'labor_cost' => 0,
                'parts_cost' => 0,
                'total_cost' => 0,
                'status' => 'TICKET_REGISTERED',
                'payment_status' => 'UNPAID',
                'mechanic_codes' => [],
            ],
            [
                'order_number' => 'WO-SEED-2026-002',
                'queue_number' => 'A-02',
                'intake_ticket_number' => 'TKT-SEED-002',
                'parking_bay_location' => 'Parkiran Antrean A',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'external_vehicle_name' => 'Toyota Avanza Veloz 2021',
                'external_license_plate' => 'B 2345 ABC',
                'current_mileage' => 41200,
                'customer_complaint' => 'AC kurang dingin dan tarikan agak berat.',
                'labor_cost' => 0,
                'parts_cost' => 0,
                'total_cost' => 0,
                'status' => 'TICKET_REGISTERED',
                'payment_status' => 'UNPAID',
                'mechanic_codes' => [],
            ],
            [
                'order_number' => 'WO-SEED-2026-003',
                'queue_number' => 'A-03',
                'intake_ticket_number' => 'TKT-SEED-003',
                'parking_bay_location' => 'Pit Servis #1 (Car Lift)',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'external_vehicle_name' => 'Mitsubishi Xpander 2023',
                'external_license_plate' => 'B 3456 DEF',
                'current_mileage' => 18900,
                'customer_complaint' => 'Servis berkala 20.000 KM dan spooring balancing.',
                'diagnostic_result' => 'Kampas rem depan tipis 30%, oli mesin perlu ganti.',
                'labor_cost' => 350000,
                'parts_cost' => 450000,
                'total_cost' => 800000,
                'status' => 'INSPECTION_DIAGNOSING',
                'payment_status' => 'UNPAID',
                'mechanic_codes' => ['MCH-102'],
            ],
            [
                'order_number' => 'WO-SEED-2026-004',
                'queue_number' => 'A-04',
                'intake_ticket_number' => 'TKT-SEED-004',
                'parking_bay_location' => 'Pit Servis #2 (Car Lift)',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'external_vehicle_name' => 'Suzuki Ertiga Hybrid 2023',
                'external_license_plate' => 'B 4567 GHI',
                'current_mileage' => 30500,
                'customer_complaint' => 'Getaran pada setir saat kecepatan di atas 80 km/jam.',
                'diagnostic_result' => 'Ball joint kanan aus dan ban depan perlu balancing.',
                'labor_cost' => 400000,
                'parts_cost' => 650000,
                'total_cost' => 1050000,
                'status' => 'ESTIMATION_APPROVED',
                'payment_status' => 'UNPAID',
                'mechanic_codes' => ['MCH-103'],
            ],
            [
                'order_number' => 'WO-SEED-2026-005',
                'queue_number' => 'A-05',
                'intake_ticket_number' => 'TKT-SEED-005',
                'parking_bay_location' => 'Pit Servis #3 (Car Lift)',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'external_vehicle_name' => 'Honda Civic RS 2022',
                'external_license_plate' => 'B 5678 JKL',
                'current_mileage' => 36000,
                'customer_complaint' => 'Tune up mesin, ganti busi iridium, dan kuras minyak rem.',
                'diagnostic_result' => 'Busi aus, minyak rem keruh.',
                'labor_cost' => 500000,
                'parts_cost' => 920000,
                'total_cost' => 1420000,
                'status' => 'IN_PROGRESS',
                'payment_status' => 'UNPAID',
                'mechanic_codes' => ['MCH-102', 'MCH-103'],
            ],
            [
                'order_number' => 'WO-SEED-2026-006',
                'queue_number' => 'A-06',
                'intake_ticket_number' => 'TKT-SEED-006',
                'parking_bay_location' => 'Area Selesai / Kasir',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'external_vehicle_name' => 'Toyota Innova Zenix 2023',
                'external_license_plate' => 'B 6789 MNO',
                'current_mileage' => 22100,
                'customer_complaint' => 'Servis rutin 20.000 KM dan ganti filter kabin.',
                'diagnostic_result' => 'Filter kabin kotor, kondisi mesin prima.',
                'actions_taken' => 'Ganti oli mesin, filter oli, filter kabin, dan uji jalan.',
                'labor_cost' => 300000,
                'parts_cost' => 550000,
                'total_cost' => 850000,
                'status' => 'COMPLETED',
                'payment_status' => 'PENDING_VERIFICATION',
                'completed_at' => now()->subHours(2),
                'mechanic_codes' => ['MCH-101'],
            ],
            [
                'order_number' => 'WO-SEED-2026-007',
                'queue_number' => 'A-07',
                'intake_ticket_number' => 'TKT-SEED-007',
                'parking_bay_location' => 'Area Serah Terima',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'external_vehicle_name' => 'Hyundai Creta Prime 2022',
                'external_license_plate' => 'B 7890 PQR',
                'current_mileage' => 28400,
                'customer_complaint' => 'Pengecekan kelistrikan lampu utama dan ganti aki.',
                'diagnostic_result' => 'Aki soak (tegangan 11.4V).',
                'actions_taken' => 'Penggantian aki baru dan pengecekan alternator.',
                'labor_cost' => 200000,
                'parts_cost' => 1350000,
                'total_cost' => 1550000,
                'status' => 'CLOSED',
                'payment_status' => 'PAID',
                'paid_at' => now()->subDay(),
                'completed_at' => now()->subDay(),
                'mechanic_codes' => ['MCH-104'],
            ],
            [
                'order_number' => 'WO-SEED-2026-008',
                'queue_number' => 'A-08',
                'intake_ticket_number' => 'TKT-SEED-008',
                'parking_bay_location' => 'Parkiran Antrean A',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'external_vehicle_name' => 'Daihatsu Terios 2020',
                'external_license_plate' => 'B 8901 STU',
                'current_mileage' => 54000,
                'customer_complaint' => 'Cek bunyi kaki-kaki belakang.',
                'labor_cost' => 0,
                'parts_cost' => 0,
                'total_cost' => 0,
                'status' => 'CANCELLED',
                'payment_status' => 'CANCELLED',
                'mechanic_codes' => [],
            ],
        ];

        foreach ($workOrdersData as $row) {
            $codes = $row['mechanic_codes'];
            unset($row['mechanic_codes']);

            $mechanicIds = collect($codes)->map(fn ($c) => $mechanics[$c]->id)->all();
            $row['mechanic_id'] = $mechanicIds[0] ?? null;
            $row['customer_id'] = $defaultCustomer->id;
            $row['scheduled_date'] = $row['scheduled_date'] ?? now();

            $wo = WorkOrder::updateOrCreate(['order_number' => $row['order_number']], $row);
            $wo->mechanics()->sync($mechanicIds);
        }
    }
}
