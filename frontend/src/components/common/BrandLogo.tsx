import React, { useState } from 'react';
import { Car } from 'lucide-react';
import { cn } from '../../lib/utils';
import logoImg from '../../assets/logo.png';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className,
  size = 'md',
  showSubtitle = true,
  inverted = false,
}) => {
  const [imageError, setImageError] = useState(false);

  const sizeConfigs = {
    sm: {
      imgHeight: 'h-7',
      iconSize: 18,
      titleSize: 'text-sm',
      subSize: 'text-[9px]',
    },
    md: {
      imgHeight: 'h-9',
      iconSize: 22,
      titleSize: 'text-base sm:text-lg',
      subSize: 'text-[10px]',
    },
    lg: {
      imgHeight: 'h-12',
      iconSize: 28,
      titleSize: 'text-xl sm:text-2xl',
      subSize: 'text-[11px]',
    },
  };

  const config = sizeConfigs[size];

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      {!imageError ? (
        <div className="relative flex items-center justify-center overflow-hidden rounded">
          {/* 
            Mask white background on logo asset across themes using CSS blend modes:
            - Inverted mode (dark surface): invert turns white to black and black to white, mix-blend-screen blends seamlessly
            - Standard light mode: mix-blend-multiply blends pure white (#FFF) into light backgrounds
            - Standard dark mode: dark:invert dark:mix-blend-screen adapts when root has .dark class
          */}
          <img
            src={logoImg}
            alt="AutoMobil Logo"
            onError={() => setImageError(true)}
            className={cn(
              'object-contain w-auto transition-all duration-200',
              config.imgHeight,
              inverted
                ? 'invert mix-blend-screen'
                : 'mix-blend-multiply dark:invert dark:mix-blend-screen'
            )}
          />
        </div>
      ) : (
        <div
          className={cn(
            'w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm',
            inverted
              ? 'bg-white text-zinc-950'
              : 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
          )}
        >
          <Car size={config.iconSize} strokeWidth={2} />
        </div>
      )}

      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-bold tracking-tight font-sans',
            inverted ? 'text-white' : 'text-zinc-950 dark:text-white',
            config.titleSize
          )}
        >
          AutoMobil
        </span>
        {showSubtitle && (
          <span
            className={cn(
              'tracking-widest uppercase font-semibold mt-0.5',
              inverted ? 'text-zinc-400' : 'text-zinc-500 dark:text-zinc-400',
              config.subSize
            )}
          >
            Official Dealership
          </span>
        )}
      </div>
    </div>
  );
};
