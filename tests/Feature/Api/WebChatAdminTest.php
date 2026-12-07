<?php

namespace Tests\Feature\Api;

use App\Models\Brand;
use App\Models\Customer;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use App\Models\WebChatMessage;
use App\Models\WebChatRoom;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WebChatAdminTest extends TestCase
{
    use DatabaseTransactions;

    protected User $adminUser;
    protected Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::factory()->create([
            'name' => 'Admin Test',
            'email' => 'admin@autodealer.test',
            'role' => 'ADMIN',
        ]);

        $brand = Brand::firstOrCreate(['name' => 'Honda'], ['country' => 'Japan']);
        $model = VehicleModel::firstOrCreate(['name' => 'Civic', 'brand_id' => $brand->id], ['category' => 'Sedan']);
        $variant = VehicleVariant::firstOrCreate(
            ['name' => '1.5 Turbo RS', 'model_id' => $model->id],
            [
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'PETROL',
                'engine_capacity' => 1500,
                'seat_capacity' => 5,
                'base_price' => 450000000,
                'year' => 2021,
            ]
        );

        $this->vehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'MHFCIVICTEST1234',
            'engine_number' => 'ENGCIVIC5544',
            'plate_number' => 'B 1111 CIV',
            'color' => 'Rallye Red',
            'odometer' => 20000,
            'manufacture_year' => 2021,
            'price' => 435000000,
            'status' => 'AVAILABLE',
        ]);
    }

    public function test_admin_can_list_chat_rooms_with_filters(): void
    {
        Sanctum::actingAs($this->adminUser);

        $room = WebChatRoom::create([
            'session_token' => (string) Str::uuid(),
            'guest_name' => 'Ahmad Subagyo',
            'guest_phone' => '081299887766',
            'vehicle_id' => $this->vehicle->id,
            'status' => 'OPEN',
            'last_message_at' => now(),
        ]);

        WebChatMessage::create([
            'room_id' => $room->id,
            'sender_type' => 'GUEST',
            'message' => 'Nego harga Civic bisa?',
            'is_read' => false,
        ]);

        $response = $this->getJson('/api/admin/web-chat/rooms?status=OPEN');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.items.0.guestName', 'Ahmad Subagyo')
            ->assertJsonPath('data.items.0.unreadCount', 1)
            ->assertJsonPath('data.items.0.vehicle.id', $this->vehicle->id);
    }

    public function test_admin_reply_progresses_room_state_to_active(): void
    {
        Sanctum::actingAs($this->adminUser);

        $room = WebChatRoom::create([
            'session_token' => (string) Str::uuid(),
            'guest_name' => 'Siti Nurhaliza',
            'guest_phone' => '081377889900',
            'status' => 'OPEN',
            'admin_id' => null,
            'last_message_at' => now(),
        ]);

        WebChatMessage::create([
            'room_id' => $room->id,
            'sender_type' => 'GUEST',
            'message' => 'Masih buka?',
            'is_read' => false,
        ]);

        $response = $this->postJson("/api/admin/web-chat/rooms/{$room->id}/messages", [
            'message' => 'Halo Bu Siti, showroom kami masih buka sampai jam 18.00.',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.senderType', 'ADMIN');

        // Check room status changed to ACTIVE and admin_id set (AC-07)
        $room->refresh();
        $this->assertEquals('ACTIVE', $room->status);
        $this->assertEquals($this->adminUser->id, $room->admin_id);

        // Check unread guest messages marked is_read = true
        $this->assertEquals(0, $room->unreadGuestMessages()->count());
    }

    public function test_admin_can_close_room_non_destructively(): void
    {
        Sanctum::actingAs($this->adminUser);

        $room = WebChatRoom::create([
            'session_token' => (string) Str::uuid(),
            'guest_name' => 'Joko Widodo',
            'guest_phone' => '081566778899',
            'status' => 'ACTIVE',
            'admin_id' => $this->adminUser->id,
            'last_message_at' => now(),
        ]);

        $response = $this->patchJson("/api/admin/web-chat/rooms/{$room->id}/close");

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'CLOSED');

        // AC-04: Non-destructive retention rule
        $room->refresh();
        $this->assertEquals('CLOSED', $room->status);
        $this->assertDatabaseHas('web_chat_rooms', ['id' => $room->id]);
        $this->assertDatabaseHas('web_chat_messages', [
            'room_id' => $room->id,
            'sender_type' => 'SYSTEM',
        ]);
    }

    public function test_admin_can_convert_room_to_crm_lead(): void
    {
        Sanctum::actingAs($this->adminUser);

        $room = WebChatRoom::create([
            'session_token' => (string) Str::uuid(),
            'guest_name' => 'Budi Santoso',
            'guest_phone' => '081234567890',
            'vehicle_id' => $this->vehicle->id,
            'status' => 'ACTIVE',
            'last_message_at' => now(),
        ]);

        $response = $this->postJson("/api/admin/web-chat/rooms/{$room->id}/convert-lead", [
            'priorityScore' => 90,
            'budgetRange' => 450000000,
            'notes' => 'Minat kredit DP 100jt',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.source', 'ONLINE_INQUIRY')
            ->assertJsonPath('data.roomStatus', 'CONVERTED_LEAD');

        $this->assertDatabaseHas('leads', [
            'source' => 'ONLINE_INQUIRY',
            'interested_vehicle_id' => $this->vehicle->id,
            'assigned_sales_id' => $this->adminUser->id,
        ]);

        $room->refresh();
        $this->assertEquals('CONVERTED_LEAD', $room->status);
    }

    public function test_admin_can_export_csv(): void
    {
        Sanctum::actingAs($this->adminUser);

        WebChatRoom::create([
            'session_token' => (string) Str::uuid(),
            'guest_name' => 'Data Export Test',
            'guest_phone' => '081233445566',
            'status' => 'OPEN',
            'last_message_at' => now(),
        ]);

        $response = $this->get('/api/admin/web-chat/export');

        $response->assertStatus(200)
            ->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

        $content = $response->streamedContent();
        $this->assertStringContainsString('Data Export Test', $content);
        $this->assertStringContainsString('081233445566', $content);
        $this->assertStringContainsString('Tanggal', $content);
        $this->assertStringContainsString('ID Room', $content);
        $this->assertStringContainsString('Nama Customer', $content);
    }
}
