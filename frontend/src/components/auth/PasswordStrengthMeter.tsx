import React from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface PasswordStrengthMeterProps {
  password?: string;
  className?: string;
  showCriteria?: boolean;
}

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({
  password = '',
  className,
  showCriteria = true,
}) => {
  const hasMinLength = password.length >= 8;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const criteria = [
    { label: 'Min. 8 karakter', valid: hasMinLength },
    { label: 'Huruf besar & kecil', valid: hasLower && hasUpper },
    { label: 'Angka (0-9)', valid: hasNumber },
    { label: 'Simbol khusus (@$!%*?)', valid: hasSpecial },
  ];

  const score = criteria.filter((c) => c.valid).length;

  const strengthLabels = ['', 'Lemah', 'Cukup', 'Kuat', 'Sangat Kuat (Aman)'];

  if (!password) {
    return null;
  }

  return (
    <div className={cn('space-y-2.5 pt-1 select-none', className)}>
      <div className="flex items-center justify-between text-xs">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Kekuatan Kata Sandi
        </span>
        <span className="font-medium text-xs text-zinc-900 dark:text-zinc-100">
          {strengthLabels[score] || 'Sangat Lemah'}
        </span>
      </div>

      {/* 4 Monochrome Segment Bars */}
      <div className="grid grid-cols-4 gap-1.5 h-1.5">
        {[1, 2, 3, 4].map((step) => {
          const isFilled = score >= step;
          return (
            <div
              key={step}
              className={cn(
                'rounded-full transition-all duration-300',
                isFilled
                  ? 'bg-zinc-950 dark:bg-white shadow-xs'
                  : 'bg-zinc-200 dark:bg-zinc-800'
              )}
            />
          );
        })}
      </div>

      {showCriteria && (
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {criteria.map((item, index) => (
            <div
              key={index}
              className={cn(
                'flex items-center gap-1.5 text-[11px] transition-colors duration-200',
                item.valid
                  ? 'text-zinc-900 dark:text-zinc-200 font-medium'
                  : 'text-zinc-400 dark:text-zinc-600'
              )}
            >
              {item.valid ? (
                <div className="w-3.5 h-3.5 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                  <Check size={9} strokeWidth={3} />
                </div>
              ) : (
                <div className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-zinc-700 flex items-center justify-center shrink-0 text-zinc-400">
                  <X size={8} strokeWidth={2.5} />
                </div>
              )}
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
