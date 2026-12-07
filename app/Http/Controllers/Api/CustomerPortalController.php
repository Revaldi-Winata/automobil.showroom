<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\SalesOrder;
use App\Models\ServiceReminder;
use App\Models\ServiceReservation;
use App\Models\TestDrive;
use App\Models\WebChatMessage;
use App\Models\WebChatRoom;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CustomerPortalController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $user = $request->user();
        $customer = $user->customerProfile;

        $ownedVehiclesCount = 0;
        $activeOrdersCount = 0;
        $nextServiceReminder = null;
        $upcomingTestDrive = null;

        if ($customer) {
            $ownedVehiclesCount = SalesOrder::where('customer_id', $customer->id)
                ->whereIn('status', ['PAID', 'DELIVERED'])
                ->count();

            $activeOrdersCount = SalesOrder::where('customer_id', $customer->id)
                ->whereNotIn('status', ['DELIVERED', 'CANCELLED', 'REFUNDED'])
                ->count();

            $reminder = ServiceReminder::where('customer_id', $customer->id)
                ->where('is_sent', false)
                ->orderBy('reminder_date', 'asc')
                ->first();

            if ($reminder) {
                $nextServiceReminder = [
                    'id' => $reminder->id,
                    'reminderDate' => $reminder->reminder_date?->toDateString() ?? (string) $reminder->reminder_date,
                    'serviceMileage' => $reminder->service_mileage,
                    'reminderNotes' => $reminder->reminder_notes,
                ];
            }

            $upcomingTestDrive = TestDrive::with('vehicle.variant.model.brand')
                ->where('customer_id', $customer->id)
                ->whereIn('status', ['REQUESTED', 'PENDING', 'CONFIRMED'])
                ->where('scheduled_date', '>=', now()->startOfDay())
                ->orderBy('scheduled_date', 'asc')
                ->first();
        }

        $upcomingReservation = ServiceReservation::with('vehicle.variant.model.brand')
            ->where(function ($q) use ($user, $customer) {
                $q->where('user_id', $user->id);
                if ($customer) {
                    $q->orWhere('customer_id', $customer->id);
                }
            })
            ->whereIn('status', ['PENDING', 'CONFIRMED'])
            ->whereDate('preferred_date', '>=', now()->toDateString())
            ->orderBy('preferred_date', 'asc')
            ->orderBy('preferred_time', 'asc')
            ->first();

        $upcomingSchedule = $this->pickEarliestSchedule($upcomingTestDrive, $upcomingReservation);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'ownedVehiclesCount' => $ownedVehiclesCount,
                'activeOrdersCount' => $activeOrdersCount,
                'upcomingSchedule' => $upcomingSchedule,
                'nextServiceReminder' => $nextServiceReminder,
            ],
        ]);
    }

    public function getChatRoom(Request $request): JsonResponse
    {
        $user = $request->user();
        $customer = $user->customerProfile;

        $room = WebChatRoom::where(function ($q) use ($user, $customer) {
            $q->where('user_id', $user->id);
            if ($customer) {
                $q->orWhere('customer_id', $customer->id);
            }
        })
            ->whereIn('status', ['OPEN', 'ACTIVE'])
            ->orderByDesc('id')
            ->first();

        if (! $room) {
            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'roomId' => null,
                    'status' => null,
                    'vehicleId' => null,
                    'messages' => [],
                ],
            ]);
        }

        $messages = WebChatMessage::where('room_id', $room->id)
            ->orderBy('id', 'asc')
            ->get()
            ->map(fn (WebChatMessage $m) => [
                'id' => $m->id,
                'senderType' => $m->sender_type === 'GUEST' ? 'GUEST' : 'STAFF',
                'message' => $m->message,
                'createdAt' => $m->created_at?->toIso8601String(),
            ])
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'roomId' => $room->id,
                'status' => $room->status === 'CLOSED' ? 'CLOSED' : 'OPEN',
                'vehicleId' => $room->vehicle_id,
                'messages' => $messages,
            ],
        ]);
    }

    public function getChatMessages(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'roomId' => 'required|integer|min:1',
            'afterId' => 'nullable|integer|min:0',
        ]);

        $user = $request->user();
        $customer = $user->customerProfile;
        $room = WebChatRoom::find($validated['roomId']);

        if (! $room) {
            return response()->json([
                'success' => false,
                'statusCode' => 404,
                'message' => 'Room chat tidak ditemukan.',
            ], 404);
        }

        if (! $this->ownsChatRoom($room, $user->id, $customer?->id)) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki akses ke sesi chat ini.',
            ], 403);
        }

        $afterId = (int) ($validated['afterId'] ?? 0);
        $messages = WebChatMessage::where('room_id', $room->id)
            ->when($afterId > 0, fn ($q) => $q->where('id', '>', $afterId))
            ->orderBy('id', 'asc')
            ->get()
            ->map(fn (WebChatMessage $m) => [
                'id' => $m->id,
                'senderType' => $m->sender_type === 'GUEST' ? 'GUEST' : 'STAFF',
                'message' => $m->message,
                'createdAt' => $m->created_at?->toIso8601String(),
            ])
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'roomId' => $room->id,
                'status' => $room->status === 'CLOSED' ? 'CLOSED' : 'OPEN',
                'messages' => $messages,
            ],
        ]);
    }

    public function sendChatMessage(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => 'required|string|min:1|max:1000',
            'vehicleId' => 'nullable|integer|exists:vehicles,id',
            'roomId' => 'nullable|integer|min:1',
        ]);

        $user = $request->user();
        $customer = $user->customerProfile ?: Customer::firstOrCreate(
            ['user_id' => $user->id],
            [
                'full_name' => $user->full_name,
                'phone' => $user->phone ?: '-',
                'email' => $user->email,
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        if (! empty($validated['roomId'])) {
            $targetRoom = WebChatRoom::find($validated['roomId']);
            if (! $targetRoom) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 404,
                    'message' => 'Room chat tidak ditemukan.',
                ], 404);
            }
            if (! $this->ownsChatRoom($targetRoom, $user->id, $customer->id)) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 403,
                    'message' => 'Anda tidak memiliki akses ke sesi chat ini.',
                ], 403);
            }
            if ($targetRoom->status === 'CLOSED') {
                return response()->json([
                    'success' => false,
                    'statusCode' => 409,
                    'message' => 'Sesi chat ini telah ditutup oleh tim sales. Silakan mulai sesi baru.',
                ], 409);
            }
            $room = $targetRoom;
        } else {
            $room = WebChatRoom::where(function ($q) use ($user, $customer) {
                $q->where('user_id', $user->id)
                    ->orWhere('customer_id', $customer->id);
            })
                ->whereIn('status', ['OPEN', 'ACTIVE'])
                ->orderByDesc('id')
                ->first();

            if (! $room) {
                $room = WebChatRoom::create([
                    'session_token' => (string) Str::uuid(),
                    'user_id' => $user->id,
                    'customer_id' => $customer->id,
                    'guest_name' => $user->full_name,
                    'guest_phone' => $customer->phone ?: ($user->phone ?: '-'),
                    'vehicle_id' => $validated['vehicleId'] ?? null,
                    'status' => 'OPEN',
                    'ip_address' => $request->ip(),
                    'user_agent' => substr((string) $request->userAgent(), 0, 255),
                    'last_message_at' => now(),
                ]);
            }
        }

        if (! $room->vehicle_id && ! empty($validated['vehicleId'])) {
            $room->vehicle_id = (int) $validated['vehicleId'];
        }

        $chatMessage = DB::transaction(function () use ($room, $user, $validated) {
            $msg = WebChatMessage::create([
                'room_id' => $room->id,
                'sender_type' => 'GUEST',
                'sender_id' => $user->id,
                'message' => trim($validated['message']),
                'is_read' => false,
            ]);

            $room->update([
                'last_message_at' => now(),
                'vehicle_id' => $room->vehicle_id,
            ]);

            return $msg;
        });

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => [
                'roomId' => $room->id,
                'message' => [
                    'id' => $chatMessage->id,
                    'senderType' => 'GUEST',
                    'message' => $chatMessage->message,
                    'createdAt' => $chatMessage->created_at?->toIso8601String(),
                ],
            ],
        ], 201);
    }

    public function getProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->customerProfile;

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'id' => $user->id,
                'fullName' => $user->full_name,
                'email' => $user->email,
                'phone' => $profile?->phone ?? $user->phone ?? '',
                'address' => $profile?->address,
                'city' => $profile?->city,
                'identityNumber' => $profile?->identity_number,
            ],
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fullName' => 'required|string|max:150',
            'phone' => ['required', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'address' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:100',
            'identityNumber' => ['nullable', 'string', 'max:50', 'regex:/^[0-9]+$/'],
        ], [
            'phone.regex' => 'Nomor telepon hanya boleh berisi angka.',
            'identityNumber.regex' => 'Nomor identitas (NIK) hanya boleh berisi angka.',
        ]);

        $user = $request->user();

        $profile = DB::transaction(function () use ($user, $validated) {
            $user->update([
                'full_name' => trim($validated['fullName']),
                'phone' => trim($validated['phone']),
            ]);

            return Customer::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'full_name' => trim($validated['fullName']),
                    'phone' => trim($validated['phone']),
                    'email' => $user->email,
                    'address' => $validated['address'] ?? null,
                    'city' => $validated['city'] ?? null,
                    'identity_number' => $validated['identityNumber'] ?? null,
                ]
            );
        });

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Profil berhasil diperbarui.',
            'data' => [
                'id' => $user->id,
                'fullName' => $user->full_name,
                'email' => $user->email,
                'phone' => $profile->phone,
                'address' => $profile->address,
                'city' => $profile->city,
                'identityNumber' => $profile->identity_number,
            ],
        ]);
    }

    private function ownsChatRoom(WebChatRoom $room, int $userId, ?int $customerId): bool
    {
        if ($room->user_id !== null && (int) $room->user_id === $userId) {
            return true;
        }
        if ($customerId !== null && $room->customer_id !== null && (int) $room->customer_id === $customerId) {
            return true;
        }
        return false;
    }

    private function pickEarliestSchedule(?TestDrive $td, ?ServiceReservation $sr): ?array
    {
        $tdTime = $td?->scheduled_date;
        $srTime = $sr?->preferred_date
            ? \Carbon\Carbon::parse($sr->preferred_date->format('Y-m-d') . ' ' . ($sr->preferred_time ?: '09:00'))
            : null;

        if (! $tdTime && ! $srTime) {
            return null;
        }

        if ($tdTime && (! $srTime || $tdTime->lessThanOrEqualTo($srTime))) {
            $v = $td->vehicle;
            $title = $v
                ? trim(($v->variant?->model?->brand?->name ?? '') . ' ' . ($v->variant?->model?->name ?? '') . ' ' . ($v->variant?->name ?? ''))
                : 'Unit Test Drive';

            return [
                'type' => 'TEST_DRIVE',
                'id' => $td->id,
                'scheduledAt' => $tdTime->toIso8601String(),
                'title' => $title ?: 'Sesi Test Drive',
                'status' => $td->status,
            ];
        }

        return [
            'type' => 'SERVICE',
            'id' => $sr->id,
            'scheduledAt' => $srTime->toIso8601String(),
            'title' => $sr->vehicle_name ?: 'Reservasi Servis Bengkel',
            'status' => $sr->status,
        ];
    }
}
