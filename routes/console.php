<?php

use App\Services\VehicleBookingService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('sales:release-expired-bookings', function (VehicleBookingService $bookingService) {
    $this->info('Memindai dan merilis booking kendaraan yang melewati batas 7 hari...');
    $result = $bookingService->releaseExpiredBookings();
    $this->info("Pembersihan selesai: {$result['count']} unit berhasil dipulihkan ke status AVAILABLE.");
})->purpose('Rilis unit kendaraan dari booking yang melewati batas kadaluwarsa 7 hari');

Schedule::command('sales:release-expired-bookings')->daily();
