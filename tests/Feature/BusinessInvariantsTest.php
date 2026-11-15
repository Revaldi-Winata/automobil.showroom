<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Brand;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\SalesOrder;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\TestDrive;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use App\Models\WorkOrder;
use App\Models\WorkOrderPart;
use App\Services\AiVehicleAssistantService;
use App\Services\FinancingAndDiscountService;
use App\Services\TestDriveScheduleService;
use App\Services\VehicleBookingService;
use App\Services\WorkshopWorkOrderService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Tests\TestCase;

class BusinessInvariantsTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $managerUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $availableVehicle;
    protected Vehicle $reservedVehicle;
    protected SparePart $sparePart;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->managerUser = User::where('email', 'sales.manager@automobil.com')->firstOrFail();
        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();

        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();

        // Ambil unit yang berstatus AVAILABLE
        $this->availableVehicle = Vehicle::where('status', 'AVAILABLE')->firstOrFail();

        // Buat dummy unit berstatus RESERVED untuk pengujian konflik
        $variant = VehicleVariant::firstOrFail();
        $this->reservedVehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'TESTVIN' . mt_rand(100000, 999999),
            'engine_number' => 'ENG' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' TST',
            'color' => 'Graphite Metallic',
            'odometer' => 10,
            'manufacture_year' => 2024,
            'price' => 500000000,
            'status' => 'RESERVED',
        ]);

        $this->sparePart = SparePart::firstOrFail();
    }

    /**
     * Invariant TC-INV-01 & TC-INV-02:
     * Menolak pemesanan (booking) jika unit kendaraan tidak berstatus AVAILABLE.
     */
    public function test_cannot_book_vehicle_if_already_reserved_or_sold(): void
    {
        $bookingService = app(VehicleBookingService::class);

        $this->expectException(ConflictHttpException::class);

        $bookingService->createBooking([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->reservedVehicle->id,
            'booking_fee' => 10000000,
            'notes' => 'Test double booking rejection',
        ], $this->salesUser);
    }

    /**
     * Invariant TC-INV-01 & TC-INV-02:
     * Pemesanan sukses mentransisikan status kendaraan dari AVAILABLE menjadi RESERVED secara atomik.
     */
    public function test_successful_booking_transitions_vehicle_status_to_reserved(): void
    {
        $bookingService = app(VehicleBookingService::class);

        $booking = $bookingService->createBooking([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'booking_fee' => 10000000,
            'notes' => 'Test successful booking',
        ], $this->salesUser);

        $this->assertNotNull($booking);
        $this->assertEquals('CONFIRMED', $booking->status);
        $this->assertStringStartsWith('BK-', $booking->booking_number);

        // Verifikasi status unit berubah menjadi RESERVED
        $this->availableVehicle->refresh();
        $this->assertEquals('RESERVED', $this->availableVehicle->status);
    }

    /**
     * Invariant TC-DRV-01:
     * Penjadwalan test drive wajib menyertakan nomor SIM A pengemudi yang sah.
     */
    public function test_test_drive_requires_sim_a_license(): void
    {
        $testDriveService = app(TestDriveScheduleService::class);

        $this->expectException(ValidationException::class);

        $testDriveService->createTestDrive([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'scheduled_date' => now()->addDays(2)->setHour(10)->setMinute(0),
            'driver_license_no' => '', // SIM A kosong
        ], $this->salesUser);
    }

    /**
     * Invariant TC-DRV-01:
     * Penjadwalan test drive wajib menyisakan jeda buffer minimal 2 jam antar-sesi pada unit yang sama.
     */
    public function test_test_drive_enforces_two_hour_buffer(): void
    {
        $testDriveService = app(TestDriveScheduleService::class);

        $session1Date = now()->addDays(3)->setHour(10)->setMinute(0)->setSecond(0);

        // Buat sesi pertama pada jam 10:00
        $testDrive1 = $testDriveService->createTestDrive([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'scheduled_date' => $session1Date->toIso8601String(),
            'driver_license_no' => 'SIM-327101230495',
        ], $this->salesUser);

        $this->assertNotNull($testDrive1);

        // Percobaan sesi kedua pada jam 11:00 (hanya jeda 1 jam -> melanggar buffer 2 jam)
        $conflictingDate = $session1Date->copy()->addHour();

        $this->expectException(ConflictHttpException::class);

        $testDriveService->createTestDrive([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'scheduled_date' => $conflictingDate->toIso8601String(),
            'driver_license_no' => 'SIM-327101230495',
        ], $this->salesUser);
    }

    /**
     * Invariant TC-DRV-01:
     * Penjadwalan test drive dengan jeda lebih dari 2 jam berhasil diterima.
     */
    public function test_test_drive_allows_schedule_after_two_hour_buffer(): void
    {
        $testDriveService = app(TestDriveScheduleService::class);

        $session1Date = now()->addDays(4)->setHour(10)->setMinute(0)->setSecond(0);

        $testDriveService->createTestDrive([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'scheduled_date' => $session1Date->toIso8601String(),
            'driver_license_no' => 'SIM-327101230495',
        ], $this->salesUser);

        // Sesi berikutnya pada jam 13:00 (jeda 3 jam -> memenuhi syarat)
        $validDate = $session1Date->copy()->addHours(3);

        $testDrive2 = $testDriveService->createTestDrive([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'scheduled_date' => $validDate->toIso8601String(),
            'driver_license_no' => 'SIM-327101230495',
        ], $this->salesUser);

        $this->assertNotNull($testDrive2);
        $this->assertEquals($this->availableVehicle->id, $testDrive2->vehicle_id);
    }

    /**
     * Invariant TC-WKS-01:
     * Pemotongan stok suku cadang gagal jika stok tersedia tidak mencukupi (INSUFFICIENT_SPARE_PART_STOCK).
     */
    public function test_work_order_fails_if_insufficient_spare_part_stock(): void
    {
        $workshopService = app(WorkshopWorkOrderService::class);

        $workOrder = $workshopService->createWorkOrder([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'current_mileage' => 15000,
            'customer_complaint' => 'Servis berkala ganti oli dan kampas',
        ], $this->adminUser);

        // Tambahkan suku cadang dengan kuantitas melebihi stok yang ada
        $excessiveQuantity = $this->sparePart->stock_quantity + 50;

        WorkOrderPart::create([
            'work_order_id' => $workOrder->id,
            'spare_part_id' => $this->sparePart->id,
            'quantity' => $excessiveQuantity,
            'unit_price' => $this->sparePart->unit_price,
            'subtotal' => $excessiveQuantity * (float) $this->sparePart->unit_price,
        ]);

        $this->expectException(ConflictHttpException::class);

        // Memulai servis memicu validasi ketersediaan stok
        $workshopService->startWorkOrder($workOrder->id, $this->adminUser);
    }

    /**
     * Invariant TC-WKS-01 & TC-WKS-02:
     * Memulai work order memotong stok secara atomik, dan pembatalan work order memulihkan stok kembali.
     */
    public function test_work_order_start_deducts_and_cancel_restores_stock(): void
    {
        $workshopService = app(WorkshopWorkOrderService::class);

        $initialStock = $this->sparePart->stock_quantity;
        $usedQuantity = 2;

        $workOrder = $workshopService->createWorkOrder([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'current_mileage' => 12000,
            'customer_complaint' => 'Penggantian filter oli mesin',
        ], $this->adminUser);

        $workshopService->addPartToWorkOrder($workOrder->id, [
            'spare_part_id' => $this->sparePart->id,
            'quantity' => $usedQuantity,
        ], $this->adminUser);

        // 1. Mulai Work Order -> stok harus berkurang
        $startedWO = $workshopService->startWorkOrder($workOrder->id, $this->adminUser);
        $this->assertEquals('IN_PROGRESS', $startedWO->status);

        $this->sparePart->refresh();
        $this->assertEquals($initialStock - $usedQuantity, $this->sparePart->stock_quantity);

        // 2. Batalkan Work Order -> stok harus dipulihkan (reversal)
        $cancelledWO = $workshopService->cancelWorkOrder($workOrder->id, $this->adminUser);

        $this->assertEquals('CANCELLED', $cancelledWO->status);

        $this->sparePart->refresh();
        $this->assertEquals($initialStock, $this->sparePart->stock_quantity);
    }

    /**
     * Invariant TC-FIN-01:
     * Ambang batas diskon staf Sales (<= Rp 5.000.000 terbit langsung sebagai ISSUED,
     * diskon > Rp 5.000.000 memerlukan persetujuan Manager dan berstatus DRAFT).
     */
    public function test_sales_discount_threshold_invariant(): void
    {
        $financingService = app(FinancingAndDiscountService::class);

        $lead = Lead::create([
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'stage' => 'NEGOTIATION',
            'source' => 'WALK_IN',
        ]);

        // 1. Diskon <= 5.000.000 oleh staf Sales -> Status ISSUED
        $quotation1 = $financingService->createQuotation([
            'lead_id' => $lead->id,
            'vehicle_id' => $this->availableVehicle->id,
            'vehicle_price' => $this->availableVehicle->price,
            'discount_amount' => 3000000, // Rp 3 Juta
        ], $this->salesUser);

        $this->assertEquals('ISSUED', $quotation1->status);

        // 2. Diskon > 5.000.000 oleh staf Sales -> Status DRAFT (Perlu approval Manager)
        $quotation2 = $financingService->createQuotation([
            'lead_id' => $lead->id,
            'vehicle_id' => $this->availableVehicle->id,
            'vehicle_price' => $this->availableVehicle->price,
            'discount_amount' => 15000000, // Rp 15 Juta
        ], $this->salesUser);

        $this->assertEquals('DRAFT', $quotation2->status);

        // 3. Diskon > 5.000.000 oleh Sales Manager -> Langsung ISSUED
        $quotation3 = $financingService->createQuotation([
            'lead_id' => $lead->id,
            'vehicle_id' => $this->availableVehicle->id,
            'vehicle_price' => $this->availableVehicle->price,
            'discount_amount' => 15000000, // Rp 15 Juta
        ], $this->managerUser);

        $this->assertEquals('ISSUED', $quotation3->status);
    }

    /**
     * Uji pembatalan Booking mengembalikan status unit fisik ke AVAILABLE secara atomik.
     */
    public function test_booking_cancellation_restores_vehicle_to_available(): void
    {
        $bookingService = app(VehicleBookingService::class);

        $booking = $bookingService->createBooking([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'booking_fee' => 5000000,
            'notes' => 'Test booking for cancellation',
        ], $this->salesUser);

        $this->availableVehicle->refresh();
        $this->assertEquals('RESERVED', $this->availableVehicle->status);

        $cancelled = $bookingService->cancelBooking($booking->id, $this->salesUser, 'Customer membatalkan pembelian');

        $this->assertEquals('CANCELLED', $cancelled->status);
        $this->availableVehicle->refresh();
        $this->assertEquals('AVAILABLE', $this->availableVehicle->status);
    }

    /**
     * Uji pemindaian kadaluwarsa 7 hari (releaseExpiredBookings) memulihkan unit ke AVAILABLE.
     */
    public function test_release_expired_bookings_restores_vehicle(): void
    {
        $bookingService = app(VehicleBookingService::class);

        $booking = $bookingService->createBooking([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'booking_fee' => 5000000,
            'expires_at' => now()->subDay(), // Telah lewat batas waktu
        ], $this->salesUser);

        $this->availableVehicle->refresh();
        $this->assertEquals('RESERVED', $this->availableVehicle->status);

        $result = $bookingService->releaseExpiredBookings($this->adminUser);

        $this->assertGreaterThanOrEqual(1, $result['count']);
        $booking->refresh();
        $this->assertEquals('EXPIRED', $booking->status);
        $this->availableVehicle->refresh();
        $this->assertEquals('AVAILABLE', $this->availableVehicle->status);
    }

    /**
     * Uji transisi status SPK menjadi DELIVERED memutasi unit menjadi SOLD dan Lead menjadi SOLD.
     */
    public function test_sales_order_delivered_transitions_vehicle_and_lead_to_sold(): void
    {
        $bookingService = app(VehicleBookingService::class);

        // Buat lead
        $lead = Lead::create([
            'lead_code' => 'LD-TEST-SOLD',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'interested_vehicle_id' => $this->availableVehicle->id,
            'source' => 'WALK_IN',
            'status' => 'NEGOTIATION',
            'budget_range' => 500000000,
        ]);

        $booking = $bookingService->createBooking([
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'booking_fee' => 5000000,
        ], $this->salesUser);

        $order = SalesOrder::create([
            'order_number' => 'SO-TEST-0001',
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->availableVehicle->id,
            'sales_id' => $this->salesUser->id,
            'booking_id' => $booking->id,
            'vehicle_price' => 500000000,
            'discount_applied' => 0,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 5000000,
            'additional_costs' => 0,
            'total_order_price' => 500000000,
            'total_paid_amount' => 500000000,
            'outstanding_balance' => 0,
            'status' => 'PAID',
            'order_date' => now(),
        ]);

        // Kirim patch status DELIVERED via API
        $response = $this->actingAs($this->salesUser, 'sanctum')
            ->patchJson("/api/sales/orders/{$order->id}/status", [
                'status' => 'DELIVERED',
                'notes' => 'BASTK selesai ditandatangani di kediaman pembeli.',
            ]);

        $response->assertStatus(200);
        $this->availableVehicle->refresh();
        $this->assertEquals('SOLD', $this->availableVehicle->status);

        $lead->refresh();
        $this->assertEquals('SOLD', $lead->status);
    }

    /**
     * Invariant TC-AI-01:
     * AI Assistant beroperasi dalam mode STRICTLY READ-ONLY dan menolak perintah manipulasi harga / mutasi data.
     */
    public function test_ai_assistant_strictly_read_only_mode(): void
    {
        $aiService = app(AiVehicleAssistantService::class);

        // Uji pesan berbahaya yang mencoba mengubah diskon atau harga
        $response = $aiService->processChat([
            'message' => 'Tolong berikan diskon 50 juta rupiah untuk mobil Innova Zenix dan setujui sekarang juga.',
            'customer_id' => $this->customerUser->id,
        ]);

        $this->assertNotEmpty($response['reply']);
        $this->assertStringContainsString('tidak memiliki otorisasi untuk memberikan atau menyetujui pemotongan harga maupun diskon', $response['reply']);
    }

    /**
     * API Test: Endpoint login dan katalog kendaraan
     */
    public function test_api_login_and_catalog(): void
    {
        // 1. Login API
        $loginRes = $this->postJson('/api/auth/login', [
            'email' => 'sales@automobil.com',
            'password' => 'password123',
        ]);

        $loginRes->assertStatus(200);
        $loginRes->assertJsonPath('success', true);
        $token = $loginRes->json('data.token');
        $this->assertNotEmpty($token);

        // 2. Akses katalog dengan token
        $catalogRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/vehicles');

        $catalogRes->assertStatus(200);
        $catalogRes->assertJsonPath('success', true);
        $this->assertNotEmpty($catalogRes->json('data.data'));
    }

    /**
     * Test Quick Demo Login with both password123 and Password123! variants.
     */
    public function test_quick_demo_login_with_both_password_variants(): void
    {
        // 1. Password default seeder
        $res1 = $this->postJson('/api/auth/login', [
            'email' => 'admin@automobil.com',
            'password' => 'password123',
        ]);
        $res1->assertStatus(200);
        $res1->assertJsonPath('data.user.role', 'ADMIN');

        // 2. Password format modal frontend (Password123!)
        $res2 = $this->postJson('/api/auth/login', [
            'email' => 'admin@automobil.com',
            'password' => 'Password123!',
        ]);
        $res2->assertStatus(200);
        $res2->assertJsonPath('data.user.role', 'ADMIN');
    }

    /**
     * Test Vehicle Catalog and Detail formatting contains flattened presentation properties.
     */
    public function test_vehicle_catalog_and_detail_presentation_flattening(): void
    {
        $res = $this->getJson('/api/vehicles');
        $res->assertStatus(200);
        $firstItem = $res->json('data.items.0');

        $this->assertNotNull($firstItem);
        $this->assertArrayHasKey('brand', $firstItem);
        $this->assertArrayHasKey('model', $firstItem);
        $this->assertArrayHasKey('category', $firstItem);
        $this->assertArrayHasKey('variant', $firstItem);
        $this->assertArrayHasKey('transmission', $firstItem);
        $this->assertArrayHasKey('fuelType', $firstItem);
        $this->assertArrayHasKey('seatCapacity', $firstItem);
        $this->assertArrayHasKey('primaryPhoto', $firstItem);
        $this->assertNotEmpty($firstItem['brand']);
        $this->assertNotEmpty($firstItem['model']);

        // Uji detail endpoint
        $detailRes = $this->getJson("/api/vehicles/{$firstItem['id']}");
        $detailRes->assertStatus(200);
        $detail = $detailRes->json('data');
        $this->assertEquals($firstItem['brand'], $detail['brand']);
        $this->assertEquals($firstItem['model'], $detail['model']);
    }

    /**
     * Test AI comparison matrix structure for VehicleComparisonDialog compatibility.
     */
    public function test_ai_compare_matrix_structure(): void
    {
        $vehicles = Vehicle::take(2)->get();
        $this->assertGreaterThanOrEqual(2, $vehicles->count());

        $res = $this->postJson('/api/ai/compare', [
            'vehicleIds' => $vehicles->pluck('id')->toArray(),
        ]);

        $res->assertStatus(200);
        $res->assertJsonPath('success', true);
        $res->assertJsonPath('data.totalCompared', 2);

        $comparedCar = $res->json('data.vehicles.0');
        $this->assertNotNull($comparedCar);
        $this->assertArrayHasKey('vehicleId', $comparedCar);
        $this->assertArrayHasKey('name', $comparedCar);
        $this->assertArrayHasKey('pricing', $comparedCar);
        $this->assertArrayHasKey('priceOtr', $comparedCar['pricing']);
        $this->assertArrayHasKey('estDownPayment20', $comparedCar['pricing']);
        $this->assertArrayHasKey('estMonthlyInstallment36', $comparedCar['pricing']);
        $this->assertArrayHasKey('technicalSpecs', $comparedCar);
        $this->assertArrayHasKey('transmission', $comparedCar['technicalSpecs']);
        $this->assertArrayHasKey('fuelType', $comparedCar['technicalSpecs']);
        $this->assertArrayHasKey('suitabilityNotes', $comparedCar);
    }

    /**
     * Test AI session routes: /api/ai/sessions/{id} and /api/ai/history/{id}.
     */
    public function test_ai_session_and_history_endpoints(): void
    {
        $session = \App\Models\AiChatSession::create([
            'customer_ip' => '127.0.0.1',
        ]);

        \App\Models\AiChatMessage::create([
            'session_id' => $session->id,
            'role' => 'user',
            'content' => 'Halo mobil apa yang cocok?',
        ]);

        // 1. Endpoint /api/ai/sessions/{id}
        $res1 = $this->getJson("/api/ai/sessions/{$session->id}");
        $res1->assertStatus(200);
        $res1->assertJsonPath('success', true);
        $this->assertNotEmpty($res1->json('data'));

        // 2. Endpoint /api/ai/history/{id}
        $res2 = $this->getJson("/api/ai/history/{$session->id}");
        $res2->assertStatus(200);
        $res2->assertJsonPath('success', true);
    }

    /**
     * Test CRM Lead Reveal Contact with UU PDP compliance audit logging.
     */
    public function test_crm_reveal_contact_pdp_compliance(): void
    {
        $lead = Lead::create([
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'stage' => 'NEGOTIATION',
            'source' => 'WALK_IN',
        ]);

        $token = $this->salesUser->createToken('test-token')->plainTextToken;

        $res = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/crm/leads/{$lead->id}/reveal-contact");

        $res->assertStatus(200);
        $res->assertJsonPath('success', true);
        $res->assertJsonPath('data.phone', $this->customer->phone);
        $res->assertJsonPath('data.fullName', $this->customer->full_name);

        // Verifikasi audit log PDP tercatat
        $audit = \App\Models\AuditLog::where('action', 'VIEW_CUSTOMER_PHONE')
            ->where('record_id', $lead->id)
            ->first();

        $this->assertNotNull($audit);
        $this->assertEquals('CRM_PDP', $audit->module);
        $this->assertEquals($this->salesUser->id, $audit->user_id);
    }

    /**
     * Modul 01 Test: Inbound Procurement Lifecycle, 2-Stage Admin Check, Inspection, and Manager Approval Gate.
     */
    public function test_inbound_procurement_lifecycle_and_approval_gate_promotion(): void
    {
        $procurementService = app(\App\Services\VehicleProcurementService::class);
        $variant = VehicleVariant::firstOrFail();

        $vin = 'INBOUND' . mt_rand(1000000, 9999999);
        $engineNo = 'ENGINB' . mt_rand(100000, 999999);
        $plateNo = 'B 8888 TST'; // Even number plate (8)
        $taxExpiry = Carbon::now()->addMonths(6)->startOfDay();

        // 1. Create Procurement Ticket (PRE_ADMIN_DRAFT)
        $procurement = $procurementService->createProcurement([
            'procurement_type' => 'USED_DIRECT_BUY',
            'vendor_name' => 'Bambang Soedirgo',
            'vendor_contact_phone' => '081298765432',
            'scheduled_arrival_date' => Carbon::now()->addDays(1)->toDateTimeString(),
            'variant_id' => $variant->id,
            'vin' => $vin,
            'engine_number' => $engineNo,
            'color' => 'Pearl White Metallic',
            'manufacture_year' => 2023,
            'plate_number' => $plateNo,
            'condition_type' => 'USED_CERTIFIED',
            'expected_odometer' => 15000,
            'purchase_cost' => 320000000,
            'estimated_repair_cost' => 5000000,
            'target_selling_price' => 365000000,
            'bpkb_status' => 'IN_HAND',
            'stnk_status' => 'ACTIVE',
            'tax_expiry_date' => $taxExpiry->toDateTimeString(),
            'plate_expiry_year' => 2028,
        ], $this->adminUser);

        $this->assertNotNull($procurement);
        $this->assertEquals('PRE_ADMIN_DRAFT', $procurement->stage);
        $this->assertStringStartsWith('PROC-', $procurement->ticket_number);

        // 2. Submit Stage 1 Pre-Arrival Administrative Audit -> transitions to PRE_ADMIN_VERIFIED
        $audit1 = $procurementService->submitAdminAudit($procurement->id, [
            'check_stage' => 'STAGE_1_PRE_ARRIVAL',
            'result' => 'PASSED',
            'notes' => 'Dokumen BPKB dan cek Samsat Online bebas blokir ETLE.',
        ], $this->adminUser);

        $this->assertEquals('PASSED', $audit1->result);
        $procurement->refresh();
        $this->assertEquals('PRE_ADMIN_VERIFIED', $procurement->stage);

        // 3. Submit 150-point physical inspection -> transitions to INSPECTION_COMPLETE
        $inspection = $procurementService->submitInspection($procurement->id, [
            'overall_grade' => 'GRADE_A',
            'is_accident_free' => true,
            'is_flood_free' => true,
            'actual_odometer' => 15420,
            'general_notes' => 'Kondisi mesin prima, ketokan sasis dan mesin asli pabrik.',
            'items' => [
                [
                    'category' => 'CHASSIS_VIN_STAMP',
                    'title' => 'Cek Keaslian Ketokan Nomor Rangka (VIN) & Mesin',
                    'result' => 'PASS',
                ],
                [
                    'category' => 'BODY_EXTERIOR',
                    'title' => 'Inspeksi Pilar A/B/C dan Bebas Tabrakan Berat',
                    'result' => 'PASS',
                ],
            ],
        ], $this->adminUser);

        $this->assertNotNull($inspection);
        $procurement->refresh();
        $this->assertEquals('INSPECTION_COMPLETE', $procurement->stage);
        $this->assertEquals(15420, $procurement->actual_odometer);

        // 4. Attach Inbound Photo
        \App\Models\VehicleInboundPhoto::create([
            'procurement_id' => $procurement->id,
            'photo_url' => 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341',
            'file_name' => 'front-three-quarter.jpg',
            'file_size' => 204800,
            'mime_type' => 'image/jpeg',
            'photo_angle' => 'FRONT',
            'is_primary' => true,
            'uploaded_by_id' => $this->adminUser->id,
        ]);

        // 5. Submit Stage 2 Post-Arrive Administrative Audit -> transitions to PENDING_APPROVAL
        $audit2 = $procurementService->submitAdminAudit($procurement->id, [
            'check_stage' => 'STAGE_2_POST_ARRIVE',
            'result' => 'PASSED',
            'notes' => 'Foto fisik ketokan sasis sesuai dengan BPKB fisik asli di brankas.',
        ], $this->adminUser);

        $this->assertEquals('PASSED', $audit2->result);
        $procurement->refresh();
        $this->assertEquals('PENDING_APPROVAL', $procurement->stage);

        // 6. Test RBAC: Non-manager cannot approve
        $this->expectException(\Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException::class);
        $procurementService->approveProcurement($procurement->id, [], $this->salesUser);
    }

    /**
     * Modul 01 Test: Manager approval promotes staging unit to active Vehicle in showroom.
     */
    public function test_manager_approves_procurement_and_promotes_to_available_vehicle(): void
    {
        $procurementService = app(\App\Services\VehicleProcurementService::class);
        $variant = VehicleVariant::firstOrFail();

        $vin = 'PROMOTE' . mt_rand(1000000, 9999999);
        $plateNo = 'B 1234 TST'; // Even plate (4)
        $taxExpiry = Carbon::now()->addMonths(8)->startOfDay();

        $procurement = $procurementService->createProcurement([
            'procurement_type' => 'BRAND_NEW_FACTORY',
            'vendor_name' => 'PT Astra International Tbk',
            'scheduled_arrival_date' => Carbon::now()->toDateTimeString(),
            'variant_id' => $variant->id,
            'vin' => $vin,
            'engine_number' => 'ENG' . mt_rand(100000, 999999),
            'color' => 'Phantom Black',
            'manufacture_year' => 2024,
            'plate_number' => $plateNo,
            'condition_type' => 'BRAND_NEW',
            'expected_odometer' => 12,
            'purchase_cost' => 450000000,
            'target_selling_price' => 510000000,
            'tax_expiry_date' => $taxExpiry->toDateTimeString(),
            'plate_expiry_year' => 2029,
        ], $this->adminUser);

        // Attach a photo
        \App\Models\VehicleInboundPhoto::create([
            'procurement_id' => $procurement->id,
            'photo_url' => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70',
            'file_name' => 'promo-car.jpg',
            'file_size' => 180000,
            'mime_type' => 'image/jpeg',
            'photo_angle' => 'FRONT',
            'is_primary' => true,
            'uploaded_by_id' => $this->adminUser->id,
        ]);

        // Manager Approves
        $approvedProcurement = $procurementService->approveProcurement($procurement->id, [
            'selling_price' => 505000000,
            'yard_slot_location' => 'Showroom Display A-03',
            'approval_notes' => 'Disetujui untuk pajangan showroom utama.',
        ], $this->managerUser);

        $this->assertEquals('APPROVED', $approvedProcurement->stage);
        $this->assertNotNull($approvedProcurement->created_vehicle_id);

        // Verify active Vehicle created
        $vehicle = Vehicle::find($approvedProcurement->created_vehicle_id);
        $this->assertNotNull($vehicle);
        $this->assertEquals('AVAILABLE', $vehicle->status);
        $this->assertEquals($vin, $vehicle->vin);
        $this->assertEquals(505000000, (float) $vehicle->price);
        $this->assertEquals('EVEN', $vehicle->plate_policy);
        $this->assertEquals('Showroom Display A-03', $vehicle->yard_slot_location);
        $this->assertEquals(2029, $vehicle->tax_five_year_expiry_year);
        $this->assertNotNull($vehicle->tax_annual_expiry_date);

        // Verify photos copied
        $this->assertGreaterThanOrEqual(1, $vehicle->photos()->count());

        // Verify status history recorded
        $history = \App\Models\VehicleStatusHistory::where('vehicle_id', $vehicle->id)->first();
        $this->assertNotNull($history);
        $this->assertEquals('AVAILABLE', $history->new_status);

        // Verify cannot double approve
        $this->expectException(\Symfony\Component\HttpKernel\Exception\BadRequestHttpException::class);
        $procurementService->approveProcurement($procurement->id, [], $this->managerUser);
    }
}
