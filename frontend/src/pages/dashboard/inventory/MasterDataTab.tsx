import React, { useState } from 'react';
import { Brand, VehicleVariant } from '../../../types/vehicle';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import { Search, Layers, Cpu, Users } from 'lucide-react';

interface MasterDataTabProps {
  variants: VehicleVariant[];
  brands: Brand[];
}

export const MasterDataTab: React.FC<MasterDataTabProps> = ({ variants, brands }) => {
  const [search, setSearch] = useState('');

  const filtered = variants.filter((v) => {
    const s = search.toLowerCase();
    return (
      v.name.toLowerCase().includes(s) ||
      v.model?.name?.toLowerCase().includes(s) ||
      v.model?.brand?.name?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-4">
      {/* Brand Summary Badges */}
      <div className="bg-white dark:bg-[#18181B] p-4 rounded-[18px] border border-zinc-200/80 dark:border-zinc-800 space-y-3">
        <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Layers className="h-4 w-4 text-emerald-600" />
          Master Merek / Pabrikan Terdaftar
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {brands.map((b) => (
            <div
              key={b.id}
              className="px-3 py-1.5 rounded-[10px] bg-zinc-100/80 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 flex items-center gap-2 text-xs"
            >
              {b.logoUrl && <img src={b.logoUrl} alt={b.name} className="h-4 w-4 object-contain" />}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">{b.name}</span>
              {b.country && <span className="text-[10px] text-zinc-500">({b.country})</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white dark:bg-[#18181B] p-4 rounded-[18px] border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
        <div className="relative min-w-[240px] max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input
            placeholder="Cari merek, model, atau varian..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs rounded-[10px] bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div className="text-xs text-zinc-500 font-mono">
          Total Varian: <span className="font-bold text-zinc-900 dark:text-zinc-100">{filtered.length}</span>
        </div>
      </div>

      {/* Variants Table */}
      <div className="bg-white dark:bg-[#18181B] rounded-[20px] border border-zinc-200/80 dark:border-zinc-800 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-zinc-50/75 dark:bg-zinc-900/50">
            <TableRow>
              <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
              <TableHead className="text-xs font-semibold">Brand & Model</TableHead>
              <TableHead className="text-xs font-semibold">Nama Varian Teknis</TableHead>
              <TableHead className="text-xs font-semibold">Transmisi & Bahan Bakar</TableHead>
              <TableHead className="text-xs font-semibold">Kapasitas Mesin & Kursi</TableHead>
              <TableHead className="text-xs font-semibold">Harga Dasar Pabrikan (HPP)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-xs text-zinc-500">
                  Tidak ada varian teknis yang sesuai pencarian.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((v) => (
                <TableRow key={v.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30">
                  <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                    #{v.id}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">
                      {v.model?.brand?.name} {v.model?.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono">
                      Kategori: {v.model?.category || 'SUV / MPV'}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {v.name}
                    </div>
                    {v.year && (
                      <div className="text-[11px] text-zinc-500 font-mono">
                        Tahun Model: {v.year}
                      </div>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {v.transmission}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {v.fuelType}
                      </Badge>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-xs text-zinc-700 dark:text-zinc-300 flex items-center gap-3">
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Cpu className="h-3 w-3 text-zinc-400" />
                        {v.engineCapacity ? `${v.engineCapacity} cc` : 'N/A'}
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Users className="h-3 w-3 text-zinc-400" />
                        {v.seatCapacity} Kursi
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {v.basePrice ? `Rp ${v.basePrice.toLocaleString('id-ID')}` : '-'}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
