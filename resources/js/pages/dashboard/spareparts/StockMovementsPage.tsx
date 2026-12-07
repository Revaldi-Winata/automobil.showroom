import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { sparePartsApi } from '@/services/api';
import { SparePartStockHistoryItem, SparePartItem } from '@/types/workshop';
import { StockMovementsFilterBar } from '@/components/spareparts/StockMovementsFilterBar';
import { StockMovementsTable } from '@/components/spareparts/StockMovementsTable';
import { AdjustStockDialog } from '@/components/spareparts/AdjustStockDialog';
import { Card } from '@/components/ui/card';

export const StockMovementsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [selectedPartId, setSelectedPartId] = useState<string>('ALL');

  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [adjustDefaultType, setAdjustDefaultType] = useState<'RESTOCK' | 'CORRECTION_MANUAL'>('RESTOCK');

  const { data: historiesRes, isLoading: isHistoriesLoading } = useQuery({
    queryKey: ['stock-movements-list', page, typeFilter, selectedPartId],
    queryFn: () =>
      sparePartsApi.getHistories({
        page,
        perPage: 15,
        type: typeFilter === 'ALL' ? undefined : typeFilter,
        sparePartId: selectedPartId === 'ALL' ? undefined : Number(selectedPartId),
      }),
  });

  const { data: partsRes } = useQuery({
    queryKey: ['spare-parts-for-movements'],
    queryFn: () => sparePartsApi.getSpareParts({ perPage: 100 }),
  });

  const historiesList: SparePartStockHistoryItem[] = Array.isArray(historiesRes?.data)
    ? historiesRes.data
    : [];
  const meta = historiesRes?.meta || { currentPage: 1, lastPage: 1, total: historiesList.length };
  const partsList: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];

  const invalidateData = () => {
    queryClient.invalidateQueries({ queryKey: ['stock-movements-list'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-for-movements'] });
  };

  const handlePartChange = (val: string) => {
    setSelectedPartId(val);
    setPage(1);
  };

  const handleTypeChange = (val: string) => {
    setTypeFilter(val);
    setPage(1);
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Mutasi & Barang Masuk
        </h1>
        <p className="text-sm text-muted-foreground">
          Log audit pergerakan stok: penerimaan barang supplier, alokasi pengerjaan SPK, nota kasir, dan koreksi opname.
        </p>
      </div>

      <Card className="shadow-xs">
        <StockMovementsFilterBar
          selectedPartId={selectedPartId}
          onPartChange={handlePartChange}
          typeFilter={typeFilter}
          onTypeChange={handleTypeChange}
          parts={partsList}
          onRestock={() => {
            setAdjustDefaultType('RESTOCK');
            setIsAdjustOpen(true);
          }}
          onOpname={() => {
            setAdjustDefaultType('CORRECTION_MANUAL');
            setIsAdjustOpen(true);
          }}
        />
      </Card>

      <Card className="shadow-xs overflow-hidden">
        <StockMovementsTable
          histories={historiesList}
          isLoading={isHistoriesLoading}
          currentPage={meta.currentPage || page}
          lastPage={meta.lastPage || 1}
          total={meta.total || 0}
          onPageChange={setPage}
        />
      </Card>

      <AdjustStockDialog
        open={isAdjustOpen}
        onOpenChange={setIsAdjustOpen}
        part={null}
        availableParts={partsList}
        defaultType={adjustDefaultType}
        onSuccess={invalidateData}
      />
    </div>
  );
};
