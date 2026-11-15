import React, { useState } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Checkbox } from '../../components/ui/checkbox';
import { Switch } from '../../components/ui/switch';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '../../components/ui/table';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Separator } from '../../components/ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { DatePicker } from '../../components/ui/date-picker';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '../../components/ui/tooltip';
import { MoreHorizontal, Calendar, Info, Check, Sparkles } from 'lucide-react';

export const UiFixedPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [switchChecked, setSwitchChecked] = useState(true);
  const [checkboxChecked, setCheckboxChecked] = useState(true);

  return (
    <div className="space-y-10 pb-16">
      {/* Header Info */}
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          UI/UX Fixed — Source of Truth (SoT) Showcase
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Halaman etalase komponen murni dari <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">components/ui/*</code> tanpa modifikasi ukuran, padding, atau rounded kustom di level halaman konten.
        </p>
      </div>

      {/* SEKSI 1: BUTTONS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">1. Buttons (Komponen Tombol)</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil <code className="font-mono text-[11px]">&lt;Button variant="..." size="..."&gt;</code> bawaan.</p>
        </div>

        {/* Variant Buttons */}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Varian Tombol</Label>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="default">Default / Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="link">Link Button</Button>
            <Button disabled>Disabled</Button>
          </div>
        </div>

        {/* Size Buttons */}
        <div className="space-y-2 pt-2">
          <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Ukuran Tombol</Label>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Button size="sm"</Button>
            <Button size="default">Button size="default"</Button>
            <Button size="lg">Button size="lg"</Button>
            <Button size="icon" variant="outline" aria-label="Icon Button">
              <Sparkles className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      <Separator />

      {/* SEKSI 2: FORM INPUTS & TEXTAREA */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">2. Form Inputs & Textarea</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil <code className="font-mono text-[11px]">&lt;Input /&gt;</code> dan <code className="font-mono text-[11px]">&lt;Textarea /&gt;</code>.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label>Input Teks Normal</Label>
            <Input placeholder="Ketik sesuatu di sini..." />
          </div>

          <div className="space-y-2">
            <Label>Input Password</Label>
            <Input type="password" placeholder="Masukkan kata sandi..." defaultValue="SecretPassword123" />
          </div>

          <div className="space-y-2">
            <Label>Input Disabled</Label>
            <Input disabled value="Nilai tidak dapat diubah (Disabled)" />
          </div>

          <div className="space-y-2">
            <Label>Input Angka</Label>
            <Input type="number" placeholder="0" defaultValue="15000000" />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label>Textarea (Catatan / Alamat)</Label>
            <Textarea placeholder="Tuliskan keterangan detail di sini..." rows={3} />
          </div>
        </div>
      </section>

      <Separator />

      {/* SEKSI 3: SELECT & DROPDOWN FILTER */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">3. Select Dropdown</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil <code className="font-mono text-[11px]">&lt;Select&gt;&lt;SelectTrigger&gt;...&lt;/Select&gt;</code>.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label>Pilihan Cabang Dealer</Label>
            <Select defaultValue="scbd">
              <SelectTrigger>
                <SelectValue placeholder="Pilih cabang..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="scbd">SCBD Mega Showroom</SelectItem>
                <SelectItem value="pondok-indah">Pondok Indah VIP</SelectItem>
                <SelectItem value="kelapa-gading">Kelapa Gading Workshop</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Pilihan Peran Akses</Label>
            <Select defaultValue="sales">
              <SelectTrigger>
                <SelectValue placeholder="Pilih peran..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrator</SelectItem>
                <SelectItem value="sales">Sales Executive</SelectItem>
                <SelectItem value="finance">Staf Keuangan</SelectItem>
                <SelectItem value="workshop">Staf Bengkel & SA</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Select Disabled</Label>
            <Select disabled defaultValue="locked">
              <SelectTrigger>
                <SelectValue placeholder="Terkunci..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="locked">Opsi Terkunci</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <Separator />

      {/* SEKSI 4: DATE PICKER & KALENDER */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">4. DatePicker (Pemilih Tanggal)</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil komponen <code className="font-mono text-[11px]">&lt;DatePicker value=&#123;...&#125; onChange=&#123;...&#125; /&gt;</code>.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 max-w-xl gap-6">
          <div className="space-y-2">
            <Label>Tanggal Operasional Aktif</Label>
            <DatePicker value={selectedDate} onChange={setSelectedDate} />
          </div>

          <div className="space-y-2">
            <Label>Tanggal Disabled</Label>
            <DatePicker disabled placeholder="Tanggal dinonaktifkan" />
          </div>
        </div>
      </section>

      <Separator />

      {/* SEKSI 5: BADGES (STATUS TINTED GLASS & STANDAR) */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">5. Badges (Lencana Status)</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil varian dari <code className="font-mono text-[11px]">&lt;Badge variant="..."&gt;</code>.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="default">Default Badge</Badge>
          <Badge variant="secondary">Secondary Badge</Badge>
          <Badge variant="outline">Outline Badge</Badge>
          <Badge variant="destructive">Destructive</Badge>
          <Badge variant="success">Success (Aktif / Lunas)</Badge>
          <Badge variant="warning">Warning (Menunggu / Hold)</Badge>
          <Badge variant="danger">Danger (Kritis / Batal)</Badge>
          <Badge variant="info">Info (Proses / On Progress)</Badge>
        </div>
      </section>

      <Separator />

      {/* SEKSI 6: CHECKBOX & SWITCH */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">6. Checkbox & Switch</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil <code className="font-mono text-[11px]">&lt;Checkbox /&gt;</code> dan <code className="font-mono text-[11px]">&lt;Switch /&gt;</code>.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox id="terms1" checked={checkboxChecked} onCheckedChange={(v) => setCheckboxChecked(!!v)} />
              <Label htmlFor="terms1">Saya menyetujui syarat & ketentuan operasional dealer</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="terms2" disabled checked />
              <Label htmlFor="terms2" className="text-muted-foreground">Persetujuan sistem permanen (Disabled)</Label>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-3">
              <Switch id="notif-toggle" checked={switchChecked} onCheckedChange={setSwitchChecked} />
              <Label htmlFor="notif-toggle">Notifikasi WhatsApp Otomatis ke Konsumen</Label>
            </div>
            <div className="flex items-center space-x-3">
              <Switch id="disabled-toggle" disabled />
              <Label htmlFor="disabled-toggle" className="text-muted-foreground">Sinkronisasi Server Pusat (Disabled)</Label>
            </div>
          </div>
        </div>
      </section>

      <Separator />

      {/* SEKSI 7: CARD CONTAINERS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">7. Card Container</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil komponen <code className="font-mono text-[11px]">&lt;Card&gt;&lt;CardHeader&gt;&lt;CardContent&gt;...&lt;/Card&gt;</code>.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Ringkasan Informasi SPK</CardTitle>
              <CardDescription>Nomor registrasi deal pemesanan unit kendaraan konsumen.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground">
                Ini adalah isi di dalam <code className="font-mono text-xs bg-muted px-1 rounded">&lt;CardContent&gt;</code>. Kontur border, background putih, dan radius ditentukan murni dari <code className="font-mono text-xs">card.tsx</code>.
              </p>
            </CardContent>
            <CardFooter className="justify-between">
              <span className="text-xs text-muted-foreground">Status: Terverifikasi</span>
              <Button size="sm">Detail SPK</Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Metrik Operasional Bengkel</CardTitle>
              <CardDescription>Utilisasi stall servis dan ketersediaan mekanik aktif hari ini.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Stall Servis Aktif</span>
                  <span className="font-bold font-mono">8 / 10 Stall</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Teknisi Bertugas</span>
                  <span className="font-bold font-mono">14 Orang</span>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" size="sm" className="w-full">Lihat Antrean Pit</Button>
            </CardFooter>
          </Card>
        </div>
      </section>

      <Separator />

      {/* SEKSI 8: TABLE DATA HIGH-DENSITY */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">8. Table Data (Tabel Operasional)</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil komponen <code className="font-mono text-[11px]">&lt;Table&gt;&lt;TableHeader&gt;&lt;TableBody&gt;...&lt;/Table&gt;</code>.</p>
        </div>

        <div className="border border-border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode Unit / VIN</TableHead>
                <TableHead>Nama Kendaraan</TableHead>
                <TableHead>Tahun</TableHead>
                <TableHead>Harga OTR</TableHead>
                <TableHead>Status Stok</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-mono text-xs">VIN-JKT-882190</TableCell>
                <TableCell className="font-medium text-xs">Toyota Kijang Innova Zenix 2.0 V CVT</TableCell>
                <TableCell className="font-mono text-xs">2024</TableCell>
                <TableCell className="font-mono text-xs">Rp 473.600.000</TableCell>
                <TableCell>
                  <Badge variant="success">AVAILABLE</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm">Pilih Unit</Button>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-mono text-xs">VIN-JKT-771032</TableCell>
                <TableCell className="font-medium text-xs">Honda HR-V 1.5 SE CVT</TableCell>
                <TableCell className="font-mono text-xs">2023</TableCell>
                <TableCell className="font-mono text-xs">Rp 416.100.000</TableCell>
                <TableCell>
                  <Badge variant="warning">RESERVED</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm">Pilih Unit</Button>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-mono text-xs">VIN-JKT-554198</TableCell>
                <TableCell className="font-medium text-xs">Hyundai Ioniq 5 Signature Long Range</TableCell>
                <TableCell className="font-mono text-xs">2024</TableCell>
                <TableCell className="font-mono text-xs">Rp 895.000.000</TableCell>
                <TableCell>
                  <Badge variant="secondary">SOLD</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm">Pilih Unit</Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </section>

      <Separator />

      {/* SEKSI 9: DIALOG / MODAL POPUP */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">9. Dialog / Modal Pop-up</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil komponen <code className="font-mono text-[11px]">&lt;Dialog&gt;&lt;DialogContent&gt;...&lt;/Dialog&gt;</code>.</p>
        </div>

        <div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="default">Buka Dialog Konfirmasi Contoh</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Konfirmasi Serah Terima Kendaraan (BASTK)</DialogTitle>
                <DialogDescription>
                  Pastikan 10-titik inspeksi fisik kendaraan dan dokumen STNK/BPKB telah diperiksa bersama konsumen.
                </DialogDescription>
              </DialogHeader>
              <div className="py-2 text-sm text-foreground">
                Ini adalah isi dialog tanpa penambahan kelas padding atau lekukan kustom di pemanggilnya. Seluruh tampilan diturunkan langsung dari <code className="font-mono text-xs">dialog.tsx</code>.
              </div>
              <DialogFooter>
                <Button variant="outline">Batal</Button>
                <Button>Konfirmasi Selesai</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </section>

      <Separator />

      {/* SEKSI 10: DROPDOWN MENU */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">10. Dropdown Menu (Aksi Titik Tiga)</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil <code className="font-mono text-[11px]">&lt;DropdownMenu&gt;&lt;DropdownMenuContent&gt;...&lt;/DropdownMenu&gt;</code>.</p>
        </div>

        <div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreHorizontal className="h-4 w-4 mr-1.5" />
                Menu Aksi Operasional
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem>Ubah Data Master</DropdownMenuItem>
              <DropdownMenuItem>Salin Kode Part / VIN</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive">
                Hapus Entitas
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </section>

      <Separator />

      {/* SEKSI 11: AVATAR & TOOLTIP */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">11. Avatar & Tooltip</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil komponen <code className="font-mono text-[11px]">&lt;Avatar&gt;</code> dan <code className="font-mono text-[11px]">&lt;Tooltip&gt;</code>.</p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>RP</AvatarFallback>
            </Avatar>
            <div>
              <div className="text-xs font-bold text-foreground">Rian Pratama</div>
              <div className="text-[11px] text-muted-foreground">Sales Executive</div>
            </div>
          </div>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm">
                  <Info className="h-4 w-4 mr-1.5" />
                  Hover untuk Tooltip
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Ini adalah tampilan bawaan tooltip.tsx</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </section>

      <Separator />

      {/* SEKSI 12: TABS (HORIZONTAL SWITCHER) */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">12. Tabs</h2>
          <p className="text-xs text-muted-foreground">Murni memanggil <code className="font-mono text-[11px]">&lt;Tabs&gt;&lt;TabsList&gt;&lt;TabsTrigger&gt;...&lt;/Tabs&gt;</code>.</p>
        </div>

        <Tabs defaultValue="overview" className="max-w-xl">
          <TabsList>
            <TabsTrigger value="overview">Ikhtisar</TabsTrigger>
            <TabsTrigger value="transactions">Transaksi Kasir</TabsTrigger>
            <TabsTrigger value="audit">Log Audit</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="p-4 border rounded-md mt-2">
            <p className="text-xs text-muted-foreground">Konten tab Ikhtisar ditampilkan di sini.</p>
          </TabsContent>
          <TabsContent value="transactions" className="p-4 border rounded-md mt-2">
            <p className="text-xs text-muted-foreground">Konten tab Transaksi Kasir ditampilkan di sini.</p>
          </TabsContent>
          <TabsContent value="audit" className="p-4 border rounded-md mt-2">
            <p className="text-xs text-muted-foreground">Konten tab Log Audit ditampilkan di sini.</p>
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
};

export default UiFixedPage;
