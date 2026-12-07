<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->index()->after('status');
            $table->timestamp('deactivated_at')->nullable()->after('is_active');
            $table->string('deactivated_reason', 255)->nullable()->after('deactivated_at');
            $table->foreignId('deactivated_by_id')
                ->nullable()
                ->after('deactivated_reason')
                ->constrained('users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['deactivated_by_id']);
            $table->dropColumn([
                'is_active',
                'deactivated_at',
                'deactivated_reason',
                'deactivated_by_id',
            ]);
        });
    }
};
