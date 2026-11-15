<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\TestDrive;
use App\Models\Vehicle;
use App\Services\TestDriveScheduleService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class PublicLeadCaptureController extends Controller
{
    public function __construct(
        protected TestDriveScheduleService $testDriveScheduleService
    ) {}

    /**
     * Penanganan Honeypot anti-bot untuk formulir publik.
     */
    protected function verifyBotProtection(Request $request): void
    {
        // Jika field honeypot terisi, penyerang adalah automated bot
        if ($request->filled('_hp_verification')) {
            abort(422, 'Deteksi bot keamanan aktif. Formulir dibatalkan.');
        }

        // Time-delta check jika parameter waktu render disertakan
        if ($request->filled('_form_rendered_at')) {
            $renderTime = (int) $request->input('_form_rendered_at');
            if (now()->timestamp - $renderTime < 1) {
                abort(422, 'Formulir disubmit terlalu cepat (indikasi otomatisasi).');
            }
        }
    }

    /**
     * Menerima permohonan informasi / konsultasi unit dari calon pembeli publik.
     */
    public function storeInquiry(Request $request): JsonResponse
    {
        $this->verifyBotProtection($request);

        $validated = $request->validate([
            'fullName' => 'required|string|max:150',
            'phone' => 'required|string|max:30',
            'email' => 'nullable|email|max:150',
            'vehicleId' => 'nullable|exists:vehicles,id',
            'message' => 'required|string|max:1000',
            'preferredContact' => 'nullable|in:WHATSAPP,PHONE,EMAIL',
        ]);

        // Cari atau buat profil prospek tanpa membuka data privat yang tersimpan sebelumnya
        $customer = Customer::firstOrCreate(
            ['phone' => $validated['phone']],
            [
                'full_name' => $validated['fullName'],
                'email' => $validated['email'] ?? null,
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        $dateStr = now()->format('Ymd');
        $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $leadCode = "LD-{$dateStr}-{$randSuffix}";
        $inquiryCode = "INQ-{$dateStr}-{$randSuffix}";

        // Terbitkan tiket Lead baru di CRM
        $lead = Lead::create([
            'lead_code' => $leadCode,
            'customer_id' => $customer->id,
            'interested_vehicle_id' => $validated['vehicleId'] ?? null,
            'source' => 'WEBSITE_CATALOG',
            'status' => 'INQUIRY',
            'notes' => "Pertanyaan via Showroom Publik: " . $validated['message'] . 
                       (isset($validated['preferredContact']) ? " [Kanal Kontak: {$validated['preferredContact']}]" : ''),
        ]);

        // Catat entri Inquiry
        Inquiry::create([
            'lead_id' => $lead->id,
            'subject' => "Pertanyaan Unit Showroom #{$inquiryCode}",
            'inquiry_notes' => $validated['message'],
            'source' => 'WEBSITE_CATALOG',
            'is_answered' => false,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Permintaan informasi Anda telah diterima oleh konsultan AutoMobil. Kami akan segera menghubungi Anda.',
            'data' => [
                'inquiryCode' => $inquiryCode,
                'leadCode' => $lead->lead_code,
                'status' => 'RECEIVED',
            ],
        ], 201);
    }

    /**
     * Menerima reservasi uji kendara (Test Drive) dari pengunjung publik.
     * Menegakkan Invariant Bisnis TC-DRV-01 (Buffer 2 jam & status AVAILABLE).
     */
    public function storeTestDrive(Request $request): JsonResponse
    {
        $this->verifyBotProtection($request);

        $validated = $request->validate([
            'fullName' => 'required|string|max:150',
            'phone' => 'required|string|max:30',
            'email' => 'nullable|email|max:150',
            'vehicleId' => 'required|exists:vehicles,id',
            'scheduledDate' => 'required|date|after:now',
            'driverLicenseNo' => 'required|string|min:8|max:50',
            'notes' => 'nullable|string|max:500',
        ]);

        $vehicle = Vehicle::findOrFail($validated['vehicleId']);

        if ($vehicle->status !== 'AVAILABLE') {
            return response()->json([
                'success' => false,
                'statusCode' => 409,
                'message' => "Armada unit kendaraan ini sedang tidak tersedia untuk test drive (Status: {$vehicle->status}).",
            ], 409);
        }

        $scheduledCarbon = Carbon::parse($validated['scheduledDate']);

        // Penegakan Invariant Bisnis TC-DRV-01: Jeda minimal 2 jam antar-sesi
        try {
            $this->testDriveScheduleService->validateTwoHourBuffer($vehicle->id, $scheduledCarbon);
        } catch (ConflictHttpException $e) {
            return response()->json([
                'success' => false,
                'statusCode' => 409,
                'message' => $e->getMessage(),
            ], 409);
        }

        $customer = Customer::firstOrCreate(
            ['phone' => $validated['phone']],
            [
                'full_name' => $validated['fullName'],
                'email' => $validated['email'] ?? null,
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        $dateStr = now()->format('Ymd');
        $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $bookingRef = "DRV-{$dateStr}-{$randSuffix}";

        $testDrive = TestDrive::create([
            'customer_id' => $customer->id,
            'vehicle_id' => $vehicle->id,
            'scheduled_date' => $scheduledCarbon,
            'status' => 'REQUESTED',
            'driver_license_no' => $validated['driverLicenseNo'],
            'sales_notes' => "Reservasi Test Drive Publik ({$bookingRef}). Catatan: " . ($validated['notes'] ?? '-'),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Jadwal uji kendara Anda telah berhasil diajukan. Tim representatif showroom akan mengonfirmasi kehadiran Anda.',
            'data' => [
                'bookingRef' => $bookingRef,
                'testDriveId' => $testDrive->id,
                'vehicleId' => $vehicle->id,
                'scheduledDate' => $scheduledCarbon->toIso8601String(),
                'status' => 'REQUESTED',
            ],
        ], 201);
    }
}

