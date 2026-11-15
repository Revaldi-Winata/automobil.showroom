<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Mechanic;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartStockHistory;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class WorkshopSeparationAndEnhancementTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $workshopUser;
    protected User $sparePartUser;
    protected User $financeUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $vehicle;
    protected SparePartCategory $category;
    protected SparePart $sparePart;
    protected Mechanic $mechanic;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();

        $this->workshopUser = User::firstOrCreate(
            ['email' => 'workshop.enhancement@automobil.com'],
            [
                'full_name' => 'Bambang SA (Workshop Staff)',
                'phone' => '+62811000088',
                'role' => 'WORKSHOP_STAFF',
                'password' => bcrypt('password123'),
                'is_active' => true,
            ]
        );

        $this->sparePartUser = User::firstOrCreate(
            ['email' => 'sparepart.enhancement@automobil.com'],
            [
                'full_name' => 'Dedi (Sparepart Staff)',
                'phone' => '+62811000089',
                'role' => 'SPARE_PART_STAFF',
                'password' => bcrypt('password123'),
                'is_active' => true,
            ]
        );

        $this->financeUser = User::firstOrCreate(
            ['email' => 'finance.enhancement@automobil.com'],
            [
                'full_name' => 'Siti (Finance Cashier)',
                'phone' => '+62811000090',
                'role' => 'FINANCE_STAFF',
                'password' => bcrypt('password123'),
                'is_active' => true,
            ]
        );

        $this->vehicle = Vehicle::where('status', 'AVAILABLE')->first() ?? Vehicle::firstOrFail();

        $this->category = SparePartCategory::firstOrCreate(
            ['name' => 'Fast Moving Consumables'],
            ['description' => 'Kategori part cepat habis']
        );

        $this->sparePart = SparePart::firstOrCreate(
            ['part_number' => 'OIL-FAST-001'],
            [
                'name' => 'Full Synthetic Engine Oil 5W-40',
                'category_id' => $this->category->id,
                'stock_quantity' => 50,
                'min_stock_threshold' => 10,
                'unit_price' => 175000,
                'unit_of_measure' => 'BOTTLE',
            ]
        );
        $this->sparePart->update(['stock_quantity' => 50]);

        $this->mechanic = Mechanic::firstOrCreate(
            ['code' => 'MCH-TEST-01'],
            [
                'name' => 'Slamet Riyadi',
                'phone' => '+628129999001',
                'specialization' => 'Master Engine & Transmisi',
                'status' => 'AVAILABLE',
                'notes' => 'Teknisi uji coba spesialis mesin',
            ]
        );
    }

    /**
     * 1. Uji CRUD Mekanik fisik tanpa akun user login.
     */
    public function test_mechanics_crud_and_status_orchestration(): void
    {
        // CREATE
        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->postJson('/api/mechanics', [
                'name' => 'Teguh Prakoso',
                'phone' => '+628123456789',
                'specialization' => 'Kelistrikan & AC',
                'status' => 'AVAILABLE',
                'notes' => 'Teknisi scanner OBD-II',
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.name', 'Teguh Prakoso');
        $mechanicId = $response->json('data.id');

        // READ LIST
        $listRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson('/api/mechanics?status=AVAILABLE');

        $listRes->assertStatus(200);
        $listRes->assertJsonPath('success', true);

        // UPDATE STATUS
        $updateRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->patchJson("/api/mechanics/{$mechanicId}", [
                'status' => 'ON_DUTY',
                'notes' => 'Sedang menangani servis besar',
            ]);

        $updateRes->assertStatus(200);
        $this->assertDatabaseHas('mechanics', [
            'id' => $mechanicId,
            'status' => 'ON_DUTY',
        ]);
    }

    /**
     * 2. Uji pembuatan SPK untuk Pelanggan Walk-In umum (tanpa akun user).
     */
    public function test_create_walk_in_external_customer_work_order(): void
    {
        WorkOrder::where('status', 'TICKET_REGISTERED')->update(['status' => 'CANCELLED']);

        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->postJson('/api/workshop/work-orders', [
                'serviceType' => 'GENERAL_SERVICE_EXTERNAL',
                'customerName' => 'Pak Joko Santoso',
                'customerPhone' => '+6281399887766',
                'externalVehicleName' => 'Honda Jazz RS 2017 CVT',
                'externalLicensePlate' => 'B 9988 JZ',
                'mechanicId' => $this->mechanic->id,
                'currentMileage' => 65000,
                'customerComplaint' => 'Ganti oli mesin dan kuras minyak transmisi matic',
                'laborCost' => 200000,
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.service_type', 'GENERAL_SERVICE_EXTERNAL');
        $response->assertJsonPath('data.external_vehicle_name', 'Honda Jazz RS 2017 CVT');
        $response->assertJsonPath('data.external_license_plate', 'B 9988 JZ');
        $response->assertJsonPath('data.mechanic_id', $this->mechanic->id);

        $workOrderId = $response->json('data.id');

        // Pastikan customer walk-in tercatat di database tanpa user_id
        $this->assertDatabaseHas('customers', [
            'phone' => '+6281399887766',
            'user_id' => null,
        ]);

        // Mulai pengerjaan SPK -> status mekanik otomatis ON_DUTY
        $startRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->patchJson("/api/workshop/work-orders/{$workOrderId}/start");

        $startRes->assertStatus(200);
        $this->assertDatabaseHas('mechanics', [
            'id' => $this->mechanic->id,
            'status' => 'ON_DUTY',
        ]);

        // Selesaikan SPK -> status mekanik kembali AVAILABLE
        $completeRes = $this->actingAs($this->workshopUser, 'sanctum')
            ->patchJson("/api/workshop/work-orders/{$workOrderId}/complete", [
                'laborCost' => 200000,
                'diagnosticResult' => 'Minyak transmisi kotor, oli mesin telah diganti',
                'actionsTaken' => 'Penggantian oli mesin & flushing transmisi',
            ]);

        $completeRes->assertStatus(200);
        $this->assertDatabaseHas('mechanics', [
            'id' => $this->mechanic->id,
            'status' => 'AVAILABLE',
        ]);
    }

    /**
     * 3. Uji pembuatan SPK untuk Pelanggan After-Sales Showroom (terhubung user account).
     */
    public function test_create_aftersales_showroom_customer_work_order(): void
    {
        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->postJson('/api/workshop/work-orders', [
                'serviceType' => 'AFTERSALES_SHOWROOM',
                'customerId' => $this->customer->id,
                'vehicleId' => $this->vehicle->id,
                'mechanicId' => $this->mechanic->id,
                'currentMileage' => 15000,
                'customerComplaint' => 'Servis berkala gratis 10.000 KM after-sales',
                'laborCost' => 0,
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.service_type', 'AFTERSALES_SHOWROOM');
        $response->assertJsonPath('data.customer_id', $this->customer->id);
        $response->assertJsonPath('data.vehicle_id', $this->vehicle->id);
    }

    /**
     * 4. Uji endpoint Analitik Bengkel & Telemetri.
     */
    public function test_workshop_analytics_endpoint(): void
    {
        $response = $this->actingAs($this->workshopUser, 'sanctum')
            ->getJson('/api/workshop/analytics');

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $this->assertArrayHasKey('statusBreakdown', $response->json('data'));
        $this->assertArrayHasKey('serviceTypeBreakdown', $response->json('data'));
        $this->assertArrayHasKey('mechanicsPerformance', $response->json('data'));
    }

    /**
     * 5. Uji endpoint Analitik Suku Cadang Gudang.
     */
    public function test_spare_parts_analytics_endpoint(): void
    {
        $response = $this->actingAs($this->sparePartUser, 'sanctum')
            ->getJson('/api/spare-parts/analytics');

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $this->assertArrayHasKey('totalValuation', $response->json('data'));
        $this->assertArrayHasKey('totalSkus', $response->json('data'));
        $this->assertArrayHasKey('categoryValuations', $response->json('data'));
    }

    /**
     * 6. Uji Kasir Sparepart (Finance) Penjualan Langsung Suku Cadang (OTC) & Pemisahan Role.
     */
    public function test_spare_parts_direct_sale_otc_cashier(): void
    {
        // Pastikan SPARE_PART_STAFF fokus di stok gudang dan tidak akses kasir penjualan / bengkel
        $this->actingAs($this->sparePartUser, 'sanctum')
            ->postJson('/api/spare-parts/direct-sale', [
                'items' => [['sparePartId' => $this->sparePart->id, 'quantity' => 1]],
            ])
            ->assertStatus(403);

        $this->actingAs($this->workshopUser, 'sanctum')
            ->postJson('/api/spare-parts/direct-sale', [
                'items' => [['sparePartId' => $this->sparePart->id, 'quantity' => 1]],
            ])
            ->assertStatus(403);

        $initialStock = $this->sparePart->stock_quantity;
        $sellQty = 3;
        $expectedTotal = (float) bcmul((string) $this->sparePart->unit_price, (string) $sellQty, 2);

        $response = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/spare-parts/direct-sale', [
                'buyerName' => 'Bengkel Mobil Sentosa Jaya',
                'buyerPhone' => '+6281211112222',
                'paymentMethod' => 'CASH',
                'paidAmount' => $expectedTotal + 25000,
                'items' => [
                    [
                        'sparePartId' => $this->sparePart->id,
                        'quantity' => $sellQty,
                    ],
                ],
                'notes' => 'Pembelian langsung counter bayar tunai',
            ]);

        $response->assertStatus(201);
        $response->assertJsonPath('success', true);
        $this->assertArrayHasKey('receiptNumber', $response->json('data'));
        $this->assertEquals($expectedTotal, (float) $response->json('data.totalAmount'));
        $this->assertEquals(25000, (float) $response->json('data.changeAmount'));

        // Pastikan stok terpotong secara atomik di database
        $this->sparePart->refresh();
        $this->assertEquals($initialStock - $sellQty, $this->sparePart->stock_quantity);

        // Pastikan mutasi buku besar tercatat dengan tipe OTC_SALE
        $this->assertDatabaseHas('spare_part_stock_histories', [
            'spare_part_id' => $this->sparePart->id,
            'type' => 'OTC_SALE',
            'quantity_delta' => -$sellQty,
        ]);

        // Pastikan masuk ke tabel payments di Finance sebagai kategori SPARE_PARTS & status VERIFIED
        $this->assertDatabaseHas('payments', [
            'spare_part_sale_id' => $response->json('data.id'),
            'transaction_category' => 'SPARE_PARTS',
            'payment_type' => 'SPARE_PART_SALE',
            'status' => 'VERIFIED',
        ]);
    }
}

