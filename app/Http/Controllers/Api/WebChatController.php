<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\DB;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\WebChatMessage;
use App\Models\WebChatRoom;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class WebChatController extends Controller
{
    public function publicInit(Request $request): JsonResponse
    {
        if ($request->filled('_hp_verification')) {
            return response()->json([
                'success' => true,
                'data' => [
                    'id' => 0,
                    'sessionToken' => (string) $request->input('sessionToken', ''),
                    'status' => 'OPEN',
                ],
            ], 200);
        }

        $validated = $request->validate([
            'sessionToken' => 'nullable|string|max:100',
            'name' => 'nullable|string|max:120',
            'phone' => 'required|string|regex:/^[0-9]{9,30}$/',
            'vehicleId' => 'nullable|integer|exists:vehicles,id',
            'initialMessage' => 'required|string|max:2000',
        ]);

        $sessionToken = $validated['sessionToken'] ?? (string) Str::uuid();

        $room = DB::table('web_chat_rooms')->where('session_token', $sessionToken)->first();

        if (!$room) {
            $roomId = DB::table('web_chat_rooms')->insertGetId([
                'session_token' => $sessionToken,
                'guest_name' => $validated['name'] ?? null,
                'guest_phone' => $validated['phone'],
                'vehicle_id' => $validated['vehicleId'] ?? null,
                'status' => 'OPEN',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('web_chat_messages')->insert([
                'room_id' => $roomId,
                'sender_type' => 'GUEST',
                'message' => $validated['initialMessage'],
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $room = DB::table('web_chat_rooms')->where('id', $roomId)->first();
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $room->id,
                'sessionToken' => $room->session_token,
                'status' => $room->status,
            ],
        ], 201);
    }

    public function publicSendMessage(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'sessionToken' => 'required|string|max:100',
            'roomId' => 'required|integer',
            'message' => 'required|string|max:2000',
        ]);

        $room = WebChatRoom::where('id', $validated['roomId'])
            ->where('session_token', $validated['sessionToken'])
            ->first();

        if (!$room) {
            return response()->json(['success' => false, 'message' => 'Room tidak ditemukan.'], 404);
        }

        if ($room->status === 'CLOSED') {
            return response()->json(['success' => false, 'message' => 'Sesi chat telah ditutup.'], 400);
        }

        $msg = WebChatMessage::create([
            'room_id' => $room->id,
            'sender_type' => 'GUEST',
            'message' => $validated['message'],
            'is_read' => false,
        ]);

        $room->update(['last_message_at' => now()]);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $msg->id,
                'senderType' => $msg->sender_type,
                'message' => $msg->message,
                'createdAt' => $msg->created_at?->toISOString(),
            ],
        ], 201);
    }

    public function publicGetMessages(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'sessionToken' => 'required|string|max:100',
            'roomId' => 'required|integer',
            'lastMessageId' => 'nullable|integer',
        ]);

        $room = WebChatRoom::where('id', $validated['roomId'])
            ->where('session_token', $validated['sessionToken'])
            ->first();

        if (!$room) {
            return response()->json(['success' => false, 'message' => 'Room tidak ditemukan.'], 404);
        }

        $query = WebChatMessage::where('room_id', $room->id)->orderBy('id');
        if (!empty($validated['lastMessageId'])) {
            $query->where('id', '>', (int) $validated['lastMessageId']);
        }

        $messages = $query->get()->map(fn (WebChatMessage $msg) => [
            'id' => $msg->id,
            'senderType' => $msg->sender_type,
            'message' => $msg->message,
            'createdAt' => $msg->created_at?->toISOString(),
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'roomStatus' => $room->status,
                'messages' => $messages,
            ],
        ]);
    }

    /**
     * Mengambil daftar seluruh room chat masuk untuk admin dashboard.
     */
    public function getRooms(Request $request): JsonResponse
    {
        $perPage = min(100, max(5, (int) $request->query('perPage', 20)));
        $query = WebChatRoom::with([
            'vehicle.variant.model.brand',
            'admin',
            'latestMessage',
        ])->withCount(['unreadGuestMessages as unreadCount']);

        // Filter status (ALL, OPEN, ACTIVE, CONVERTED_LEAD, CLOSED)
        $status = $request->query('status');
        if ($status && $status !== 'ALL') {
            $query->where('status', $status);
        }

        // Filter pencarian teks
        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            $query->where(function ($q) use ($search) {
                $q->where('guest_name', 'like', "%{$search}%")
                    ->orWhere('guest_phone', 'like', "%{$search}%")
                    ->orWhereHas('vehicle.variant.model', function ($mq) use ($search) {
                        $mq->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('vehicle.variant.model.brand', function ($bq) use ($search) {
                        $bq->where('name', 'like', "%{$search}%");
                    });
            });
        }

        $query->orderByRaw('COALESCE(last_message_at, updated_at) DESC');

        $paginator = $query->paginate($perPage);

        $items = $paginator->getCollection()->map(function (WebChatRoom $room) {
            $vehicle = null;
            if ($room->vehicle) {
                $brand = $room->vehicle->variant?->model?->brand?->name ?? '';
                $model = $room->vehicle->variant?->model?->name ?? '';
                $variant = $room->vehicle->variant?->name ?? '';
                $year = $room->vehicle->manufacture_year;
                $title = trim("{$brand} {$model} {$variant} {$year}");

                $vehicle = [
                    'id' => $room->vehicle->id,
                    'title' => $title,
                    'price' => (float) $room->vehicle->price,
                    'status' => $room->vehicle->status,
                ];
            }

            return [
                'id' => $room->id,
                'sessionToken' => $room->session_token,
                'guestName' => $room->guest_name,
                'guestPhone' => $room->guest_phone,
                'status' => $room->status,
                'unreadCount' => (int) $room->unreadCount,
                'assignedAdmin' => $room->admin ? [
                    'id' => $room->admin->id,
                    'name' => $room->admin->name,
                ] : null,
                'vehicle' => $vehicle,
                'lastMessage' => $room->latestMessage ? [
                    'text' => $room->latestMessage->message,
                    'createdAt' => $room->latestMessage->created_at->toISOString(),
                ] : null,
                'createdAt' => $room->created_at->toISOString(),
                'lastMessageAt' => $room->last_message_at?->toISOString(),
            ];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'items' => $items,
                'pagination' => [
                    'total' => $paginator->total(),
                    'page' => $paginator->currentPage(),
                    'perPage' => $paginator->perPage(),
                    'lastPage' => $paginator->lastPage(),
                ],
            ],
        ]);
    }

    /**
     * Memuat detail room chat dan riwayat obrolan lengkap.
     */
    public function getRoomMessages(Request $request, int $id): JsonResponse
    {
        $room = WebChatRoom::with([
            'vehicle.variant.model.brand',
            'vehicle.photos',
            'admin',
            'salesOrder',
        ])->findOrFail($id);

        // Tandai pesan guest yang belum dibaca menjadi dibaca (AC-07)
        WebChatMessage::where('room_id', $room->id)
            ->where('sender_type', 'GUEST')
            ->where('is_read', false)
            ->update(['is_read' => true]);

        $messages = WebChatMessage::with('sender')
            ->where('room_id', $room->id)
            ->orderBy('id', 'asc')
            ->get();

        $vehicle = null;
        if ($room->vehicle) {
            $brand = $room->vehicle->variant?->model?->brand?->name ?? '';
            $model = $room->vehicle->variant?->model?->name ?? '';
            $variant = $room->vehicle->variant?->name ?? '';
            $year = $room->vehicle->manufacture_year;
            $title = trim("{$brand} {$model} {$variant} {$year}");

            $primaryPhoto = $room->vehicle->photos->firstWhere('is_primary', true)?->photo_url
                ?? $room->vehicle->photos->first()?->photo_url;

            $vehicle = [
                'id' => $room->vehicle->id,
                'title' => $title,
                'price' => (float) $room->vehicle->price,
                'thumbnailUrl' => $primaryPhoto,
                'status' => $room->vehicle->status,
            ];
        }

        $formattedMessages = $messages->map(function ($m) use ($room) {
            $senderName = match ($m->sender_type) {
                'GUEST' => $room->guest_name,
                'SYSTEM' => 'Sistem AutoDealer',
                default => $m->sender?->name ?? 'Admin',
            };

            return [
                'id' => $m->id,
                'senderType' => $m->sender_type,
                'senderName' => $senderName,
                'message' => $m->message,
                'isRead' => (bool) $m->is_read,
                'createdAt' => $m->created_at->toISOString(),
            ];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'room' => [
                    'id' => $room->id,
                    'sessionToken' => $room->session_token,
                    'guestName' => $room->guest_name,
                    'guestPhone' => $room->guest_phone,
                    'status' => $room->status,
                    'assignedAdmin' => $room->admin ? [
                        'id' => $room->admin->id,
                        'name' => $room->admin->name,
                    ] : null,
                    'salesOrderId' => $room->sales_order_id,
                    'vehicle' => $vehicle,
                ],
                'messages' => $formattedMessages,
            ],
        ]);
    }

    /**
     * Admin mengirim balasan pesan.
     * Otomatis menetapkan admin_id = auth()->id(), mengubah status OPEN -> ACTIVE,
     * dan menandai pesan unread sebelumnya menjadi is_read = true (AC-07).
     */
    public function sendMessage(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'message' => 'required|string|min:1|max:1000',
        ], [
            'message.required' => 'Pesan tidak boleh kosong.',
            'message.max' => 'Maksimal 1000 karakter.',
        ]);

        $room = WebChatRoom::findOrFail($id);

        if ($room->status === 'OPEN') {
            $room->status = 'ACTIVE';
        }
        $room->admin_id = $request->user()->id;
        $room->last_message_at = now();
        $room->save();

        // Tandai seluruh pesan unread sebelumnya
        WebChatMessage::where('room_id', $room->id)
            ->where('sender_type', 'GUEST')
            ->where('is_read', false)
            ->update(['is_read' => true]);

        $cleanMsg = strip_tags(trim($validated['message']));
        $message = WebChatMessage::create([
            'room_id' => $room->id,
            'sender_type' => 'ADMIN',
            'sender_id' => $request->user()->id,
            'message' => $cleanMsg,
            'is_read' => true,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => [
                'id' => $message->id,
                'roomId' => $room->id,
                'senderType' => 'ADMIN',
                'senderName' => $request->user()->name . ' (Admin)',
                'message' => $message->message,
                'createdAt' => $message->created_at->toISOString(),
            ],
        ], 201);
    }

    /**
     * Menutup sesi percakapan secara permanen (soft-closure, AC-04).
     */
    public function closeRoom(Request $request, int $id): JsonResponse
    {
        $room = WebChatRoom::findOrFail($id);
        $room->status = 'CLOSED';
        $room->save();

        WebChatMessage::create([
            'room_id' => $room->id,
            'sender_type' => 'SYSTEM',
            'sender_id' => null,
            'message' => 'Diskusi ditutup oleh ' . $request->user()->name,
            'is_read' => true,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $room->id,
                'status' => 'CLOSED',
                'closedAt' => now()->toISOString(),
            ],
        ]);
    }

    /**
     * Mengonversi percakapan web chat menjadi Lead CRM resmi.
     */
    public function convertLead(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'priorityScore' => 'nullable|integer|min:1|max:100',
            'budgetRange' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:1000',
        ]);

        $room = WebChatRoom::with('vehicle')->findOrFail($id);

        // Buat atau cari customer berdasarkan no HP
        $customer = Customer::firstOrCreate(
            ['phone' => $room->guest_phone],
            [
                'full_name' => $room->guest_name,
                'address' => 'Prospek dari Web Chat Showroom',
            ]
        );

        $dateStr = now()->format('Ymd');
        $randNum = mt_rand(1000, 9999);
        $leadCode = "LEAD-{$dateStr}-{$randNum}";

        $lead = Lead::create([
            'lead_code' => $leadCode,
            'customer_id' => $customer->id,
            'assigned_sales_id' => $request->user()->id,
            'interested_vehicle_id' => $room->vehicle_id,
            'source' => 'ONLINE_INQUIRY',
            'status' => 'LEAD',
            'priority_score' => (int) ($validated['priorityScore'] ?? 80),
            'budget_range' => $validated['budgetRange'] ?? null,
            'notes' => $validated['notes'] ?? "Dikonversi dari Web Chat Room #{$room->id}",
        ]);

        $room->status = 'CONVERTED_LEAD';
        $room->admin_id = $request->user()->id;
        $room->save();

        WebChatMessage::create([
            'room_id' => $room->id,
            'sender_type' => 'SYSTEM',
            'sender_id' => null,
            'message' => "Diskusi telah dikonversi menjadi Prospek Lead #{$lead->lead_code} oleh {$request->user()->name}",
            'is_read' => true,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'leadId' => $lead->id,
                'customerName' => $customer->full_name,
                'customerPhone' => $customer->phone,
                'vehicleId' => $room->vehicle_id,
                'source' => 'ONLINE_INQUIRY',
                'assignedSalesId' => $request->user()->id,
                'roomStatus' => 'CONVERTED_LEAD',
            ],
        ]);
    }

    /**
     * Mengunduh laporan riwayat pesan dalam format CSV (AC-05).
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $query = WebChatRoom::with(['vehicle.variant.model.brand', 'admin', 'salesOrder']);

        if ($request->filled('startDate')) {
            $query->whereDate('created_at', '>=', $request->query('startDate'));
        }
        if ($request->filled('endDate')) {
            $query->whereDate('created_at', '<=', $request->query('endDate'));
        }

        $rooms = $query->orderBy('created_at', 'desc')->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="web-inquiries-export-' . now()->format('Y-m-d') . '.csv"',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function () use ($rooms) {
            $handle = fopen('php://output', 'w');
            // Menulis UTF-8 BOM untuk kompatibilitas Microsoft Excel
            fprintf($handle, chr(0xEF) . chr(0xBB) . chr(0xBF));

            fputcsv($handle, [
                'Tanggal',
                'ID Room',
                'Nama Customer',
                'No. WhatsApp',
                'Unit Mobil',
                'Status Diskusi',
                'Admin Penangan',
                'Status Konversi SPK',
            ]);

            foreach ($rooms as $r) {
                $unit = '-';
                if ($r->vehicle) {
                    $b = $r->vehicle->variant?->model?->brand?->name ?? '';
                    $m = $r->vehicle->variant?->model?->name ?? '';
                    $v = $r->vehicle->variant?->name ?? '';
                    $y = $r->vehicle->manufacture_year;
                    $unit = trim("{$b} {$m} {$v} {$y}");
                }

                $spkStatus = 'Belum Konversi';
                if ($r->sales_order_id) {
                    $spkStatus = 'SPK #' . ($r->salesOrder?->order_number ?? $r->sales_order_id);
                } elseif ($r->status === 'CONVERTED_LEAD') {
                    $spkStatus = 'Lead CRM';
                }

                fputcsv($handle, [
                    $r->created_at->format('Y-m-d H:i:s'),
                    $r->id,
                    $r->guest_name,
                    $r->guest_phone,
                    $unit,
                    $r->status,
                    $r->admin?->name ?? '-',
                    $spkStatus,
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }
}
