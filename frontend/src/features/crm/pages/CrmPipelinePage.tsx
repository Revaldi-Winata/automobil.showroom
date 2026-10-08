import React from 'react';
import { Users, Plus, Phone, Calendar, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const CrmPipelinePage: React.FC = () => {
  const columns = [
    {
      title: 'Lead Masuk',
      count: 3,
      leads: [
        { name: 'Rian Pratama', model: 'Avanza 1.5 G CVT', source: 'Katalog Web', budget: 'Rp 300 Jt' },
        { name: 'Sinta Wulandari', model: 'HR-V RS Turbo', source: 'AI Assistant', budget: 'Rp 550 Jt' },
      ],
    },
    {
      title: 'Inquiry & Kontak',
      count: 2,
      leads: [
        { name: 'Hadi Gunawan', model: 'Ioniq 5 Long Range', source: 'Walk-In', budget: 'Rp 800 Jt' },
      ],
    },
    {
      title: 'Minat / Test Drive',
      count: 2,
      leads: [
        { name: 'Budi Hartono', model: 'Innova Zenix Q Hybrid', source: 'Katalog Web', budget: 'Rp 650 Jt' },
      ],
    },
    {
      title: 'Negosiasi SPK',
      count: 1,
      leads: [
        { name: 'Denny Sumargo', model: 'Fortuner 2.8 GR Sport', source: 'Referral', budget: 'Rp 750 Jt' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Pipeline Leads & CRM Sales
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Visualisasi alur prospek penjualan (Kanban Pipeline) dari tahap Lead hingga Booking & Closed-Won.
          </p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2 text-xs">
          <Plus className="w-4 h-4" /> Tambah Lead Baru
        </Button>
      </div>

      {/* Kanban Board Columns */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {columns.map((col, idx) => (
          <div key={idx} className="bg-slate-200/70 p-4 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-xs uppercase tracking-wider text-slate-700">{col.title}</h2>
              <Badge variant="outline" className="bg-white text-[10px]">{col.count}</Badge>
            </div>

            <div className="space-y-3">
              {col.leads.map((lead, lIdx) => (
                <Card key={lIdx} className="bg-white border-slate-200 shadow-sm hover:shadow transition-shadow">
                  <CardContent className="p-3.5 space-y-2">
                    <div className="flex justify-between items-start">
                      <p className="font-bold text-xs text-slate-900">{lead.name}</p>
                      <span className="text-[10px] font-semibold text-blue-600">{lead.budget}</span>
                    </div>
                    <p className="text-[11px] text-slate-600">{lead.model}</p>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                      <span>Sumber: {lead.source}</span>
                      <Button variant="ghost" size="sm" className="h-6 px-1.5 text-[10px] text-blue-600">
                        Follow-Up
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
