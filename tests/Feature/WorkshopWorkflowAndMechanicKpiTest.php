<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Mechanic;
use App\Models\Payment;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class WorkshopWorkflowAndMechanicKpiTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $workshopUser;
    protected User $cashierUser;
    protected User $customerUser;
    protected Mechanic $mechanic;
    protected SparePart $oilFilter;
    protected SparePart $sparkPlug;
    protected Customer $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::firstOrCreate(
            ['email' => 'admin.test@automobil.id'],
            [
                'full_name' => 'Admin Bengkel AutoMobil',
                'password' => bcrypt('password123'),
                'role' => 'ADMIN',
                'is_active' => true,
            ]
        );

        $this->workshopUser = User::firstOrCreate(
            ['email' => 'sa.test@automobil.id'],
            [
                'full_name' => 'Service Advisor AutoMobil',
                'password' => bcrypt('password123'),
                'role' => 'WORKSHOP_STAFF',
                'is_active' => true,
            ]
        );

        $this->cashierUser = User::firstOrCreate(
            ['email' => 'kasir.test@automobil.id'],
            [
                'full_name' => 'Kasir Loket AutoMobil',
                'password' => bcrypt('password123'),
                'role' => 'FINANCE_STAFF',
                'is_active' => true,
            ]
        );

        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();

        // Pastikan tidak ada mekanik AVAILABLE maupun antrean sisa sebelum pengujian auto-dispatch FIFO
        WorkOrder::where('status', 'TICKET_REGISTERED')->update(['status' => 'CANCELLED']);
        Mechanic::where('status', 'AVAILABLE')->update(['status' => 'OFF']);

        $this->mechanic = Mechanic::create([
            'name' => 'Bambang Sudrajat',
            'code' => 'MCH-TST-01',
            'phone' => '+6281234567890',
            'specialization' => 'Master Engine & Servis Berkala',
            'status' => 'AVAILABLE',
            'kpi_points' => 50,
            'completed_jobs_count' => 5,
        ]);

        $category = SparePartCategory::firstOrCreate(
            ['name' => 'Fast Moving & Pelumas'],
            ['description' => 'Suku cadang servis umum']
        );

        $this->oilFilter = SparePart::create([
            'category_id' => $category->id,
            'part_number' => 'FLT-OIL-TST-01',
            'name' => 'Filter Oli Mesin',
            'stock_quantity' => 20,
            'min_stock_threshold' => 5,
            'unit_price' => 75000,
            'unit_of_measure' => 'PCS',
        ]);

        $this->sparkPlug = SparePart::create([
            'category_id' => $category->id,
            'part_number' => 'SPK-NGK-TST-04',
            'name' => 'Busi Iridium Set (4 Pcs)',
            'stock_quantity' => 15,
            'min_stock_threshold' => 3,
            'unit_price' => 320000,
            'unit_of_measure' => 'SET',
        ]);

        $this->customer = Customer::create([
            'full_name' => 'Budi Santoso',
            'phone' => '+6289988776655',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);
    }

    public function test_full_operational_workshop_workflow_with_manual_multi_mechanic_and_cashier_verification(): void
    {
        $secondMechanic = Mechanic::create([
            'name' => 'Andi Wijaya',
            'code' => 'MCH-TST-02',
            'phone' => '+6281234567899',
            'specialization' => 'Sistem Rem & Kaki-kaki',
            'status' => 'AVAILABLE',
            'kpi_points' => 30,
            'completed_jobs_count' => 2,
        ]);

        // 1. Mobil 1 datang tanpa memilih mekanik -> tetap masuk Antrean Tunggu (TICKET_REGISTERED), TIDAK auto-assign
        $intakeResponse = $this->actingAs($this->workshopUser)->postJson('/api/workshop/intake-ticket', [
            'serviceType' => 'GENERAL_SERVICE_EXTERNAL',
            'customerId' => $this->customer->id,
            'externalVehicleName' => 'Toyota Avanza 1.3 G 2026',
            'externalLicensePlate' => 'B 1234 AUTO',
            'currentMileage' => 15000,
            'customerComplaint' => 'Servis berkala 15.000 KM & cek getaran rem',
        ]);

        $intakeResponse->assertStatus(201);
        $orderId = $intakeResponse->json('data.id');
        $this->assertEquals('TICKET_REGISTERED', $intakeResponse->json('data.status'));
        $this->assertNull($intakeResponse->json('data.mechanic_id'));
        $this->assertEquals('AVAILABLE', $this->mechanic->fresh()->status);

        // SA menugaskan 2 mekanik sekaligus secara manual ke Mobil 1 -> masuk Pit & kedua mekanik ON_DUTY
        $assignRes = $this->actingAs($this->workshopUser)->patchJson("/api/workshop/work-orders/{$orderId}/assign-mechanic", [
            'mechanicIds' => [$this->mechanic->id, $secondMechanic->id],
        ]);
        $assignRes->assertStatus(200);
        $this->assertEquals('INSPECTION_DIAGNOSING', $assignRes->json('data.status'));
        $this->assertCount(2, $assignRes->json('data.mechanics'));
        $this->assertEquals('ON_DUTY', $this->mechanic->fresh()->status);
        $this->assertEquals('ON_DUTY', $secondMechanic->fresh()->status);

        // 2. Mobil 2 datang -> masuk antrean tunggu (TICKET_REGISTERED)
        $intake2Response = $this->actingAs($this->workshopUser)->postJson('/api/workshop/intake-ticket', [
            'serviceType' => 'GENERAL_SERVICE_EXTERNAL',
            'customerName' => 'Sari Melati',
            'externalVehicleName' => 'Honda Brio RS 2024',
            'externalLicensePlate' => 'B 2222 BRIO',
            'currentMileage' => 12000,
            'customerComplaint' => 'Ganti oli rutin',
        ]);
        $intake2Response->assertStatus(201);
        $order2Id = $intake2Response->json('data.id');
        $this->assertEquals('TICKET_REGISTERED', $intake2Response->json('data.status'));

        // 3. SA input checklist & tambah sparepart langsung di SPK Mobil 1 -> stok LANGSUNG terpotong (sinkron dgn Kasir Sparepart)
        $initialStockOil = $this->oilFilter->fresh()->stock_quantity; // 20
        $initialStockPlug = $this->sparkPlug->fresh()->stock_quantity; // 15

        $estimationResponse = $this->actingAs($this->workshopUser)->postJson("/api/workshop/work-orders/{$orderId}/submit-estimation", [
            'laborCost' => 200000,
            'diagnosticResult' => 'Busi kotor perlu ganti, filter oli pekat',
            'mechanicHandwrittenNotes' => 'Saran mekanik: ganti filter oli dan pasang busi iridium',
            'standardChecklistData' => [
                ['id' => 'eng-2', 'component' => 'Filter Oli', 'condition' => 'REPLACE'],
            ],
            'parts' => [
                ['spare_part_id' => $this->oilFilter->id, 'quantity' => 18],
                ['spare_part_id' => $this->sparkPlug->id, 'quantity' => 1],
            ],
        ]);

        $estimationResponse->assertStatus(200);
        $this->assertEquals('ESTIMATION_APPROVED', $estimationResponse->json('data.status'));
        $this->assertEquals($initialStockOil - 18, $this->oilFilter->fresh()->stock_quantity); // sisa 2
        $this->assertEquals($initialStockPlug - 1, $this->sparkPlug->fresh()->stock_quantity);

        // Simulasi race condition check: Kasir Sparepart mencoba menjual 5 filter oli padahal tersisa 2 -> ditolak 409
        $this->actingAs($this->cashierUser)->postJson('/api/spare-parts/direct-sale', [
            'paymentMethod' => 'CASH',
            'items' => [['sparePartId' => $this->oilFilter->id, 'quantity' => 5]],
        ])->assertStatus(409);

        // Customer negosiasi di SPK menjadi 1 filter oli saja -> stok 17 langsung dikembalikan ke gudang
        $estimationNegotiated = $this->actingAs($this->workshopUser)->postJson("/api/workshop/work-orders/{$orderId}/submit-estimation", [
            'laborCost' => 200000,
            'parts' => [
                ['spare_part_id' => $this->oilFilter->id, 'quantity' => 1],
                ['spare_part_id' => $this->sparkPlug->id, 'quantity' => 1],
            ],
        ]);
        $estimationNegotiated->assertStatus(200);
        $this->assertEquals($initialStockOil - 1, $this->oilFilter->fresh()->stock_quantity);
        $this->assertEquals(595000, (float) $estimationNegotiated->json('data.total_cost'));

        // Cek cetak sebelum confirm: status harus ESTIMATION (Belum Konfirmasi) & tampilkan kedua mekanik
        $prePrint = $this->actingAs($this->workshopUser)->getJson("/api/workshop/work-orders/{$orderId}/invoice");
        $prePrint->assertStatus(200);
        $this->assertEquals('ESTIMATION', $prePrint->json('data.printStage'));
        $this->assertEquals('ESTIMASI — BELUM KONFIRMASI', $prePrint->json('data.watermark'));
        $this->assertStringContainsString('Andi Wijaya', $prePrint->json('data.mechanic.name'));

        // 4. Customer setuju -> SA Confirm & Mulai Pengerjaan (tidak memotong stok dua kali, belum masuk Kasir)
        $startResponse = $this->actingAs($this->workshopUser)->patchJson("/api/workshop/work-orders/{$orderId}/start");
        $startResponse->assertStatus(200);
        $this->assertEquals('IN_PROGRESS', $startResponse->json('data.status'));
        $this->assertEquals($initialStockOil - 1, $this->oilFilter->fresh()->stock_quantity);
        $this->assertEquals($initialStockPlug - 1, $this->sparkPlug->fresh()->stock_quantity);
        $this->assertNull(Payment::where('work_order_id', $orderId)->first());

        // 5. Pengerjaan Selesai -> kedua mekanik dapat +15 poin KPI tetap, kembali AVAILABLE,
        // dan Mobil 2 TETAP menunggu pilihan manual SA (tidak ditarik otomatis)
        $initialKpi1 = $this->mechanic->fresh()->kpi_points;
        $initialKpi2 = $secondMechanic->fresh()->kpi_points;
        $completeResponse = $this->actingAs($this->workshopUser)->patchJson("/api/workshop/work-orders/{$orderId}/complete", [
            'actionsTaken' => 'Penggantian filter oli, kuras oli mesin, dan pasang busi iridium baru.',
        ]);

        $completeResponse->assertStatus(200);
        $this->assertEquals('COMPLETED', $completeResponse->json('data.status'));
        $this->assertEquals('PENDING_VERIFICATION', $completeResponse->json('data.payment_status'));
        $this->assertEquals($initialKpi1 + 15, $this->mechanic->fresh()->kpi_points);
        $this->assertEquals($initialKpi2 + 15, $secondMechanic->fresh()->kpi_points);
        $this->assertEquals('AVAILABLE', $this->mechanic->fresh()->status);
        $this->assertEquals('AVAILABLE', $secondMechanic->fresh()->status);

        // Pastikan Mobil 2 TIDAK otomatis masuk pit tanpa pemilihan SA
        $order2 = WorkOrder::findOrFail($order2Id);
        $this->assertEquals('TICKET_REGISTERED', $order2->status);
        $this->assertNull($order2->mechanic_id);

        // Invoice sebelum Kasir verifikasi harus bertanda MENUNGGU PEMBAYARAN KASIR
        $unpaidInvoice = $this->actingAs($this->workshopUser)->getJson("/api/workshop/work-orders/{$orderId}/invoice");
        $unpaidInvoice->assertStatus(200);
        $this->assertEquals('UNPAID_INVOICE', $unpaidInvoice->json('data.printStage'));
        $this->assertEquals('MENUNGGU PEMBAYARAN KASIR', $unpaidInvoice->json('data.watermark'));

        // 6. Customer bawa kertas ke Kasir Bengkel -> Kasir verifikasi & terima uang Rp 600.000 (kembalian Rp 5.000)
        $payment = Payment::where('work_order_id', $orderId)->firstOrFail();
        $this->assertEquals('WORKSHOP', $payment->transaction_category);

        $verifyRes = $this->actingAs($this->cashierUser)->patchJson("/api/payments/{$payment->id}/verify", [
            'status' => 'VERIFIED',
            'paymentMethod' => 'CASH',
            'cashReceived' => 600000,
        ]);
        $verifyRes->assertStatus(200);
        $this->assertEquals('VERIFIED', $verifyRes->json('data.status'));
        $this->assertEquals(5000, (float) $verifyRes->json('data.change_amount'));

        $this->assertEquals('PAID', WorkOrder::findOrFail($orderId)->payment_status);

        // Sekarang Invoice di sistem bertanda LUNAS / VERIFIED
        $paidInvoice = $this->actingAs($this->cashierUser)->getJson("/api/workshop/work-orders/{$orderId}/invoice");
        $paidInvoice->assertStatus(200);
        $this->assertEquals('PAID', $paidInvoice->json('data.printStage'));
        $this->assertEquals('LUNAS / VERIFIED', $paidInvoice->json('data.watermark'));
    }

    public function test_internal_recondition_capitalizes_vehicle_cost_without_creating_cashier_bill(): void
    {
        $vehicle = Vehicle::firstOrFail();
        $initialPurchaseCost = (float) $vehicle->purchase_cost;

        $intake = $this->actingAs($this->workshopUser)->postJson('/api/workshop/intake-ticket', [
            'serviceType' => 'INTERNAL_RECONDITION',
            'vehicleId' => $vehicle->id,
            'currentMileage' => 25000,
            'customerComplaint' => 'Rekondisi ganti filter oli sebelum unit tayang showroom',
        ]);
        $intake->assertStatus(201);
        $woId = $intake->json('data.id');

        $this->actingAs($this->workshopUser)->postJson("/api/workshop/work-orders/{$woId}/submit-estimation", [
            'laborCost' => 150000,
            'parts' => [['spare_part_id' => $this->oilFilter->id, 'quantity' => 1]],
        ])->assertStatus(200);

        $this->actingAs($this->workshopUser)->patchJson("/api/workshop/work-orders/{$woId}/start")->assertStatus(200);
        $complete = $this->actingAs($this->workshopUser)->patchJson("/api/workshop/work-orders/{$woId}/complete", [
            'actionsTaken' => 'Rekondisi internal selesai.',
        ]);
        $complete->assertStatus(200);
        $this->assertEquals('WAIVED_INTERNAL', $complete->json('data.payment_status'));

        // Tidak boleh membuat tagihan kas masuk ke Kasir
        $this->assertNull(Payment::where('work_order_id', $woId)->first());

        // Harus menambah purchase_cost kendaraan stok showroom (150.000 + 75.000 = 225.000)
        $vehicle->refresh();
        $this->assertEquals($initialPurchaseCost + 225000, (float) $vehicle->purchase_cost);
    }

    public function test_customer_account_service_reservation_and_sa_checkin(): void
    {
        $res = $this->actingAs($this->customerUser)->postJson('/api/service-reservations', [
            'serviceType' => 'GENERAL_SERVICE_EXTERNAL',
            'vehicleName' => 'Toyota Yaris 2022',
            'licensePlate' => 'B 7777 YRS',
            'preferredDate' => now()->addDay()->toDateString(),
            'preferredTime' => '10:00',
            'complaint' => 'Servis berkala 20.000 KM',
        ]);
        $res->assertStatus(201);
        $reservationId = $res->json('data.id');
        $this->assertStringStartsWith('RSV-', $res->json('data.reservation_code'));

        $checkIn = $this->actingAs($this->workshopUser)->postJson("/api/workshop/reservations/{$reservationId}/check-in");
        $checkIn->assertStatus(200);
        $this->assertEquals('CHECKED_IN', $checkIn->json('data.reservation.status'));
        $this->assertNotNull($checkIn->json('data.workOrder.id'));
    }

    public function test_mechanic_evaluation_and_disciplinary_logging(): void
    {
        $initialPoints = $this->mechanic->kpi_points;

        $response = $this->actingAs($this->adminUser)->postJson("/api/mechanics/{$this->mechanic->id}/evaluations", [
            'type' => 'DISCIPLINARY_INFRACTION',
            'pointsDelta' => -20,
            'title' => 'Kelalaian Baut Roda Kurang Kencang',
            'description' => 'Ditemukan baut roda depan kiri belum ditorsi sesuai spesifikasi.',
            'incidentDate' => now()->toDateString(),
        ]);

        $response->assertStatus(201);
        $this->assertEquals($initialPoints - 20, $this->mechanic->fresh()->kpi_points);

        $evals = $this->actingAs($this->adminUser)->getJson("/api/mechanics/{$this->mechanic->id}/evaluations");
        $evals->assertStatus(200);
        $this->assertGreaterThanOrEqual(1, count($evals->json('data')));
    }

    public function test_aftersales_free_service_warranty_discount(): void
    {
        $intakeResponse = $this->actingAs($this->workshopUser)->postJson('/api/workshop/intake-ticket', [
            'serviceType' => 'AFTERSALES_SHOWROOM',
            'customerId' => $this->customer->id,
            'externalVehicleName' => 'Toyota Avanza 2026 (Unit Showroom AutoMobil)',
            'externalLicensePlate' => 'B 9999 MOBIL',
            'currentMileage' => 10000,
            'customerComplaint' => 'Servis gratis 1 tahun showroom AutoMobil',
            'isAftersalesWarranty' => true,
        ]);

        $orderId = $intakeResponse->json('data.id');

        $estimationResponse = $this->actingAs($this->workshopUser)->postJson("/api/workshop/work-orders/{$orderId}/submit-estimation", [
            'laborCost' => 250000,
            'isAftersalesWarranty' => true,
            'warrantyDiscountAmount' => 250000,
            'parts' => [
                ['spare_part_id' => $this->oilFilter->id, 'quantity' => 1],
            ],
        ]);

        $this->assertEquals(75000, (float) $estimationResponse->json('data.total_cost'));
        $this->assertEquals(250000, (float) $estimationResponse->json('data.warranty_discount_amount'));
    }
}
