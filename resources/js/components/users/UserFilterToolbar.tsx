import React from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Search, Filter, RotateCcw } from 'lucide-react';
import { ROLE_CONFIG, SELECTABLE_ROLES } from './userConstants';

interface UserFilterToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  roleFilter: string;
  onRoleFilterChange: (value: string) => void;
  onReset: () => void;
}

export const UserFilterToolbar: React.FC<UserFilterToolbarProps> = ({
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  onReset,
}) => {
  const hasFilter = search.trim().length > 0 || roleFilter !== 'ALL';

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <div className="relative flex-1">
        <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari nama, email, atau nomor telepon..."
          className="pl-9"
        />
      </div>

      <div className="w-full sm:w-56">
        <Select value={roleFilter} onValueChange={onRoleFilterChange}>
          <SelectTrigger>
            <div className="flex items-center gap-2 truncate">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} />
              <SelectValue placeholder="Semua Peran" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua Peran</SelectItem>
            {SELECTABLE_ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_CONFIG[r].label}
              </SelectItem>
            ))}
            <SelectItem value="CUSTOMER">{ROLE_CONFIG.CUSTOMER.label}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {hasFilter && (
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Reset Filter
        </Button>
      )}
    </div>
  );
};
