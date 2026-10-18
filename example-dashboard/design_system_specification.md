# 🖤🤍 Skymetrics — Mathematically Scaled UI/UX Design System (`DESIGN.md`)
**8pt Grid System · Modular Scale Typography · Antialiased Monochrome · Shadcn UI Compatible**

Dokumen ini mendasarkan seluruh perhitungan ukuran (*size*), jarak (*spacing*), dan hierarki tipografi menggunakan prinsip matematika UI/UX standar industri (*8pt Grid System* dan *Modular Typography Scale* dengan rasio 1.250 Major Third).

## 1. Perhitungan Sistem Spacing (8pt Modular Grid)
Seluruh padding, margin, dan gap antar komponen dikalikan dari unit dasar **8px** (dengan sub-unit **4px** untuk *micro-spacing*):
- `spacing-1` = 4px (0.25rem) — *Tight gaps inside badges/tags*
- `spacing-2` = 8px (0.5rem) — *Internal card padding micro*
- `spacing-3` = 12px (0.75rem) — *Input padding vertical*
- `spacing-4` = 16px (1.0rem) — *Standard card inner padding (`p-4`)*
- `spacing-5` = 20px (1.25rem) — *Section gap internal*
- `spacing-6` = 24px (1.5rem) — *Major card padding (`p-6`)*
- `spacing-7` = 28px (1.75rem) — *Outer container radii / Card rounded (`rounded-[28px]`)*

## 2. Perhitungan Tipografi (Modular Scale 1.250)
Basis ukuran teks (`1rem` = 16px) dengan skala multiplikasi konsisten:
- **Caption / Mono Badge:** `11px` (`0.6875rem`) — `line-height: 16px`
- **Body / Form Input:** `13px` (`0.8125rem`) — `line-height: 20px` (Konsisten di semua tombol & form)
- **Card Header Title:** `15px` (`0.9375rem`) — `line-height: 22px` (`font-bold`)
- **Section Heading:** `18px` (`1.125rem`) — `line-height: 28px`
- **Hero Display:** `28px` (`1.75rem`) — `line-height: 34px`