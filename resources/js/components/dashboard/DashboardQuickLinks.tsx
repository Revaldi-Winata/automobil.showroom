import React from 'react';
import { Link } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';
import { Button } from '../ui/button';

export interface QuickLinkItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface DashboardQuickLinksProps {
  links: QuickLinkItem[];
}

export const DashboardQuickLinks: React.FC<DashboardQuickLinksProps> = ({
  links,
}) => {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold tracking-tight text-foreground">
        Akses Cepat Modul
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Button
              key={link.href}
              variant="outline"
              size="default"
              asChild
              className="justify-start h-11 rounded-xl"
            >
              <Link to={link.href} className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="truncate">{link.label}</span>
              </Link>
            </Button>
          );
        })}
      </div>
    </div>
  );
};
