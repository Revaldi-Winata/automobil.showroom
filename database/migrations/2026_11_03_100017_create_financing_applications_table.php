<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('financing_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_order_id')->unique()->constrained('sales_orders')->cascadeOnDelete();
            $table->string('leasing_provider_name', 100);
            $table->decimal('down_payment', 15, 2);
            $table->decimal('financed_amount', 15, 2);
            $table->integer('tenor_months');
            $table->decimal('annual_interest_rate', 5, 2);
            $table->decimal('estimated_monthly_cost', 15, 2);
            $table->enum('status', ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED'])->default('SUBMITTED');
            $table->text('approval_notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('financing_applications');
    }
};

