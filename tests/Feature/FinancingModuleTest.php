<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\FinancingApplication;
use App\Models\LeasingProvider;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class FinancingModuleTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $financeUser;
    protected User $salesUser;
    protected User $salesManagerUser;
    protected User $customerUser;
    protected Customer $customer;
    protected Vehicle $vehicle;
    protected LeasingProvider $provider;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->financeUser = User::where('email', 'finance@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->salesManagerUser = User::where('email', 'sales.manager@automobil.com')->firstOrFail();
        $this->customerUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->customer = Customer::where('user_id', $this->customerUser->id)->firstOrFail();
        $this->vehicle = Vehicle::where('status', 'AVAILABLE')->first() ?? Vehicle::firstOrFail();
        $this->provider = LeasingProvider::firstOrCreate(
            ['name' => 'BCA Finance'],
            ['code' => 'BCAF', 'default_interest_rate' => 4.5, 'is_active' => true]
        );
    }

    private function createOrder(string $orderNumber, string $status = 'CONFIRMED', float $price = 300000000): SalesOrder
    {
        return SalesOrder::create([
            'order_number' => $orderNumber,
            'customer_id' => $this->customer->id,
            'vehicle_id' => $this->vehicle->id,
            'sales_id' => $this->salesUser->id,
            'vehicle_price' => $price,
            'discount_applied' => 0,
            'trade_in_allowance' => 0,
            'booking_fee_credit' => 0,
            'additional_costs' => 0,
            'total_order_price' => $price,
            'total_paid_amount' => 0,
            'outstanding_balance' => $price,
            'status' => $status,
            'order_date' => now(),
        ]);
    }

    public function test_create_financing_application_validates_business_invariants(): void
    {
        $cancelledOrder = $this->createOrder('SO-FIN-CANCEL-01', 'CANCELLED', 300000000);
        $activeOrder = $this->createOrder('SO-FIN-ACTIVE-01', 'CONFIRMED', 300000000);

        // 1. Cancelled SPK rejected (422)
        $resCancelled = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/financing/applications', [
                'salesOrderId' => $cancelledOrder->id,
                'leasingProviderId' => $this->provider->id,
                'downPayment' => 60000000,
                'financedAmount' => 240000000,
                'tenorMonths' => 36,
                'annualInterestRate' => 4.5,
            ]);
        $resCancelled->assertStatus(422);

        // 2. DP + FinancedAmount != TotalOrderPrice rejected (422)
        $resMismatch = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/financing/applications', [
                'salesOrderId' => $activeOrder->id,
                'leasingProviderId' => $this->provider->id,
                'downPayment' => 50000000,
                'financedAmount' => 200000000,
                'tenorMonths' => 36,
                'annualInterestRate' => 4.5,
            ]);
        $resMismatch->assertStatus(422);

        // 3. Invalid tenor rejected (422)
        $resInvalidTenor = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/financing/applications', [
                'salesOrderId' => $activeOrder->id,
                'leasingProviderId' => $this->provider->id,
                'downPayment' => 60000000,
                'financedAmount' => 240000000,
                'tenorMonths' => 18,
                'annualInterestRate' => 4.5,
            ]);
        $resInvalidTenor->assertStatus(422);

        // 4. Valid creation succeeds (201) + server-side estimatedMonthlyCost + AuditLog
        $resValid = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/financing/applications', [
                'salesOrderId' => $activeOrder->id,
                'leasingProviderId' => $this->provider->id,
                'downPayment' => 60000000,
                'financedAmount' => 240000000,
                'tenorMonths' => 36,
                'annualInterestRate' => 4.5,
                'approvalNotes' => 'Dokumen lengkap.',
            ]);
        $resValid->assertStatus(201);
        $resValid->assertJsonPath('data.status', 'SUBMITTED');
        $resValid->assertJsonPath('data.leasingProviderId', $this->provider->id);
        $resValid->assertJsonPath('data.estimatedMonthlyCost', 7566666.67);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'CREATE_FINANCING_APPLICATION',
            'module' => 'FINANCING',
            'record_id' => $resValid->json('data.id'),
        ]);

        // 5. Duplicate SPK rejected (422)
        $resDuplicate = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/financing/applications', [
                'salesOrderId' => $activeOrder->id,
                'leasingProviderId' => $this->provider->id,
                'downPayment' => 60000000,
                'financedAmount' => 240000000,
                'tenorMonths' => 36,
                'annualInterestRate' => 4.5,
            ]);
        $resDuplicate->assertStatus(422);
    }

    public function test_state_transition_guards_and_zero_double_disbursement(): void
    {
        $order = $this->createOrder('SO-FIN-STATE-01', 'CONFIRMED', 300000000);

        $app = FinancingApplication::create([
            'sales_order_id' => $order->id,
            'leasing_provider_id' => $this->provider->id,
            'leasing_provider_name' => $this->provider->name,
            'down_payment' => 60000000,
            'financed_amount' => 240000000,
            'tenor_months' => 36,
            'annual_interest_rate' => 4.5,
            'estimated_monthly_cost' => 7566666.67,
            'status' => 'SUBMITTED',
        ]);

        // Illegal jump SUBMITTED -> DISBURSED (400)
        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$app->id}/status", [
                'status' => 'DISBURSED',
                'autoRecordDisbursement' => true,
            ])
            ->assertStatus(400);

        // SUBMITTED -> APPROVED (200)
        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$app->id}/status", [
                'status' => 'APPROVED',
                'approvalNotes' => 'PO-BCAF-1001',
            ])
            ->assertStatus(200);

        // APPROVED -> DISBURSED with autoRecordDisbursement (200)
        $disbRes = $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$app->id}/status", [
                'status' => 'DISBURSED',
                'approvalNotes' => 'PO-BCAF-1001 cair',
                'autoRecordDisbursement' => true,
            ]);
        $disbRes->assertStatus(200);
        $disbRes->assertJsonPath('data.application.status', 'DISBURSED');
        $disbRes->assertJsonPath('data.disbursementPayment.paymentMethod', 'LEASING_DISBURSEMENT');
        $disbRes->assertJsonPath('data.disbursementPayment.status', 'VERIFIED');

        // Re-disburse or revert DISBURSED -> SUBMITTED rejected (400), no duplicate payments
        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$app->id}/status", [
                'status' => 'DISBURSED',
                'autoRecordDisbursement' => true,
            ])
            ->assertStatus(400);

        $this->actingAs($this->financeUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$app->id}/status", [
                'status' => 'SUBMITTED',
            ])
            ->assertStatus(400);

        $disbCount = Payment::where('sales_order_id', $order->id)
            ->where('payment_method', 'LEASING_DISBURSEMENT')
            ->count();
        $this->assertEquals(1, $disbCount);

        // dailyAnalytics includes today's disbursement
        $analyticsRes = $this->actingAs($this->financeUser, 'sanctum')
            ->getJson('/api/payments/daily-analytics');
        $analyticsRes->assertStatus(200);
        $this->assertGreaterThanOrEqual(240000000, $analyticsRes->json('data.byCategory.LEASING.todayDisbursed'));
    }

    public function test_leasing_provider_crud_and_conflict_on_delete(): void
    {
        // Create provider
        $createRes = $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/financing/providers', [
                'name' => 'Clipan Finance Test',
                'code' => 'CLIPAN',
                'defaultInterestRate' => 5.1,
                'isActive' => true,
            ]);
        $createRes->assertStatus(201);
        $providerId = $createRes->json('data.id');

        // Duplicate name -> 422
        $this->actingAs($this->financeUser, 'sanctum')
            ->postJson('/api/financing/providers', [
                'name' => 'Clipan Finance Test',
                'code' => 'CLIPAN2',
                'defaultInterestRate' => 5.0,
            ])
            ->assertStatus(422);

        // Update provider
        $this->actingAs($this->financeUser, 'sanctum')
            ->putJson("/api/financing/providers/{$providerId}", [
                'name' => 'Clipan Finance Updated',
                'code' => 'CLIPAN',
                'defaultInterestRate' => 4.8,
                'isActive' => false,
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.isActive', false);

        // Delete unused provider -> 200
        $this->actingAs($this->financeUser, 'sanctum')
            ->deleteJson("/api/financing/providers/{$providerId}")
            ->assertStatus(200);

        // Delete provider that has financing applications -> 409 Conflict
        $order = $this->createOrder('SO-FIN-PROV-01', 'CONFIRMED', 250000000);
        FinancingApplication::create([
            'sales_order_id' => $order->id,
            'leasing_provider_id' => $this->provider->id,
            'leasing_provider_name' => $this->provider->name,
            'down_payment' => 50000000,
            'financed_amount' => 200000000,
            'tenor_months' => 24,
            'annual_interest_rate' => 4.5,
            'estimated_monthly_cost' => 9083333.33,
            'status' => 'SUBMITTED',
        ]);

        $this->actingAs($this->financeUser, 'sanctum')
            ->deleteJson("/api/financing/providers/{$this->provider->id}")
            ->assertStatus(409);
    }

    public function test_rbac_access_control_on_financing_endpoints(): void
    {
        $order = $this->createOrder('SO-FIN-RBAC-01', 'CONFIRMED', 300000000);

        // CUSTOMER can view own applications (200), but forbidden on mutations (403)
        $this->actingAs($this->customerUser, 'sanctum')
            ->getJson('/api/financing/applications')
            ->assertStatus(200);

        $this->actingAs($this->customerUser, 'sanctum')
            ->postJson('/api/financing/applications', [
                'salesOrderId' => $order->id,
                'leasingProviderId' => $this->provider->id,
                'downPayment' => 60000000,
                'financedAmount' => 240000000,
                'tenorMonths' => 36,
                'annualInterestRate' => 4.5,
            ])
            ->assertStatus(403);

        // SALES can GET and POST applications, but 403 on PATCH status & provider mutations
        $this->actingAs($this->salesUser, 'sanctum')
            ->getJson('/api/financing/applications')
            ->assertStatus(200);

        $postRes = $this->actingAs($this->salesUser, 'sanctum')
            ->postJson('/api/financing/applications', [
                'salesOrderId' => $order->id,
                'leasingProviderId' => $this->provider->id,
                'downPayment' => 60000000,
                'financedAmount' => 240000000,
                'tenorMonths' => 36,
                'annualInterestRate' => 4.5,
            ]);
        $postRes->assertStatus(201);
        $appId = $postRes->json('data.id');

        $this->actingAs($this->salesUser, 'sanctum')
            ->patchJson("/api/financing/applications/{$appId}/status", [
                'status' => 'APPROVED',
            ])
            ->assertStatus(403);

        $this->actingAs($this->salesManagerUser, 'sanctum')
            ->postJson('/api/financing/providers', [
                'name' => 'Unauthorized Provider',
                'defaultInterestRate' => 5.0,
            ])
            ->assertStatus(403);
    }

    public function test_pagination_and_search_on_applications(): void
    {
        $res = $this->actingAs($this->financeUser, 'sanctum')
            ->getJson('/api/financing/applications?page=1&perPage=5');

        $res->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'statusCode',
                'data' => [
                    'items',
                    'total',
                    'meta' => ['currentPage', 'lastPage', 'perPage', 'total'],
                    'summary' => ['total', 'inProgress', 'approved', 'disbursed'],
                ],
            ]);

        $this->assertLessThanOrEqual(5, count($res->json('data.items')));
    }
}
