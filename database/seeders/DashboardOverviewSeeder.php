<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\FollowUp;
use App\Models\Lead;
use App\Models\ServiceReservation;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartSale;
use App\Models\SparePartStockHistory;
use App\Models\TestDrive;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;

class DashboardOverviewSeeder extends Seeder
{
    /**
     * Seed 8 operational records for today's RBAC Dashboard Overview across roles.
     */
    public function run(): void
    {
        $salesUser = User::where('role', 'SALES')->first();
        $customerUser = User::where('role', 'CUSTOMER')->first();
        $vehicle = Vehicle::where('status', 'AVAILABLE')->first();

        if (!$salesUser || !$vehicle) {
            return;
        }

        // 1-2. 2 Unassigned Leads (untuk SalesManagerOverview) + 2 Assigned Leads (untuk SalesOverview)
        $leadScenarios = [
            ['code' => 'LD-DASH-001', 'name' => 'Raka Pratama', 'phone' => '081290001001', 'assigned' => null, 'status' => 'LEAD'],
            ['code' => 'LD-DASH-002', 'name' => 'Nadia Kusuma', 'phone' => '081290001002', 'assigned' => null, 'status' => 'CONTACTED'],
            ['code' => 'LD-DASH-003', 'name' => 'Fajar Nugroho', 'phone' => '081290001003', 'assigned' => $salesUser->id, 'status' => 'INTERESTED'],
            ['code' => 'LD-DASH-004', 'name' => 'Sari Wulandari', 'phone' => '081290001004', 'assigned' => $salesUser->id, 'status' => 'NEGOTIATION'],
        ];

        $assignedLeads = [];
        foreach ($leadScenarios as $item) {
            $customer = Customer::firstOrCreate(
                ['phone' => $item['phone']],
                [
                    'full_name' => $item['name'],
                    'email' => strtolower(str_replace(' ', '.', $item['name'])) . '@example.com',
                    'city' => 'Jakarta Selatan',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ]
            );

            $lead = Lead::updateOrCreate(
                ['lead_code' => $item['code']],
                [
                    'customer_id' => $customer->id,
                    'assigned_sales_id' => $item['assigned'],
                    'interested_vehicle_id' => $vehicle->id,
                    'source' => 'WEBSITE',
                    'status' => $item['status'],
                    'priority_score' => 85,
                    'notes' => 'Seeder operasional dashboard harian.',
                ]
            );

            if ($item['assigned']) {
                $assignedLeads[] = $lead;
            }
        }

        // 3-4. 2 Follow-Up Hari Ini untuk SalesOverview
        foreach ($assignedLeads as $idx => $lead) {
            FollowUp::firstOrCreate(
                [
                    'lead_id' => $lead->id,
                    'sales_staff_id' => $salesUser->id,
                    'notes' => 'Follow-up prioritas dashboard #' . ($idx + 1),
                ],
                [
                    'method' => $idx === 0 ? 'WHATSAPP_CHAT' : 'PHONE_CALL',
                    'scheduled_date' => now()->setTime(14 + $idx, 0),
                    'is_completed' => false,
                ]
            );
        }

        // 5. 1 Test Drive Hari Ini untuk SalesOverview & SalesManagerOverview
        if (!empty($assignedLeads)) {
            TestDrive::firstOrCreate(
                [
                    'customer_id' => $assignedLeads[0]->customer_id,
                    'vehicle_id' => $vehicle->id,
                    'sales_notes' => 'Jadwal test drive dashboard hari ini',
                ],
                [
                    'assigned_sales_id' => $salesUser->id,
                    'scheduled_date' => now()->setTime(16, 0),
                    'status' => 'CONFIRMED',
                    'booking_source' => 'SHOWROOM_STAFF',
                ]
            );
        }

        // 6. 1 Service Reservation Pending Check-In untuk WorkshopOverview
        ServiceReservation::firstOrCreate(
            ['reservation_code' => 'RSV-DASH-001'],
            [
                'user_id' => $customerUser?->id,
                'customer_id' => $customerUser?->customerProfile?->id,
                'vehicle_id' => $vehicle->id,
                'service_type' => 'PERIODIC_MAINTENANCE',
                'customer_name' => 'Ahmad Zulkarnain',
                'customer_phone' => '081234567890',
                'vehicle_name' => 'Toyota Kijang Innova Zenix',
                'license_plate' => 'B 1284 SAZ',
                'preferred_date' => today()->toDateString(),
                'preferred_time' => '10:30',
                'complaint' => 'Servis berkala 10.000 KM & cek rem',
                'status' => 'PENDING',
            ]
        );

        // 7-8. 1 SparePart Stok Menipis + Mutasi Masuk & Penjualan OTC Hari Ini untuk SparePartOverview
        $category = SparePartCategory::first();
        if ($category) {
            $lowStockPart = SparePart::updateOrCreate(
                ['part_number' => 'DASH-LOW-001'],
                [
                    'name' => 'Wiper Blade Set Innova Zenix',
                    'category_id' => $category->id,
                    'stock_quantity' => 2,
                    'min_stock_threshold' => 5,
                    'unit_price' => 245000,
                    'unit_of_measure' => 'SET',
                ]
            );

            SparePartStockHistory::firstOrCreate(
                [
                    'spare_part_id' => $lowStockPart->id,
                    'reference_note' => 'Restock pagi dashboard seeder',
                ],
                [
                    'type' => 'RESTOCK',
                    'quantity_delta' => 2,
                    'balance_after' => 2,
                    'created_at' => now(),
                ]
            );
        }

        SparePartSale::firstOrCreate(
            ['receipt_number' => 'OTC-DASH-001'],
            [
                'buyer_name' => 'Budi Hartono',
                'buyer_phone' => '081290009988',
                'cashier_id' => User::where('role', 'SPARE_PART_STAFF')->value('id') ?? $salesUser->id,
                'total_amount' => 490000,
                'payment_status' => 'PAID',
                'notes' => 'Penjualan langsung OTC dashboard seeder',
            ]
        );
    }
}
