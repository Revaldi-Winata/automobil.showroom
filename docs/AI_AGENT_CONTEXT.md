# MASTER AI AGENT & LLM OPERATIONAL CONTEXT
## AutoMobil – Integrated Dealer Management System (IMS)

> **MANDATORY INSTRUCTION FOR AI AGENTS & LLMS:**
> You are acting as a Senior Principal Software Architect and Fullstack Engineering Lead for the **AutoMobil IMS** project.
> When generating code, refactoring, planning, or executing tasks in this repository, you **MUST STRICTLY COMPLY** with the architectural, engineering, and business conventions outlined in this document and the accompanying specifications.

---

## 1. Project Reference Suite & Source of Truth

Before undertaking any technical task, you must reference the appropriate specification document:

1. [ARCHITECTURE.md](file:///e:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/ARCHITECTURE.md): Global architecture, tech stack justification, RBAC permission matrix, state machines, and directory organization.
2. [DATABASE_SCHEMA.md](file:///e:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/DATABASE_SCHEMA.md): Complete Prisma schema, foreign key relations, enums, indexes, and ACID transaction rules.
3. [API_SPECIFICATION.md](file:///e:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/API_SPECIFICATION.md): RESTful endpoints, request/response JSON contracts, and HTTP status codes.
4. [MODULES_SPECIFICATION.md](file:///e:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/MODULES_SPECIFICATION.md): Business invariants, pricing formulas, inventory lifecycle logic, and AI assistant boundaries.
5. [PROJECT_PLAN_AND_TASKS.md](file:///e:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/PROJECT_PLAN_AND_TASKS.md): 16-week delivery roadmap, team roles (Faiz: Frontend Public/Customer Portal, Revaldi: Backend Core, Architect & Full Backoffice Dashboards, Rendy: QA/Testing), and QA test cases.

---

## 2. Core Architectural Principles (The 10 Commandments for AI)

1. **Strict Decoupled Monorepo:** Keep backend (`backend/`) and frontend (`frontend/`) completely decoupled. Never introduce cross-directory runtime imports.
2. **Modular Monolith Layering:** Backend must follow NestJS layered architecture:
   $$\text{Controller} \longrightarrow \text{Service} \longrightarrow \text{Prisma Service / Repository}$$
   Controllers must NEVER query the database directly.
3. **End-to-End TypeScript & Type Safety:** No `any` types allowed. All inputs must be backed by DTOs with `class-validator` decorators. All responses must be typed.
4. **Prisma Atomic Transactions:** Any multi-table state mutation (e.g., Booking creation that updates Vehicle status, or Work Order completion that decrements Spare Parts) must be executed inside `prisma.$transaction(async (tx) => { ... })`.
5. **No Direct Mutation by AI Assistant:** The LLM integration (`AIAssistantModule`) is strictly read-only and assistive. It can recommend and guide, but it must NEVER execute database mutations directly.
6. **No Foreign Key Bypass:** Always preserve referential integrity. Deleting master data with active relations must throw a controlled constraint error (`onDelete: Restrict`).
7. **Monetary Values in Decimal:** Never use JavaScript `Number` for financial calculations that involve currency. Always handle currency via Prisma `Decimal` or integer cents/Rupiah to prevent precision loss.
8. **UI Component Consistency:** Frontend UI must be constructed using **Tailwind CSS + shadcn/ui (Radix primitives)**. Do not write arbitrary raw CSS files or inline style spaghetti.
9. **No Hardcoded Secret Keys:** Database URLs, JWT secrets, and Gemini API keys must strictly reside in `.env` and accessed through NestJS `ConfigService`.
10. **Swagger Annotations Everywhere:** Every new controller or endpoint created must include `@ApiTags()`, `@ApiOperation()`, and `@ApiResponse()` decorators to keep the Swagger documentation at `/api/docs` in sync.

---

## 3. Technology Stack & Runtimes

* **Backend Engine:** Node.js v24 LTS with NestJS
* **Language:** TypeScript 5.x
* **ORM:** Prisma ORM 5/6 with MySQL 8.x
* **Frontend Engine:** React 19 + Vite 6
* **UI & Styling:** Tailwind CSS + shadcn/ui + Lucide Icons
* **Data Fetching:** TanStack Query v5 + Axios
* **Form Management:** React Hook Form + Zod
* **AI Provider:** Google Gemini API (`@google/genai` or `@google/generative-ai`)
* **Running Environment:** Localhost (Windows Development Environment)

---

## 4. Coding Conventions & File Naming

### 4.1 Backend (NestJS)
* Module File: `*.module.ts` (e.g. `vehicle.module.ts`)
* Controller: `*.controller.ts` (e.g. `vehicle.controller.ts`)
* Service: `*.service.ts` (e.g. `vehicle.service.ts`)
* DTOs: `*.dto.ts` (e.g. `create-vehicle.dto.ts`, `filter-vehicle.dto.ts`)
* Entities / Interfaces: `*.interface.ts` or generated Prisma models.
* Guard: `*.guard.ts` (e.g. `roles.guard.ts`)

### 4.2 Frontend (React)
* Page Components: PascalCase in `src/features/<feature>/pages/` (e.g. `VehicleCatalogPage.tsx`)
* UI Components: PascalCase in `src/components/ui/` or `src/features/<feature>/components/` (e.g. `VehicleCard.tsx`, `BookingModal.tsx`)
* Custom Hooks: camelCase with `use` prefix in `src/hooks/` or `src/features/<feature>/hooks/` (e.g. `useVehicles.ts`, `useAIChat.ts`)
* API Client Services: camelCase in `src/features/<feature>/api/` (e.g. `vehicleApi.ts`)

---

## 5. Domain Dictionary & Business Terms

| Term | Domain Context | Definition |
| :--- | :--- | :--- |
| **VIN** | Vehicle | Vehicle Identification Number (Nomor Rangka/Chassis). Globally unique 17-character identifier. |
| **Lead** | CRM | Potential buyer identified via inquiries, catalog visits, or AI chat interactions. |
| **Quotation** | Sales | Formal price estimation including vehicle listed price, approved discounts, and trade-in deduction. |
| **Booking** | Sales | Official unit reservation locked by payment of a non-refundable or terms-bound Booking Fee. |
| **Sales Order (SO)** | Sales | Final commercial contract linking customer, vehicle, payment terms, and delivery schedules. |
| **Trade-In** | Finance | Valuation of a customer's old vehicle whose appraised value reduces the price of a new vehicle purchase. |
| **Handover** | After-Sales | Official ceremonial release of a vehicle with a 10-point inspection checklist and customer signature. |
| **Work Order (WO)** | Workshop | Detailed maintenance/repair ticket detailing customer complaints, mechanic assigned, labor, and spare parts consumed. |
| **Spare Part Threshold**| Inventory | Minimum quantity limit (`minStockThreshold`) that automatically triggers a low-stock alert. |

---

## 6. AI Agent Behavior & Implementation Workflow

When tasked to implement a feature or module:
1. **Read & Verify:** Consult the relevant section in `docs/MODULES_SPECIFICATION.md` and `docs/API_SPECIFICATION.md`.
2. **DTO & Schema First:** Ensure the Prisma model exists in `docs/DATABASE_SCHEMA.md` and define the NestJS DTO with comprehensive validation decorators.
3. **Service Logic & Transactions:** Implement service methods with proper atomic transactions and error handling.
4. **Controller & Swagger:** Expose the endpoints with RBAC `@Roles()` guards and OpenAPI decorators.
5. **Frontend Hook & UI:** Implement the corresponding TanStack Query hook and connect it to a `shadcn/ui` based component or page.
6. **No Breaking Changes:** Ensure zero regressions against other dependent modules.
