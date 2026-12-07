<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Customer;
use App\Models\CustomerWishlist;
use App\Models\User;
use App\Models\VehicleModel;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class CustomerManagementTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected User $salesUser;
    protected User $customerRoleUser;
    protected User $workshopUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::where('email', 'admin@automobil.com')->firstOrFail();
        $this->salesUser = User::where('email', 'sales@automobil.com')->firstOrFail();
        $this->customerRoleUser = User::where('email', 'customer@automobil.com')->firstOrFail();
        $this->workshopUser = User::where('email', 'workshop@automobil.com')->firstOrFail();
    }

    /**
     * [AC-03: Role Authorization]
     */
    public function test_unauthorized_roles_cannot_access_customer_endpoints(): void
    {
        $this->actingAs($this->customerRoleUser)
            ->getJson('/api/crm/customers')
            ->assertStatus(403);

        $this->actingAs($this->workshopUser)
            ->postJson('/api/crm/customers', [
                'fullName' => 'Test Blocked',
                'phone' => '081299998888',
            ])
            ->assertStatus(403);
    }

    /**
     * [AC-04: Unique Phone Validation]
     */
    public function test_create_customer_rejects_duplicate_phone_with_422(): void
    {
        Customer::create([
            'full_name' => 'Pelanggan Pertama',
            'phone' => '081277776666',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $response = $this->actingAs($this->salesUser)
            ->postJson('/api/crm/customers', [
                'fullName' => 'Pelanggan Duplikat',
                'phone' => '081277776666',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['phone']);
    }

    /**
     * [AC-05: Edit Customer & Clear Nullable]
     */
    public function test_update_customer_allows_same_phone_and_clears_nullable_fields(): void
    {
        $customer = Customer::create([
            'full_name' => 'Pelanggan Edit',
            'phone' => '081255554444',
            'email' => 'a@b.com',
            'city' => 'Jakarta',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $response = $this->actingAs($this->salesUser)
            ->patchJson("/api/crm/customers/{$customer->id}", [
                'phone' => '081255554444',
                'email' => null,
                'city' => '',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'id' => $customer->id,
                    'phone' => '081255554444',
                    'email' => null,
                    'city' => null,
                ],
            ]);
    }

    /**
     * [AC-06: Global KPI Summary]
     */
    public function test_customers_index_returns_global_summary_before_pagination(): void
    {
        $baseTotal = Customer::count();
        $baseVip = Customer::where('classification', 'INDIVIDUAL_VIP')->count();
        $baseCorp = Customer::where('classification', 'CORPORATE')->count();
        $baseWishlist = Customer::has('wishlists')->count();

        $brand = Brand::first();

        for ($i = 1; $i <= 15; $i++) {
            $classification = match (true) {
                $i <= 5 => 'INDIVIDUAL_VIP',
                $i <= 8 => 'CORPORATE',
                default => 'INDIVIDUAL_REGULAR',
            };

            $c = Customer::create([
                'full_name' => "Customer {$i}",
                'phone' => '08120000' . str_pad((string) $i, 4, '0', STR_PAD_LEFT),
                'classification' => $classification,
            ]);

            if ($i <= 6) {
                CustomerWishlist::create([
                    'customer_id' => $c->id,
                    'desired_brand_id' => $brand?->id,
                    'desired_year_min' => 2022,
                    'desired_year_max' => 2024,
                ]);
            }
        }

        $response = $this->actingAs($this->adminUser)
            ->getJson('/api/crm/customers?page=1&limit=10');

        $response->assertStatus(200)
            ->assertJsonCount(10, 'data.items')
            ->assertJson([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'meta' => [
                        'total' => $baseTotal + 15,
                        'page' => 1,
                        'limit' => 10,
                        'totalPages' => (int) ceil(($baseTotal + 15) / 10),
                        'summary' => [
                            'totalCustomers' => $baseTotal + 15,
                            'vipCount' => $baseVip + 5,
                            'corporateCount' => $baseCorp + 3,
                            'withWishlistCount' => $baseWishlist + 6,
                        ],
                    ],
                ],
            ]);
    }

    /**
     * [AC-07: Wishlist CamelCase & Validation]
     */
    public function test_create_wishlist_validates_year_range_and_returns_camelcase(): void
    {
        $customer = Customer::create([
            'full_name' => 'Pelanggan Wishlist',
            'phone' => '081233332222',
            'classification' => 'INDIVIDUAL_REGULAR',
        ]);

        $this->actingAs($this->salesUser)
            ->postJson("/api/crm/customers/{$customer->id}/wishlist", [
                'desiredYearMin' => 2024,
                'desiredYearMax' => 2020,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['desiredYearMax']);

        $brand = Brand::first();
        $model = VehicleModel::first();

        $response = $this->actingAs($this->salesUser)
            ->postJson("/api/crm/customers/{$customer->id}/wishlist", [
                'desiredBrandId' => $brand?->id,
                'desiredModelId' => $model?->id,
                'desiredYearMin' => 2022,
                'desiredYearMax' => 2024,
                'desiredColor' => 'Putih',
                'desiredTransmission' => 'AUTOMATIC',
                'maxBudget' => 550000000,
                'notes' => 'Cari kilometer rendah',
            ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'statusCode' => 201,
                'data' => [
                    'customerId' => $customer->id,
                    'desiredYearMin' => 2022,
                    'desiredYearMax' => 2024,
                    'desiredColor' => 'Putih',
                    'desiredTransmission' => 'AUTOMATIC',
                    'maxBudget' => 550000000,
                    'notes' => 'Cari kilometer rendah',
                ],
            ]);
    }

    /**
     * [AC-12: Not Found Handling]
     */
    public function test_nonexistent_customer_returns_404(): void
    {
        $this->actingAs($this->salesUser)
            ->getJson('/api/crm/customers/999999')
            ->assertStatus(404);

        $this->actingAs($this->salesUser)
            ->postJson('/api/crm/customers/999999/wishlist', [
                'desiredYearMin' => 2022,
                'desiredYearMax' => 2024,
            ])
            ->assertStatus(404);
    }
}
