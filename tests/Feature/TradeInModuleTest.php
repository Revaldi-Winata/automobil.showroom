<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\SalesOrder;
use App\Models\TradeInRecord;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleInboundProcurement;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class TradeInModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $managerUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();

        $this->managerUser = User::firstOrCreate(
            ['email' => 'management@automobil.com'],
            [
                'full_name' => 'Bambang Soedirgo (Direksi)',
                'phone' => '+62811000002',
                'role' => 'MANAGEMENT',
                'password' => bcrypt('password123'),
                'is_active' => true,
            ]
        );

        $this->vehicle = Vehicle::where('status', 'AVAILABLE')->first() ?? Vehicle::firstOrFail();
    }

    /**
     * Membantu pembuatan SalesOrder instan untuk keperluan pengujian.
     */
    protected function createSalesOrder(string $orderNumber = 'SO-TEST-TI-01'): SalesOrder
    {
        return SalesOrder::create([
            'order_number' => $orderNumber,
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'sales_id' => $this->salesUser->id,
            'vehicle_price' => 500000000,
            'discount_applied' => 10000000,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 0,
            'additional_costs' => 0,
            'total_order_price' => 490000000,
            'total_paid_amount' => 0,
            'outstanding_balance' => 490000000,
            'status' => 'CONFIRMED',
            'order_date' => now(),
        ]);
    }

    /**
     * 1. Uji pengambilan daftar berkas trade-in dengan status filter dan search.
     */
    public function test_get_trade_ins_list_with_status_filtering_and_search(): void
    {
        $order = $this->createSalesOrder('SO-TI-FILTER-01');

        TradeInRecord::create([
            'sales_order_id' => $order->id,
            'vehicle_brand' => 'Mitsubishi',
            'vehicle_model' => 'Pajero Sport Dakar',
            'manufacture_year' => 2022,
            'odometer_reading' => 38000,
            'license_plate' => 'B 9999 PJR',
            'overall_condition' => 'Excellent',
            'inspection_report' => 'Mulus orisinil, siap pakai',
            'appraised_value' => 370000000,
            'status' => 'APPRAISED',
        ]);

        // Filter status APPRAISED
        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->getJson('/api/trade-in?status=APPRAISED');

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $this->assertNotEmpty($response->json('data.items'));

        // Search query
        $searchRes = $this->actingAs($this->salesUser, 'sanctum')
            ->getJson('/api/trade-in?search=Pajero');

        $searchRes->assertStatus(200);
        $searchRes->assertJsonPath('success', true);
        $this->assertGreaterThan(0, $searchRes->json('data.total'));
    }

    /**
     * 2. Uji pendaftaran permohonan awal trade-in berstatus PENDING_INSPECTION.
     */
    public function test_request_trade_in_creates_pending_inspection_record(): void
    {
        $order = $this->createSalesOrder('SO-TI-REQ-01');

        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->postJson('/api/trade-in/request', [
                'salesOrderId' => $order->id,
                'vehicleBrand' => 'Toyota',
                'vehicleModel' => 'Innova Venturer 2.4 AT',
                'manufactureYear' => 2020,
                'odometerReading' => 52000,
                'licensePlate' => 'D 1234 ABC',
                'overallCondition' => 'Good',
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'PENDING_INSPECTION');

        $this->assertDatabaseHas('trade_in_records', [
            'sales_order_id' => $order->id,
            'license_plate' => 'D 1234 ABC',
            'status' => 'PENDING_INSPECTION',
        ]);
    }

    /**
     * 3. Uji penginputan hasil inspeksi teknis lapangan mentransisikan status ke APPRAISED.
     */
    public function test_record_appraisal_creates_or_updates_appraised_record(): void
    {
        $order = $this->createSalesOrder('SO-TI-APPRAISE-01');

        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->postJson('/api/trade-in/appraise', [
                'salesOrderId' => $order->id,
                'vehicleBrand' => 'Honda',
                'vehicleModel' => 'CR-V 1.5 Turbo Prestige',
                'manufactureYear' => 2021,
                'odometerReading' => 41000,
                'licensePlate' => 'B 7777 CRV',
                'overallCondition' => 'Good',
                'inspectionReport' => 'Bebas tabrak, mesin halus kering, ban 85%',
                'appraisedValue' => 320000000,
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'APPRAISED');

        $this->assertDatabaseHas('trade_in_records', [
            'sales_order_id' => $order->id,
            'appraised_value' => 320000000,
            'status' => 'APPRAISED',
        ]);
    }

    /**
     * 4. Uji persetujuan manajer memotong saldo SPK secara atomik dan menerbitkan tiket pengadaan Modul 01 (USED_TRADE_IN).
     */
    public function test_approve_trade_in_atomically_deducts_sales_order_and_creates_inbound_procurement(): void
    {
        $order = $this->createSalesOrder('SO-TI-APPROVE-01');

        $record = TradeInRecord::create([
            'sales_order_id' => $order->id,
            'vehicle_brand' => 'Mazda',
            'vehicle_model' => 'CX-5 Elite',
            'manufacture_year' => 2021,
            'odometer_reading' => 35000,
            'license_plate' => 'B 8888 MZD',
            'overall_condition' => 'Excellent',
            'inspection_report' => 'Kondisi istimewa servis bengkel resmi rutin.',
            'appraised_value' => 310000000,
            'status' => 'APPRAISED',
        ]);

        $response = $this->actingAs($this->managerUser, 'sanctum')
            ->patchJson("/api/trade-in/{$record->id}/approve", [
                'approved' => true,
                'notes' => 'Disetujui. Mobil lama langsung dialirkan ke antrean Modul 01.',
            ]);

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'ACCEPTED');

        // 1. Verifikasi Record Trade-In
        $record->refresh();
        $this->assertEquals('ACCEPTED', $record->status);
        $this->assertNotNull($record->inbound_procurement_id);

        // 2. Verifikasi Pemotongan Saldo SPK Atomik
        // Formula: Total Order = 500M (harga) - 10M (diskon) - 310M (trade-in) + 0 = 180M
        $order->refresh();
        $this->assertEquals(310000000, (float) $order->trade_in_allowance);
        $this->assertEquals(180000000, (float) $order->total_order_price);
        $this->assertEquals(180000000, (float) $order->outstanding_balance);

        // 3. Verifikasi Penerbitan Tiket Pengadaan Modul 01
        $procurement = VehicleInboundProcurement::find($record->inbound_procurement_id);
        $this->assertNotNull($procurement);
        $this->assertEquals('USED_TRADE_IN', $procurement->procurement_type);
        $this->assertEquals('PRE_ADMIN_DRAFT', $procurement->stage);
        $this->assertEquals(310000000, (float) $procurement->purchase_cost);
        $this->assertEquals('USED_CERTIFIED', $procurement->condition_type);
        $this->assertEquals('B 8888 MZD', $procurement->plate_number);
        $this->assertEquals($this->customer->full_name, $procurement->vendor_name);
        $this->assertStringStartsWith('PROC-TI-', $procurement->ticket_number);
    }

    /**
     * 5. Uji penolakan taksiran me-reset allowance dan mengembalikan saldo SPK ke nilai normal.
     */
    public function test_reject_trade_in_resets_allowance_and_restores_order_balance(): void
    {
        $order = $this->createSalesOrder('SO-TI-REJECT-01');

        $record = TradeInRecord::create([
            'sales_order_id' => $order->id,
            'vehicle_brand' => 'Daihatsu',
            'vehicle_model' => 'Rocky 1.0 R TC',
            'manufacture_year' => 2021,
            'odometer_reading' => 60000,
            'license_plate' => 'B 1111 DKS',
            'overall_condition' => 'Fair',
            'inspection_report' => 'Ada rembes sil transmisi dan spet cat bumper.',
            'appraised_value' => 160000000,
            'status' => 'APPRAISED',
        ]);

        $response = $this->actingAs($this->managerUser, 'sanctum')
            ->patchJson("/api/trade-in/{$record->id}/approve", [
                'approved' => false,
                'notes' => 'Ditolak karena histori perbaikan tidak sesuai standar showroom.',
            ]);

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'REJECTED');

        $record->refresh();
        $this->assertEquals('REJECTED', $record->status);

        $order->refresh();
        $this->assertEquals(0, (float) $order->trade_in_allowance);
        $this->assertEquals(490000000, (float) $order->total_order_price);
        $this->assertEquals(490000000, (float) $order->outstanding_balance);
    }

    /**
     * 6. Uji penegakan RBAC: Pengguna tanpa hak manajerial (Sales / Customer) ditolak saat memanggil approve.
     */
    public function test_unauthorized_user_cannot_approve_trade_in(): void
    {
        $order = $this->createSalesOrder('SO-TI-RBAC-01');

        $record = TradeInRecord::create([
            'sales_order_id' => $order->id,
            'vehicle_brand' => 'Suzuki',
            'vehicle_model' => 'XL7 Alpha AT',
            'manufacture_year' => 2022,
            'odometer_reading' => 28000,
            'license_plate' => 'B 5555 SZK',
            'overall_condition' => 'Good',
            'inspection_report' => 'Terawat baik.',
            'appraised_value' => 210000000,
            'status' => 'APPRAISED',
        ]);

        // Sales mencoba mengeksekusi persetujuan
        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->patchJson("/api/trade-in/{$record->id}/approve", [
                'approved' => true,
            ]);

        $response->assertStatus(403);
    }

    /**
     * 7. Uji paginasi server-side dan metadata summary pada GET /api/trade-in.
     */
    public function test_get_trade_ins_supports_pagination_and_summary(): void
    {
        for ($i = 1; $i <= 12; $i++) {
            $order = $this->createSalesOrder("SO-TI-PAGE-{$i}");
            TradeInRecord::create([
                'sales_order_id' => $order->id,
                'vehicle_brand' => 'Toyota',
                'vehicle_model' => "Avanza {$i}",
                'manufacture_year' => 2021,
                'odometer_reading' => 25000 + $i * 1000,
                'license_plate' => "B 10{$i} TI",
                'overall_condition' => 'Good',
                'appraised_value' => 180000000,
                'status' => $i % 2 === 0 ? 'APPRAISED' : 'PENDING_INSPECTION',
            ]);
        }

        $response = $this->actingAs($this->adminUser, 'sanctum')
            ->getJson('/api/trade-in?page=1&limit=10');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonCount(10, 'data.items')
            ->assertJsonPath('data.meta.currentPage', 1)
            ->assertJsonPath('data.meta.perPage', 10);

        $this->assertGreaterThanOrEqual(12, $response->json('data.meta.total'));
        $this->assertArrayHasKey('summary', $response->json('data'));
        $this->assertArrayHasKey('pendingInspection', $response->json('data.summary'));
        $this->assertArrayHasKey('appraised', $response->json('data.summary'));
        $this->assertArrayHasKey('accepted', $response->json('data.summary'));
        $this->assertArrayHasKey('rejected', $response->json('data.summary'));
    }

    /**
     * 8. Uji perlindungan concurrent approval dan SPK CANCELLED (mengembalikan 422).
     */
    public function test_approve_rejects_already_processed_or_cancelled_sales_order(): void
    {
        $order = $this->createSalesOrder('SO-TI-LOCK-01');
        $record = TradeInRecord::create([
            'sales_order_id' => $order->id,
            'vehicle_brand' => 'Honda',
            'vehicle_model' => 'Brio RS',
            'manufacture_year' => 2022,
            'odometer_reading' => 15000,
            'license_plate' => 'B 2222 BRX',
            'overall_condition' => 'Good',
            'appraised_value' => 170000000,
            'status' => 'ACCEPTED',
        ]);

        $resAlready = $this->actingAs($this->managerUser, 'sanctum')
            ->patchJson("/api/trade-in/{$record->id}/approve", ['approved' => true]);
        $resAlready->assertStatus(422);

        $cancelledOrder = $this->createSalesOrder('SO-TI-CANCEL-01');
        $cancelledOrder->update(['status' => 'CANCELLED']);
        $record2 = TradeInRecord::create([
            'sales_order_id' => $cancelledOrder->id,
            'vehicle_brand' => 'Honda',
            'vehicle_model' => 'Jazz RS',
            'manufacture_year' => 2020,
            'odometer_reading' => 30000,
            'license_plate' => 'B 3333 JZZ',
            'overall_condition' => 'Good',
            'appraised_value' => 200000000,
            'status' => 'APPRAISED',
        ]);

        $resCancelled = $this->actingAs($this->managerUser, 'sanctum')
            ->patchJson("/api/trade-in/{$record2->id}/approve", ['approved' => true]);
        $resCancelled->assertStatus(422);
    }
}

