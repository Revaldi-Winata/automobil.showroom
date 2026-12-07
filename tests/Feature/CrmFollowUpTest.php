<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Customer;
use App\Models\FollowUp;
use App\Models\Lead;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class CrmFollowUpTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $managementUser;
    protected User $salesUser;
    protected User $otherSalesUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::create([
            'email' => 'admin.fu@automobil.com',
            'full_name' => 'Admin FollowUp',
            'phone' => '+62811000011',
            'role' => 'ADMIN',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $this->managementUser = User::create([
            'email' => 'mgmt.fu@automobil.com',
            'full_name' => 'Management ReadOnly',
            'phone' => '+62811000012',
            'role' => 'MANAGEMENT',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $this->salesUser = User::create([
            'email' => 'sales.fu@automobil.com',
            'full_name' => 'Rian Sales',
            'phone' => '+62811000013',
            'role' => 'SALES',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $this->otherSalesUser = User::create([
            'email' => 'sales2.fu@automobil.com',
            'full_name' => 'Budi Sales Lain',
            'phone' => '+62811000014',
            'role' => 'SALES',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $this->customerUser = User::create([
            'email' => 'cust.fu@automobil.com',
            'full_name' => 'Customer Biasa',
            'phone' => '+62811000015',
            'role' => 'CUSTOMER',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $this->customer = Customer::create([
            'full_name' => 'Andi Wijaya',
            'phone' => '081234567890',
            'email' => 'andi@example.com',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $brand = Brand::firstOrCreate(['name' => 'Toyota'], ['country' => 'Japan']);
        $model = VehicleModel::firstOrCreate(['brand_id' => $brand->id, 'name' => 'Innova Zenix'], ['category' => 'MPV']);
        $variant = VehicleVariant::firstOrCreate(
            ['model_id' => $model->id, 'name' => 'Q HV Modellista'],
            [
                'year' => 2024,
                'engine_capacity' => 1987,
                'transmission' => 'CVT',
                'fuel_type' => 'HYBRID',
                'seat_capacity' => 7,
                'base_price' => 630000000,
            ]
        );
        $this->vehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'MHF11AZX8P9999001',
            'engine_number' => 'M20AFX9999001',
            'plate_number' => 'B 9901 ZNX',
            'color' => 'White',
            'odometer' => 10,
            'manufacture_year' => 2024,
            'price' => 630000000,
            'status' => 'AVAILABLE',
        ]);
    }

    public function test_role_access_control_on_follow_up_endpoints(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-20261202-0001',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'CONTACTED',
            'source' => 'WALK_IN',
        ]);

        $followUp = FollowUp::create([
            'lead_id' => $lead->id,
            'sales_staff_id' => $this->salesUser->id,
            'method' => 'WHATSAPP_CHAT',
            'scheduled_date' => now()->addDay(),
            'notes' => 'Follow up awal',
            'is_completed' => false,
        ]);

        // CUSTOMER forbidden on GET
        $this->actingAs($this->customerUser)
            ->getJson('/api/crm/activities')
            ->assertStatus(403);

        // MANAGEMENT allowed on GET, forbidden on POST & PATCH
        $this->actingAs($this->managementUser)
            ->getJson('/api/crm/activities')
            ->assertStatus(200);

        $this->actingAs($this->managementUser)
            ->postJson("/api/crm/leads/{$lead->id}/follow-ups", [
                'method' => 'PHONE_CALL',
                'scheduledDate' => now()->addDay()->toIso8601String(),
                'notes' => 'Coba buat jadwal oleh direksi',
            ])
            ->assertStatus(403);

        $this->actingAs($this->managementUser)
            ->patchJson("/api/crm/follow-ups/{$followUp->id}", [
                'notes' => 'Coba ubah jadwal oleh direksi',
            ])
            ->assertStatus(403);

        $this->actingAs($this->managementUser)
            ->patchJson("/api/crm/follow-ups/{$followUp->id}/complete", [
                'outcomeNotes' => 'Coba selesaikan oleh direksi',
            ])
            ->assertStatus(403);
    }

    public function test_sales_scoping_only_returns_own_or_assigned_lead_follow_ups(): void
    {
        $ownLead = Lead::create([
            'lead_code' => 'LD-20261202-0002',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'LEAD',
            'source' => 'WALK_IN',
        ]);

        $otherLead = Lead::create([
            'lead_code' => 'LD-20261202-0003',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->otherSalesUser->id,
            'status' => 'LEAD',
            'source' => 'WEBSITE_CATALOG',
        ]);

        $ownFollowUp = FollowUp::create([
            'lead_id' => $ownLead->id,
            'sales_staff_id' => $this->salesUser->id,
            'method' => 'WHATSAPP_CHAT',
            'scheduled_date' => now()->addDay(),
            'notes' => 'Agenda milik Rian',
            'is_completed' => false,
        ]);

        $otherFollowUp = FollowUp::create([
            'lead_id' => $otherLead->id,
            'sales_staff_id' => $this->otherSalesUser->id,
            'method' => 'PHONE_CALL',
            'scheduled_date' => now()->addDay(),
            'notes' => 'Agenda milik Budi',
            'is_completed' => false,
        ]);

        $res = $this->actingAs($this->salesUser)->getJson('/api/crm/activities');
        $res->assertStatus(200);
        $ids = collect($res->json('data'))->pluck('id')->all();
        $this->assertContains($ownFollowUp->id, $ids);
        $this->assertNotContains($otherFollowUp->id, $ids);

        // Other sales cannot mutate Rian's follow-up
        $this->actingAs($this->otherSalesUser)
            ->patchJson("/api/crm/follow-ups/{$ownFollowUp->id}/complete", [
                'outcomeNotes' => 'Diselesaikan paksa oleh sales lain',
            ])
            ->assertStatus(403);
    }

    public function test_create_follow_up_with_method_and_retroactive_long_outcome(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-20261202-0004',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'INTERESTED',
            'source' => 'WHATSAPP_INQUIRY',
        ]);

        $longOutcome = str_repeat('Konsumen sangat tertarik dengan simulasi kredit DP 20% dan meminta jadwal test drive minggu ini. ', 3);

        $response = $this->actingAs($this->salesUser)->postJson("/api/crm/leads/{$lead->id}/follow-ups", [
            'method' => 'EMAIL_OFFER',
            'scheduledDate' => now()->subHour()->toIso8601String(),
            'notes' => 'Kirim penawaran resmi via email perusahaan',
            'isCompleted' => true,
            'actualDate' => now()->toIso8601String(),
            'outcomeStatus' => $longOutcome,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.method', 'EMAIL_OFFER')
            ->assertJsonPath('data.isCompleted', true);

        $followUpId = $response->json('data.id');
        $this->assertDatabaseHas('follow_ups', [
            'id' => $followUpId,
            'method' => 'EMAIL_OFFER',
            'is_completed' => true,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'CREATE_FOLLOW_UP',
            'module' => 'CRM',
            'record_id' => $followUpId,
        ]);
    }

    public function test_complete_follow_up_and_idempotency_guard(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-20261202-0005',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'CONTACTED',
            'source' => 'WALK_IN',
        ]);

        $followUp = FollowUp::create([
            'lead_id' => $lead->id,
            'sales_staff_id' => $this->salesUser->id,
            'method' => 'SHOWROOM_VISIT',
            'scheduled_date' => now()->addHours(3),
            'notes' => 'Temu showroom inspeksi unit',
            'is_completed' => false,
        ]);

        $first = $this->actingAs($this->salesUser)->patchJson("/api/crm/follow-ups/{$followUp->id}/complete", [
            'outcomeNotes' => 'Konsumen datang tepat waktu dan puas dengan kondisi unit.',
        ]);

        $first->assertStatus(200)
            ->assertJsonPath('data.isCompleted', true);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'COMPLETE_FOLLOW_UP',
            'module' => 'CRM',
            'record_id' => $followUp->id,
        ]);

        // Second complete call must fail with 422
        $second = $this->actingAs($this->salesUser)->patchJson("/api/crm/follow-ups/{$followUp->id}/complete", [
            'outcomeNotes' => 'Percobaan selesaikan ulang',
        ]);
        $second->assertStatus(422);
    }

    public function test_vehicle_eager_loading_summary_and_pagination(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-20261202-0006',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'interested_vehicle_id' => $this->vehicle->id,
            'status' => 'NEGOTIATION',
            'source' => 'WALK_IN',
        ]);

        FollowUp::create([
            'lead_id' => $lead->id,
            'sales_staff_id' => $this->salesUser->id,
            'method' => 'TEST_DRIVE_SESSION',
            'scheduled_date' => now()->subHours(2),
            'notes' => 'Test drive overdue',
            'is_completed' => false,
        ]);

        $res = $this->actingAs($this->adminUser)->getJson('/api/crm/activities?page=1&limit=10&search=' . urlencode('Test drive overdue'));
        $res->assertStatus(200)
            ->assertJsonPath('data.0.lead.interestedVehicle.variant.model.brand.name', 'Toyota')
            ->assertJsonStructure([
                'data',
                'meta' => [
                    'currentPage',
                    'lastPage',
                    'perPage',
                    'total',
                    'summary' => ['totalCount', 'todayCount', 'overdueCount', 'completedCount'],
                ],
            ]);

        // limit > 50 should return 422
        $this->actingAs($this->adminUser)
            ->getJson('/api/crm/activities?limit=51')
            ->assertStatus(422);
    }

    public function test_reschedule_follow_up_and_reject_completed(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-20261202-0007',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'CONTACTED',
            'source' => 'PHONE_INQUIRY',
        ]);

        $followUp = FollowUp::create([
            'lead_id' => $lead->id,
            'sales_staff_id' => $this->salesUser->id,
            'method' => 'PHONE_CALL',
            'scheduled_date' => now()->addDay(),
            'notes' => 'Jadwal awal telepon',
            'is_completed' => false,
        ]);

        $newDate = now()->addDays(3)->toIso8601String();
        $res = $this->actingAs($this->salesUser)->patchJson("/api/crm/follow-ups/{$followUp->id}", [
            'method' => 'WHATSAPP_CHAT',
            'scheduledDate' => $newDate,
            'notes' => 'Reschedule menjadi chat WhatsApp atas permintaan konsumen',
        ]);

        $res->assertStatus(200)
            ->assertJsonPath('data.method', 'WHATSAPP_CHAT')
            ->assertJsonPath('data.notes', 'Reschedule menjadi chat WhatsApp atas permintaan konsumen');

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'UPDATE_FOLLOW_UP',
            'module' => 'CRM',
            'record_id' => $followUp->id,
        ]);

        // Mark completed, then reschedule must return 422
        $followUp->update(['is_completed' => true, 'actual_date' => now(), 'outcome_status' => 'Selesai']);
        $this->actingAs($this->salesUser)
            ->patchJson("/api/crm/follow-ups/{$followUp->id}", ['notes' => 'Ubah setelah selesai'])
            ->assertStatus(422);
    }

    public function test_filter_by_status_method_and_search(): void
    {
        $lead = Lead::create([
            'lead_code' => 'LD-20261202-0008',
            'customer_id' => $this->customer->id,
            'assigned_sales_id' => $this->salesUser->id,
            'status' => 'LEAD',
            'source' => 'WALK_IN',
        ]);

        FollowUp::create([
            'lead_id' => $lead->id,
            'sales_staff_id' => $this->salesUser->id,
            'method' => 'EMAIL_OFFER',
            'scheduled_date' => now()->addDay(),
            'notes' => 'Penawaran khusus akhir tahun',
            'is_completed' => false,
        ]);

        FollowUp::create([
            'lead_id' => $lead->id,
            'sales_staff_id' => $this->salesUser->id,
            'method' => 'PHONE_CALL',
            'scheduled_date' => now()->subDay(),
            'actual_date' => now(),
            'notes' => 'Sudah ditelepon kemarin',
            'outcome_status' => 'Berhasil dihubungi',
            'is_completed' => true,
        ]);

        $res = $this->actingAs($this->adminUser)
            ->getJson('/api/crm/activities?status=PENDING&method=EMAIL_OFFER&search=Andi');

        $res->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.method', 'EMAIL_OFFER');
    }
}
