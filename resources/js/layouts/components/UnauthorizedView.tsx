import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card';
import { Button } from '../../components/ui/button';

export const UnauthorizedView: React.FC = () => {
  return (
    <div className="flex items-center justify-center min-h-[60vh] p-4">
      <Card className="max-w-md w-full rounded-2xl border-border bg-card shadow-lg text-center">
        <CardHeader className="space-y-3 pb-4">
          <div className="mx-auto h-12 w-12 rounded-xl bg-destructive/10 flex items-center justify-center text-destructive">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl font-bold tracking-tight text-foreground">
            403 - Akses Ditolak
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground leading-relaxed">
            Anda tidak memiliki izin untuk mengakses modul ini. Silakan hubungi administrator jika Anda memerlukan akses.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground pb-4">
          Modul ini dibatasi berdasarkan kebijakan matriks peran akun Anda.
        </CardContent>
        <CardFooter className="flex justify-center pt-2">
          <Button asChild variant="default" size="sm">
            <Link to="/dashboard" className="inline-flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Dashboard Utama</span>
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};
