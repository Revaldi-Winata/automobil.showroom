<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mechanics', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('code', 30)->unique()->nullable();
            $table->string('phone', 30)->nullable();
            $table->string('specialization', 100)->default('General Service');
            $table->enum('status', ['AVAILABLE', 'ON_DUTY', 'OFF', 'INACTIVE'])->default('AVAILABLE')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mechanics');
    }
};
