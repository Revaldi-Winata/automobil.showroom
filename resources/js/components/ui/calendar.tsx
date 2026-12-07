import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface CalendarProps {
  selected?: Date;
  onSelect?: (date: Date) => void;
  className?: string;
  minDate?: Date;
  maxDate?: Date;
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const Calendar: React.FC<CalendarProps> = ({
  selected,
  onSelect,
  className,
  minDate,
  maxDate,
}) => {
  const initialDate = selected || new Date();
  const [currentMonth, setCurrentMonth] = React.useState(initialDate.getMonth());
  const [currentYear, setCurrentYear] = React.useState(initialDate.getFullYear());

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const isSelected = (day: number) => {
    if (!selected) return false;
    return (
      selected.getDate() === day &&
      selected.getMonth() === currentMonth &&
      selected.getFullYear() === currentYear
    );
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      today.getDate() === day &&
      today.getMonth() === currentMonth &&
      today.getFullYear() === currentYear
    );
  };

  const isDisabled = (day: number) => {
    const d = new Date(currentYear, currentMonth, day);
    if (minDate && d < minDate) return true;
    if (maxDate && d > maxDate) return true;
    return false;
  };

  const yearOptions = React.useMemo(() => {
    const baseYear = new Date().getFullYear();
    const years: number[] = [];
    for (let y = baseYear - 50; y <= baseYear + 10; y++) {
      years.push(y);
    }
    return years;
  }, []);

  return (
    <div className={cn('p-3 bg-card rounded-md select-none', className)}>
      {/* Header */}
      <div className="flex items-center justify-between gap-1.5 pb-3">
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label="Bulan sebelumnya"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors shrink-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-1">
          <Select
            value={String(currentMonth)}
            onValueChange={(val) => setCurrentMonth(Number(val))}
          >
            <SelectTrigger
              aria-label="Pilih bulan"
              className="h-7 w-[104px] px-2 text-xs font-semibold"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTH_NAMES.map((name, idx) => (
                <SelectItem key={name} value={String(idx)}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={String(currentYear)}
            onValueChange={(val) => setCurrentYear(Number(val))}
          >
            <SelectTrigger
              aria-label="Pilih tahun"
              className="h-7 w-[76px] px-2 text-xs font-semibold tabular-nums"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((year) => (
                <SelectItem key={year} value={String(year)}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Bulan berikutnya"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors shrink-0"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Weekday labels */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {DAY_NAMES.map((name) => (
          <span key={name} className="text-[10px] font-medium text-muted-foreground py-1">
            {name}
          </span>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} className="h-7 w-7" />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const selectedState = isSelected(day);
          const todayState = isToday(day);
          const disabledState = isDisabled(day);

          return (
            <button
              key={day}
              type="button"
              disabled={disabledState}
              onClick={() => {
                if (!disabledState && onSelect) {
                  onSelect(new Date(currentYear, currentMonth, day));
                }
              }}
              className={cn(
                'h-7 w-7 text-xs rounded-xs flex items-center justify-center transition-colors font-mono',
                selectedState && 'bg-primary text-primary-foreground font-bold shadow-xs',
                !selectedState && todayState && 'border border-primary/50 font-bold text-primary',
                !selectedState && !todayState && !disabledState && 'hover:bg-muted text-foreground',
                disabledState && 'opacity-30 cursor-not-allowed text-muted-foreground'
              )}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
};

