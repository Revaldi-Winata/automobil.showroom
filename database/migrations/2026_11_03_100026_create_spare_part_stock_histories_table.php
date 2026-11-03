<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('spare_part_stock_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spare_part_id')->constrained('spare_parts')->cascadeOnDelete();
            $table->enum('type', ['RESTOCK', 'CONSUMPTION_WORK_ORDER', 'CORRECTION_MANUAL']);
            $table->integer('quantity_delta'); // + for restock, - for consumption
            $table->integer('balance_after');
            $table->string('reference_note', 255)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index('spare_part_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('spare_part_stock_histories');
    }
};

