import * as React from 'react';
import { UploadCloud, File, X, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './button';

export interface FileUploadProps {
  label?: string;
  accept?: string;
  maxSizeMB?: number;
  onFileSelect?: (file: File) => void;
  className?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label = 'Upload Transfer Slip or Document',
  accept = 'image/*,.pdf',
  maxSizeMB = 5,
  onFileSelect,
  className,
}) => {
  const [file, setFile] = React.useState<File | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      onFileSelect?.(selected);
    }
  };

  const removeFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const dropped = e.dataTransfer.files[0];
            setFile(dropped);
            onFileSelect?.(dropped);
          }
        }}
        className={cn(
          'relative flex flex-col items-center justify-center p-5 rounded-[16px] border-2 border-dashed transition-all cursor-pointer select-none text-center',
          isDragging
            ? 'border-zinc-950 dark:border-white bg-zinc-100 dark:bg-zinc-800'
            : 'border-zinc-300 dark:border-zinc-700/80 hover:border-zinc-400 bg-surface dark:bg-surface-dark shadow-tinted-sm'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="hidden"
        />

        {file ? (
          <div className="flex items-center gap-3 w-full max-w-xs p-2 rounded-[12px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
            <File className="w-5 h-5 text-emerald-500 shrink-0" />
            <div className="min-w-0 flex-1 text-left">
              <p className="text-xs font-semibold truncate text-zinc-900 dark:text-zinc-100">
                {file.name}
              </p>
              <p className="text-[10px] font-mono text-zinc-400">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
            <button
              type="button"
              onClick={removeFile}
              className="p-1 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-400 hover:text-rose-500 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="w-10 h-10 rounded-[12px] bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 mb-2">
              <UploadCloud className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{label}</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">
              Drag & drop or click to browse (Max {maxSizeMB}MB)
            </p>
          </>
        )}
      </div>
    </div>
  );
};
