import React from 'react';
import { Link } from 'react-router-dom';
import { Scale, X, ArrowRight, Trash2, Car } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';

export const CompareDock: React.FC = () => {
  const { compareVehicles, removeFromCompare, clearCompare } = useCompare();

  if (compareVehicles.length === 0) {
    return null;
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <aside
      aria-label="Vehicle Comparison Dock"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-[18px] p-3 sm:p-4 animate-in fade-in slide-in-from-bottom duration-200"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Selected vehicle thumbnails */}
        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none py-1">
          <div className="flex items-center gap-2 pr-2 border-r border-slate-200 dark:border-slate-800 shrink-0">
            <div className="h-8 w-8 rounded-[10px] bg-orange-100 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
              <Scale className="h-4 w-4" />
            </div>
            <div className="hidden md:block">
              <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight">Komparasi</p>
              <p className="text-[10px] text-slate-500 font-mono leading-tight">{compareVehicles.length}/4 Unit</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {compareVehicles.map((vehicle) => (
              <div
                key={`dock-${vehicle.id}`}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-[10px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0 text-xs"
              >
                {vehicle.primaryPhoto ? (
                  <img
                    src={vehicle.primaryPhoto}
                    alt={vehicle.title}
                    className="h-8 w-11 object-cover rounded-[6px]"
                  />
                ) : (
                  <div className="h-8 w-11 bg-slate-200 dark:bg-slate-800 rounded-[6px] flex items-center justify-center">
                    <Car className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                )}
                <div className="max-w-[110px] sm:max-w-[140px] truncate">
                  <p className="font-semibold text-slate-900 dark:text-white truncate text-[11px] leading-tight">
                    {vehicle.title}
                  </p>
                  <p className="text-[10px] text-orange-600 dark:text-orange-400 font-mono truncate leading-tight">
                    {formatPrice(vehicle.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCompare(vehicle.id)}
                  aria-label={`Hapus ${vehicle.title} dari komparasi`}
                  className="h-5 w-5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-rose-600 transition-colors ml-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={clearCompare}
            className="px-3 py-2 rounded-[10px] text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <Link
            to="/compare"
            className="px-4 py-2 rounded-[10px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <span>Bandingkan Sekarang</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </aside>
  );
};
