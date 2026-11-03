<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\CustomerWishlist;
use App\Models\Lead;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Support\Facades\DB;

/**
 * Service pengelola prospek (Leads), pipeline penjualan, penugasan staf, dan pencocokan mobil idaman (CRM).
 */
class CrmLeadService
{
    /**
     * Membuat prospek (Lead) baru lengkap dengan lead code otomatis.
     */
    public function createLead(array $data, User $currentUser): Lead
    {
        $dateStr = now()->format('Ymd');
        $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $leadCode = "LD-{$dateStr}-{$randSuffix}";

        return Lead::create(array_merge($data, [
            'lead_code' => $leadCode,
            'assigned_sales_id' => $data['assigned_sales_id'] ?? ($currentUser->role === 'SALES' ? $currentUser->id : null),
        ]))->load(['customer', 'assignedSales', 'interestedVehicle.variant.model.brand']);
    }

    /**
     * Pendaftaran kilat tamu showroom langsung (Quick Walk-in).
     */
    public function createQuickWalkIn(array $data, User $currentUser): Lead
    {
        return DB::transaction(function () use ($data, $currentUser) {
            $customer = Customer::firstOrCreate(
                ['phone' => $data['phone']],
                [
                    'full_name' => $data['full_name'],
                    'email' => $data['email'] ?? null,
                    'classification' => 'INDIVIDUAL_REGULAR',
                ]
            );

            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $leadCode = "LD-{$dateStr}-{$randSuffix}";

            return Lead::create([
                'lead_code' => $leadCode,
                'customer_id' => $customer->id,
                'assigned_sales_id' => $currentUser->role === 'SALES' ? $currentUser->id : null,
                'interested_vehicle_id' => $data['interested_vehicle_id'] ?? null,
                'source' => 'WALK_IN',
                'status' => 'CONTACTED',
                'priority_score' => 2, // Warm lead
                'notes' => $data['notes'] ?? 'Registrasi kilat via resepsionis showroom',
            ])->load(['customer', 'assignedSales', 'interestedVehicle']);
        });
    }

    /**
     * Penugasan otomatis prospek bergilir ke staf Sales aktif (Round-Robin).
     */
    public function roundRobinAssign(int $leadId): Lead
    {
        return DB::transaction(function () use ($leadId) {
            $lead = Lead::findOrFail($leadId);

            $salesUsers = User::where('role', 'SALES')
                ->where('is_active', true)
                ->withCount('assignedLeads')
                ->orderBy('assigned_leads_count', 'asc')
                ->get();

            if ($salesUsers->isNotEmpty()) {
                $chosenSales = $salesUsers->first();
                $lead->update(['assigned_sales_id' => $chosenSales->id]);
            }

            return $lead->load(['customer', 'assignedSales']);
        });
    }

    /**
     * Engine pencocokan otomatis mobil idaman konsumen (Wishlist Matching).
     */
    public function matchWishlistVehicles(?int $wishlistId = null): array
    {
        $query = CustomerWishlist::with(['customer', 'desiredBrand', 'desiredModel']);
        if ($wishlistId) {
            $query->where('id', $wishlistId);
        } else {
            $query->where('is_matched', false);
        }

        $wishlists = $query->get();
        $results = [];

        foreach ($wishlists as $wishlist) {
            $vehicleQuery = Vehicle::with(['variant.model.brand'])->where('status', 'AVAILABLE');

            if ($wishlist->desired_brand_id) {
                $vehicleQuery->whereHas('variant.model', function ($q) use ($wishlist) {
                    $q->where('brand_id', $wishlist->desired_brand_id);
                });
            }

            if ($wishlist->desired_model_id) {
                $vehicleQuery->whereHas('variant', function ($q) use ($wishlist) {
                    $q->where('model_id', $wishlist->desired_model_id);
                });
            }

            if ($wishlist->max_budget) {
                $vehicleQuery->where('price', '<=', $wishlist->max_budget);
            }

            $matchedCars = $vehicleQuery->get();
            if ($matchedCars->isNotEmpty()) {
                $first = $matchedCars->first();
                $wishlist->update([
                    'is_matched' => true,
                    'matched_vehicle_id' => $first->id,
                ]);
            }

            $results[] = [
                'wishlist' => $wishlist,
                'matchedVehicles' => $matchedCars,
            ];
        }

        return $results;
    }

    /**
     * Ringkasan pipeline CRM.
     */
    public function getPipelineSummary(): array
    {
        $stages = ['LEAD', 'INQUIRY', 'CONTACTED', 'INTERESTED', 'NEGOTIATION', 'BOOKING', 'SOLD', 'LOST'];
        $counts = [];

        foreach ($stages as $stage) {
            $counts[$stage] = Lead::where('status', $stage)->count();
        }

        $totalLeads = Lead::count();
        $hotDeals = Lead::where('priority_score', '>=', 3)->count();

        return [
            'stages' => $counts,
            'totalLeads' => $totalLeads,
            'hotDealsCount' => $hotDeals,
        ];
    }

    /**
     * Mengungkap nomor telepon asli dan mencatat audit log sesuai amanat UU PDP.
     */
    public function revealLeadContact(int $id, User $currentUser, ?string $ipAddress = null): array
    {
        $lead = Lead::with('customer')->findOrFail($id);

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'VIEW_CUSTOMER_PHONE',
            'module' => 'CRM_PDP',
            'record_id' => $id,
            'payload' => json_encode([
                'customerId' => $lead->customer_id,
                'customerName' => $lead->customer?->full_name,
            ]),
            'ip_address' => $ipAddress ?? request()->ip(),
        ]);

        return [
            'phone' => $lead->customer?->phone,
            'fullName' => $lead->customer?->full_name,
        ];
    }
}

