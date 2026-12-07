import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { Button } from '../ui/button';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import type { CrmAnalyticsPeriod, CrmSalesRepOption } from '../../types/crm';

interface CrmAnalyticsToolbarProps {
  period: CrmAnalyticsPeriod;
  onPeriodChange: (period: CrmAnalyticsPeriod) => void;
  selectedSalesRep: string;
  onSalesRepChange: (salesId: string) => void;
  salesReps: CrmSalesRepOption[];
  canFilterSales: boolean;
  isUsersError: boolean;
  isFiltered: boolean;
  onResetFilters: () => void;
}

export const CrmAnalyticsToolbar: React.FC<CrmAnalyticsToolbarProps> = ({
  period,
  onPeriodChange,
  selectedSalesRep,
  onSalesRepChange,
  salesReps,
  canFilterSales,
  isUsersError,
  isFiltered,
  onResetFilters,
}) => {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-lg bg-stone-50 border border-stone-200">
      <Tabs
        value={period}
        onValueChange={(value) => onPeriodChange(value as CrmAnalyticsPeriod)}
      >
        <TabsList>
          <TabsTrigger value="all">Semua</TabsTrigger>
          <TabsTrigger value="today">Hari Ini</TabsTrigger>
          <TabsTrigger value="week">7 Hari</TabsTrigger>
          <TabsTrigger value="month">Bulan Ini</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-wrap items-center gap-3">
        {canFilterSales && (
          <div className="w-full sm:w-56">
            <Select
              value={selectedSalesRep}
              onValueChange={onSalesRepChange}
              disabled={isUsersError}
            >
              <SelectTrigger>
                <div className="flex items-center gap-2 truncate">
                  <Filter
                    className="h-4 w-4 text-muted-foreground shrink-0"
                    strokeWidth={1.75}
                  />
                  <SelectValue
                    placeholder={
                      isUsersError ? 'Daftar sales gagal dimuat' : 'Semua Sales'
                    }
                  />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Sales</SelectItem>
                {salesReps.map((sr) => (
                  <SelectItem key={sr.id} value={String(sr.id)}>
                    {sr.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {isFiltered && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
          >
            <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Reset Filter
          </Button>
        )}
      </div>
    </div>
  );
};
