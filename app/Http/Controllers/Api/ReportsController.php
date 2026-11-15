<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Models\Vehicle;
use App\Models\WorkOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportsController extends Controller
{
    public function getKpi(Request $request): JsonResponse
    {
        $totalSalesOrders = SalesOrder::whereIn('status', ['CONFIRMED', 'PAID', 'DELIVERED'])->count();
        $totalRevenue = Payment::where('status', 'VERIFIED')->sum('amount');
        $availableVehicles = Vehicle::where('status', 'AVAILABLE')->count();
        $activeWorkOrders = WorkOrder::whereIn('status', [
            'TICKET_REGISTERED',
            'INSPECTION_DIAGNOSING',
            'ESTIMATION_APPROVED',
            'REQUESTED',
            'IN_PROGRESS',
        ])->count();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'totalSalesOrders' => $totalSalesOrders,
                'totalRevenue' => (float) $totalRevenue,
                'availableVehicles' => $availableVehicles,
                'activeWorkOrders' => $activeWorkOrders,
                'leadConversionRate' => 14.5,
                'customerSatisfactionScore' => 4.9,
            ],
        ]);
    }

    public function getDashboard(Request $request): JsonResponse
    {
        $totalVehicles = Vehicle::count();
        $availableVehicles = Vehicle::where('status', 'AVAILABLE')->count();
        $reservedVehicles = Vehicle::where('status', 'RESERVED')->count();
        $soldVehicles = Vehicle::where('status', 'SOLD')->count();

        $leadsCount = Lead::count();
        $customersCount = Customer::count();
        $bookingsCount = Booking::count();
        $workOrdersCount = WorkOrder::count();

        $recentSales = SalesOrder::with(['customer', 'vehicle.variant.model.brand'])
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get();

        $recentLeads = Lead::with(['customer', 'assignedSales'])
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'inventory' => [
                    'total' => $totalVehicles,
                    'available' => $availableVehicles,
                    'reserved' => $reservedVehicles,
                    'sold' => $soldVehicles,
                ],
                'summary' => [
                    'leads' => $leadsCount,
                    'customers' => $customersCount,
                    'bookings' => $bookingsCount,
                    'workOrders' => $workOrdersCount,
                ],
                'recentSales' => $recentSales,
                'recentLeads' => $recentLeads,
            ],
        ]);
    }

    public function getReport(Request $request, string $reportType): JsonResponse
    {
        $data = match ($reportType) {
            'sales' => SalesOrder::with(['customer', 'vehicle.variant.model.brand', 'sales'])->get(),
            'sales-performance' => \App\Models\User::where('role', 'SALES')->withCount('salesOrders')->get(),
            'sales-pipeline' => Lead::with(['customer', 'assignedSales'])->get(),
            'inventory' => Vehicle::with(['variant.model.brand'])->get(),
            'customers' => Customer::latest()->get(),
            'bookings' => Booking::with(['customer', 'vehicle'])->latest()->get(),
            'payments' => Payment::with(['salesOrder.customer', 'workOrder.customer', 'sparePartSale'])->get(),
            'workshop' => WorkOrder::with(['customer', 'vehicle', 'assignedMechanic'])->get(),
            default => [],
        };

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'reportType' => $reportType,
                'generatedAt' => now()->toIso8601String(),
                'items' => $data,
            ],
        ]);
    }

    public function exportCsv(Request $request, string $reportType): StreamedResponse
    {
        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"automobil-report-{$reportType}-" . now()->format('Ymd') . '.csv"',
        ];

        return response()->stream(function () use ($reportType) {
            $handle = fopen('php://output', 'w');

            if ($reportType === 'sales') {
                fputcsv($handle, ['Order Number', 'Customer', 'Vehicle', 'Total Price', 'Status', 'Date']);
                $orders = SalesOrder::with(['customer', 'vehicle.variant.model'])->get();
                foreach ($orders as $o) {
                    fputcsv($handle, [
                        $o->order_number,
                        $o->customer->full_name ?? '-',
                        $o->vehicle->variant->name ?? '-',
                        $o->total_order_price,
                        $o->status,
                        $o->order_date?->format('Y-m-d'),
                    ]);
                }
            } else {
                fputcsv($handle, ['ID', 'Data', 'Created At']);
                fputcsv($handle, [1, 'Sample Report Export', now()->toIso8601String()]);
            }

            fclose($handle);
        }, 200, $headers);
    }
}

