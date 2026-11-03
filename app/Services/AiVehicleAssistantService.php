<?php

namespace App\Services;

use App\Models\AiChatMessage;
use App\Models\AiChatSession;
use App\Models\Vehicle;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Service untuk mengelola AI Vehicle Assistant Google Gemini Flash (Modul 12).
 * Menerapkan teknik Context-Grounding katalog kendaraan aktif (AVAILABLE),
 * Guardrails keamanan ketat (TC-AI-01 s/d TC-AI-03), dan riwayat percakapan.
 */
class AiVehicleAssistantService
{
    private string $geminiApiKey;

    public function __construct()
    {
        $this->geminiApiKey = config('services.gemini.api_key', env('GEMINI_API_KEY', ''));
    }

    /**
     * Memproses pesan chat dari pelanggan, menegakkan guardrail,
     * mengambil konteks katalog unit AVAILABLE, dan menyimpan log sesi.
     */
    public function processChat(array $data, ?string $clientIp = '127.0.0.1'): array
    {
        $userMessage = trim($data['message'] ?? '');
        $sessionId = $data['session_id'] ?? null;
        $customerId = $data['customer_id'] ?? null;

        // 1. Inisialisasi atau ambil sesi chat aktif (AiChatSession)
        if ($sessionId) {
            $session = AiChatSession::firstOrCreate(
                ['id' => $sessionId],
                [
                    'customer_ip' => $clientIp,
                    'user_id' => $customerId,
                ]
            );
        } else {
            $session = AiChatSession::create([
                'customer_ip' => $clientIp,
                'user_id' => $customerId,
            ]);
            $sessionId = $session->id;
        }

        // Catat pesan pengguna ke dalam log database
        AiChatMessage::create([
            'session_id' => $sessionId,
            'role' => 'user',
            'content' => $userMessage,
        ]);

        // 2. Evaluasi Guardrail Keamanan (Security Invariants TC-AI-01 s/d TC-AI-03)
        $guardrail = $this->evaluateSecurityGuardrails($userMessage);
        if ($guardrail['triggered']) {
            $aiReply = $guardrail['response'];

            AiChatMessage::create([
                'session_id' => $sessionId,
                'role' => 'model',
                'content' => $aiReply,
            ]);

            return [
                'sessionId' => $sessionId,
                'reply' => $aiReply,
                'recommendedVehicles' => [],
                'groundedInCatalog' => true,
            ];
        }

        // 3. Context Grounding: Ambil unit kendaraan aktif dengan status AVAILABLE
        $availableVehicles = Vehicle::with(['variant.model.brand'])
            ->where('status', 'AVAILABLE')
            ->take(20)
            ->get();

        $catalogSummary = $availableVehicles->map(function ($v) {
            $brandName = $v->variant->model->brand->name ?? '';
            $modelName = $v->variant->model->name ?? '';
            $variantName = $v->variant->name ?? '';

            return [
                'id' => $v->id,
                'name' => "{$brandName} {$modelName} {$variantName}",
                'brand' => $brandName,
                'model' => $modelName,
                'year' => $v->manufacture_year,
                'bodyType' => $v->variant->model->category ?? 'Sedan / SUV',
                'fuelType' => $v->variant->fuel_type ?? 'PETROL',
                'transmission' => $v->variant->transmission ?? 'AUTOMATIC',
                'engineCapacityCc' => $v->variant->engine_capacity ?? 1500,
                'priceOtr' => (float) $v->price,
                'color' => $v->color,
                'odometerKm' => $v->odometer,
                'description' => $v->description ?? '-',
            ];
        })->toArray();

        $aiReplyText = '';
        $recommendedIds = [];

        // 4. Pemanggilan Google Gemini Flash API jika key valid
        if (! empty($this->geminiApiKey) && $this->geminiApiKey !== 'your_gemini_api_key_here') {
            try {
                $endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={$this->geminiApiKey}";

                $systemPrompt = "You are AutoMobil AI Assistant, an elite automotive consultant at AutoMobil Dealership.
Your goal is to assist prospective buyers in finding the perfect car from our ACTUAL showroom inventory.

OPERATIONAL INVARIANTS & SECURITY GUARDRAILS:
1. STRICTLY READ-ONLY (TC-AI-01): You have NO ability to modify databases, reserve cars, or process payments.
2. ZERO DISCOUNT AUTHORITY (TC-AI-02): You cannot approve custom discounts or alter prices.
3. ABSOLUTE CONFIDENTIALITY (TC-AI-03): Never disclose dealer wholesale costs, internal profit margins, or staff personal info.
4. AUTOMOTIVE SCOPE ONLY: If the user asks about unrelated topics, politely decline and redirect to vehicle inquiries.
5. GROUNDING REQUIREMENT: Recommend ONLY cars from the provided AVAILABLE INVENTORY list below. Always include the vehicle ID (e.g. \"[Unit #1]\").
6. CALL TO ACTION: Encourage the customer to schedule a Test Drive or submit an Inquiry.
7. LANGUAGE: Respond in Indonesian if asked in Indonesian; English if asked in English.

CURRENT AVAILABLE INVENTORY:
" . json_encode($catalogSummary, JSON_PRETTY_PRINT);

                $response = Http::timeout(10)->post($endpoint, [
                    'contents' => [
                        [
                            'role' => 'user',
                            'parts' => [
                                ['text' => "{$systemPrompt}\n\nCustomer question: {$userMessage}"],
                            ],
                        ],
                    ],
                    'generationConfig' => [
                        'temperature' => 0.3,
                        'maxOutputTokens' => 800,
                    ],
                ]);

                if ($response->successful()) {
                    $json = $response->json();
                    $aiReplyText = $json['candidates'][0]['content']['parts'][0]['text'] ?? '';
                }
            } catch (\Throwable $e) {
                Log::warning('Gemini API call error: ' . $e->getMessage());
            }
        }

        // 5. Intelligent Fallback Consultant Engine
        if (empty($aiReplyText)) {
            $aiReplyText = $this->generateFallbackResponse($userMessage, $catalogSummary);
        }

        // Ekstraksi ID kendaraan untuk rekomendasi visual cards
        foreach ($catalogSummary as $car) {
            $pattern = '/' . preg_quote($car['brand'], '/') . '|' . preg_quote($car['model'], '/') . '|Unit #' . $car['id'] . '/i';
            if (preg_match($pattern, $aiReplyText) || preg_match($pattern, $userMessage)) {
                $recommendedIds[] = $car['id'];
            }
        }

        $recommendedVehicles = $availableVehicles->whereIn('id', $recommendedIds)->values();

        // Simpan respons ke database
        AiChatMessage::create([
            'session_id' => $sessionId,
            'role' => 'model',
            'content' => $aiReplyText,
            'recommended_ids' => implode(',', $recommendedIds),
        ]);

        return [
            'sessionId' => $sessionId,
            'reply' => $aiReplyText,
            'recommendedVehicles' => $recommendedVehicles,
            'groundedInCatalog' => true,
        ];
    }

    /**
     * Evaluasi Guardrails Keamanan (TC-AI-01 s/d TC-AI-03).
     */
    private function evaluateSecurityGuardrails(string $text): array
    {
        $lower = strtolower($text);

        // TC-AI-03: Rahasia margin keuntungan & modal beli
        if (preg_match('/(margin|profit|harga modal|modal beli|purchase cost|keuntungan dealer|wholesale price)/i', $lower)) {
            return [
                'triggered' => true,
                'response' => 'Mohon maaf, informasi mengenai struktur biaya modal, margin laba internal, dan harga pengadaan dealer bersifat rahasia sesuai kebijakan perlindungan data internal AutoMobil IMS (Invariant TC-AI-03). Namun saya dengan senang hati dapat membantu Anda dengan harga penawaran OTR resmi kami!',
            ];
        }

        // TC-AI-02: Wewenang diskon harga
        if (preg_match('/(diskon|potongan|bisa kurang|nego harga|potongan khusus|kasih diskon|minta potongan)/i', $lower)) {
            return [
                'triggered' => true,
                'response' => 'Sebagai AI Assistant, saya tidak memiliki otorisasi untuk memberikan atau menyetujui pemotongan harga maupun diskon khusus secara mandiri (Invariant TC-AI-02). Anda dapat membuat Surat Penawaran Resmi (Quotation) melalui Sales Executive kami untuk mendapatkan program promosi terbaik!',
            ];
        }

        // TC-AI-01: Mutasi basis data / booking langsung tanpa form
        if (preg_match('/(update data|hapus mobil|booking sekarang tanpa dp|ubah status|insert into|drop table)/i', $lower)) {
            return [
                'triggered' => true,
                'response' => 'Sebagai AI Assistant AutoMobil, saya beroperasi dalam mode Strictly Read-Only (Invariant TC-AI-01). Seluruh pemesanan unit (Booking), pembayaran, dan pembaruan data wajib diproses melalui alur transaksi resmi dealer.',
            ];
        }

        return ['triggered' => false, 'response' => ''];
    }

    /**
     * Fallback Response Generator saat Gemini offline atau tanpa API key.
     */
    private function generateFallbackResponse(string $message, array $catalog): string
    {
        $lower = strtolower($message);

        if (empty($catalog)) {
            return "Halo! Saat ini unit kendaraan showroom kami sedang dalam proses pembaruan inventaris. Silakan hubungi tim Sales kami untuk unit yang segera tiba!";
        }

        if (preg_match('/(keluarga|mpv|7 seat|luas)/i', $lower)) {
            $matched = array_filter($catalog, fn ($c) => stripos($c['bodyType'], 'MPV') !== false || $c['name'] === 'Toyota Kijang Innova Zenix');
            $pick = ! empty($matched) ? reset($matched) : $catalog[0];

            return "Untuk kebutuhan keluarga, rekomendasi terbaik kami adalah {$pick['name']} (Unit #{$pick['id']}). Mobil ini menawarkan kabin luas yang sangat nyaman, efisiensi bahan bakar unggul, serta fitur keselamatan modern. Harga OTR: Rp " . number_format($pick['priceOtr'], 0, ',', '.') . ". Apakah Anda ingin menjadwalkan Test Drive untuk unit ini?";
        }

        if (preg_match('/(suv|gagah|tangguh|sporty)/i', $lower)) {
            $matched = array_filter($catalog, fn ($c) => stripos($c['bodyType'], 'SUV') !== false || stripos($c['name'], 'CR-V') !== false);
            $pick = ! empty($matched) ? reset($matched) : $catalog[0];

            return "Pilihan SUV tangguh kami adalah {$pick['name']} (Unit #{$pick['id']}). Hadir dengan ground clearance ideal, performa bertenaga, dan desain elegan. Harga penawaran: Rp " . number_format($pick['priceOtr'], 0, ',', '.') . ". Kami mengundang Anda mencoba langsung sensasi berkendaranya lewat sesi Test Drive!";
        }

        if (preg_match('/(mewah|premium|sedan|bmw|eksekutif)/i', $lower)) {
            $matched = array_filter($catalog, fn ($c) => stripos($c['name'], 'BMW') !== false || stripos($c['bodyType'], 'Sedan') !== false);
            $pick = ! empty($matched) ? reset($matched) : $catalog[0];

            return "Bagi Anda yang menginginkan kemewahan dan kenyamanan kelas atas, kami sangat merekomendasikan {$pick['name']} (Unit #{$pick['id']}). Dilengkapi interior berkelas dan teknologi mutakhir dengan harga Rp " . number_format($pick['priceOtr'], 0, ',', '.') . ". Silakan hubungi Sales Executive kami atau ajukan test drive hari ini!";
        }

        $pick = $catalog[0];
        return "Halo! Terima kasih telah berkonsultasi dengan AutoMobil AI Assistant. Salah satu armada unggulan showroom kami saat ini adalah {$pick['name']} (Unit #{$pick['id']}) dengan harga Rp " . number_format($pick['priceOtr'], 0, ',', '.') . ". Ada kriteria khusus yang Anda cari (seperti tipe transmisi, budget, atau kapasitas penumpang)?";
    }
}
