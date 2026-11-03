<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('booking_number', 50)->unique();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->foreignId('vehicle_id')->constrained('vehicles')->restrictOnDelete();
            $table->foreignId('quotation_id')->nullable()->constrained('quotations')->nullOnDelete();
            $table->decimal('booking_fee', 15, 2);
            $table->dateTime('booking_date')->useCurrent();
            $table->enum('status', ['PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED', 'CONVERTED_TO_ORDER'])->default('PENDING')->index();
            $table->text('notes')->nullable();
            $table->dateTime('expires_at');
            $table->timestamps();

            $table->index('customer_id');
            $table->index('vehicle_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};

