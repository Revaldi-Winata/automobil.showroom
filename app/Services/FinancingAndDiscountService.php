<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\FinancingApplication;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Service pengelola penawaran harga, persetujuan diskon, dan kalkulasi simulasi pembiayaan.
 * Menegakkan Invariant Bisnis TC-FIN-01:
 * - Staf Sales biasa hanya berhak menyetujui diskon maksimal Rp 5.000.000 (status langsung ISSUED).
 * - Diskon di atas Rp 5.000.000 yang diajukan staf Sales berstatus DRAFT dan wajib persetujuan Sales Manager.
 * - Sales Manager dan Admin berhak langsung menerbitkan penawaran diskon besar (ISSUED).
 */
class FinancingAndDiscountService
{
    /** Ambang batas diskon otomatis staf sales tanpa persetujuan manager (Rp 5.000.000) */
    public const MAX_SALES_DISCOUNT_THRESHOLD = 5000000;

    /**
     * Menerbitkan surat penawaran harga (Quotation) dengan evaluasi invariant TC-FIN-01.
     */
    public function createQuotation(array $data, User $currentUser): Quotation
    {
        $lead = Lead::findOrFail($data['lead_id']);
        $vehicle = Vehicle::findOrFail($data['vehicle_id']);

        $vehiclePrice = isset($data['vehicle_price']) ? (float) $data['vehicle_price'] : (float) $vehicle->price;
        $discountAmount = isset($data['discount_amount']) ? (float) $data['discount_amount'] : 0;
        $estimatedTradeIn = isset($data['estimated_trade_in']) ? (float) $data['estimated_trade_in'] : 0;

        $netQuotation = $vehiclePrice - $discountAmount - $estimatedTradeIn;
        if ($netQuotation < 0) {
            throw new BadRequestHttpException('Nilai akhir penawaran harga (netQuotation) tidak boleh kurang dari 0.');
        }

        // Penerapan Invariant TC-FIN-01
        $initialStatus = 'ISSUED';
        if ($discountAmount > self::MAX_SALES_DISCOUNT_THRESHOLD) {
            if ($currentUser->role === 'SALES') {
                $initialStatus = 'DRAFT';
            } elseif (in_array($currentUser->role, ['SALES_MANAGER', 'ADMIN', 'MANAGEMENT'], true)) {
                $initialStatus = 'ISSUED';
            }
        }

        $dateStr = now()->format('Ymd');
        $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $quotationNumber = "QT-{$dateStr}-{$randSuffix}";

        $validUntil = isset($data['valid_until'])
            ? $data['valid_until']
            : now()->addDays(14);

        $quotation = Quotation::create([
            'quotation_number' => $quotationNumber,
            'lead_id' => $lead->id,
            'vehicle_id' => $vehicle->id,
            'vehicle_price' => $vehiclePrice,
            'discount_amount' => $discountAmount,
            'estimated_trade_in' => $estimatedTradeIn,
            'net_quotation' => $netQuotation,
            'status' => $initialStatus,
            'valid_until' => $validUntil,
            'notes' => $data['notes'] ?? null,
        ]);

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'CREATE_QUOTATION',
            'module' => 'SALES',
            'record_id' => $quotation->id,
            'payload' => json_encode([
                'quotationNumber' => $quotationNumber,
                'discountAmount' => $discountAmount,
                'status' => $initialStatus,
                'exceedsThreshold' => $discountAmount > self::MAX_SALES_DISCOUNT_THRESHOLD,
            ]),
            'ip_address' => request()->ip(),
        ]);

        return $quotation->load(['lead.customer', 'vehicle.variant.model.brand']);
    }

    /**
     * Menyetujui diskon penawaran harga oleh Sales Manager (TC-FIN-01).
     */
    public function approveQuotation(int $id, ?string $approvalNotes, User $manager): Quotation
    {
        if (! in_array($manager->role, ['SALES_MANAGER', 'ADMIN', 'MANAGEMENT'], true)) {
            throw new AccessDeniedHttpException('Hanya Sales Manager atau Admin yang berhak menyetujui diskon khusus.');
        }

        $quotation = Quotation::findOrFail($id);

        if ($quotation->status !== 'DRAFT') {
            throw new BadRequestHttpException("Hanya penawaran berstatus DRAFT yang dapat disetujui (Status saat ini: {$quotation->status}).");
        }

        $updatedNotes = $approvalNotes
            ? ($quotation->notes ? "{$quotation->notes}\n[Approved by {$manager->full_name}] {$approvalNotes}" : "[Approved by {$manager->full_name}] {$approvalNotes}")
            : $quotation->notes;

        $quotation->update([
            'status' => 'ISSUED',
            'notes' => $updatedNotes,
        ]);

        AuditLog::create([
            'user_id' => $manager->id,
            'action' => 'APPROVE_QUOTATION_DISCOUNT',
            'module' => 'SALES',
            'record_id' => $quotation->id,
            'payload' => json_encode([
                'discountAmount' => $quotation->discount_amount,
                'approvedBy' => $manager->full_name,
            ]),
            'ip_address' => request()->ip(),
        ]);

        return $quotation->load(['lead.customer', 'vehicle.variant.model.brand']);
    }

    /**
     * Menolak penawaran harga / dispensasi diskon oleh Sales Manager.
     */
    public function rejectQuotation(int $id, ?string $rejectionNotes, User $manager): Quotation
    {
        if (! in_array($manager->role, ['SALES_MANAGER', 'ADMIN', 'MANAGEMENT'], true)) {
            throw new AccessDeniedHttpException('Hanya Sales Manager atau Admin yang berhak menolak penawaran khusus.');
        }

        if (empty($rejectionNotes) || mb_strlen(trim($rejectionNotes)) < 5) {
            throw ValidationException::withMessages([
                'rejectionNotes' => ['Alasan penolakan wajib diisi minimal 5 karakter.'],
            ]);
        }

        $quotation = Quotation::findOrFail($id);

        $updatedNotes = $rejectionNotes
            ? ($quotation->notes ? "{$quotation->notes}\n[Rejected by {$manager->full_name}] {$rejectionNotes}" : "[Rejected by {$manager->full_name}] {$rejectionNotes}")
            : $quotation->notes;

        $quotation->update([
            'status' => 'REJECTED',
            'notes' => $updatedNotes,
        ]);

        AuditLog::create([
            'user_id' => $manager->id,
            'action' => 'REJECT_QUOTATION_DISCOUNT',
            'module' => 'SALES',
            'record_id' => $quotation->id,
            'payload' => json_encode([
                'discountAmount' => $quotation->discount_amount,
                'rejectedBy' => $manager->full_name,
                'notes' => $rejectionNotes,
            ]),
            'ip_address' => request()->ip(),
        ]);

        return $quotation->load(['lead.customer', 'vehicle.variant.model.brand']);
    }

    /**
     * Simulasi perhitungan kredit otomotif (angsuran per bulan).
     */
    public function calculateSimulation(array $params): array
    {
        $vehiclePrice = (float) $params['vehicle_price'];
        $downPaymentPercentage = (float) $params['down_payment_percentage'];
        $tenorMonths = (int) $params['tenor_months'];
        $annualInterestRate = (float) $params['annual_interest_rate'];

        $downPayment = round($vehiclePrice * ($downPaymentPercentage / 100), 2);
        $principal = $vehiclePrice - $downPayment;
        $totalInterest = round($principal * ($annualInterestRate / 100) * ($tenorMonths / 12), 2);
        $totalFinanced = $principal + $totalInterest;
        $monthlyCost = round($totalFinanced / $tenorMonths, 2);

        return [
            'vehiclePrice' => $vehiclePrice,
            'downPaymentPercentage' => $downPaymentPercentage,
            'downPayment' => $downPayment,
            'principal' => $principal,
            'tenorMonths' => $tenorMonths,
            'annualInterestRate' => $annualInterestRate,
            'totalInterest' => $totalInterest,
            'estimatedMonthlyCost' => $monthlyCost,
            'totalFinanced' => $totalFinanced,
        ];
    }
}

