<?php

namespace Tests\Feature\Api;

use App\Models\Customer;
use App\Models\FollowUp;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardOverviewTest extends TestCase
{
    use DatabaseTransactions;

    public function test_unauthenticated_user_cannot_access_dashboard(): void
    {
        $response = $this->getJson('/api/reports/dashboard');
        $response->assertStatus(401);
    }

    public function test_customer_cannot_access_staff_dashboard(): void
    {
        $customer = User::factory()->create(['role' => 'CUSTOMER', 'is_active' => true]);
        Sanctum::actingAs($customer);

        $response = $this->getJson('/api/reports/dashboard');
        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Akses ringkasan staf tidak diizinkan.',
            ]);
    }

    public function test_legacy_report_endpoints_return_404(): void
    {
        $admin = User::factory()->create(['role' => 'ADMIN', 'is_active' => true]);
        Sanctum::actingAs($admin);

        $this->getJson('/api/reports/kpi')->assertStatus(404);
        $this->getJson('/api/reports/sales')->assertStatus(404);
        $this->get('/api/reports/export/sales')->assertStatus(404);
    }

    public function test_all_eight_staff_roles_receive_scoped_kpis_within_query_budget(): void
    {
        $expectedKpiKeys = [
            'MANAGEMENT' => ['verified_revenue', 'available_vehicles', 'pending_approvals', 'active_work_orders'],
            'ADMIN' => ['active_users', 'available_vehicles', 'pending_approvals', 'active_web_chats'],
            'SALES_MANAGER' => ['active_leads', 'pending_quotations', 'scheduled_test_drives', 'monthly_spk'],
            'SALES' => ['my_leads', 'today_followups', 'today_test_drives', 'my_monthly_spk'],
            'INVENTORY_STAFF' => ['available_vehicles', 'reserved_vehicles', 'ongoing_procurements', 'pending_inspections'],
            'FINANCE_STAFF' => ['pending_payments', 'today_verified_cash', 'active_leasing', 'unpaid_spk'],
            'WORKSHOP_STAFF' => ['active_work_orders', 'pending_reservations', 'pending_estimations', 'completed_today'],
            'SPARE_PART_STAFF' => ['active_sku', 'low_stock_alerts', 'today_inbound_movements', 'today_otc_sales'],
        ];

        foreach ($expectedKpiKeys as $role => $keys) {
            $user = User::factory()->create(['role' => $role, 'is_active' => true]);
            Sanctum::actingAs($user);

            DB::flushQueryLog();
            DB::enableQueryLog();
            $response = $this->getJson('/api/reports/dashboard');
            $queryCount = count(DB::getQueryLog());
            DB::disableQueryLog();

            $response->assertStatus(200)
                ->assertJsonPath('success', true)
                ->assertJsonPath('statusCode', 200)
                ->assertJsonPath('data.role', $role)
                ->assertJsonCount(4, 'data.kpis')
                ->assertJsonStructure([
                    'data' => [
                        'role',
                        'generatedAt',
                        'kpis' => [
                            '*' => ['key', 'label', 'value', 'format', 'subtext'],
                        ],
                        'lists' => ['primary', 'secondary'],
                    ],
                ]);

            $returnedKeys = collect($response->json('data.kpis'))->pluck('key')->all();
            $this->assertSame($keys, $returnedKeys, "KPI keys mismatch for role {$role}");
            $this->assertLessThanOrEqual(20, $queryCount, "Query budget exceeded for role {$role}: {$queryCount}");
        }
    }

    public function test_sales_role_only_sees_own_assigned_leads_and_followups(): void
    {
        $salesA = User::factory()->create(['role' => 'SALES', 'is_active' => true]);
        $salesB = User::factory()->create(['role' => 'SALES', 'is_active' => true]);

        $customerA = Customer::create([
            'full_name' => 'Prospek Milik Sales A',
            'phone' => '081111111111',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);
        $customerB = Customer::create([
            'full_name' => 'Prospek Milik Sales B',
            'phone' => '082222222222',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $leadA = Lead::create([
            'lead_code' => 'LD-TEST-A',
            'customer_id' => $customerA->id,
            'assigned_sales_id' => $salesA->id,
            'source' => 'WALK_IN',
            'status' => 'LEAD',
        ]);
        $leadB = Lead::create([
            'lead_code' => 'LD-TEST-B',
            'customer_id' => $customerB->id,
            'assigned_sales_id' => $salesB->id,
            'source' => 'WALK_IN',
            'status' => 'LEAD',
        ]);

        FollowUp::create([
            'lead_id' => $leadA->id,
            'sales_staff_id' => $salesA->id,
            'method' => 'WHATSAPP_CHAT',
            'scheduled_date' => now()->setTime(14, 0),
            'notes' => 'Follow-up test A',
            'is_completed' => false,
        ]);
        FollowUp::create([
            'lead_id' => $leadB->id,
            'sales_staff_id' => $salesB->id,
            'method' => 'PHONE_CALL',
            'scheduled_date' => now()->setTime(15, 0),
            'notes' => 'Follow-up test B',
            'is_completed' => false,
        ]);

        Sanctum::actingAs($salesA);
        $response = $this->getJson('/api/reports/dashboard');
        $response->assertStatus(200);

        $kpis = collect($response->json('data.kpis'))->keyBy('key');
        $this->assertSame(1, $kpis['my_leads']['value']);
        $this->assertSame(1, $kpis['today_followups']['value']);

        $primaryTitles = collect($response->json('data.lists.primary'))->pluck('title')->all();
        $secondaryTitles = collect($response->json('data.lists.secondary'))->pluck('title')->all();
        $this->assertContains('Prospek Milik Sales A', $primaryTitles);
        $this->assertNotContains('Prospek Milik Sales B', $primaryTitles);
        $this->assertContains('Prospek Milik Sales A', $secondaryTitles);
        $this->assertNotContains('Prospek Milik Sales B', $secondaryTitles);
    }
}
