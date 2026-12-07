<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\FinancingApplication;
use App\Models\Lead;
use App\Models\LeasingProvider;
use App\Models\Payment;
use App\Models\Quotation;
use App\Models\SalesOrder;
use App\Models\ServiceReminder;
use App\Models\ServiceReservation;
use App\Models\TestDrive;
use App\Models\TradeInRecord;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleHandover;
use App\Models\Warranty;
use App\Models\WebChatMessage;
use App\Models\WebChatRoom;
use App\Models\WorkOrder;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class CustomerPortalSeeder extends Seeder
{
    /**
     * Seed 6 skenario lengkap Customer Portal Dashboard (5-10 data).
     */
    public function run(): void
    {
        $password = Hash::make('password123');
        $salesUser = User::where('role', 'SALES')->first();
        $vehicles = Vehicle::orderBy('id')->take(6)->get();
        if ($vehicles->isEmpty()) {
            return;
        }

        $provider = LeasingProvider::firstOrCreate(
            ['code' => 'BCAF'],
            ['name' => 'BCA Finance', 'is_active' => true]
        );

        $portalAccounts = [
            [
                'email' => 'customer@automobil.com',
                'full_name' => 'Maya Puspita (Pelanggan Demo)',
                'phone' => '08119000001',
                'city' => 'Jakarta Selatan',
                'address' => 'Jl. Kemang Raya No. 24, Jakarta Selatan',
                'identity_number' => '3174011205920001',
            ],
            [
                'email' => 'portal.andi@automobil.com',
                'full_name' => 'Andi Kurniawan',
                'phone' => '08119000002',
                'city' => 'Tangerang Selatan',
                'address' => 'BSD City Sektor 7 Blok B2 No. 11',
                'identity_number' => '3674021508900002',
            ],
            [
                'email' => 'portal.nadia@automobil.com',
                'full_name' => 'Nadia Larasati',
                'phone' => '08119000003',
                'city' => 'Bandung',
                'address' => 'Jl. Setiabudi No. 118, Bandung',
                'identity_number' => '3273014503940003',
            ],
            [
                'email' => 'portal.farhan@automobil.com',
                'full_name' => 'Farhan Pratama',
                'phone' => '08119000004',
                'city' => 'Surabaya',
                'address' => 'Graha Famili Blok C-19, Surabaya',
                'identity_number' => '3578042107880004',
            ],
            [
                'email' => 'portal.clara@automobil.com',
                'full_name' => 'Clara Wijaya',
                'phone' => '08119000005',
                'city' => 'Jakarta Barat',
                'address' => 'Puri Indah Blok J3 No. 5, Jakarta Barat',
                'identity_number' => '3173056211950005',
            ],
            [
                'email' => 'portal.dimas@automobil.com',
                'full_name' => 'Dimas Saputra',
                'phone' => '08119000006',
                'city' => 'Bekasi',
                'address' => 'Summarecon Bekasi Cluster Emerald No. 8',
                'identity_number' => '3275021901910006',
            ],
        ];

        foreach ($portalAccounts as $idx => $acc) {
            $user = User::updateOrCreate(
                ['email' => $acc['email']],
                [
                    'full_name' => $acc['full_name'],
                    'phone' => $acc['phone'],
                    'role' => 'CUSTOMER',
                    'password' => $password,
                    'is_active' => true,
                ]
            );

            $customer = Customer::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'full_name' => $acc['full_name'],
                    'phone' => $acc['phone'],
                    'email' => $acc['email'],
                    'city' => $acc['city'],
                    'address' => $acc['address'],
                    'identity_number' => $acc['identity_number'],
                    'classification' => 'INDIVIDUAL_REGULAR',
                ]
            );

            $vehicle = $vehicles[$idx % $vehicles->count()];
            $num = $idx + 1;

            // 1. WebChatRoom + WebChatMessage
            $room = WebChatRoom::firstOrCreate(
                ['user_id' => $user->id, 'status' => 'OPEN'],
                [
                    'session_token' => (string) Str::uuid(),
                    'customer_id' => $customer->id,
                    'guest_name' => $user->full_name,
                    'guest_phone' => $customer->phone,
                    'vehicle_id' => $vehicle->id,
                    'admin_id' => $salesUser?->id,
                    'last_message_at' => now()->subMinutes(15 * $num),
                ]
            );

            if ($room->messages()->count() === 0) {
                WebChatMessage::create([
                    'room_id' => $room->id,
                    'sender_type' => 'GUEST',
                    'sender_id' => $user->id,
                    'message' => "Halo tim sales, saya tertarik menanyakan ketersediaan dan promo untuk unit #{$vehicle->id}.",
                    'is_read' => true,
                ]);
                WebChatMessage::create([
                    'room_id' => $room->id,
                    'sender_type' => 'ADMIN',
                    'sender_id' => $salesUser?->id,
                    'message' => "Halo {$user->full_name}, unit tersebut siap untuk inspeksi dan test drive di showroom kami.",
                    'is_read' => true,
                ]);
            }

            // 2. Lead & Quotation
            $lead = Lead::firstOrCreate(
                ['customer_id' => $customer->id, 'source' => 'WEBSITE_CATALOG'],
                [
                    'assigned_sales_id' => $salesUser?->id,
                    'interested_vehicle_id' => $vehicle->id,
                    'status' => 'NEGOTIATION',
                    'budget_range' => (float) ($vehicle->price ?? 250000000),
                    'notes' => 'Prospek aktif dari Customer Portal Seeder',
                ]
            );

            $quotation = Quotation::firstOrCreate(
                ['quotation_number' => "QUO-PORTAL-00{$num}"],
                [
                    'lead_id' => $lead->id,
                    'vehicle_id' => $vehicle->id,
                    'vehicle_price' => (float) ($vehicle->price ?? 250000000),
                    'discount_amount' => 5000000,
                    'net_quotation' => max(1000000, (float) ($vehicle->price ?? 250000000) - 5000000),
                    'status' => 'ACCEPTED',
                    'valid_until' => now()->addDays(14),
                ]
            );

            // 3. Booking
            Booking::firstOrCreate(
                ['booking_number' => "BKG-PORTAL-00{$num}"],
                [
                    'vehicle_id' => $vehicle->id,
                    'customer_id' => $customer->id,
                    'quotation_id' => $quotation->id,
                    'booking_fee' => 5000000,
                    'status' => $idx % 2 === 0 ? 'CONFIRMED' : 'PENDING',
                    'expires_at' => now()->addDays(5),
                    'notes' => 'Booking unit melalui portal pelanggan',
                ]
            );

            // 4. SalesOrder (PAID/DELIVERED untuk kepemilikan unit + aktif untuk SPK & Trade-In)
            $paidOrder = SalesOrder::firstOrCreate(
                ['order_number' => "SPK-PORTAL-PAID-00{$num}"],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'sales_id' => $salesUser?->id,
                    'channel_source' => 'ONLINE',
                    'vehicle_price' => (float) ($vehicle->price ?? 250000000),
                    'total_order_price' => (float) ($vehicle->price ?? 250000000),
                    'total_paid_amount' => (float) ($vehicle->price ?? 250000000),
                    'outstanding_balance' => 0,
                    'status' => 'DELIVERED',
                ]
            );

            $activeOrder = SalesOrder::firstOrCreate(
                ['order_number' => "SPK-PORTAL-ACT-00{$num}"],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'sales_id' => $salesUser?->id,
                    'channel_source' => 'ONLINE',
                    'vehicle_price' => 280000000,
                    'total_order_price' => 280000000,
                    'total_paid_amount' => 60000000,
                    'outstanding_balance' => 220000000,
                    'status' => 'PROCESSING_FINANCE',
                ]
            );

            // 5. FinancingApplication
            FinancingApplication::firstOrCreate(
                ['sales_order_id' => $activeOrder->id],
                [
                    'leasing_provider_id' => $provider->id,
                    'leasing_provider_name' => $provider->name,
                    'down_payment' => 60000000,
                    'financed_amount' => 220000000,
                    'tenor_months' => 36,
                    'annual_interest_rate' => 6.5,
                    'estimated_monthly_cost' => 6750000,
                    'status' => $idx % 2 === 0 ? 'APPROVED' : 'SURVEY_IN_PROGRESS',
                    'approval_notes' => 'Dokumen penghasilan terverifikasi.',
                ]
            );

            // 6. VehicleHandover & Warranty & ServiceReminder
            VehicleHandover::firstOrCreate(
                ['sales_order_id' => $paidOrder->id],
                [
                    'vehicle_id' => $vehicle->id,
                    'scheduled_date' => now()->subDays(10),
                    'actual_handover_date' => now()->subDays(10),
                    'status' => 'COMPLETED',
                    'checklist_document' => json_encode(['cleanliness' => true, 'toolKit' => true, 'signCustomer' => true]),
                    'notes' => 'Serah terima unit selesai dengan lengkap.',
                ]
            );

            Warranty::firstOrCreate(
                ['warranty_code' => "WAR-PORTAL-00{$num}"],
                [
                    'vehicle_id' => $vehicle->id,
                    'duration_months' => 36,
                    'max_mileage' => 100000,
                    'start_date' => now()->subDays(10),
                    'end_date' => now()->subDays(10)->addMonths(36),
                    'status' => 'ACTIVE',
                    'terms' => 'Garansi mesin, transmisi, dan kelistrikan resmi AutoMobil 3 Tahun / 100.000 KM.',
                ]
            );

            ServiceReminder::firstOrCreate(
                ['customer_id' => $customer->id, 'service_mileage' => 1000 * $num],
                [
                    'reminder_date' => now()->addDays(7 + $num),
                    'reminder_notes' => "Servis berkala {$num}.000 KM untuk unit Anda.",
                    'is_sent' => false,
                ]
            );

            // 7. TestDrive
            TestDrive::firstOrCreate(
                ['customer_id' => $customer->id, 'vehicle_id' => $vehicle->id, 'booking_source' => 'CUSTOMER_SELF'],
                [
                    'scheduled_date' => now()->addDays(2 + $idx)->setTime(10, 0),
                    'driver_license_no' => "SIMA-PORTAL-000{$num}",
                    'assigned_sales_id' => $salesUser?->id,
                    'status' => $idx % 2 === 0 ? 'CONFIRMED' : 'REQUESTED',
                    'sales_notes' => 'Test drive area BSD & Gading Serpong.',
                ]
            );

            // 8. TradeInRecord
            TradeInRecord::firstOrCreate(
                ['sales_order_id' => $activeOrder->id],
                [
                    'vehicle_brand' => 'Honda',
                    'vehicle_model' => 'Brio RS CVT',
                    'manufacture_year' => 2020 + ($idx % 3),
                    'odometer_reading' => 32000 + ($idx * 4000),
                    'license_plate' => "B 1{$num}23 PRT",
                    'overall_condition' => 'Good',
                    'appraised_value' => 145000000 + ($idx * 3000000),
                    'status' => $idx % 2 === 0 ? 'APPRAISED' : 'PENDING_INSPECTION',
                ]
            );

            // 9. ServiceReservation & WorkOrder
            ServiceReservation::firstOrCreate(
                ['reservation_code' => "RSV-PORTAL-00{$num}"],
                [
                    'user_id' => $user->id,
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'service_type' => 'AFTERSALES_SHOWROOM',
                    'customer_name' => $user->full_name,
                    'customer_phone' => $customer->phone,
                    'vehicle_name' => 'Unit Showroom Pelanggan',
                    'license_plate' => $vehicle->plate_number ?: "B 8{$num}00 PRT",
                    'preferred_date' => now()->addDays(3 + $idx)->toDateString(),
                    'preferred_time' => '09:30',
                    'complaint' => 'Pengecekan berkala dan spooring balancing.',
                    'is_aftersales_warranty' => true,
                    'status' => 'PENDING',
                ]
            );

            $wo = WorkOrder::firstOrCreate(
                ['order_number' => "WO-PORTAL-00{$num}"],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'service_type' => 'AFTERSALES_SHOWROOM',
                    'scheduled_date' => now()->subDays(2),
                    'current_mileage' => 10000 + ($idx * 5000),
                    'customer_complaint' => 'Ganti oli sintetik & filter udara.',
                    'status' => $idx % 2 === 0 ? 'IN_PROGRESS' : 'COMPLETED',
                    'labor_cost' => 350000,
                    'parts_cost' => 450000,
                    'total_cost' => 800000,
                    'invoice_number' => $idx % 2 === 0 ? null : "INV-PORTAL-00{$num}",
                    'completed_at' => $idx % 2 === 0 ? null : now()->subDays(2),
                ]
            );

            // 10. Payments (Showroom + Workshop)
            Payment::firstOrCreate(
                ['payment_number' => "PAY-PORTAL-SLS-00{$num}"],
                [
                    'transaction_category' => 'SALES',
                    'sales_order_id' => $activeOrder->id,
                    'amount' => 60000000,
                    'payment_type' => 'DOWN_PAYMENT',
                    'payment_method' => 'BANK_TRANSFER',
                    'reference_proof' => "TRF-PORTAL-00{$num}",
                    'status' => 'VERIFIED',
                    'is_active' => true,
                    'paid_at' => now()->subDays(4),
                ]
            );

            Payment::firstOrCreate(
                ['payment_number' => "PAY-PORTAL-WKS-00{$num}"],
                [
                    'transaction_category' => 'WORKSHOP',
                    'work_order_id' => $wo->id,
                    'amount' => 800000,
                    'payment_type' => 'SERVICE_FEE',
                    'payment_method' => 'QRIS',
                    'reference_proof' => "QRIS-PORTAL-00{$num}",
                    'status' => $idx % 2 === 0 ? 'PENDING_VERIFICATION' : 'VERIFIED',
                    'is_active' => true,
                    'paid_at' => now()->subDays(1),
                ]
            );
        }
    }
}
