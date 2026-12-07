<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DashboardOverviewService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class ReportsController extends Controller
{
    public function __construct(
        protected DashboardOverviewService $dashboardOverviewService
    ) {}

    public function getDashboard(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user || $user->role === 'CUSTOMER' || !in_array($user->role, DashboardOverviewService::STAFF_ROLES, true)) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Akses ringkasan staf tidak diizinkan.',
            ], 403);
        }

        try {
            $data = $this->dashboardOverviewService->getForUser($user);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => $data,
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => $e->getMessage(),
            ], 403);
        }
    }
}
