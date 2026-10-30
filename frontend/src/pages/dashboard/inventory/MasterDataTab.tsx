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
      <div className="bg-card p-4 rounded-[16px] border border-border/70 space-y-3">
        <div className="text-xs font-semibold text-foreground flex items-center gap-2">
          <Layers className="h-4 w-4 text-emerald-600" />
          Master Merek / Pabrikan Terdaftar
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {brands.map((b) => (
            <div
              key={b.id}
              className="px-3 py-1.5 rounded-[8px] bg-muted/70 border border-border/70 flex items-center gap-2 text-xs"
            >
              {b.logoUrl && <img src={b.logoUrl} alt={b.name} className="h-4 w-4 object-contain" />}
              <span className="font-semibold text-foreground">{b.name}</span>
              {b.country && <span className="text-[10px] text-muted-foreground font-mono">({b.country})</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Search Input Toolbar */}
      <div className="bg-card p-3.5 rounded-[14px] border border-border/70 flex items-center justify-between gap-3">
        <div className="relative min-w-[240px] max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Cari merek, model, atau varian..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs rounded-[8px] bg-background border-border/70"
          />
        </div>
      </div>

      {/* Variants Table */}
      <div className="bg-card rounded-[16px] border border-border/70 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
              <TableHead className="min-w-[160px] text-xs font-semibold">Brand & Model</TableHead>
              <TableHead className="min-w-[180px] text-xs font-semibold">Nama Varian Teknis</TableHead>
              <TableHead className="min-w-[150px] text-xs font-semibold">Transmisi & Bahan Bakar</TableHead>
              <TableHead className="min-w-[150px] text-xs font-semibold whitespace-nowrap">Kapasitas Mesin & Kursi</TableHead>
              <TableHead className="min-w-[150px] text-xs font-semibold whitespace-nowrap">Harga Dasar Pabrikan (HPP)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-xs text-muted-foreground">
                  Tidak ada varian teknis yang sesuai pencarian.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((v) => (
                <TableRow key={v.id} className="hover:bg-muted/30">
                  <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                    #{v.id}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-xs text-foreground">
                      {v.model?.brand?.name} {v.model?.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      Kategori: {v.model?.category || 'SUV / MPV'}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-xs font-medium text-foreground">
                      {v.name}
                    </div>
                    {v.year && (
                      <div className="text-[11px] text-muted-foreground font-mono">
                        Tahun Model: {v.year}
                      </div>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] font-mono rounded-[4px]">
                        {v.transmission}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] font-mono rounded-[4px]">
                        {v.fuelType}
                      </Badge>
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="text-xs text-foreground/90 flex items-center gap-3">
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Cpu className="h-3 w-3 text-muted-foreground" />
                        {v.engineCapacity ? `${v.engineCapacity} cc` : 'N/A'}
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Users className="h-3 w-3 text-muted-foreground" />
                        {v.seatCapacity} Kursi
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="font-mono text-xs font-bold text-foreground">
                      {v.basePrice ? `Rp ${Number(v.basePrice).toLocaleString('id-ID')}` : '-'}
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
