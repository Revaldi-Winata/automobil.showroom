<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\CustomerWishlist;
use App\Models\FollowUp;
use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleInboundProcurement;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use App\Services\CrmLeadService;
use App\Services\VehicleProcurementService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

/**
 * Pengujian Fitur Otomatis Modul 02: CRM, Prospek & Sales Pipeline (Milestone 3).
 * Menguji 8 skenario bisnis utama sesuai R6 dan AGENTS.md.
 */
class CrmModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $managerUser;
    protected Customer $customer;
    protected Vehicle $availableVehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->managerUser = User::where('email', 'sales.manager@automobil.com')->firstOrFail();

        $this->customer = Customer::firstOrCreate(
            ['phone' => '081299998888'],
            [
                'full_name' => 'Test Customer CRM',
                'email' => 'crm_test_customer@automobil.com',
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        $this->availableVehicle = Vehicle::where('status', 'AVAILABLE')->firstOrFail();
    }

    /**
     * Skenario 1: Registrasi kilat tamu showroom langsung (Quick Walk-in Lead Registration).
     * Memastikan lead terbuat dengan status 'CONTACTED', source 'WALK_IN', dan priority_score = 2.
     */
    public function test_quick_walk_in_lead_registration(): void
    {
        $payload = [
            'fullName' => 'Walk-In Customer Budi',
            'phone' => '081234567891',
            'email' => 'walkin_budi@example.com',
            'interestedVehicleId' => $this->availableVehicle->id,
            'notes' => 'Tertarik unit test drive dan promo akhir pekan',
        ];

        $response = $this->actingAs($this->salesUser)->postJson('/api/crm/leads/walk-in', $payload);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'statusCode' => 201,
            ]);

        $this->assertDatabaseHas('customers', [
            'full_name' => 'Walk-In Customer Budi',
            'phone' => '081234567891',
        ]);

        $this->assertDatabaseHas('leads', [
            'source' => 'WALK_IN',
            'status' => 'CONTACTED',
            'priority_score' => 2,
            'interested_vehicle_id' => $this->availableVehicle->id,
        ]);
    }

    /**
     * Skenario 2: Distribusi adil beban kerja bergilir (Fair Round-Robin Workload Distribution).
     * Menghitung beban kerja aktif (mengabaikan SOLD dan LOST) dan menugaskan lead ke sales dengan beban terendah.
     */
    public function test_fair_round_robin_workload_distribution(): void
    {
        // Nonaktifkan sales lain sementara dalam transaksi uji agar distribusi terisolasi ke Rep A dan Rep B
        User::where('role', 'SALES')->update(['is_active' => false]);

        $repA = User::create([
            'email' => 'repa_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Sales Rep A',
            'phone' => '+62812' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $repB = User::create([
            'email' => 'repb_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Sales Rep B',
            'phone' => '+62812' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        // Berikan Rep A 10 leads yang berstatus 'SOLD' -> Beban aktif Rep A = 0
        for ($i = 0; $i < 10; $i++) {
            Lead::create([
                'lead_code' => 'LD-' . now()->format('Ymd') . '-A' . $i . mt_rand(100, 999),
                'customer_id' => $this->customer->id,
                'assigned_sales_id' => $repA->id,
                'status' => 'SOLD',
                'source' => 'WALK_IN',
            ]);
        }

        // Berikan Rep B 1 lead yang masih aktif (status 'CONTACTED') -> Beban aktif Rep B = 1
        Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-B' . mt_rand(100, 999),
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $repB->id,
            'status' => 'CONTACTED',
            'source' => 'WEBSITE_CATALOG',
        ]);

        // Buat lead baru unassigned
        $newLead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-NEW' . mt_rand(100, 999),
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => null,
            'status' => 'LEAD',
            'source' => 'WEBSITE_CATALOG',
        ]);

        // Jalankan penugasan round-robin via API
        $response = $this->actingAs($this->adminUser)->postJson("/api/crm/leads/{$newLead->id}/round-robin");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'statusCode' => 200,
            ]);

        // Verifikasi bahwa lead ditugaskan ke Rep A (beban aktif 0 lebih kecil dari Rep B beban aktif 1)
        $this->assertEquals($repA->id, $newLead->fresh()->assigned_sales_id);
    }

    /**
     * Skenario 3: Penyamaran nomor telepon konsumen & jejak audit UU PDP No. 27/2022.
     * Memastikan nomor telepon tersensor '****' secara default pada getLeads dengan flag is_masked: true,
     * dan saat di-reveal, mengembalikan nomor lengkap serta mencatat audit trail di tabel audit_logs.
     */
    public function test_phone_number_masking_and_pdp_reveal_audit_trail(): void
    {
        $rawPhone = '081234567890';
        $pdpCustomer = Customer::create([
            'full_name' => 'PDP Protected Customer',
            'phone' => $rawPhone,
            'email' => 'pdp_customer_' . mt_rand(1000, 9999) . '@example.com',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-PDP' . mt_rand(100, 999),
            'customer_id' => $pdpCustomer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'CONTACTED',
            'source' => 'WEBSITE_CATALOG',
        ]);

        // 1. GET /api/crm/leads -> nomor telepon tersensor dan flag is_masked = true
        $listResponse = $this->actingAs($this->salesUser)->getJson("/api/crm/leads?search={$lead->lead_code}");
        $listResponse->assertStatus(200);

        $items = $listResponse->json('data.items');
        $foundItem = collect($items)->firstWhere('id', $lead->id);

        $this->assertNotNull($foundItem, 'Lead harus ditemukan pada respon getLeads');
        $this->assertTrue($foundItem['is_masked'] ?? false);
        $this->assertTrue($foundItem['customer']['is_masked'] ?? false);
        $this->assertEquals('0812****7890', $foundItem['customer']['phone']);
        $this->assertNotEquals($rawPhone, $foundItem['customer']['phone']);

        // 2. POST /api/crm/leads/{id}/reveal-contact -> status 200, mengembalikan nomor utuh
        $revealResponse = $this->actingAs($this->salesUser)->postJson("/api/crm/leads/{$lead->id}/reveal-contact");
        $revealResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'phone' => $rawPhone,
                ],
            ]);

        // 3. Pastikan tercatat di tabel audit_logs dengan action = 'VIEW_CUSTOMER_PHONE' dan module = 'CRM_PDP'
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'VIEW_CUSTOMER_PHONE',
            'module' => 'CRM_PDP',
            'record_id' => $lead->id,
            'user_id' => $this->salesUser->id,
        ]);
    }

    /**
     * Skenario 4: Transisi status pipeline & validasi wajib alasan penolakan (Mandatory Lost Reason).
     * Transisi ke status 'LOST' tanpa lostReason wajib ditolak (422), dan berhasil bila lostReason valid disertakan.
     */
    public function test_lead_status_transition_and_mandatory_lost_reason(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-LOST' . mt_rand(100, 999),
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'NEGOTIATION',
            'source' => 'WALK_IN',
        ]);

        // 1. Kirim status LOST tanpa menyertakan lostReason -> Wajib 422 Unprocessable Entity
        $rejectResponse = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
        ]);

        $rejectResponse->assertStatus(422)
            ->assertJsonValidationErrors(['lostReason']);

        // 2. Kirim status LOST dengan lostReason valid -> Status 200, lost_reason tersimpan dan lost_at terisi
        $successResponse = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
            'lostReason' => 'PRICE_TOO_HIGH',
            'lostReasonDetails' => 'Konsumen menganggap selisih harga dengan dealer lain terlalu jauh',
        ]);

        $successResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'status' => 'LOST',
                    'lost_reason' => 'PRICE_TOO_HIGH',
                ],
            ]);

        $freshLead = $lead->fresh();
        $this->assertEquals('LOST', $freshLead->status);
        $this->assertEquals('PRICE_TOO_HIGH', $freshLead->lost_reason);
        $this->assertNotNull($freshLead->lost_at);
    }

    /**
     * Skenario 5: Pembuatan pesan inquiry publik & penanganan triase sales (Inbound Inquiry Triage).
     * Endpoint publik tanpa auth dapat membuat inquiry (is_answered = false),
     * lalu staf sales login menjawab inquiry tersebut (is_answered = true, answered_by_id terekam).
     */
    public function test_inbound_inquiry_public_creation_and_sales_triage(): void
    {
        $phone = '0813' . mt_rand(10000000, 99999999);
        $inquiryPayload = [
            'fullName' => 'Inquiry Prospect Dian',
            'phone' => $phone,
            'email' => 'inquiry_dian@example.com',
            'subject' => 'Tanya ketersediaan unit SUV Hitam',
            'inquiryNotes' => 'Halo min, apakah unit Fortuner Hitam tahun 2023 masih ready?',
        ];

        // 1. Panggilan publik unauthenticated ke /api/crm/inquiries
        $publicResponse = $this->postJson('/api/crm/inquiries', $inquiryPayload);
        $publicResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'statusCode' => 201,
                'data' => [
                    'is_answered' => false,
                ],
            ]);

        $inquiryId = $publicResponse->json('data.id');

        $this->assertDatabaseHas('inquiries', [
            'id' => $inquiryId,
            'is_answered' => false,
        ]);

        // 2. Staf sales terotentikasi menjawab inquiry
        $answerResponse = $this->actingAs($this->salesUser)->patchJson("/api/crm/inquiries/{$inquiryId}/answer", [
            'responseNotes' => 'Sudah kami hubungi via WhatsApp dan jadwalkan kunjungan showroom besok.',
        ]);

        $answerResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'id' => $inquiryId,
                    'is_answered' => true,
                    'answered_by_id' => $this->salesUser->id,
                ],
            ]);

        $inquiry = Inquiry::findOrFail($inquiryId);
        $this->assertTrue($inquiry->is_answered);
        $this->assertEquals($this->salesUser->id, $inquiry->answered_by_id);
        $this->assertNotNull($inquiry->answered_at);
    }

    /**
     * Skenario 6: Pencocokan otomatis mobil idaman konsumen (Wishlist Auto-Matching) & Trigger Pengadaan.
     * Mengevaluasi rentang tahun, transmisi, warna, budget, dan status AVAILABLE.
     * Serta memverifikasi bahwa VehicleProcurementService::approveProcurement memicu matchWishlistVehicles().
     */
    public function test_customer_wishlist_auto_matching_against_available_vehicles(): void
    {
        $crmService = app(CrmLeadService::class);
        $procurementService = app(VehicleProcurementService::class);

        // Ambil atau buat varian dengan transmisi AUTOMATIC
        $autoVariant = VehicleVariant::where('transmission', 'AUTOMATIC')->first();
        if (!$autoVariant) {
            $model = VehicleModel::firstOrFail();
            $autoVariant = VehicleVariant::create([
                'model_id' => $model->id,
                'name' => 'Auto Test Variant',
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'PETROL',
                'engine_capacity_cc' => 2000,
            ]);
        }

        // 1. Buat wishlist konsumen dengan kriteria:
        // desired_year_min = 2022, desired_year_max = 2024, desired_transmission = 'AUTOMATIC', desired_color = 'Hitam', max_budget = 600000000
        $wishlist = CustomerWishlist::create([
            'customer_id' => $this->customer->id,
            'desired_brand_id' => null,
            'desired_model_id' => null,
            'desired_year_min' => 2022,
            'desired_year_max' => 2024,
            'desired_transmission' => 'AUTOMATIC',
            'desired_color' => 'Hitam',
            'max_budget' => 600000000,
            'is_matched' => false,
            'notes' => 'Pencarian unit SUV/Sedan Hitam transmisi otomatis',
        ]);

        // Buat unit mobil non-matching: warna cocok, tahun cocok, tapi status 'RESERVED' -> TIDAK BOLEH MATCH
        Vehicle::create([
            'variant_id' => $autoVariant->id,
            'vin' => 'VINNONMATCH' . mt_rand(100000, 999999),
            'engine_number' => 'ENG' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' NMT',
            'color' => 'Hitam Solid',
            'odometer' => 5000,
            'manufacture_year' => 2023,
            'price' => 550000000,
            'status' => 'RESERVED',
        ]);

        // Buat unit mobil non-matching: status AVAILABLE, transmisi cocok, tapi warna Putih -> TIDAK BOLEH MATCH
        Vehicle::create([
            'variant_id' => $autoVariant->id,
            'vin' => 'VINWHITE' . mt_rand(100000, 999999),
            'engine_number' => 'ENG' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' WHT',
            'color' => 'Putih Mutiara',
            'odometer' => 12000,
            'manufacture_year' => 2023,
            'price' => 550000000,
            'status' => 'AVAILABLE',
        ]);

        // Buat unit mobil MATCHING: AVAILABLE, 2023, AUTOMATIC, Hitam Metalik, harga 550jt <= 600jt
        $matchingVehicle = Vehicle::create([
            'variant_id' => $autoVariant->id,
            'vin' => 'VINMATCH' . mt_rand(100000, 999999),
            'engine_number' => 'ENG' . mt_rand(100000, 999999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' MTC',
            'color' => 'Hitam Metalik',
            'odometer' => 8000,
            'manufacture_year' => 2023,
            'price' => 550000000,
            'status' => 'AVAILABLE',
        ]);

        // Eksekusi engine pencocokan untuk wishlist ini
        $results = $crmService->matchWishlistVehicles($wishlist->id);

        $this->assertNotEmpty($results);
        $freshWishlist = $wishlist->fresh();
        $this->assertTrue($freshWishlist->is_matched);
        $this->assertEquals($matchingVehicle->id, $freshWishlist->matched_vehicle_id);

        // 2. Verifikasi trigger dari VehicleProcurementService::approveProcurement
        // Buat wishlist kedua yang belum matched
        $procurementWishlist = CustomerWishlist::create([
            'customer_id' => $this->customer->id,
            'desired_year_min' => 2024,
            'desired_year_max' => 2025,
            'desired_transmission' => 'AUTOMATIC',
            'desired_color' => 'Abu Baja',
            'max_budget' => 700000000,
            'is_matched' => false,
            'notes' => 'Menunggu unit pengadaan masuk',
        ]);

        // Buat tiket procurement yang berstatus PENDING_APPROVAL
        $procurement = VehicleInboundProcurement::create([
            'ticket_number' => 'INB-' . now()->format('Ymd') . '-' . mt_rand(1000, 9999),
            'procurement_type' => 'BRAND_NEW_FACTORY',
            'stage' => 'PENDING_APPROVAL',
            'vendor_name' => 'PT Distributor Tunggal Mobil',
            'scheduled_arrival_date' => now(),
            'variant_id' => $autoVariant->id,
            'vin' => 'VINPROC' . mt_rand(100000, 999999),
            'engine_number' => 'ENGPROC' . mt_rand(100000, 999999),
            'color' => 'Abu Baja Metalik',
            'manufacture_year' => 2024,
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' PRC',
            'condition_type' => 'BRAND_NEW',
            'expected_odometer' => 10,
            'actual_odometer' => 10,
            'purchase_cost' => 600000000,
            'target_selling_price' => 650000000,
            'bpkb_status' => 'IN_HAND',
            'stnk_status' => 'ACTIVE',
            'office_staff_id' => $this->adminUser->id,
        ]);

        // Setujui procurement via service (menggunakan managerUser)
        $procurementService->approveProcurement($procurement->id, [
            'selling_price' => 650000000,
            'approval_notes' => 'Disetujui untuk pajang showroom dan trigger auto-matching',
        ], $this->managerUser);

        // Pastikan procurementWishlist otomatis beralih menjadi is_matched = true
        $freshProcWishlist = $procurementWishlist->fresh();
        $this->assertTrue($freshProcWishlist->is_matched, 'approveProcurement harus memicu matchWishlistVehicles()');
        $this->assertNotNull($freshProcWishlist->matched_vehicle_id);
    }

    /**
     * Skenario 7: Penjadwalan tindak lanjut (Follow-Up) dan penyelesaian interaksi.
     * Menjadwalkan follow-up baru dengan is_completed = false,
     * lalu menyelesaikan follow-up dengan hasil outcome dan rekaman tanggal actual_date.
     */
    public function test_follow_up_scheduling_and_outcome_completion(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-FLW' . mt_rand(100, 999),
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'CONTACTED',
            'source' => 'WALK_IN',
        ]);

        $scheduledDate = now()->addDays(2)->format('Y-m-d H:i:s');

        // 1. POST /api/crm/leads/{id}/follow-ups
        $createResponse = $this->actingAs($this->salesUser)->postJson("/api/crm/leads/{$lead->id}/follow-ups", [
            'method' => 'PHONE_CALL',
            'scheduledDate' => $scheduledDate,
            'notes' => 'Hubungi kembali untuk follow-up penawaran DP kredit',
        ]);

        $createResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'statusCode' => 201,
                'data' => [
                    'method' => 'PHONE_CALL',
                ],
            ]);

        $followUpId = $createResponse->json('data.id');

        $this->assertDatabaseHas('follow_ups', [
            'id' => $followUpId,
            'lead_id' => $lead->id,
            'sales_staff_id' => $this->salesUser->id,
            'method' => 'PHONE_CALL',
            'is_completed' => false,
        ]);

        // 2. PATCH /api/crm/follow-ups/{id}/complete
        $completeResponse = $this->actingAs($this->salesUser)->patchJson("/api/crm/follow-ups/{$followUpId}/complete", [
            'outcomeNotes' => 'FOLLOWED_UP',
            'outcomeStatus' => 'FOLLOWED_UP',
            'actualDate' => now()->toDateString(),
            'notes' => 'Konsumen telah menerima simulasi kredit dan setuju jadwal test drive.',
        ]);

        $completeResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'id' => $followUpId,
                    'is_completed' => true,
                ],
            ]);

        $freshFollowUp = FollowUp::findOrFail($followUpId);
        $this->assertTrue($freshFollowUp->is_completed);
        $this->assertNotNull($freshFollowUp->actual_date);
    }

    /**
     * Skenario 8: Isolasi data tingkat objek staf sales (Sales Rep Data Isolation).
     * Staf sales hanya dapat melihat prospek miliknya sendiri, sedangkan Administrator melihat seluruh prospek.
     */
    public function test_sales_rep_object_level_data_isolation(): void
    {
        $rep1 = User::create([
            'email' => 'rep1_iso_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Sales Rep 1 Iso',
            'phone' => '+62813' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $rep2 = User::create([
            'email' => 'rep2_iso_' . mt_rand(1000, 9999) . '@automobil.com',
            'full_name' => 'Sales Rep 2 Iso',
            'phone' => '+62813' . mt_rand(10000000, 99999999),
            'role' => 'SALES',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $lead1 = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-ISO1' . mt_rand(100, 999),
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $rep1->id,
            'status' => 'CONTACTED',
            'source' => 'WALK_IN',
        ]);

        $lead2 = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-ISO2' . mt_rand(100, 999),
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $rep2->id,
            'status' => 'CONTACTED',
            'source' => 'WEBSITE_CATALOG',
        ]);

        // 1. Bertindak sebagai Rep 1: GET /api/crm/leads hanya boleh melihat Lead 1, Lead 2 tidak boleh muncul
        $rep1Response = $this->actingAs($rep1)->getJson('/api/crm/leads?limit=100');
        $rep1Response->assertStatus(200);

        $rep1Items = $rep1Response->json('data.items');
        $rep1Ids = collect($rep1Items)->pluck('id')->all();

        $this->assertContains($lead1->id, $rep1Ids, 'Rep 1 harus dapat melihat lead miliknya sendiri (Lead 1)');
        $this->assertNotContains($lead2->id, $rep1Ids, 'Rep 1 dilarang melihat lead milik staf sales lain (Lead 2)');

        // 2. Bertindak sebagai Admin: GET /api/crm/leads dapat melihat baik Lead 1 maupun Lead 2
        $adminResponse = $this->actingAs($this->adminUser)->getJson('/api/crm/leads?limit=100');
        $adminResponse->assertStatus(200);

        $adminItems = $adminResponse->json('data.items');
        $adminIds = collect($adminItems)->pluck('id')->all();

        $this->assertContains($lead1->id, $adminIds, 'Admin harus dapat melihat Lead 1');
        $this->assertContains($lead2->id, $adminIds, 'Admin harus dapat melihat Lead 2');
    }

    /**
     * Skenario 9: Pengujian Endpoint Analitik & Machine Learning Decision Support.
     * Memverifikasi GET /api/crm/analytics menghasilkan metrik periode, funnel, dan scoring ML.
     */
    public function test_crm_analytics_with_ml_propensity_intelligence_returns_valid_decision_metrics(): void
    {
        $response = $this->actingAs($this->adminUser)->getJson('/api/crm/analytics?period=month');
        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'statusCode',
                'data' => [
                    'period',
                    'metrics' => [
                        'totalLeads',
                        'activeLeads',
                        'soldCount',
                        'lostCount',
                        'conversionRate',
                        'pipelineValue',
                        'totalFollowUps',
                        'completedFollowUps',
                        'completionRate',
                    ],
                    'funnelData',
                    'channelData',
                    'activityTrends',
                    'mlIntelligence' => [
                        'modelArchitecture',
                        'totalActiveEvaluated',
                        'hotOpportunitiesCount',
                        'highRiskDropOffCount',
                        'topOpportunities',
                        'criticalRiskLeads',
                        'executiveDecisions',
                    ],
                ],
            ]);

        $this->assertEquals('month', $response->json('data.period'));
        $this->assertIsArray($response->json('data.funnelData'));
        $this->assertIsArray($response->json('data.channelData'));
        $this->assertIsArray($response->json('data.mlIntelligence.executiveDecisions'));
    }
}
