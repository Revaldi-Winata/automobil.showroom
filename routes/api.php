<?php

use App\Http\Controllers\Api\AfterSalesController;
use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CrmController;
use App\Http\Controllers\Api\FinancingController;
use App\Http\Controllers\Api\MasterDataController;
use App\Http\Controllers\Api\PaymentsController;
use App\Http\Controllers\Api\ProcurementsController;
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
    Route::get('/sales/bookings', [SalesController::class, 'getBookings']);
    Route::get('/sales/bookings/{id}', [SalesController::class, 'getBookingById']);
    Route::post('/sales/bookings', [SalesController::class, 'createBooking']);
    Route::get('/sales/orders', [SalesController::class, 'getSalesOrders']);
    Route::get('/sales/orders/{id}', [SalesController::class, 'getSalesOrderById']);
    Route::post('/sales/orders', [SalesController::class, 'createSalesOrder']);

    // --- Test Drives ---
    Route::get('/test-drives', [TestDrivesController::class, 'index']);
    Route::get('/test-drives/{id}', [TestDrivesController::class, 'show']);
    Route::post('/test-drives', [TestDrivesController::class, 'store']);
    Route::patch('/test-drives/{id}/status', [TestDrivesController::class, 'updateStatus']);
    Route::post('/test-drives/{id}/complete', [TestDrivesController::class, 'complete']);

    // --- Financing Applications ---
    Route::get('/financing/applications', [FinancingController::class, 'getApplications']);
    Route::get('/financing/applications/{id}', [FinancingController::class, 'getApplicationById']);
    Route::post('/financing/applications', [FinancingController::class, 'store']);
    Route::patch('/financing/applications/{id}/status', [FinancingController::class, 'updateStatus']);

    // --- Trade-In Appraisals ---
    Route::get('/trade-in', [TradeInController::class, 'index']);
    Route::get('/trade-in/{id}', [TradeInController::class, 'show']);
    Route::post('/trade-in/appraise', [TradeInController::class, 'recordAppraisal']);
    Route::patch('/trade-in/{id}/approve', [TradeInController::class, 'approve']);

    // --- Payments & Refunds ---
    Route::get('/payments', [PaymentsController::class, 'index']);
    Route::get('/payments/summary', [PaymentsController::class, 'summary']);
    Route::get('/payments/{id}', [PaymentsController::class, 'show']);
    Route::post('/payments', [PaymentsController::class, 'store']);
    Route::patch('/payments/{id}/verify', [PaymentsController::class, 'verify']);
    Route::post('/payments/{id}/refund', [PaymentsController::class, 'refund']);

    // --- After-Sales, Handover & Warranties ---
    Route::get('/after-sales/summary', [AfterSalesController::class, 'summary']);
    Route::get('/after-sales/handovers', [AfterSalesController::class, 'getHandovers']);
    Route::get('/after-sales/handovers/{id}', [AfterSalesController::class, 'getHandoverById']);
    Route::post('/after-sales/handovers', [AfterSalesController::class, 'scheduleHandover']);
    Route::patch('/after-sales/handovers/{id}/complete', [AfterSalesController::class, 'completeHandover']);
    Route::get('/after-sales/warranties', [AfterSalesController::class, 'getWarranties']);
    Route::get('/after-sales/warranties/{id}', [AfterSalesController::class, 'getWarrantyById']);
    Route::get('/after-sales/reminders', [AfterSalesController::class, 'getReminders']);
    Route::post('/after-sales/reminders', [AfterSalesController::class, 'createReminder']);
    Route::patch('/after-sales/reminders/{id}/send', [AfterSalesController::class, 'markReminderSent']);

    // --- Workshop & Work Orders ---
    Route::get('/workshop/summary', [WorkshopController::class, 'summary']);
    Route::get('/workshop/mechanics', [WorkshopController::class, 'getMechanics']);
    Route::get('/workshop/work-orders', [WorkshopController::class, 'getWorkOrders']);
    Route::get('/workshop/work-orders/{id}', [WorkshopController::class, 'getWorkOrderById']);
    Route::post('/workshop/work-orders', [WorkshopController::class, 'store']);
    Route::post('/workshop/work-orders/{id}/parts', [WorkshopController::class, 'addPart']);
    Route::patch('/workshop/work-orders/{id}/start', [WorkshopController::class, 'start']);
    Route::patch('/workshop/work-orders/{id}/complete', [WorkshopController::class, 'complete']);
    Route::patch('/workshop/work-orders/{id}/cancel', [WorkshopController::class, 'cancel']);

    // --- Spare Parts Inventory ---
    Route::get('/spare-parts/categories', [SparePartsController::class, 'getCategories']);
    Route::post('/spare-parts/categories', [SparePartsController::class, 'createCategory']);
    Route::get('/spare-parts/alerts/low-stock', [SparePartsController::class, 'getLowStockAlerts']);
    Route::get('/spare-parts/histories', [SparePartsController::class, 'getHistories']);
    Route::get('/spare-parts', [SparePartsController::class, 'index']);
    Route::get('/spare-parts/{id}', [SparePartsController::class, 'show']);
    Route::post('/spare-parts', [SparePartsController::class, 'store']);
    Route::post('/spare-parts/{id}/adjust-stock', [SparePartsController::class, 'adjustStock']);

    // --- Reports & Analytics ---
    Route::get('/reports/kpi', [ReportsController::class, 'getKpi']);
    Route::get('/reports/dashboard', [ReportsController::class, 'getDashboard']);
    Route::get('/reports/export/{type}', [ReportsController::class, 'exportCsv']);
    Route::get('/reports/{type}', [ReportsController::class, 'getReport']);
});
