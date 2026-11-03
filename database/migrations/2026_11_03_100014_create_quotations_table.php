<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quotations', function (Blueprint $table) {
            $table->id();
            $table->string('quotation_number', 50)->unique();
            $table->foreignId('lead_id')->constrained('leads')->restrictOnDelete();
            $table->foreignId('vehicle_id')->constrained('vehicles')->restrictOnDelete();
            $table->decimal('vehicle_price', 15, 2);
            $table->decimal('discount_amount', 15, 2)->default(0);
            $table->decimal('estimated_trade_in', 15, 2)->default(0);
            $table->decimal('net_quotation', 15, 2);
            $table->enum('status', ['DRAFT', 'ISSUED', 'ACCEPTED', 'REJECTED', 'EXPIRED'])->default('DRAFT');
            $table->dateTime('valid_until');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('lead_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quotations');
    }
};

