<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->string('lead_code', 50)->nullable()->unique();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('assigned_sales_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('interested_vehicle_id')->nullable()->constrained('vehicles')->nullOnDelete();
            $table->enum('source', [
                'WALK_IN',
                'WEBSITE_CATALOG',
                'AI_ASSISTANT',
                'PHONE_INQUIRY',
                'WHATSAPP_INQUIRY',
                'EXHIBITION_EVENT',
                'CORPORATE_OUTBOUND',
                'SOCIAL_MEDIA',
                'REFERRAL'
            ])->default('WEBSITE_CATALOG')->index();
            $table->enum('status', [
                'LEAD',
                'INQUIRY',
                'CONTACTED',
                'INTERESTED',
                'NEGOTIATION',
                'BOOKING',
                'SOLD',
                'LOST'
            ])->default('LEAD')->index();
            $table->integer('priority_score')->default(1);
            $table->decimal('budget_range', 15, 2)->nullable();
            $table->text('notes')->nullable();
            $table->enum('lost_reason', [
                'PRICE_TOO_HIGH',
                'BOUGHT_OTHER_DEALER',
                'LEASING_REJECTED',
                'UNRESPONSIVE_COLD',
                'POSTPONED_PURCHASE',
                'DESIRED_UNIT_SOLD_OUT',
                'OTHER'
            ])->nullable();
            $table->string('lost_reason_details', 255)->nullable();
            $table->dateTime('lost_at')->nullable();
            $table->timestamps();

            $table->index('assigned_sales_id');
            $table->index('customer_id');
            $table->index('interested_vehicle_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};

