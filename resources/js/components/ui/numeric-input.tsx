import React, { useState, useRef, useEffect } from 'react';
import { Input } from './input';
import { cn } from '@/lib/utils';

export interface NumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: string | number;
  onValueChange: (val: string) => void;
  allowSigned?: boolean;
  allowDecimal?: boolean;
  errorMessage?: string;
}

export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onValueChange,
  allowSigned = false,
  allowDecimal = false,
  errorMessage = 'Harus diisi dengan angka',
  className,
  onKeyDown,
  onPaste,
  ...props
}) => {
  const [invalidNotice, setInvalidNotice] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerNotice = () => {
    setInvalidNotice(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setInvalidNotice(false), 3000);
  };

  const sanitize = (raw: string): string => {
    const hasLeadingMinus = allowSigned && raw.startsWith('-');
    let cleaned = raw.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, '');
    if (allowDecimal) {
      const dotIndex = cleaned.indexOf('.');
      if (dotIndex !== -1) {
        cleaned = cleaned.slice(0, dotIndex + 1) + cleaned.slice(dotIndex + 1).replace(/\./g, '');
      }
    }
    return hasLeadingMinus ? `-${cleaned}` : cleaned;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;

    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length > 1) return; // Allow Backspace, Tab, Enter, Arrow keys, etc.

    const isDigit = /^[0-9]$/.test(e.key);
    const isValidMinus = allowSigned && e.key === '-' && e.currentTarget.selectionStart === 0;
    const isValidDot = allowDecimal && e.key === '.' && !e.currentTarget.value.includes('.');

    if (!isDigit && !isValidMinus && !isValidDot) {
      e.preventDefault();
      triggerNotice();
    } else {
      setInvalidNotice(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const cleaned = sanitize(raw);
    if (cleaned !== raw) {
      triggerNotice();
    } else {
      setInvalidNotice(false);
    }
    onValueChange(cleaned);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(e);
    const pasted = e.clipboardData.getData('text');
    const cleaned = sanitize(pasted);
    if (cleaned !== pasted) {
      triggerNotice();
    }
  };

  return (
    <div className="space-y-1">
      <Input
        {...props}
        type="text"
        inputMode={allowDecimal ? 'decimal' : allowSigned ? 'text' : 'numeric'}
        value={value}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
        onPaste={handlePaste}
        aria-invalid={invalidNotice || undefined}
        className={cn(
          'font-mono tabular-nums',
          invalidNotice && 'border-destructive focus-visible:ring-destructive focus-visible:border-destructive',
          className
        )}
      />
      {invalidNotice && (
        <p className="text-[11px] font-medium text-destructive">{errorMessage}</p>
      )}
    </div>
  );
};
