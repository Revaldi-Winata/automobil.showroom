<?php

namespace Tests\Feature\Api;

use App\Models\Brand;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use App\Models\WebChatMessage;
use App\Models\WebChatRoom;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class WebChatPublicTest extends TestCase
{
    use DatabaseTransactions;

    protected Vehicle $vehicle;

    protected function setUp(): void
    {
        parent::setUp();

        $brand = Brand::firstOrCreate(['name' => 'Honda'], ['country' => 'Japan']);
        $model = VehicleModel::firstOrCreate(['name' => 'CR-V', 'brand_id' => $brand->id], ['category' => 'SUV']);
        $variant = VehicleVariant::firstOrCreate(
            ['name' => '1.5 Turbo Prestige', 'model_id' => $model->id],
            [
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'PETROL',
                'engine_capacity' => 1500,
                'seat_capacity' => 7,
                'base_price' => 350000000,
                'year' => 2019,
            ]
        );

        $this->vehicle = Vehicle::create([
            'variant_id' => $variant->id,
            'vin' => 'MHFCRV2019TEST99',
            'engine_number' => 'ENGCRV9988',
            'plate_number' => 'B 9999 CRV',
            'color' => 'Modern Steel',
            'odometer' => 45000,
            'manufacture_year' => 2019,
            'price' => 345000000,
            'status' => 'AVAILABLE',
        ]);
    }

    public function test_guest_can_init_web_chat_session(): void
    {
        $token = (string) Str::uuid();
        $payload = [
            'sessionToken' => $token,
            'name' => 'Budi Santoso',
            'phone' => '081234567890',
            'vehicleId' => $this->vehicle->id,
            'initialMessage' => 'Apakah unit CR-V 2019 ini masih bisa nego?',
            '_hp_verification' => '',
        ];

        $response = $this->postJson('/api/public/web-chat/init', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.sessionToken', $token)
            ->assertJsonPath('data.status', 'OPEN');

        $this->assertDatabaseHas('web_chat_rooms', [
            'session_token' => $token,
            'guest_name' => 'Budi Santoso',
            'guest_phone' => '081234567890',
            'vehicle_id' => $this->vehicle->id,
            'status' => 'OPEN',
        ]);

        $this->assertDatabaseHas('web_chat_messages', [
            'sender_type' => 'GUEST',
            'message' => 'Apakah unit CR-V 2019 ini masih bisa nego?',
            'is_read' => false,
        ]);
    }

    public function test_honeypot_triggers_silent_discard(): void
    {
        $token = (string) Str::uuid();
        $payload = [
            'sessionToken' => $token,
            'name' => 'Bot Spammer',
            'phone' => '081234567890',
            'initialMessage' => 'Buy cheap pills at spam.com',
            '_hp_verification' => 'spam_content_bot',
        ];

        $response = $this->postJson('/api/public/web-chat/init', $payload);

        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        // Record must NOT be written to database (AC-06)
        $this->assertDatabaseMissing('web_chat_rooms', [
            'guest_name' => 'Bot Spammer',
        ]);
        $this->assertDatabaseMissing('web_chat_messages', [
            'message' => 'Buy cheap pills at spam.com',
        ]);
    }

    public function test_invalid_phone_format_fails_validation(): void
    {
        $payload = [
            'name' => 'Budi',
            'phone' => '08123', // < 9 digits
            'initialMessage' => 'Halo',
        ];

        $response = $this->postJson('/api/public/web-chat/init', $payload);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['phone']);
    }

    public function test_guest_can_send_follow_up_message(): void
    {
        $token = (string) Str::uuid();
        $room = WebChatRoom::create([
            'session_token' => $token,
            'guest_name' => 'Budi Santoso',
            'guest_phone' => '081234567890',
            'status' => 'OPEN',
            'last_message_at' => now(),
        ]);

        $response = $this->postJson('/api/public/web-chat/messages', [
            'sessionToken' => $token,
            'roomId' => $room->id,
            'message' => 'Kalau kredit DP-nya minimal berapa ya?',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.senderType', 'GUEST')
            ->assertJsonPath('data.message', 'Kalau kredit DP-nya minimal berapa ya?');

        $this->assertDatabaseHas('web_chat_messages', [
            'room_id' => $room->id,
            'message' => 'Kalau kredit DP-nya minimal berapa ya?',
        ]);
    }

    public function test_cannot_send_message_to_closed_room(): void
    {
        $token = (string) Str::uuid();
        $room = WebChatRoom::create([
            'session_token' => $token,
            'guest_name' => 'Budi Santoso',
            'guest_phone' => '081234567890',
            'status' => 'CLOSED',
            'last_message_at' => now(),
        ]);

        $response = $this->postJson('/api/public/web-chat/messages', [
            'sessionToken' => $token,
            'roomId' => $room->id,
            'message' => 'Masih ada gak?',
        ]);

        $response->assertStatus(400)
            ->assertJsonPath('success', false);
    }

    public function test_guest_can_poll_messages(): void
    {
        $token = (string) Str::uuid();
        $room = WebChatRoom::create([
            'session_token' => $token,
            'guest_name' => 'Budi Santoso',
            'guest_phone' => '081234567890',
            'status' => 'ACTIVE',
            'last_message_at' => now(),
        ]);

        $msg1 = WebChatMessage::create([
            'room_id' => $room->id,
            'sender_type' => 'GUEST',
            'message' => 'Pesan 1',
            'is_read' => true,
        ]);

        $msg2 = WebChatMessage::create([
            'room_id' => $room->id,
            'sender_type' => 'ADMIN',
            'message' => 'Balasan Admin',
            'is_read' => true,
        ]);

        $response = $this->getJson("/api/public/web-chat/messages?sessionToken={$token}&roomId={$room->id}&lastMessageId={$msg1->id}");

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data.messages')
            ->assertJsonPath('data.messages.0.message', 'Balasan Admin');
    }
}
