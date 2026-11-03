<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('spare_parts', function (Blueprint $table) {
            $table->id();
            $table->string('part_number', 50)->unique();
            $table->string('name', 150);
            $table->foreignId('category_id')->constrained('spare_part_categories')->restrictOnDelete();
            $table->integer('stock_quantity')->default(0)->index();
            $table->integer('min_stock_threshold')->default(5);
            $table->decimal('unit_price', 15, 2);
            $table->string('unit_of_measure', 20)->default('PCS');
            $table->timestamps();

            $table->index('category_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('spare_parts');
    }
};

