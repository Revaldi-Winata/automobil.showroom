<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class AnalyticsExportTest extends TestCase
{
    use DatabaseTransactions;

    private function makeUser(string $role): User
    {
        return User::factory()->create([
            'role' => $role,
        ]);
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $endpoints = [
            '/api/crm/analytics/export',
            '/api/payments/daily-analytics/export',
            '/api/workshop/analytics/export',
            '/api/spare-parts/analytics/export',
        ];

        foreach ($endpoints as $endpoint) {
            $this->getJson($endpoint)->assertStatus(401);
        }
    }

    public function test_crm_analytics_export_rbac_and_advanced_formats(): void
    {
        foreach (['ADMIN', 'SALES_MANAGER', 'MANAGEMENT'] as $allowedRole) {
            $user = $this->makeUser($allowedRole);
            $res = $this->actingAs($user)->get('/api/crm/analytics/export?format=csv&sections[]=overview&sections[]=funnel&date_from=2026-01-01&date_to=2026-12-31');
            $res->assertStatus(200);
            $this->assertStringContainsString('text/csv', (string) $res->headers->get('Content-Type'));
            $content = $res->streamedContent();
            $this->assertStringStartsWith("\xEF\xBB\xBF", $content);
            $this->assertStringContainsString('CRM Overview KPIs', $content);
            $this->assertStringContainsString('Pipeline Funnel Breakdown', $content);
            $this->assertStringContainsString('2026-01-01', $content);
            $this->assertStringNotContainsString('Sales Team Performance', $content);
        }

        foreach (['FINANCE_STAFF', 'WORKSHOP_STAFF', 'SPARE_PART_STAFF', 'SALES', 'CUSTOMER'] as $deniedRole) {
            $user = $this->makeUser($deniedRole);
            $this->actingAs($user)->getJson('/api/crm/analytics/export')->assertStatus(403);
        }

        $admin = $this->makeUser('ADMIN');
        $xlsxRes = $this->actingAs($admin)->get('/api/crm/analytics/export?format=xlsx&period=month&sections[]=overview');
        $xlsxRes->assertStatus(200);
        $this->assertStringContainsString(
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            (string) $xlsxRes->headers->get('Content-Type')
        );
    }

    public function test_finance_analytics_export_rbac_and_advanced_formats(): void
    {
        foreach (['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'] as $allowedRole) {
            $user = $this->makeUser($allowedRole);
            $res = $this->actingAs($user)->get('/api/payments/daily-analytics/export?format=csv&sections[]=summary');
            $res->assertStatus(200);
            $content = $res->streamedContent();
            $this->assertStringContainsString('Finance & Cashier Summary', $content);
            $this->assertStringNotContainsString('Recent Transactions', $content);
        }

        foreach (['SALES_MANAGER', 'WORKSHOP_STAFF', 'SPARE_PART_STAFF', 'CUSTOMER'] as $deniedRole) {
            $user = $this->makeUser($deniedRole);
            $this->actingAs($user)->getJson('/api/payments/daily-analytics/export')->assertStatus(403);
        }

        $finance = $this->makeUser('FINANCE_STAFF');
        $this->actingAs($finance)
            ->get('/api/payments/daily-analytics/export?format=xlsx&sections[]=methods')
            ->assertStatus(200)
            ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }

    public function test_workshop_analytics_export_rbac_and_advanced_formats(): void
    {
        foreach (['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'] as $allowedRole) {
            $user = $this->makeUser($allowedRole);
            $res = $this->actingAs($user)->get('/api/workshop/analytics/export?format=csv&sections[]=status_breakdown&sections[]=monthly_revenue');
            $res->assertStatus(200);
            $content = $res->streamedContent();
            $this->assertStringContainsString('Work Order Status Breakdown', $content);
            $this->assertStringContainsString('Monthly Workshop Revenue', $content);
            $this->assertStringNotContainsString('Mechanics Performance', $content);
        }

        foreach (['FINANCE_STAFF', 'SALES_MANAGER', 'SPARE_PART_STAFF', 'CUSTOMER'] as $deniedRole) {
            $user = $this->makeUser($deniedRole);
            $this->actingAs($user)->getJson('/api/workshop/analytics/export')->assertStatus(403);
        }

        $workshop = $this->makeUser('WORKSHOP_STAFF');
        $this->actingAs($workshop)
            ->get('/api/workshop/analytics/export?format=xlsx&sections[]=service_types')
            ->assertStatus(200)
            ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }

    public function test_spare_parts_analytics_export_rbac_and_advanced_formats(): void
    {
        foreach (['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT'] as $allowedRole) {
            $user = $this->makeUser($allowedRole);
            $res = $this->actingAs($user)->get('/api/spare-parts/analytics/export?format=csv&sections[]=metrics&sections[]=critical_stock');
            $res->assertStatus(200);
            $content = $res->streamedContent();
            $this->assertStringContainsString('Spare Parts Inventory KPIs', $content);
            $this->assertStringContainsString('Critical / Low Stock Parts', $content);
            $this->assertStringNotContainsString('Fast-Moving Parts', $content);
        }

        foreach (['FINANCE_STAFF', 'WORKSHOP_STAFF', 'SALES_MANAGER', 'CUSTOMER'] as $deniedRole) {
            $user = $this->makeUser($deniedRole);
            $this->actingAs($user)->getJson('/api/spare-parts/analytics/export')->assertStatus(403);
        }

        $sparePart = $this->makeUser('SPARE_PART_STAFF');
        $this->actingAs($sparePart)
            ->get('/api/spare-parts/analytics/export?format=xlsx&sections[]=category_valuations')
            ->assertStatus(200)
            ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }

    public function test_invalid_export_format_or_date_range_returns_validation_error(): void
    {
        $admin = $this->makeUser('ADMIN');
        $this->actingAs($admin)
            ->getJson('/api/crm/analytics/export?format=json')
            ->assertStatus(422);

        $this->actingAs($admin)
            ->getJson('/api/crm/analytics/export?format=csv&date_from=2026-12-10&date_to=2026-12-01')
            ->assertStatus(422);

        $this->actingAs($admin)
            ->getJson('/api/crm/analytics/export?format=csv&date_from=2026-12-01&date_to=2026-12-01')
            ->assertStatus(422);
    }
}
