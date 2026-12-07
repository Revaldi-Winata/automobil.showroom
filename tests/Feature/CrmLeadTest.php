<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

/**
 * Feature Test Suite: Prospek & Tamu Showroom (PRD feature-prospek_tamu_showroom.md)
 * Menguji seluruh Acceptance Criteria: AC-01, AC-02, AC-08, AC-09, AC-10.
 */
class CrmLeadTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $otherSalesUser;
    protected Customer $existingCustomer;
    protected Vehicle $availableVehicle;
    protected Vehicle $soldVehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();

        $this->otherSalesUser = User::firstOrCreate(
            ['email' => 'other_sales_test@automobil.com'],
            [
                'full_name' => 'Other Sales Test',
                'password' => bcrypt('password123'),
                'role' => 'SALES',
                'is_active' => true,
            ]
        );

        $this->existingCustomer = Customer::firstOrCreate(
            ['phone' => '081234567890'],
            [
                'full_name' => 'Hendra Pratama',
                'email' => 'hendra@example.com',
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        $this->availableVehicle = Vehicle::where('status', 'AVAILABLE')->firstOrFail();

        $this->soldVehicle = Vehicle::where('status', 'SOLD')->first() ?? Vehicle::create([
            'variant_id' => $this->availableVehicle->variant_id,
            'vin' => 'VIN-TEST-SOLD-' . mt_rand(1000, 9999),
            'engine_number' => 'ENG-TEST-SOLD-' . mt_rand(1000, 9999),
            'plate_number' => 'B ' . mt_rand(1000, 9999) . ' SLD',
            'manufacture_year' => 2021,
            'color' => 'Hitam',
            'mileage' => 25000,
            'price' => 350000000,
            'status' => 'SOLD',
        ]);
    }

    /**
     * [AC-01: Quick Walk-in Guest Capture]
     * Tamu walk-in didaftarkan dengan status CONTACTED, source WALK_IN, dan customer baru.
     */
    public function test_quick_walk_in_guest_capture(): void
    {
        $payload = [
            'fullName' => 'Tamu Baru Showroom',
            'phone' => '089876543210',
            'email' => 'tamubaru@example.com',
            'interestedVehicleId' => $this->availableVehicle->id,
            'priorityScore' => 3,
            'budgetRange' => 450000000,
            'notes' => 'Tamu walk-in sore hari, berminat kredit DP 20%',
        ];

        $response = $this->actingAs($this->salesUser)->postJson('/api/crm/leads/walk-in', $payload);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'statusCode' => 201,
                'message' => 'Tamu showroom berhasil didaftarkan.',
            ]);

        $this->assertDatabaseHas('customers', [
            'phone' => '089876543210',
            'full_name' => 'Tamu Baru Showroom',
        ]);

        $this->assertDatabaseHas('leads', [
            'source' => 'WALK_IN',
            'status' => 'CONTACTED',
            'priority_score' => 3,
            'assigned_sales_id' => $this->salesUser->id,
            'interested_vehicle_id' => $this->availableVehicle->id,
        ]);
    }

    /**
     * [AC-02: Existing Customer Auto-Detection & Reuse]
     * Jika nomor telepon sudah ada, tidak menduplikasi record customers.
     */
    public function test_existing_customer_reuse_on_walk_in(): void
    {
        $payload = [
            'fullName' => 'Hendra Pratama Updated',
            'phone' => '081234567890', // Nomor sudah ada di setUp()
            'interestedVehicleId' => $this->availableVehicle->id,
            'priorityScore' => 2,
        ];

        $customerCountBefore = Customer::where('phone', '081234567890')->count();
        $this->assertEquals(1, $customerCountBefore);

        $response = $this->actingAs($this->salesUser)->postJson('/api/crm/leads/walk-in', $payload);

        $response->assertStatus(201);

        $customerCountAfter = Customer::where('phone', '081234567890')->count();
        $this->assertEquals(1, $customerCountAfter, 'Record customer tidak boleh terduplikasi.');

        $leadData = $response->json('data');
        $this->assertEquals($this->existingCustomer->id, $leadData['customer_id'] ?? $leadData['customerId']);
    }

    /**
     * Validasi: Memilih unit mobil yang berstatus SOLD atau RESERVED mengembalikan 400 Bad Request.
     */
    public function test_walk_in_fails_if_vehicle_not_available(): void
    {
        $payload = [
            'fullName' => 'Budi Rezeki',
            'phone' => '081344445555',
            'interestedVehicleId' => $this->soldVehicle->id,
            'priorityScore' => 1,
        ];

        $response = $this->actingAs($this->salesUser)->postJson('/api/crm/leads/walk-in', $payload);

        $response->assertStatus(400)
            ->assertJson([
                'success' => false,
                'statusCode' => 400,
                'message' => 'Unit kendaraan ini baru saja terjual atau telah dipesan oleh prospek lain.',
            ]);
    }

    /**
     * [AC-08: Invalid Kanban Transition Rejection]
     * Transisi ilegal (misal: LEAD langsung ke SOLD atau BOOKING) ditolak dengan 422.
     */
    public function test_invalid_kanban_transition_rejected(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-0011',
            'customer_id' => $this->existingCustomer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'LEAD',
            'priority_score' => 1,
        ]);

        // Percobaan transisi ilegal langsung ke SOLD
        $response = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'SOLD',
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Perpindahan tahapan tidak diizinkan. Silakan ikuti tahapan pipeline yang berlaku.',
            ]);

        $this->assertEquals('LEAD', $lead->fresh()->status);
    }

    /**
     * Transisi yang Diizinkan:
     * LEAD -> CONTACTED -> NEGOTIATION -> BOOKING -> SOLD
     */
    public function test_valid_kanban_transitions(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-0012',
            'customer_id' => $this->existingCustomer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'LEAD',
            'priority_score' => 2,
        ]);

        // LEAD -> CONTACTED (valid)
        $r1 = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'CONTACTED',
        ]);
        $r1->assertStatus(200);
        $this->assertEquals('CONTACTED', $lead->fresh()->status);

        // CONTACTED -> NEGOTIATION (valid)
        $r2 = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'NEGOTIATION',
        ]);
        $r2->assertStatus(200);
        $this->assertEquals('NEGOTIATION', $lead->fresh()->status);

        // NEGOTIATION -> BOOKING (valid)
        $r3 = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'BOOKING',
        ]);
        $r3->assertStatus(200);
        $this->assertEquals('BOOKING', $lead->fresh()->status);

        // BOOKING -> SOLD (valid)
        $r4 = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'SOLD',
        ]);
        $r4->assertStatus(200);
        $this->assertEquals('SOLD', $lead->fresh()->status);
    }

    /**
     * [AC-10: Lost Reason Enforcement]
     * Status LOST wajib menyertakan lostReason yang valid.
     */
    public function test_lost_reason_enforcement(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-0013',
            'customer_id' => $this->existingCustomer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'CONTACTED',
            'priority_score' => 2,
        ]);

        // Gagal jika tanpa lostReason
        $responseWithoutReason = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
        ]);
        $responseWithoutReason->assertStatus(422);

        // Sukses jika menyertakan lostReason
        $responseWithReason = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'LOST',
            'lostReason' => 'PRICE_TOO_HIGH',
            'lostReasonDetails' => 'Konsumen merasa budget tidak mencukupi.',
        ]);
        $responseWithReason->assertStatus(200);

        $freshLead = $lead->fresh();
        $this->assertEquals('LOST', $freshLead->status);
        $this->assertEquals('PRICE_TOO_HIGH', $freshLead->lost_reason);
    }

    /**
     * Otorisasi Hak Akses: SALES tidak dapat memindahkan status prospek milik sales lain.
     */
    public function test_sales_cannot_modify_other_sales_lead(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-0014',
            'customer_id' => $this->existingCustomer->id,
            'assigned_sales_id' => $this->otherSalesUser->id,
            'source' => 'WALK_IN',
            'status' => 'CONTACTED',
            'priority_score' => 2,
        ]);

        $response = $this->actingAs($this->salesUser)->patchJson("/api/crm/leads/{$lead->id}/pipeline-status", [
            'status' => 'NEGOTIATION',
        ]);

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki wewenang untuk mengubah status prospek ini.',
            ]);
    }

    /**
     * [AC-09: Contact Unmasking & WhatsApp Bridge]
     * Buka sensor kontak menghasilkan unmaskedPhone, audit log UU PDP, dan otorisasi ketat.
     */
    public function test_contact_unmasking_with_pdp_audit_log(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-' . now()->format('Ymd') . '-0015',
            'customer_id' => $this->existingCustomer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'source' => 'WALK_IN',
            'status' => 'CONTACTED',
            'priority_score' => 2,
        ]);

        $response = $this->actingAs($this->salesUser)->postJson("/api/crm/leads/{$lead->id}/reveal-contact");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'leadId' => $lead->id,
                    'customerId' => $this->existingCustomer->id,
                    'unmaskedPhone' => '081234567890',
                ],
            ]);

        // Pastikan audit log UU PDP tercatat
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $this->salesUser->id,
            'action' => 'VIEW_CUSTOMER_PHONE',
            'module' => 'CRM_PDP',
            'record_id' => $lead->id,
        ]);

        // Sales lain ditolak membuka sensor kontak
        $unauthorizedResponse = $this->actingAs($this->otherSalesUser)->postJson("/api/crm/leads/{$lead->id}/reveal-contact");
        $unauthorizedResponse->assertStatus(403);
    }
}
