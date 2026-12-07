import React from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import { Search, RotateCcw } from 'lucide-react';

interface MessageFilterBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCategory: string;
  onCategoryChange: (val: string) => void;
  unreadCount: number;
  onReset: () => void;
}

export const MessageFilterBar: React.FC<MessageFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  unreadCount,
  onReset,
}) => {
  const hasFilter = searchQuery.trim().length > 0 || selectedCategory !== 'ALL';

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari judul pesan, modul, pengirim, atau nomor referensi..."
            className="pl-9"
          />
        </div>
        {hasFilter && (
          <Button type="button" variant="outline" size="sm" onClick={onReset}>
            <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Reset Filter
          </Button>
        )}
      </div>

      <Tabs value={selectedCategory} onValueChange={onCategoryChange}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="ALL">Semua</TabsTrigger>
          <TabsTrigger value="UNREAD">Belum Dibaca ({unreadCount})</TabsTrigger>
          <TabsTrigger value="PAYMENT">Pembayaran</TabsTrigger>
          <TabsTrigger value="TEST_DRIVE">Test Drive</TabsTrigger>
          <TabsTrigger value="VEHICLE">Unit Mobil</TabsTrigger>
          <TabsTrigger value="SERVICE">Servis</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
};
