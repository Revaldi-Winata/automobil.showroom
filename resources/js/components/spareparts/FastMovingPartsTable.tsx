import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap, AlertTriangle } from 'lucide-react';

interface FastMovingItem {
  id?: number;
  sparePartId?: number;
  partNumber?: string;
  name?: string;
  monthlyUsage?: number;
  total_consumed?: number;
}

interface CriticalStockItem {
  id?: number;
  partNumber?: string;
  name?: string;
  stockQuantity?: number;
  minStockThreshold?: number;
}

interface FastMovingPartsTableProps {
  fastMoving: FastMovingItem[];
  criticalStock: CriticalStockItem[];
}

export const FastMovingPartsTable: React.FC<FastMovingPartsTableProps> = ({
  fastMoving,
  criticalStock,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="shadow-xs">
        <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-sm font-bold">Suku Cadang Paling Cepat Keluar</CardTitle>
            <CardDescription className="text-xs">Top 5 perputaran SPK & penjualan nota kasir</CardDescription>
          </div>
          <Zap className="w-4 h-4 text-amber-500" />
        </CardHeader>
        <CardContent className="pt-2">
          {fastMoving.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Belum ada riwayat konsumsi suku cadang.
            </div>
          ) : (
            <div className="space-y-2">
              {fastMoving.map((item, idx) => {
                const usage = item.monthlyUsage ?? item.total_consumed ?? 0;
                return (
                  <div
                    key={item.id ?? idx}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 hover:bg-muted/30 transition-colors text-xs"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{item.name}</span>
                      <p className="font-mono text-[10px] text-muted-foreground">{item.partNumber}</p>
                    </div>
                    <Badge variant="warning" className="font-mono tabular-nums">
                      {usage} Keluar
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-sm font-bold text-rose-600">Peringatan Stok Kritis</CardTitle>
            <CardDescription className="text-xs">Suku cadang mendekati atau telah habis</CardDescription>
          </div>
          <AlertTriangle className="w-4 h-4 text-rose-600" />
        </CardHeader>
        <CardContent className="pt-2">
          {criticalStock.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Semua persediaan suku cadang berada pada batas aman.
            </div>
          ) : (
            <div className="space-y-2">
              {criticalStock.map((part, idx) => {
                const qty = part.stockQuantity ?? 0;
                const min = part.minStockThreshold ?? 0;
                return (
                  <div
                    key={part.id ?? idx}
                    className="flex items-center justify-between p-2 rounded-lg border border-rose-500/20 bg-rose-500/5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{part.name}</span>
                      <p className="font-mono text-[10px] text-muted-foreground">{part.partNumber}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-rose-600">{qty} unit</span>
                      <p className="text-[10px] text-muted-foreground">Min. {min}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
