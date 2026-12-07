import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { ProfileFormCard } from '../../components/profile/ProfileFormCard';
import { PasswordSecurityCard } from '../../components/profile/PasswordSecurityCard';
import { RoleSessionCard } from '../../components/profile/RoleSessionCard';
import { User, Lock, ShieldCheck } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user, role } = useAuth();
  const [activeTab, setActiveTab] = useState('profil');

  const displayName = user?.fullName || 'Pengguna';
  const initials = displayName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {role === 'CUSTOMER' ? 'Akun Saya' : 'Profil & Pengaturan'}
          </h1>
          <p className="text-sm text-muted-foreground">Kelola informasi akun, kata sandi, dan hak akses sesi Anda.</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-flush-orange-50 text-flush-orange-700 font-semibold text-xs">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold text-foreground">{displayName}</p>
            <Badge variant="outline">{role || 'Customer'}</Badge>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="profil" className="gap-1.5">
            <User className="h-4 w-4" strokeWidth={1.75} />
            Profil Saya
          </TabsTrigger>
          <TabsTrigger value="keamanan" className="gap-1.5">
            <Lock className="h-4 w-4" strokeWidth={1.75} />
            Keamanan & Kata Sandi
          </TabsTrigger>
          <TabsTrigger value="sesi" className="gap-1.5">
            <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            Peran & Sesi
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profil">
          <ProfileFormCard />
        </TabsContent>
        <TabsContent value="keamanan">
          <PasswordSecurityCard />
        </TabsContent>
        <TabsContent value="sesi">
          <RoleSessionCard />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
