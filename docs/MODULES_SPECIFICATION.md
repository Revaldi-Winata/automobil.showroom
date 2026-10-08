# DEEP FUNCTIONAL & BUSINESS LOGIC SPECIFICATION
## AutoMobil – Integrated Dealer Management System (IMS)

---

## 1. Module 1: Identity & Access Management (IAM)

### 1.1 Scope & Purpose
Manages user lifecycles, authentication credentials, cryptographic hashing, and fine-grained access control across 8 operational roles.

### 1.2 Business Invariants & Rules
1. **Password Security:** Must be hashed using `bcrypt` (work factor 10 or 12) or `argon2`. Passwords must be at least 8 characters, containing uppercase, lowercase, and a number.
2. **Customer Self-Registration:** Public registration automatically assigns `UserRole.CUSTOMER` and provisions an associated `Customer` record.
3. **Internal Staff Provisioning:** All internal accounts (`SALES`, `INVENTORY_STAFF`, `FINANCE_STAFF`, `WORKSHOP_STAFF`, `SALES_MANAGER`, `ADMIN`, `MANAGEMENT`) can only be provisioned or deactivated by `ADMIN`.
4. **Deactivation Policy:** Soft-deactivation via `isActive: false`. Deactivated users are immediately rejected by `JwtAuthGuard`.

---

## 2. Module 2: Vehicle & Inventory Management

### 2.1 Vehicle Status Lifecycle & Invariants
```text
[AVAILABLE] ──(Booking Confirmed)──> [RESERVED] ──(Handover Done)──> [SOLD]
     │                                     │
     ├──(Deactivated)──> [INACTIVE]        └──(Booking Expired/Refunded)──> [AVAILABLE]
     └──(Reactivated)──> [AVAILABLE]
```

### 2.2 Domain Business Rules
1. **Chassis & Engine Integrity:** `vin` (Chassis Number) and `engineNumber` are globally unique across all vehicles in the database.
2. **Exclusivity of Availability:**
   * A vehicle can only be linked to a new `Booking` or `Quotation` if its current status is `AVAILABLE`.
   * When a Booking is verified, `Vehicle.status` atomically switches to `RESERVED`.
3. **Audit History Trail:** Every status mutation must insert a row into `VehicleStatusHistory` recording:
   * `vehicleId`, `oldStatus`, `newStatus`, `changedById`, `notes`, `createdAt`.
4. **Photo Management:** Each vehicle can have up to 10 photos. Exactly one photo must have `isPrimary: true`.

---

## 3. Module 3: Customer Relationship Management (CRM)

### 3.1 Pipeline Progression Stages
```text
LEAD ──> INQUIRY ──> CONTACTED ──> INTERESTED ──> NEGOTIATION ──> BOOKING ──> SOLD
  │          │           │            │              │
  └──LOST    └──LOST     └──LOST      └──LOST        └──LOST
```

### 3.2 Business Rules
1. **Lead Origin Tracking:** Source captured via enum: `WALK_IN`, `WEBSITE_CATALOG`, `AI_ASSISTANT`, `PHONE_INQUIRY`, `SOCIAL_MEDIA`, `REFERRAL`.
2. **Sales Assignment:**
   * Incoming inquiries from website / AI Assistant default to unassigned (`assignedSalesId: null`).
   * `SALES_MANAGER` or `ADMIN` assigns leads to specific sales executives.
   * Sales reps only have write permissions on leads assigned to them.
3. **Follow-Up Logging:**
   * Every customer interaction (call, WhatsApp, meeting) must be recorded in `FollowUp` with `scheduledDate`, `notes`, and outcome.

---

## 4. Module 4: Test Drive Management

### 4.1 Scheduling & Vehicle Reservation Rules
1. **Prerequisite Check:** Test drives can only be requested for vehicles with status `AVAILABLE`.
2. **Conflict Avoidance:** No two test drives can be confirmed for the exact same vehicle within an overlapping 2-hour window.
3. **Mandatory Documentation:** Driver's License Number (`driverLicenseNo` / SIM A) is mandatory before changing status from `REQUESTED` to `CONFIRMED`.
4. **Completion Handoff:**
   * Upon completion, the sales representative records `customerFeedback` and `salesNotes`.
   * If customer expresses high interest, the system provides a 1-click CTA to generate a `Quotation`.

---

## 5. Module 5: Sales, Quotation & Booking Management

### 5.1 Financial Math & Quotation Rules
```text
Net Quotation Price = Vehicle Listed Price - Discount Amount - Estimated Trade-In Allowance + Additional Costs
```
1. **Discount Authority Thresholds:**
   * `SALES`: Discounts up to Rp 5.000.000 require no manager approval.
   * Discounts > Rp 5.000.000 require status `DRAFT` and approval from `SALES_MANAGER`.
2. **Validity Window:** Quotations default to 14 days validity. Past `validUntil`, status transitions to `EXPIRED`.

### 5.2 Booking Lock & Expiration
1. **Booking Fee Requirement:** Standard booking fee (e.g., Rp 5.000.000) must be recorded.
2. **Reservation Window:** A booking holds a vehicle for exactly 7 days (`expiresAt`).
3. **Expiration Automation:** If no full `SalesOrder` or financing approval is initiated before `expiresAt`, the booking expires and vehicle returns to `AVAILABLE`.

---

## 6. Module 6: Financing & Trade-In Management

### 6.1 Financing Simulation Engine
* **Formulas:**
  $$\text{Down Payment Amount} = \text{Vehicle Price} \times \left(\frac{\text{DP \%}}{100}\right)$$
  $$\text{Financed Principal} = \text{Vehicle Price} - \text{Down Payment Amount}$$
  $$\text{Total Interest} = \text{Financed Principal} \times \left(\frac{\text{Annual Rate \%}}{100}\right) \times \left(\frac{\text{Tenor Months}}{12}\right)$$
  $$\text{Monthly Installment} = \frac{\text{Financed Principal} + \text{Total Interest}}{\text{Tenor Months}}$$
* **Scope Boundary:** Calculation is strictly assistive for quotation and proposal preparation. Official credit approval occurs via external leasing partner.

### 6.2 Trade-In Appraisal Rules
1. Appraiser records: Make, Model, Year, Odometer, License Plate, and Condition Checklist (Engine, Body, Interior, Electrical).
2. `appraisedValue` is reviewed and approved by `SALES_MANAGER`.
3. Once accepted, `appraisedValue` is credited as `tradeInAllowance` directly against the `SalesOrder`.

---

## 7. Module 7: Transactions, Payments & Refunds

### 7.1 Payment Workflow
1. Payments can be submitted by Customer (with proof slip upload) or created by `FINANCE_STAFF`.
2. Payments enter `PENDING_VERIFICATION`.
3. Only `FINANCE_STAFF` or `ADMIN` can mark payment as `VERIFIED`.
4. Upon verification:
   * `SalesOrder.totalPaidAmount += payment.amount`
   * `SalesOrder.outstandingBalance = SalesOrder.totalOrderPrice - SalesOrder.totalPaidAmount`
   * If `outstandingBalance <= 0`, `SalesOrder.status` transitions to `PAID`.

### 7.2 Refund Policy Rules
* Applicable only to `BOOKING_FEE` under explicit dealer terms.
* Refund requires approval from `FINANCE_STAFF`.
* Vehicle status is immediately reset to `AVAILABLE`.

---

## 8. Module 8: After-Sales, Handover & Warranty

### 8.1 Vehicle Handover Protocol (10-Point Checklist)
Before a vehicle can be officially released, the handover officer must verify:
1. Physical exterior and interior cleanliness inspection.
2. Complete tool kit, jack, and spare tire present.
3. Original registration documents (STNK, BPKB reference/bastk).
4. Dual key fobs verified.
5. Vehicle manuals and service maintenance logbook provided.
6. Safety kit (P3K & Segitiga Pengaman) confirmed.
7. Fuel level minimum 1/4 tank.
8. Customer walkthrough on infotainment and safety features.
9. Digital or physical customer signature obtained.
10. System trigger: Sets `Vehicle.status = SOLD` and auto-provisions `Warranty`.

### 8.2 Automatic Warranty & Service Reminder Generation
* **Warranty Generation:** Automatically created with `durationMonths = 36` (3 years) and `maxMileage = 100,000 KM`.
* **First Service Reminder:** Scheduled automatically for 30 days post-handover or 1,000 KM.

---

## 9. Module 9: Workshop & Work Order Management

### 9.1 Work Order Execution Lifecycle
```text
REQUESTED ──> IN_PROGRESS ──> COMPLETED ──> PAID
     │              │
     └──CANCELLED   └──WAITING_PARTS
```

### 9.2 Cost Aggregation Formula
$$\text{Total Service Cost} = \text{Labor Cost} + \sum (\text{Part Quantity} \times \text{Part Unit Price})$$

### 9.3 Atomic Inventory Consumption Rule
* When a Work Order transitions to `COMPLETED`:
  ```typescript
  await prisma.$transaction(async (tx) => {
    for (const part of workOrder.partsUsed) {
      await tx.sparePart.update({
        where: { id: part.sparePartId },
        data: { stockQuantity: { decrement: part.quantity } }
      });
      await tx.sparePartStockHistory.create({
        data: {
          sparePartId: part.sparePartId,
          type: 'CONSUMPTION_WORK_ORDER',
          quantityDelta: -part.quantity,
          referenceNote: `WO #${workOrder.orderNumber}`
        }
      });
    }
  });
  ```

---

## 10. Module 10: Spare Parts Inventory Management

### 10.1 Inventory Alerts & Safety Stock
* Every spare part item has a `minStockThreshold` (default: 5 units).
* If `stockQuantity <= minStockThreshold`, item is flagged as `LOW_STOCK` on Workshop & Management Dashboards.
* Negative stock is strictly prohibited by database check or service-level assertion.

---

## 11. Module 11: Executive Dashboard & Operational Reporting

### 11.1 Key Performance Indicators (KPIs)
1. **Sales Conversion Rate:**
   $$\text{Conversion Rate} = \left(\frac{\text{Total Sold Orders}}{\text{Total Leads Received}}\right) \times 100\%$$
2. **Gross Vehicle Revenue:** Sum of all `SalesOrder.totalOrderPrice` where status is `PAID` or `DELIVERED`.
3. **Average Inventory Holding Period:** Average days between `Vehicle.createdAt` and `Vehicle.status == SOLD`.
4. **Workshop Revenue & Utilization:** Labor revenue vs Parts revenue breakdown.

---

## 12. Module 12: AI Vehicle Assistant Specification

### 12.1 System Prompt Architecture
```text
You are "AutoMobil AI Assistant", a smart, friendly, and professional automotive sales advisor for AutoMobil Dealership.
Your mission is to help customers find their ideal vehicle from our currently available dealership stock.

RULES & CONSTRAINTS:
1. ONLY recommend vehicles from the provided [AVAILABLE INVENTORY CONTEXT]. NEVER invent or recommend vehicles not present in this list.
2. Highlight key features: fuel economy, transmission, passenger capacity, price in IDR, and suitability for user needs (e.g. family car, daily commuter, offroad).
3. Be transparent about pricing in Rupiah.
4. End every recommendation with friendly guidance: invite them to book a Test Drive or contact our Sales team.
5. You DO NOT have authority to complete purchases, process payments, or promise arbitrary discounts.
```

### 12.2 Context Grounding Payload
The backend injects only active inventory:
```json
[
  { "id": 101, "name": "Toyota Innova Zenix 2.0 V CVT", "price": 473600000, "category": "MPV", "seats": 7, "fuel": "PETROL", "transmission": "CVT" },
  { "id": 105, "name": "Toyota Yaris Cross 1.5 G CVT", "price": 345000000, "category": "SUV", "seats": 5, "fuel": "PETROL", "transmission": "CVT" }
]
```
