# SYSTEM ARCHITECTURE DOCUMENTATION
## AutoMobil – Integrated Dealer Management System (IMS)

---

## 1. Executive Summary & Architectural Vision

AutoMobil is an enterprise-grade, web-based Integrated Dealer Management System engineered to unify the operational lifecycle of an automotive dealership. The system bridges customer engagement (CRM, Test Drives, AI-driven vehicle discovery), commercial operations (Quotations, Bookings, Financing, Trade-In, Sales Orders, Payments), and post-sales servicing (Vehicle Handover, Warranty, Workshop Work Orders, and Spare Parts Inventory Management).

### High-Level Architectural Principles:
1. **Decoupled Architecture with Monorepo Organization:** Strict separation of concerns between Backend Core Services and Frontend Client Interfaces, housed within a unified repository for synchronized versioning.
2. **Modular Monolith Backend (NestJS + TypeScript):** A single deployable backend service organized into strictly encapsulated, domain-driven modules. This eliminates distributed transaction complexities while maintaining clear boundaries.
3. **End-to-End Type Safety:** Uniform TypeScript definitions spanning database models (Prisma), Data Transfer Objects (DTOs), API contracts, and Frontend state.
4. **Single Source of Truth & ACID Compliance:** Relational data integrity enforced through foreign keys, database constraints, and atomic multi-table transactions for critical business events (e.g., booking confirmation, inventory locking, work order completion).
5. **Contract-First API Design:** Auto-generated OpenAPI (Swagger) documentation serving as the single truth contract for QA engineers and frontend consumers.
6. **Assistive AI Boundary:** LLM integration (Google Gemini) restricted to read-only contextual discovery, inquiry recommendation, and customer assistance without direct transactional mutation access.
7. **Agile Software Development:** Governed by iterative bi-weekly sprint cycles, thin vertical slices, and strict Definition of Done (`AGENTS.md`, `docs/AGILE_METHODOLOGY.md`).
8. **Bilingual Presentation & 100% English Persistence:** Frontend UI localized into 2 languages (Indonesian default & English) via `LanguageContext`. Database schema, models, columns, and enums strictly 100% English.
9. **Hybrid Code Commenting Standard:** Explanatory business logic in Bahasa Indonesia; technical and automotive domain terminology in English.
10. **Luxury Monochrome Design System:** Pure black (`#000000`) and pure white (`#FFFFFF`) strictly avoided; mathematically scaled 8pt grid, rounded metrics, and WCAG AAA color psychology status badges (`DESIGN.md`).

---

## 2. Global Architecture Diagram

```mermaid
flowchart TB
    subgraph Client Tier ["Client Tier (Frontend - React 19 + Vite)"]
        UI_Customer["Customer Portal & Public Pages\n[Lead: Farhan (Frontend)]\n- Public Catalog & Car Detail\n- Test Drive Request & Inquiry Forms\n- Financing Calculator Widget\n- AI Vehicle Assistant Chat Drawer"]
        UI_Backoffice["Staff & Management Backoffice (Role-Guarded)\n[Lead: Budi & Tino (Backend & Architect)]\n- Role-based Dashboards (Sales, Workshop, Finance, etc.)\n- CRM Kanban & Lead Pipeline\n- Work Order & Spare Part Consumption\n- Executive Analytics & Recharts"]
        ReactApp["React 19 + TypeScript\n(Tailwind CSS + shadcn/ui + TanStack Query)"]
        UI_Customer --> ReactApp
        UI_Backoffice --> ReactApp
    end

    subgraph Gateway ["Network / API Layer"]
        CORS["CORS & Rate Limiting Guard"]
        JWT_Auth["JWT & RBAC Guards"]
        Validation["ValidationPipe (class-validator / DTOs)"]
        Swagger["OpenAPI / Swagger Docs (/api/docs)"]
    end

    subgraph Backend Core ["Backend Core Tier (NestJS Modular Monolith)"]
        subgraph IAM_Domain ["Identity & Security"]
            AuthMod["AuthModule"]
            UserMod["UserModule"]
            RBACMod["RoleGuard & PermissionEngine"]
        end

        subgraph Inventory_Domain ["Inventory & Asset"]
            VehicleMod["VehicleModule"]
            StockMod["StockTrackerService"]
        end

        subgraph Sales_Domain ["Commercial & CRM"]
            CRMMod["CRMModule (Leads, Inquiries)"]
            SalesMod["SalesModule (Quotation, Booking, Order)"]
            TestDriveMod["TestDriveModule"]
            FinanceMod["FinancingTradeInModule"]
            TransactionMod["TransactionModule (Payments & Invoicing)"]
        end

        subgraph AfterSales_Domain ["After-Sales & Workshop"]
            AfterSalesMod["AfterSalesModule (Handover & Warranty)"]
            WorkshopMod["WorkshopModule (Work Orders)"]
            SparePartsMod["SparePartsModule (Catalog & Stock Auto-Deduct)"]
        end

        subgraph Intelligence_Domain ["Intelligence & Analytics"]
            ReportMod["ReportingModule (Metrics & Dashboards)"]
            AIMod["AIAssistantModule (Gemini Integration)"]
        end
    end

    subgraph Data Tier ["Data Persistence & External Services"]
        PrismaORM["Prisma ORM (Data Access Layer)"]
        MySQL[("MySQL 8.x Database (ACID Storage)")]
        GeminiAPI["Google Gemini LLM API (External AI)"]
        LocalStorage["Local File Storage / Assets (Vehicle Photos, Documents)"]
    end

    ReactApp -->|REST API Requests / JSON| CORS
    CORS --> JWT_Auth
    JWT_Auth --> Validation
    Validation --> Backend Core

    Backend Core --> PrismaORM
    PrismaORM --> MySQL
    AIMod -->|HTTPS REST| GeminiAPI
    VehicleMod --> LocalStorage
    WorkshopMod --> LocalStorage
```

---

## 3. Technology Stack Justification

| Layer | Technology | Version / Tooling | Architectural Rationale |
| :--- | :--- | :--- | :--- |
| **Backend Framework** | NestJS | 10.x / 11.x (Node 24 LTS) | Enterprise-grade dependency injection, module encapsulation, native TypeScript, decorators for clean metadata-driven RBAC and validation. |
| **Backend Language** | TypeScript | 5.x | Strict compile-time type verification, interfaces, and shared DTO typing. |
| **ORM / Data Layer** | Prisma ORM | 5.x / 6.x | Declarative data modeling, automatic migration history, type-safe queries, transaction management (`$transaction`). |
| **Database** | MySQL | 8.x (Local Engine) | High performance ACID relational database, strict foreign key constraints, standard in local development environments. |
| **API Documentation** | Swagger / OpenAPI | NestJS Swagger Plugin | Instant living documentation accessible at `/api/docs`, facilitating automated QA testing and frontend contract adherence. |
| **Frontend Framework** | React + Vite | React 19, Vite 6 | Maximum build speed, instant Hot Module Replacement (HMR), component-centric ecosystem. |
| **Frontend UI Library** | Tailwind CSS + shadcn/ui | Tailwind v4 / Radix UI | Production-ready, accessible, unstyled primitives with high-end aesthetic standards without manual CSS overhead. |
| **Client State / Fetching** | TanStack Query | v5 (React Query) | Declarative asynchronous caching, automatic background refetching, deduping, and optimistic updates. |
| **Form & Validation** | React Hook Form + Zod | Latest | Performant uncontrolled forms with schema-driven validation matching backend constraints. |
| **External AI** | Google Gemini API | `@google/genai` (Gemini 2.5/Flash) | Ultra-fast token generation, large context window, cost-effective natural language processing for vehicle discovery. |

---

## 4. Repository & Directory Structure (Monorepo Layout)

```text
autodealer-apps/
├── docs/                                  # Centralized Specification & Knowledge Suite
│   ├── Kelompok 1 - AutoMobil.pdf        # Original proposal
│   ├── ARCHITECTURE.md                    # System architecture (this document)
│   ├── DATABASE_SCHEMA.md                 # Complete schema, tables, and relationships
│   ├── API_SPECIFICATION.md               # Endpoints, payloads, and HTTP contracts
│   ├── MODULES_SPECIFICATION.md           # Business rules, domain invariants, logic
│   ├── PROJECT_PLAN_AND_TASKS.md          # 16-week WBS, roles, QA test cases
│   └── AI_AGENT_CONTEXT.md                # System prompt and rules for AI agents
│
├── backend/                               # NestJS Application
│   ├── src/
│   │   ├── common/                        # Global filters, interceptors, decorators, guards
│   │   │   ├── decorators/                # @Roles(), @CurrentUser()
│   │   │   ├── guards/                    # JwtAuthGuard, RolesGuard
│   │   │   ├── filters/                   # HttpExceptionFilter
│   │   │   ├── interceptors/              # TransformResponseInterceptor, LoggingInterceptor
│   │   │   └── utils/                     # Formatting, currency, date helpers
│   │   ├── database/                      # Prisma service & client
│   │   │   ├── prisma.service.ts
│   │   │   └── prisma/
│   │   │       ├── schema.prisma          # Database schema definition
│   │   │       ├── migrations/            # SQL migration history
│   │   │       └── seed.ts                # Master data seed (users, roles, cars, parts)
│   │   ├── modules/                       # Domain Modules (Modular Monolith)
│   │   │   ├── auth/                      # Login, register, JWT strategies, tokens
│   │   │   ├── user/                      # User profile, role assignment
│   │   │   ├── vehicle/                   # Brand, Model, Variant, Units, Status
│   │   │   ├── crm/                       # Leads, Inquiries, Follow-up logs
│   │   │   ├── test-drive/                # Requests, scheduling, inspection outcomes
│   │   │   ├── sales/                     # Opportunity, Quotation, Booking, Sales Order
│   │   │   ├── finance/                   # Financing calculations, Trade-In appraisal
│   │   │   ├── transaction/               # Payments, Receipts, Refunds, Financial summary
│   │   │   ├── after-sales/               # Handover checklist, Warranty tracking
│   │   │   ├── workshop/                  # Service bookings, Work Orders, Mechanic jobs
│   │   │   ├── spare-parts/               # Parts catalog, Stock tracking, Deductions
│   │   │   ├── reporting/                 # Operational aggregation & dashboard stats
│   │   │   └── ai-assistant/              # Gemini integration, Natural language search
│   │   ├── app.module.ts                  # Root module importing all domain modules
│   │   └── main.ts                        # Application bootstrap, Swagger setup, CORS
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── frontend/                              # Vite + React 19 Application
│   ├── src/
│   │   ├── assets/                        # Static assets, branding, logos
│   │   ├── components/
│   │   │   ├── ui/                        # shadcn/ui primitives (Button, Dialog, Table, etc.)
│   │   │   ├── common/                    # Navigation, Header, Sidebar, Footer, StatCard
│   │   │   └── layout/                    # CustomerLayout (Faiz), BackofficeLayout (Revaldi)
│   │   ├── features/                      # Modular feature-driven frontend code
│   │   │   ├── auth/                      # Customer & Staff Login/Registration
│   │   │   ├── vehicle/                   # [Public - Faiz] Catalog grid, car filter, vehicle detail
│   │   │   ├── test-drive/                # [Public - Faiz] Booking calendar, public request modal
│   │   │   ├── finance/                   # [Public - Faiz] Credit simulator widget, DP calculator
│   │   │   ├── ai-chat/                   # [Public - Faiz] Floating AI assistant drawer & chat UI
│   │   │   ├── crm/                       # [Backoffice - Revaldi] Lead table, pipeline kanban
│   │   │   ├── sales/                     # [Backoffice - Revaldi] Quotation generator, sales orders
│   │   │   ├── workshop/                  # [Backoffice - Revaldi] Work orders, mechanic assignment
│   │   │   ├── spare-parts/               # [Backoffice - Revaldi] Stock levels, low stock alerts
│   │   │   └── reporting/                 # [Backoffice - Revaldi] Chart widgets (Recharts), KPIs
│   │   ├── hooks/                         # Custom React hooks (useAuth, useDebounce, etc.)
│   │   ├── lib/                           # Axios instance, queryClient, utils (cn helper)
│   │   ├── types/                         # TypeScript interfaces mirroring API contracts
│   │   ├── App.tsx                        # Router configuration (React Router 7)
│   │   ├── index.css                      # Global Tailwind directives
│   │   └── main.tsx                       # React DOM entry
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
└── uploads/                               # Local persistent storage for uploads
    ├── vehicles/
    ├── trade-in/
    └── handovers/
```

---

## 5. Security, Identity & RBAC Matrix

### 5.1 Authentication Flow
1. **Stateless JWT Strategy:** Upon login (`POST /api/auth/login`), the server issues an `accessToken` (HMAC SHA-256 signed, 1-hour expiration) and an optional `refreshToken` (7 days).
2. **Token Payload:**
   ```json
   {
     "sub": "usr_99812",
     "email": "revaldi@automobil.local",
     "role": "ADMIN",
     "name": "Revaldi Winata",
     "iat": 1775640000,
     "exp": 1775643600
   }
   ```
3. **Guard Strategy:**
   * `JwtAuthGuard`: Validates bearer token header `Authorization: Bearer <token>`.
   * `RolesGuard`: Evaluates `@Roles('SALES', 'SALES_MANAGER', 'ADMIN')` decorator against token role.

### 5.2 Role-Based Access Control (RBAC) Permission Matrix

| Functional Area | Customer | Sales | Sales Manager | Inventory Staff | Finance Staff | Workshop Staff | Admin | Management |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Public Catalog & AI Assistant** | Read/Use | Read/Use | Read/Use | Read/Use | Read/Use | Read/Use | Read/Use | Read/Use |
| **Request Test Drive & Booking** | Create/Own | Manage Assigned | Supervise | Read | Read | - | Full | Read |
| **Vehicle Master & Stock Mgmt** | View Public | View | View | Full CRUD | View | View | Full CRUD | View |
| **Lead & CRM Management** | Own Profile | Manage Assigned | Full Team | - | - | - | Full | View Stats |
| **Quotation & Sales Order** | View Own | Create/Edit | Approve/Override | View | View | - | Full | View Stats |
| **Financing & Trade-In Appraisal** | View Sim | Create Draft | Approve | - | Verify/Audit | - | Full | View Stats |
| **Payment & Financial Records** | View Own | Create Draft | Read | - | Full CRUD | - | Full | View Stats |
| **Handover & Warranty Setup** | View Own | Execute Handover | Audit | - | - | - | Full | Read |
| **Workshop & Work Orders** | View Own | - | - | - | - | Full CRUD | Full | View Stats |
| **Spare Parts Inventory** | - | - | - | View | - | Deduct/Consume | Full CRUD | View Stats |
| **Executive Dashboard & Reports** | - | Own Stats | Team Stats | Stock Stats | Financial Stats | Service Stats | System Audit | Full Business |
| **User & System Configuration** | - | - | - | - | - | - | Full CRUD | - |

---

## 6. Business Lifecycle & State Machine Architectures

### 6.1 Vehicle Status State Machine
```mermaid
stateDiagram-v2
    [*] --> AVAILABLE: Unit Stock Registered
    AVAILABLE --> RESERVED: Customer Booking Confirmed (Fee Paid)
    RESERVED --> AVAILABLE: Booking Expired or Cancelled
    RESERVED --> SOLD: Sales Order Completed & Handed Over
    AVAILABLE --> INACTIVE: Deactivated by Inventory Staff
    INACTIVE --> AVAILABLE: Reactivated
    SOLD --> [*]
```
* **Invariants:**
  * Only vehicles in `AVAILABLE` status can be attached to a Quotation or scheduled for a Test Drive.
  * When a Booking is approved, vehicle atomically transitions to `RESERVED`.
  * Cancellation or Refund of a Booking restores status back to `AVAILABLE`.
  * Every status change writes an immutable audit record to `VehicleStatusHistory`.

### 6.2 Sales Pipeline State Machine
```mermaid
stateDiagram-v2
    [*] --> LEAD: Incoming Contact / Inquiry
    LEAD --> CONTACTED: Sales Outreach Performed
    CONTACTED --> INTERESTED: Vehicle Selected / Test Drive Requested
    INTERESTED --> NEGOTIATION: Quotation Issued
    NEGOTIATION --> BOOKING: Booking Fee Recorded
    BOOKING --> SOLD: Full Payment Confirmed & SO Closed
    CONTACTED --> LOST: Dropped / Unresponsive
    NEGOTIATION --> LOST: Declined Offer
    LOST --> [*]
    SOLD --> [*]
```

### 6.3 Workshop Work Order State Machine
```mermaid
stateDiagram-v2
    [*] --> REQUESTED: Customer Service Booking
    REQUESTED --> IN_PROGRESS: Mechanic Assigned & Vehicle Checked-In
    IN_PROGRESS --> WAITING_PARTS: Spare Part Out of Stock (Low Stock Alert)
    WAITING_PARTS --> IN_PROGRESS: Stock Replenished
    IN_PROGRESS --> COMPLETED: Inspection Passed & Services Finalized
    COMPLETED --> PAID: Service Invoice Settled
    REQUESTED --> CANCELLED: Customer No-Show
    PAID --> [*]
```
* **Inventory Deduction Rule:** Moving Work Order to `COMPLETED` executes a Prisma transaction that deducts quantities in `SparePartStock` and checks against `minStockThreshold` to trigger alerts.

---

## 7. AI Vehicle Assistant Architecture

### 7.1 Architecture & Boundary
```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (Browser)
    participant FE as React Frontend (AIChatDrawer)
    participant BE as NestJS (AIAssistantModule)
    participant DB as MySQL via Prisma
    participant LLM as Google Gemini Flash API

    Customer->>FE: Inputs: "Saya cari SUV matic keluarga, budget max 400 jt"
    FE->>BE: POST /api/ai/recommend { prompt: "..." }
    BE->>DB: Query available vehicles (status = AVAILABLE)
    DB-->>BE: Returns list of candidate vehicles (id, model, price, transmission, seats, fuel)
    BE->>BE: Build System Prompt + Structured Inventory Context
    BE->>LLM: Send Contextualized Prompt (Safety boundaries strictly set)
    LLM-->>BE: Returns natural language recommendation + array of suggested vehicle IDs
    BE-->>FE: HTTP 200 { responseText: "...", recommendedVehicleIds: [12, 18] }
    FE->>Customer: Displays structured answer with interactive vehicle cards + CTA "Booking Test Drive"
```

### 7.2 Safety & Security Guardrails
1. **Read-Only Operation:** The AI has zero mutation privileges (cannot execute bookings, payments, or status updates).
2. **Context Restriction:** The AI only receives active catalog data; internal financial margins, supplier costs, and customer private data are completely excluded from the context.
3. **Structured Handoff:** Every recommendation automatically provides direct links/action buttons: `[Jadwalkan Test Drive]` or `[Hubungi Sales]`.

---

## 8. Error Handling & Standard API Envelope

All HTTP responses conform to a unified JSON contract:

### Success Response Contract (`200 OK`, `201 Created`):
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Vehicle retrieved successfully",
  "data": {
    "id": 14,
    "vin": "MH1JF1234567890",
    "brand": "Toyota",
    "model": "Innova Zenix",
    "status": "AVAILABLE"
  },
  "timestamp": "2026-10-08T10:00:00.000Z"
}
```

### Error Response Contract (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `422 Unprocessable`):
```json
{
  "success": false,
  "statusCode": 422,
  "error": "Unprocessable Entity",
  "message": [
    "mileage must be an integer",
    "price cannot be negative"
  ],
  "timestamp": "2026-10-08T10:00:00.000Z",
  "path": "/api/vehicles"
}
```

---

## 9. Non-Functional Requirements & Local Deployment Standards

1. **Local Setup Simplicity:** Entire system runnable on Windows local environment using `npm run dev` in frontend and `npm run start:dev` in backend.
2. **Database Resilience:** Database migrations tracked via Prisma migrations; initial data preloaded via `npx prisma db seed`.
3. **Performance:** Sub-100ms API response time on local MySQL queries using indexed foreign keys.
4. **Browser Compatibility:** Chromium, Firefox, Edge modern desktop browsers. Responsive down to 375px mobile screen width for customer pages.
