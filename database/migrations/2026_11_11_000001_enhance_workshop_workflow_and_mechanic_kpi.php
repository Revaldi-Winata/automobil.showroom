<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('work_orders', function (Blueprint $table) {
            $table->string('queue_number', 20)->nullable()->after('order_number')->index();
            $table->string('intake_ticket_number', 50)->nullable()->after('queue_number')->index();
            $table->string('parking_bay_location', 50)->default('Parkiran Antrean A')->after('intake_ticket_number');
            // Ubah status ke string 40 agar fleksibel dengan siklus antrean komprehensif
            $table->string('status', 40)->default('TICKET_REGISTERED')->change();
            $table->boolean('is_aftersales_warranty')->default(false)->after('labor_cost');
            $table->decimal('warranty_discount_amount', 15, 2)->default(0)->after('is_aftersales_warranty');
            $table->json('standard_checklist_data')->nullable()->after('diagnostic_result');
            $table->text('mechanic_handwritten_notes')->nullable()->after('standard_checklist_data');
            $table->string('invoice_number', 50)->nullable()->after('total_cost')->unique();
            $table->string('payment_method', 40)->nullable()->after('invoice_number');
            $table->dateTime('paid_at')->nullable()->after('payment_method');
        });

        Schema::table('mechanics', function (Blueprint $table) {
            $table->integer('kpi_points')->default(0)->after('notes');
            $table->integer('completed_jobs_count')->default(0)->after('kpi_points');
            $table->decimal('performance_rating', 3, 2)->default(5.00)->after('completed_jobs_count');
        });

        Schema::create('mechanic_evaluations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mechanic_id')->constrained('mechanics')->cascadeOnDelete();
            $table->foreignId('recorded_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('work_order_id')->nullable()->constrained('work_orders')->nullOnDelete();
            $table->string('type', 50)->index(); // KPI_JOB_COMPLETION, ATTENDANCE_PRESENT, ATTENDANCE_ABSENT, ATTENDANCE_LATE, DISCIPLINARY_INFRACTION, CHEATING_FRAUD, COMMENDATION
            $table->integer('points_delta')->default(0);
            $table->string('title', 150);
            $table->text('description')->nullable();
            $table->date('incident_date');
            $table->timestamps();

            $table->index(['mechanic_id', 'incident_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mechanic_evaluations');

        Schema::table('mechanics', function (Blueprint $table) {
            $table->dropColumn([
                'kpi_points',
                'completed_jobs_count',
                'performance_rating',
            ]);
        });

        Schema::table('work_orders', function (Blueprint $table) {
            $table->dropColumn([
                'queue_number',
                'intake_ticket_number',
                'parking_bay_location',
                'is_aftersales_warranty',
                'warranty_discount_amount',
                'standard_checklist_data',
                'mechanic_handwritten_notes',
                'invoice_number',
                'payment_method',
                'paid_at',
            ]);
        });
    }
};

