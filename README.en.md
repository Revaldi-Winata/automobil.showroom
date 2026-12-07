<div align="center">

# 🚗 AutoMobil

**An open-source, all-in-one automotive dealership platform — from Public Showroom & Live Web Chat to Cashiers, Workshop, and After-Sales.**

[![Tests](https://img.shields.io/badge/Tests-204%20Passed-22C55E?style=for-the-badge&logo=phpunit&logoColor=white)](#5-%EF%B8%8F-structure--testing)
[![RBAC](https://img.shields.io/badge/RBAC-9%20Roles-0EA5E9?style=for-the-badge)](#3--usage)
[![PHP](https://img.shields.io/badge/PHP-%5E8.3-777BB4?style=for-the-badge&logo=php&logoColor=white)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-13.x-FF2D20?style=for-the-badge&logo=laravel&logoColor=white)](https://laravel.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Status: Archived](https://img.shields.io/badge/Status-Archived-64748B?style=for-the-badge)](#6--archive-status-security--license)

🌐 **Language:** [Bahasa Indonesia (Primary)](README.md) · **English**

[Highlights](#1--highlights) · [Overview](#2-%EF%B8%8F-overview) · [Usage](#3--usage) · [Installation](#4-%EF%B8%8F-installation) · [Structure & Tests](#5-%EF%B8%8F-structure--testing)

</div>

---

## [1] 🌟 Highlights

- 🚘 **One codebase for every dealership workflow:** Public showroom, live web chat, sales CRM, showroom & workshop cashiers, spare parts inventory, and after-sales tracking unified in one app.
- 🔄 **Automatic inventory sync:** Vehicles approved in *inbound procurement* & inspection publish straight to the public catalog, lock on booking/SPK, and mark `SOLD` on handover.
- 🔐 **9 ready-to-use RBAC roles:** Dedicated dashboards and API permissions for `ADMIN`, `MANAGEMENT`, `SALES_MANAGER`, `SALES`, `INVENTORY_STAFF`, `FINANCE_STAFF`, `WORKSHOP_STAFF`, `SPARE_PART_STAFF`, and `CUSTOMER`.
- ✅ **Battle-tested business rules:** **204 automated PHPUnit tests** (1,598 assertions) guard critical invariants like cashier isolation and double-booking prevention.
- ⚡ **Up and running in minutes:** Clone, run `php artisan migrate --seed`, and sign in right away with 9 pre-seeded demo accounts.

---

## [2] ℹ️ Overview

**AutoMobil** is an open-source **Dealer Management System (DMS)** and **Public Showroom Portal** built as a **Laravel 13 + React 19 + TypeScript** full-stack monolith. It replaces fragmented dealership workflows—spreadsheets for stock, personal chats for leads, and disconnected POS tools for service bays—with one unified, auditable platform.

Visitors can browse available vehicles, compare specs, run financing simulations, book test drives or trade-ins, and chat live with sales staff. Internally, sales, inventory, finance, workshop, and management teams all operate on the same real-time data.

| Aspect | AutoMobil (Monolith DMS) | Spreadsheets / Disconnected Tools |
| :--- | :--- | :--- |
| **Inventory & Price Sync** | Automatic from Procurement → Showroom → SPK | Manual re-entry across departments |
| **Financial Audit Trail** | Centralized with payment proofs & cashier verification | Scattered files, prone to discrepancies |
| **Customer Portal & Chat** | Directly wired into the internal CRM lead pipeline | Relies on disconnected third-party tools |

### 🗺️ System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 19 + TypeScript + Vite)"]
        PUB["Public Showroom\n(Catalog, Simulation, Web Chat)"]
        CUST["Customer Portal\n(Payments, Test Drive, Trade-In)"]
        ADMIN["Backoffice DMS\n(8 Staff & Management Roles)"]
    end

    subgraph API["Backend Monolith (Laravel 13 + Sanctum)"]
        AUTH["Sanctum Auth & RBAC"]
        CTRL["REST API (/api/*)"]
        SVC["Domain Services"]
    end

    subgraph Data["Storage & Cache"]
        DB[("MySQL / MariaDB")]
        CACHE[("Cache / Session")]
    end

    PUB -->|"Axios + TanStack Query"| CTRL
    CUST -->|"Bearer Token"| AUTH
    ADMIN -->|"Bearer Token"| AUTH
    AUTH --> CTRL
    CTRL --> SVC
    SVC --> DB
    SVC --> CACHE
```

---

## [3] 🚀 Usage

Once the server is running at `http://localhost:8000`, you can open:
- **Public Showroom:** `http://localhost:8000` (catalog, financing calculator, test drive, live web chat)
- **Staff & Customer Login:** `http://localhost:8000/login`

Quick API example from the terminal:

```bash
# 1. Authenticate and get a Sanctum Bearer Token
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@automobil.com","password":"password123"}'

# 2. Fetch public showroom vehicles
curl -X GET http://localhost:8000/api/vehicles
```

<details>
<summary><strong>🔑 9 Pre-Seeded Demo Accounts (Password: <code>password123</code>)</strong></summary>

| Role | Email | Primary Scope |
| :--- | :--- | :--- |
| `ADMIN` | `admin@automobil.com` | Full system access, user management, web chat |
| `MANAGEMENT` | `management@automobil.com` | Executive dashboard & cross-module reports |
| `SALES_MANAGER` | `sales.manager@automobil.com` | Procurement approvals, CRM pipeline, sales KPIs |
| `SALES` | `sales@automobil.com` | Leads, follow-ups, test drives, quotations, bookings, SPK |
| `INVENTORY_STAFF` | `inventory@automobil.com` | Showroom stock, inbound procurement, inspections |
| `FINANCE_STAFF` | `finance@automobil.com` | Showroom & workshop cashiers, leasing, refunds, logs |
| `WORKSHOP_STAFF` | `workshop@automobil.com` | Work orders, service reservations, mechanics & KPIs |
| `SPARE_PART_STAFF` | `sparepart@automobil.com` | Spare parts stock, categories, movements, OTC sales |
| `CUSTOMER` | `customer@automobil.com` | Customer portal (payments, test drives, trade-ins, chat) |

</details>

<details>
<summary><strong>📡 Core Endpoint Reference</strong></summary>

| Module | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/login` | Public | Login & issue Sanctum token |
| **Showroom** | `GET /api/vehicles` | Public | List available vehicles & filters |
| **Web Chat** | `POST /api/public/web-chat/init` | Public | Initialize guest chat session |
| **Web Chat** | `GET /api/public/web-chat/messages` | Public | Poll messages via `sessionToken` |
| **Dashboard** | `GET /api/reports/dashboard` | Staff (RBAC) | Role-scoped KPIs & worklists |
| **Customer** | `GET /api/customer/overview` | `CUSTOMER` | Customer portal summary |
| **Workshop** | `GET /api/workshop/analytics` | `WORKSHOP_STAFF` | Work order & workshop analytics |

</details>

---

## [4] ⬇️ Installation

### Minimum Requirements
- **PHP >= 8.3** (`pdo_mysql`, `mbstring`, `openssl`, `fileinfo` extensions enabled)
- **Composer >= 2.x**
- **Node.js >= 20.x** & **npm**
- **MySQL / MariaDB** (XAMPP, Laragon, or Docker)

### Setup Steps

```bash
# 1. Clone repository & install dependencies
git clone https://github.com/Revaldi-Winata/automobil.showroom.git
cd automobil.showroom
composer install && npm install

# 2. Configure .env & generate encryption key
cp .env.example .env && php artisan key:generate
```

> [!IMPORTANT]
> Create an empty MySQL database named `autodealer_laravel_db` in MySQL/phpMyAdmin before running migrations.

```bash
# 3. Migrate schema & seed demo data (or import database/autodealer_laravel_db.sql)
php artisan migrate --seed

# 4. Build assets & start the server
npm run build && php artisan serve
```

> [!TIP]
> For hot-reload during UI development, run `npm run dev` and `php artisan serve` in two separate terminals.

<details>
<summary><strong>⚙️ <code>.env</code> Parameter Reference</strong></summary>

| Variable | Default | Required | Description |
| :--- | :--- | :---: | :--- |
| `APP_KEY` | *(generated)* | Yes | Laravel encryption key (`php artisan key:generate`) |
| `APP_URL` | `http://localhost:8000` | Yes | Local application URL |
| `DB_CONNECTION` | `mysql` | Yes | Database driver (`mysql` or `sqlite`) |
| `DB_HOST` | `127.0.0.1` | Yes | Database host |
| `DB_PORT` | `3306` | Yes | MySQL/MariaDB port |
| `DB_DATABASE` | `autodealer_laravel_db` | Yes | Target database name |
| `DB_USERNAME` | `root` | Yes | Database username |
| `DB_PASSWORD` | *(empty)* | Optional | Local database password |

</details>

---

## [5] 🏗️ Structure & Testing

```text
├── app/
│   ├── Http/Controllers/Api/   # Domain REST API controllers
│   ├── Models/                 # Eloquent models & relationships
│   ├── Requests/               # Form request validators
│   ├── Resources/              # JSON API resources
│   └── Services/               # Business logic services
├── database/
│   ├── migrations/             # MySQL/MariaDB schema migrations
│   ├── seeders/                # Modular seeders + DatabaseSeeder
│   └── autodealer_laravel_db.sql
├── resources/js/
│   ├── components/             # Domain UI components
│   ├── hooks/                  # Custom React hooks
│   ├── layouts/                # Public & dashboard layouts
│   ├── pages/                  # Public, Customer, and Backoffice pages
│   └── services/api.ts         # Centralized Axios API client
├── routes/                     # web.php & api.php
└── tests/                      # 204 PHPUnit unit & feature tests
```

Run the full test suite:

```bash
php artisan migrate:fresh --seed
php artisan test
```

> [!NOTE]
> If you see `No query results for model [App\Models\User]`, your database is empty—run `php artisan migrate:fresh --seed` first.

---

## [6] 📄 Archive Status, Security & License

- **Project Status:** This repository is **Archived** (active development has concluded). The source code is openly available for study, forking, or independent extension.
- **Security Notice:** Before deploying a fork of this repository to a public server, rotate `APP_KEY`, change all seeded demo account credentials, and set `APP_DEBUG=false`.
- **Additional Docs:** [DESIGN.md](DESIGN.md), `AUTOMOBIL - PROPOSAL.docx`, `AUTOMOBIL - PROJECT CLOSURE REPORT.docx`, and `AUTOMOBIL - PROJECT CLOSURE PRESENTATION.pptx`.
- **License:** Open-sourced under the [MIT License](https://opensource.org/licenses/MIT).
