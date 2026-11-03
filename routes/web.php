<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes (React SPA Single Entrypoint)
|--------------------------------------------------------------------------
|
| Seluruh permintaan web dialihkan ke view Blade utama (app.blade.php),
| tempat React 19 SPA dimount dan dikendalikan oleh react-router-dom.
|
*/

Route::get('/{any?}', function () {
    return view('app');
})->where('any', '^(?!api|sanctum).*$');
