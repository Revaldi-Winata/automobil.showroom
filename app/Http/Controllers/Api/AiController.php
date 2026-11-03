<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AiChatMessage;
use App\Models\AiChatSession;
use App\Models\Vehicle;
use App\Services\AiVehicleAssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiController extends Controller
{
    public function __construct(
        protected AiVehicleAssistantService $aiService
    ) {}

    public function chat(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => 'required|string',
            'sessionId' => 'nullable|string',
            'customerId' => 'nullable|integer',
        ]);

        $data = [
            'message' => $validated['message'],
            'session_id' => $validated['sessionId'] ?? null,
            'customer_id' => $validated['customerId'] ?? ($request->user()?->customerProfile?->id ?? null),
        ];

        $result = $this->aiService->processChat($data, $request->ip());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $result,
        ]);
    }

    public function compare(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'vehicleIds' => 'required|array|min:2|max:4',
            'vehicleIds.*' => 'integer|exists:vehicles,id',
        ]);

        $vehicles = Vehicle::with(['variant.model.brand'])
            ->whereIn('id', $validated['vehicleIds'])
            ->get();

        if ($vehicles->count() < 2) {
            return response()->json([
                'success' => false,
                'statusCode' => 404,
                'message' => 'Data unit kendaraan untuk komparasi tidak lengkap.',
            ], 404);
        }

        $comparisonMatrix = $vehicles->map(function (Vehicle $v) {
            $price = (float) $v->price;
            $estDownPayment20 = $price * 0.2;
            $principal = $price - $estDownPayment20;
            $totalInterest = $principal * 0.08 * 3; // 8% p.a. tenor 3 tahun
            $estMonthlyInstallment36 = ($principal + $totalInterest) / 36;

            $brandName = $v->variant?->model?->brand?->name ?? '';
            $modelName = $v->variant?->model?->name ?? '';
            $variantName = $v->variant?->name ?? '';
            $fullName = trim("{$brandName} {$modelName} {$variantName}");

            $isLuxury = str_contains(strtolower($brandName), 'bmw') || str_contains(strtolower($brandName), 'mercedes');

            return [
                'vehicleId' => $v->id,
                'vin' => $v->vin,
                'name' => $fullName,
                'brand' => $brandName,
                'model' => $modelName,
                'variant' => $variantName,
                'manufactureYear' => (int) $v->manufacture_year,
                'color' => $v->color,
                'status' => $v->status,
                'pricing' => [
                    'priceOtr' => $price,
                    'estDownPayment20' => (int) round($estDownPayment20),
                    'estMonthlyInstallment36' => (int) round($estMonthlyInstallment36),
                ],
                'technicalSpecs' => [
                    'transmission' => $v->variant?->transmission ?? 'AUTOMATIC',
                    'fuelType' => $v->variant?->fuel_type ?? 'PETROL',
                    'engineCapacityCc' => (int) ($v->variant?->engine_capacity ?? 1500),
                    'odometerKm' => (int) $v->odometer,
                ],
                'suitabilityNotes' => $isLuxury
                    ? 'Kendaraan eksekutif premium dengan kenyamanan maksimal dan performa tinggi.'
                    : 'Pilihan armada andal dan efisien untuk kebutuhan mobilitas harian serta keluarga.',
            ];
        })->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'totalCompared' => $comparisonMatrix->count(),
                'vehicles' => $comparisonMatrix,
                'recommendationSummary' => 'Komparasi antara ' . $comparisonMatrix->pluck('name')->implode(' vs ') . ' siap dipertimbangkan. Anda dapat langsung menjadwalkan Test Drive untuk merasakan performa kemudi unit pilihan Anda.',
            ],
        ]);
    }

    public function history(Request $request, string $sessionId): JsonResponse
    {
        $session = AiChatSession::with('messages')->find($sessionId);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $session ? ($session->relationLoaded('messages') ? $session->messages : []) : [],
            'session' => $session,
        ]);
    }
}

