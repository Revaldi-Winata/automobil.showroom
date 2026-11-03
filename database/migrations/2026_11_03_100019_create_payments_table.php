<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->string('payment_number', 50)->unique();
            $table->foreignId('sales_order_id')->nullable()->constrained('sales_orders')->nullOnDelete();
            $table->unsignedBigInteger('work_order_id')->nullable()->index();
            $table->decimal('amount', 15, 2);
            $table->enum('payment_type', ['BOOKING_FEE', 'DOWN_PAYMENT', 'SETTLEMENT', 'SERVICE_FEE']);
            $table->enum('payment_method', ['BANK_TRANSFER', 'CASH', 'DEBIT_CARD', 'CREDIT_CARD', 'LEASING_DISBURSEMENT']);
            $table->string('reference_proof', 255)->nullable();
            $table->enum('status', ['PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'REFUNDED'])->default('PENDING_VERIFICATION')->index();
            $table->dateTime('paid_at')->useCurrent();
            $table->foreignId('verified_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('sales_order_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};

