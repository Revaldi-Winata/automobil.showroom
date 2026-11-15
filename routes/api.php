<?php

use App\Http\Controllers\Api\AfterSalesController;
use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CrmController;
use App\Http\Controllers\Api\FinancingController;
use App\Http\Controllers\Api\MasterDataController;
use App\Http\Controllers\Api\MechanicController;
use App\Http\Controllers\Api\PaymentsController;
use App\Http\Controllers\Api\ProcurementsController;
use App\Http\Controllers\Api\Public\PublicCatalogController;
use App\Http\Controllers\Api\Public\PublicLeadCaptureController;
use App\Http\Controllers\Api\ReportsController;
use App\Http\Controllers\Api\SalesController;
use App\Http\Controllers\Api\SparePartsController;
use App\Http\Controllers\Api\TestDrivesController;
use App\Http\Controllers\Api\TradeInController;
use App\Http\Controllers\Api\UsersController;
use App\Http\Controllers\Api\VehiclesController;
use App\Http\Controllers\Api\WorkshopController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| AutoMobil IMS - RESTful API Routes
|--------------------------------------------------------------------------
|
| Rute API terstruktur untuk seluruh modul operasional dealer AutoMobil IMS.
| Mendukung autentikasi Bearer Token (Sanctum) dan Stateful Session Cookie (CSRF).
|
*/

// ==========================================
// 1. PUBLIC ROUTES
// ==========================================
Route::prefix('public')->group(function () {
    // Read-only catalog with 60 req/min rate limiting
    Route::middleware(['throttle:60,1'])->group(function () {
        Route::get('/vehicles', [PublicCatalogController::class, 'index']);
        Route::get('/vehicles/{slug_or_id}', [PublicCatalogController::class, 'show']);
        Route::get('/filters', [PublicCatalogController::class, 'filterMetadata']);
        Route::get('/featured-vehicles', [PublicCatalogController::class, 'featured']);
    });

    // Public lead generation & booking with 10 req/min rate limiting + anti-bot honeypot
    Route::middleware(['throttle:10,1'])->group(function () {
        Route::post('/inquiries', [PublicLeadCaptureController::class, 'storeInquiry']);
        Route::post('/test-drives', [PublicLeadCaptureController::class, 'storeTestDrive']);
    });
});

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/register', [AuthController::class, 'register']);
});

// Master Data & Public Catalog
Route::get('/brands', [MasterDataController::class, 'getBrands']);
Route::get('/models', [MasterDataController::class, 'getModels']);
Route::get('/variants', [MasterDataController::class, 'getVariants']);
Route::get('/vehicles', [VehiclesController::class, 'index']);
Route::get('/vehicles/{id}', [VehiclesController::class, 'show']);

// Public AI Assistant & Finance Simulation
Route::post('/ai/chat', [AiController::class, 'chat']);
Route::post('/ai/compare', [AiController::class, 'compare']);
Route::get('/ai/history/{sessionId}', [AiController::class, 'history']);
Route::get('/ai/sessions/{sessionId}', [AiController::class, 'history']);
Route::post('/financing/calculate-simulation', [FinancingController::class, 'calculateSimulation']);

// Public inquiries & quick requests
Route::post('/crm/inquiries', [CrmController::class, 'createInquiry']);

// ==========================================
// 2. AUTHENTICATED ROUTES (Sanctum)
// ==========================================
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::patch('/auth/profile', [AuthController::class, 'updateProfile']);
    Route::patch('/auth/password', [AuthController::class, 'updatePassword']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // --- User Management (Admin Only) ---
    Route::middleware('role:ADMIN,MANAGEMENT')->group(function () {
        Route::get('/users', [UsersController::class, 'index']);
        Route::post('/users', [UsersController::class, 'store']);
        Route::patch('/users/{id}', [UsersController::class, 'update']);
    });

    // --- Master Data Mutation ---
    Route::post('/brands', [MasterDataController::class, 'createBrand']);
    Route::post('/models', [MasterDataController::class, 'createModel']);
    Route::post('/variants', [MasterDataController::class, 'createVariant']);

    // --- Vehicles & Inventory Mutation ---
    Route::post('/vehicles', [VehiclesController::class, 'store']);
    Route::patch('/vehicles/{id}/status', [VehiclesController::class, 'updateStatus']);
    Route::post('/vehicles/{id}/photos', [VehiclesController::class, 'addPhoto']);
    Route::patch('/vehicles/{id}/photos/{photoId}/primary', [VehiclesController::class, 'setPrimaryPhoto']);
    Route::delete('/vehicles/{id}/photos/{photoId}', [VehiclesController::class, 'deletePhoto']);

    // --- Inbound Procurements (Modul 01) ---
    Route::get('/vehicles/procurements/inspection-template', [ProcurementsController::class, 'inspectionTemplate']);
    Route::get('/vehicles/procurements', [ProcurementsController::class, 'index']);
    Route::get('/vehicles/procurements/{id}', [ProcurementsController::class, 'show']);
    Route::post('/vehicles/procurements', [ProcurementsController::class, 'store']);
    Route::post('/vehicles/procurements/{id}/admin-audit', [ProcurementsController::class, 'submitAdminAudit']);
    Route::post('/vehicles/procurements/{id}/inspection', [ProcurementsController::class, 'submitInspection']);
    Route::post('/vehicles/procurements/{id}/photos', [ProcurementsController::class, 'addPhoto']);
    Route::patch('/vehicles/procurements/{id}/approve', [ProcurementsController::class, 'approve']);
    Route::patch('/vehicles/procurements/{id}/reject', [ProcurementsController::class, 'reject']);

    // --- CRM & Leads Management ---
    Route::get('/crm/pipeline-summary', [CrmController::class, 'getPipelineSummary']);
    Route::get('/crm/analytics', [CrmController::class, 'getAnalytics']);
    Route::get('/crm/leads', [CrmController::class, 'getLeads']);
    Route::get('/crm/leads/{id}', [CrmController::class, 'getLeadById']);
    Route::post('/crm/leads', [CrmController::class, 'createLead']);
    Route::post('/crm/leads/walk-in', [CrmController::class, 'createQuickWalkIn']);
    Route::patch('/crm/leads/{id}/pipeline-status', [CrmController::class, 'updatePipelineStatus']);
    Route::patch('/crm/leads/{id}/assign', [CrmController::class, 'assignLead']);
    Route::post('/crm/leads/{id}/round-robin', [CrmController::class, 'roundRobinAssign']);
    Route::post('/crm/leads/{id}/reveal-contact', [CrmController::class, 'revealContact']);
    Route::post('/crm/leads/{id}/follow-ups', [CrmController::class, 'createFollowUp']);
    Route::patch('/crm/follow-ups/{id}/complete', [CrmController::class, 'completeFollowUp']);
    Route::get('/crm/inquiries', [CrmController::class, 'getInquiries']);
    Route::patch('/crm/inquiries/{id}/answer', [CrmController::class, 'answerInquiry']);
    Route::get('/crm/activities', [CrmController::class, 'getActivities']);
    Route::get('/crm/customers', [CrmController::class, 'getCustomers']);
    Route::get('/crm/customers/{id}', [CrmController::class, 'getCustomerById']);
    Route::post('/crm/customers', [CrmController::class, 'createCustomer']);
    Route::patch('/crm/customers/{id}', [CrmController::class, 'updateCustomer']);
    Route::post('/crm/customers/{id}/wishlist', [CrmController::class, 'createWishlist']);
    Route::get('/crm/wishlists/matches', [CrmController::class, 'getWishlistMatches']);

    // --- Sales, Quotation, Booking & Sales Order ---
    Route::get('/sales/quotations', [SalesController::class, 'getQuotations']);
    Route::get('/sales/quotations/{id}', [SalesController::class, 'getQuotationById']);
    Route::post('/sales/quotations', [SalesController::class, 'createQuotation']);
    Route::patch('/sales/quotations/{id}/approve', [SalesController::class, 'approveQuotation']);
    Route::patch('/sales/quotations/{id}/reject', [SalesController::class, 'rejectQuotation']);
    Route::get('/sales/bookings', [SalesController::class, 'getBookings']);
    Route::get('/sales/bookings/{id}', [SalesController::class, 'getBookingById']);
    Route::post('/sales/bookings', [SalesController::class, 'createBooking']);
    Route::patch('/sales/bookings/{id}/cancel', [SalesController::class, 'cancelBooking']);
    Route::post('/sales/bookings/release-expired', [SalesController::class, 'releaseExpiredBookings']);
    Route::get('/sales/orders', [SalesController::class, 'getSalesOrders']);
    Route::get('/sales/orders/{id}', [SalesController::class, 'getSalesOrderById']);
    Route::post('/sales/orders', [SalesController::class, 'createSalesOrder']);
    Route::patch('/sales/orders/{id}/status', [SalesController::class, 'updateSalesOrderStatus']);

    // --- Test Drives ---
    Route::get('/test-drives', [TestDrivesController::class, 'index']);
    Route::get('/test-drives/{id}', [TestDrivesController::class, 'show']);
    Route::post('/test-drives', [TestDrivesController::class, 'store']);
    Route::patch('/test-drives/{id}/claim', [TestDrivesController::class, 'claim']);
    Route::post('/test-drives/{id}/start-session', [TestDrivesController::class, 'startSession']);
    Route::post('/test-drives/{id}/complete-session', [TestDrivesController::class, 'completeSession']);
    Route::patch('/test-drives/{id}/status', [TestDrivesController::class, 'updateStatus']);
    Route::post('/test-drives/{id}/complete', [TestDrivesController::class, 'complete']);

    // --- Financing Applications ---
    Route::get('/financing/applications', [FinancingController::class, 'getApplications']);
    Route::get('/financing/applications/{id}', [FinancingController::class, 'getApplicationById']);
    Route::post('/financing/applications', [FinancingController::class, 'store']);
    Route::patch('/financing/applications/{id}/status', [FinancingController::class, 'updateStatus']);

    // --- Trade-In Appraisals (Modul 06) ---
    Route::get('/trade-in', [TradeInController::class, 'index']);
    Route::get('/trade-in/{id}', [TradeInController::class, 'show']);
    Route::post('/trade-in/request', [TradeInController::class, 'requestTradeIn']);
    Route::post('/trade-in/appraise', [TradeInController::class, 'recordAppraisal']);
    Route::middleware('role:ADMIN,MANAGEMENT')->group(function () {
        Route::patch('/trade-in/{id}/approve', [TradeInController::class, 'approve']);
    });

    // --- Payments, Commissions & Refunds ---
    Route::get('/payments/summary', [PaymentsController::class, 'summary']);
    Route::get('/payments/daily-analytics', [PaymentsController::class, 'dailyAnalytics']);
    Route::get('/payments/commissions', [PaymentsController::class, 'commissions']);
    Route::post('/payments/commissions/{id}/disburse', [PaymentsController::class, 'disburseCommission']);
    Route::get('/payments', [PaymentsController::class, 'index']);
    Route::get('/payments/{id}', [PaymentsController::class, 'show']);
    Route::get('/payments/{id}/receipt', [PaymentsController::class, 'receipt']);
    Route::post('/payments', [PaymentsController::class, 'store']);
    Route::patch('/payments/{id}/verify', [PaymentsController::class, 'verify']);
    Route::post('/payments/{id}/refund', [PaymentsController::class, 'refund']);

    // --- After-Sales, Handover & Warranties ---
    Route::get('/after-sales/summary', [AfterSalesController::class, 'summary']);
    Route::get('/after-sales/eligible-orders', [AfterSalesController::class, 'getEligibleOrders']);
    Route::get('/after-sales/handovers', [AfterSalesController::class, 'getHandovers']);
    Route::get('/after-sales/handovers/{id}', [AfterSalesController::class, 'getHandoverById']);
    Route::post('/after-sales/handovers', [AfterSalesController::class, 'scheduleHandover']);
    Route::patch('/after-sales/handovers/{id}/complete', [AfterSalesController::class, 'completeHandover']);
    Route::get('/after-sales/warranties', [AfterSalesController::class, 'getWarranties']);
    Route::get('/after-sales/warranties/{id}', [AfterSalesController::class, 'getWarrantyById']);
    Route::get('/after-sales/reminders', [AfterSalesController::class, 'getReminders']);
    Route::post('/after-sales/reminders', [AfterSalesController::class, 'createReminder']);
    Route::patch('/after-sales/reminders/{id}/send', [AfterSalesController::class, 'markReminderSent']);

    // --- Service Reservations (Customer Account Based) ---
    Route::get('/service-reservations/my-vehicles', [WorkshopController::class, 'myVehicles']);
    Route::get('/service-reservations/my', [WorkshopController::class, 'myReservations']);
    Route::post('/service-reservations', [WorkshopController::class, 'storeReservation']);
    Route::patch('/service-reservations/{id}/cancel', [WorkshopController::class, 'cancelMyReservation']);

    // --- Workshop & Work Orders ---
    Route::get('/workshop/summary', [WorkshopController::class, 'summary']);
    Route::get('/workshop/analytics', [WorkshopController::class, 'analytics']);
    Route::get('/workshop/mechanics', [WorkshopController::class, 'getMechanics']);
    Route::get('/workshop/reservations', [WorkshopController::class, 'getReservations']);
    Route::post('/workshop/reservations/{id}/check-in', [WorkshopController::class, 'checkInReservation']);
    Route::patch('/workshop/reservations/{id}/cancel', [WorkshopController::class, 'cancelReservationByStaff']);
    Route::get('/workshop/work-orders', [WorkshopController::class, 'getWorkOrders']);
    Route::get('/workshop/logs', [WorkshopController::class, 'getServiceLogs']);
    Route::get('/workshop/work-orders/{id}', [WorkshopController::class, 'getWorkOrderById']);
    Route::post('/workshop/intake-ticket', [WorkshopController::class, 'createIntakeTicket']);
    Route::post('/workshop/work-orders', [WorkshopController::class, 'store']);
    Route::post('/workshop/work-orders/{id}/move-to-pit', [WorkshopController::class, 'bringToPit']);
    Route::patch('/workshop/work-orders/{id}/assign-mechanic', [WorkshopController::class, 'reassignMechanic']);
    Route::post('/workshop/work-orders/{id}/submit-estimation', [WorkshopController::class, 'submitEstimation']);
    Route::get('/workshop/work-orders/{id}/invoice', [WorkshopController::class, 'getInvoice']);
    Route::post('/workshop/work-orders/{id}/parts', [WorkshopController::class, 'addPart']);
    Route::patch('/workshop/work-orders/{id}/start', [WorkshopController::class, 'start']);
    Route::patch('/workshop/work-orders/{id}/complete', [WorkshopController::class, 'complete']);
    Route::patch('/workshop/work-orders/{id}/cancel', [WorkshopController::class, 'cancel']);

    // --- Mechanics Management ---
    Route::get('/mechanics', [MechanicController::class, 'index']);
    Route::post('/mechanics', [MechanicController::class, 'store']);
    Route::get('/mechanics/{id}', [MechanicController::class, 'show']);
    Route::put('/mechanics/{id}', [MechanicController::class, 'update']);
    Route::patch('/mechanics/{id}', [MechanicController::class, 'update']);
    Route::delete('/mechanics/{id}', [MechanicController::class, 'destroy']);
    Route::get('/mechanics/{id}/evaluations', [MechanicController::class, 'getEvaluations']);
    Route::post('/mechanics/{id}/evaluations', [MechanicController::class, 'addEvaluation']);
    Route::post('/mechanics/{id}/attendance', [MechanicController::class, 'recordAttendance']);

    // --- Spare Parts Inventory & OTC Cashier ---
    Route::get('/spare-parts/summary', [SparePartsController::class, 'analytics']);
    Route::get('/spare-parts/analytics', [SparePartsController::class, 'analytics']);
    Route::get('/spare-parts/categories', [SparePartsController::class, 'getCategories']);
    Route::post('/spare-parts/categories', [SparePartsController::class, 'createCategory']);
    Route::get('/spare-parts/alerts/low-stock', [SparePartsController::class, 'getLowStockAlerts']);
    Route::get('/spare-parts/histories', [SparePartsController::class, 'getHistories']);
    Route::get('/spare-parts/transactions', [SparePartsController::class, 'getDirectSaleTransactions']);
    Route::get('/spare-parts', [SparePartsController::class, 'index']);
    Route::get('/spare-parts/{id}', [SparePartsController::class, 'show']);
    Route::post('/spare-parts', [SparePartsController::class, 'store']);
    Route::put('/spare-parts/{id}', [SparePartsController::class, 'update']);
    Route::patch('/spare-parts/{id}', [SparePartsController::class, 'update']);
    Route::delete('/spare-parts/{id}', [SparePartsController::class, 'destroy']);
    Route::post('/spare-parts/{id}/adjust-stock', [SparePartsController::class, 'adjustStock']);
    Route::post('/spare-parts/direct-sale', [SparePartsController::class, 'directSale']);

    // --- Reports & Analytics ---
    Route::get('/reports/kpi', [ReportsController::class, 'getKpi']);
    Route::get('/reports/dashboard', [ReportsController::class, 'getDashboard']);
    Route::get('/reports/export/{type}', [ReportsController::class, 'exportCsv']);
    Route::get('/reports/{type}', [ReportsController::class, 'getReport']);
});
