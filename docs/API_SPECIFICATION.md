# RESTFUL API CONTRACT SPECIFICATION
## AutoMobil – Integrated Dealer Management System (IMS)

---

## 1. Global API Standards & Conventions

* **Base URL:** `http://localhost:3000/api`
* **Swagger OpenAPI Documentation:** `http://localhost:3000/api/docs`
* **Content-Type:** `application/json` (or `multipart/form-data` for file uploads)
* **Authentication Header:** `Authorization: Bearer <JWT_ACCESS_TOKEN>`
* **Date Format:** ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`)
* **Monetary Values:** Encoded as floating/fixed decimal string or numeric value in IDR (Rupiah).
* **Standard Pagination Query:**
  * `page` (default: 1)
  * `limit` (default: 10, max: 100)
  * `search` (text search query)
  * `sortBy` (field name)
  * `sortOrder` (`asc` | `desc`)

---

## 2. API Endpoints by Functional Module

---

### Module 1: Identity & Access Management (`/api/auth`, `/api/users`)

#### 1.1 `POST /api/auth/register`
* **Access:** Public
* **Description:** Register a new public customer user.
* **Request Body:**
```json
{
  "fullName": "Budi Santoso",
  "email": "budi@gmail.com",
  "password": "Password123!",
  "phone": "081234567890",
  "identityNumber": "3171012345670001"
}
```
* **Response (201 Created):**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully",
  "data": {
    "userId": 12,
    "email": "budi@gmail.com",
    "role": "CUSTOMER"
  }
}
```

#### 1.2 `POST /api/auth/login`
* **Access:** Public
* **Description:** Authenticate any user role and obtain JWT bearer token.
* **Request Body:**
```json
{
  "email": "revaldi@automobil.local",
  "password": "SecretPassword123!"
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": 1,
      "fullName": "Revaldi Winata",
      "email": "revaldi@automobil.local",
      "role": "ADMIN"
    }
  }
}
```

#### 1.3 `GET /api/auth/me`
* **Access:** Authenticated (Any Role)
* **Response (200 OK):** Returns logged-in user profile, roles, and linked customer ID (if applicable).

#### 1.4 `GET /api/users` & `POST /api/users`
* **Access:** `ADMIN`
* **Description:** Manage internal staff accounts (`SALES`, `INVENTORY_STAFF`, `FINANCE_STAFF`, `WORKSHOP_STAFF`, `SALES_MANAGER`, `MANAGEMENT`).

---

### Module 2: Vehicle & Inventory Management (`/api/vehicles`)

#### 2.1 `GET /api/vehicles`
* **Access:** Public
* **Query Params:** `brandId`, `modelId`, `transmission`, `fuelType`, `status` (defaults to `AVAILABLE` for public, all for staff), `minPrice`, `maxPrice`, `page`, `limit`.
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "items": [
      {
        "id": 101,
        "vin": "MH1JF1234567890",
        "brand": "Toyota",
        "model": "Innova Zenix",
        "variant": "2.0 V CVT",
        "manufactureYear": 2025,
        "color": "Platinum White Pearl",
        "transmission": "CVT",
        "fuelType": "PETROL",
        "price": 473600000,
        "status": "AVAILABLE",
        "primaryPhoto": "/uploads/vehicles/zenix-white.jpg"
      }
    ],
    "meta": { "total": 42, "page": 1, "limit": 10, "totalPages": 5 }
  }
}
```

#### 2.2 `POST /api/vehicles`
* **Access:** `INVENTORY_STAFF`, `ADMIN`
* **Request Body:** Full vehicle instantiation payload including `variantId`, `vin`, `engineNumber`, `plateNumber`, `color`, `price`, `odometer`.

#### 2.3 `PATCH /api/vehicles/:id/status`
* **Access:** `INVENTORY_STAFF`, `ADMIN`
* **Request Body:**
```json
{
  "status": "INACTIVE",
  "notes": "Unit sent for external paint correction"
}
```

#### 2.4 Master Data Routes:
* `GET /api/brands` / `POST /api/brands`
* `GET /api/models` / `POST /api/models`
* `GET /api/variants` / `POST /api/variants`

---

### Module 3: Customer Relationship Management (`/api/crm`)

#### 3.1 `GET /api/crm/leads`
* **Access:** `SALES` (own leads), `SALES_MANAGER`, `ADMIN` (all leads)
* **Query Params:** `status`, `assignedSalesId`, `source`

#### 3.2 `POST /api/crm/leads`
* **Access:** Public (via website inquiry form), `SALES`, `ADMIN`
* **Request Body:**
```json
{
  "customerId": 8,
  "source": "WEBSITE_CATALOG",
  "budgetRange": 450000000,
  "notes": "Interested in Innova Zenix white color"
}
```

#### 3.3 `PATCH /api/crm/leads/:id/assign`
* **Access:** `SALES_MANAGER`, `ADMIN`
* **Request Body:** `{ "assignedSalesId": 3 }`

#### 3.4 `PATCH /api/crm/leads/:id/pipeline-status`
* **Access:** `SALES`, `SALES_MANAGER`, `ADMIN`
* **Request Body:**
```json
{
  "status": "INTERESTED", // LEAD | INQUIRY | CONTACTED | INTERESTED | NEGOTIATION | BOOKING | SOLD | LOST
  "notes": "Customer agreed to schedule a test drive on Saturday"
}
```

#### 3.5 `POST /api/crm/leads/:id/follow-ups`
* **Access:** `SALES`, `ADMIN`
* **Request Body:**
```json
{
  "scheduledDate": "2026-10-12T10:00:00Z",
  "notes": "Call customer regarding financing simulation"
}
```

---

### Module 4: Test Drive Management (`/api/test-drives`)

#### 4.1 `POST /api/test-drives`
* **Access:** `CUSTOMER` (own request), `SALES`, `ADMIN`
* **Request Body:**
```json
{
  "vehicleId": 101,
  "scheduledDate": "2026-10-15T14:00:00Z",
  "driverLicenseNo": "SIMA-9876543210"
}
```

#### 4.2 `PATCH /api/test-drives/:id/status`
* **Access:** `SALES`, `ADMIN`
* **Request Body:**
```json
{
  "status": "CONFIRMED", // REQUESTED | CONFIRMED | RESCHEDULED | COMPLETED | CANCELLED
  "salesNotes": "Assigned unit test car confirmed by inventory"
}
```

#### 4.3 `POST /api/test-drives/:id/complete`
* **Access:** `SALES`, `ADMIN`
* **Request Body:**
```json
{
  "customerFeedback": "Smooth driving experience, customer likes suspension",
  "salesNotes": "Prospect is highly motivated to proceed to quotation",
  "proceedToQuotation": true
}
```

---

### Module 5: Sales, Quotation & Booking (`/api/sales`)

#### 5.1 `POST /api/sales/quotations`
* **Access:** `SALES`, `ADMIN`
* **Request Body:**
```json
{
  "leadId": 14,
  "vehicleId": 101,
  "discountAmount": 10000000,
  "estimatedTradeIn": 150000000,
  "validUntil": "2026-10-25T23:59:59Z",
  "notes": "Special promo disc valid for 10 days"
}
```
* **Calculation Rule:** `netQuotation = vehiclePrice - discountAmount - estimatedTradeIn`.

#### 5.2 `POST /api/sales/bookings`
* **Access:** `CUSTOMER`, `SALES`, `ADMIN`
* **Description:** Locks vehicle status atomically from `AVAILABLE` to `RESERVED`.
* **Request Body:**
```json
{
  "customerId": 8,
  "vehicleId": 101,
  "quotationId": 5,
  "bookingFee": 5000000,
  "expiresAt": "2026-10-20T23:59:59Z"
}
```

#### 5.3 `POST /api/sales/orders`
* **Access:** `SALES`, `SALES_MANAGER`, `ADMIN`
* **Description:** Creates official Sales Order linked to Booking.
* **Request Body:**
```json
{
  "bookingId": 2,
  "additionalCosts": 2500000, // e.g. Accessories / Admin fee
  "orderNotes": "Cash On Delivery settlement"
}
```

---

### Module 6: Financing & Trade-In (`/api/financing`, `/api/trade-in`)

#### 6.1 `POST /api/financing/calculate-simulation`
* **Access:** Public / Authenticated
* **Request Body:**
```json
{
  "vehiclePrice": 473600000,
  "downPaymentPercentage": 20,
  "tenorMonths": 36,
  "annualInterestRate": 4.5
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "downPaymentAmount": 94720000,
    "financedPrincipal": 378880000,
    "totalInterest": 51148800,
    "monthlyInstallment": 11945244
  }
}
```

#### 6.2 `POST /api/trade-in/appraise`
* **Access:** `SALES`, `SALES_MANAGER`, `ADMIN`
* **Request Body:**
```json
{
  "salesOrderId": 4,
  "vehicleBrand": "Honda",
  "vehicleModel": "HR-V 1.5 E",
  "manufactureYear": 2021,
  "odometerReading": 45000,
  "licensePlate": "B 1234 XYZ",
  "overallCondition": "Good",
  "inspectionReport": "Minor scratch on rear bumper, engine pristine",
  "appraisedValue": 240000000
}
```

---

### Module 7: Transactions, Payments & Refunds (`/api/payments`)

#### 7.1 `POST /api/payments`
* **Access:** `CUSTOMER`, `FINANCE_STAFF`, `ADMIN`
* **Request Body:** (Supports `multipart/form-data` with proof image)
```json
{
  "salesOrderId": 4,
  "amount": 5000000,
  "paymentType": "BOOKING_FEE", // BOOKING_FEE | DOWN_PAYMENT | SETTLEMENT | SERVICE_FEE
  "paymentMethod": "BANK_TRANSFER"
}
```

#### 7.2 `PATCH /api/payments/:id/verify`
* **Access:** `FINANCE_STAFF`, `ADMIN`
* **Description:** Verifies payment, reduces `outstandingBalance` on `SalesOrder`.
* **Request Body:**
```json
{
  "status": "VERIFIED" // VERIFIED | REJECTED
}
```

#### 7.3 `POST /api/payments/:id/refund`
* **Access:** `FINANCE_STAFF`, `ADMIN`
* **Request Body:**
```json
{
  "refundAmount": 5000000,
  "reason": "Customer cancelled booking within guaranteed refund period"
}
```

---

### Module 8: After-Sales, Handover & Warranty (`/api/after-sales`)

#### 8.1 `POST /api/after-sales/handovers`
* **Access:** `SALES`, `ADMIN`
* **Request Body:**
```json
{
  "salesOrderId": 4,
  "scheduledDate": "2026-10-22T10:00:00Z"
}
```

#### 8.2 `PATCH /api/after-sales/handovers/:id/complete`
* **Access:** `SALES`, `ADMIN`
* **Description:** Completes delivery, transitions vehicle status to `SOLD`, triggers automatic `Warranty` generation.
* **Request Body:**
```json
{
  "checklistDocument": "{\"keys\": true, \"manualBook\": true, \"p3k\": true, \"toolKit\": true}",
  "customerSignUrl": "/uploads/handovers/sign-4.png",
  "notes": "Vehicle delivered in flawless condition"
}
```

---

### Module 9: Workshop & Work Orders (`/api/workshop`)

#### 9.1 `POST /api/workshop/work-orders`
* **Access:** `WORKSHOP_STAFF`, `ADMIN`
* **Request Body:**
```json
{
  "customerId": 8,
  "vehicleId": 101,
  "currentMileage": 10500,
  "customerComplaint": "10,000 KM periodic service + brake squeal check",
  "scheduledDate": "2026-11-01T08:30:00Z"
}
```

#### 9.2 `POST /api/workshop/work-orders/:id/parts`
* **Access:** `WORKSHOP_STAFF`, `ADMIN`
* **Description:** Attaches spare parts to work order.
* **Request Body:**
```json
{
  "sparePartId": 15,
  "quantity": 4
}
```

#### 9.3 `PATCH /api/workshop/work-orders/:id/complete`
* **Access:** `WORKSHOP_STAFF`, `ADMIN`
* **Description:** Atomically completes work order, calculates `totalCost = laborCost + partsCost`, and decrements spare parts inventory.
* **Request Body:**
```json
{
  "laborCost": 250000,
  "diagnosticResult": "Brake pads intact, dirt cleaned; standard engine oil changed",
  "actionsTaken": "Oil replacement, air filter blown, brake inspection"
}
```

---

### Module 10: Spare Parts Inventory (`/api/spare-parts`)

#### 10.1 `GET /api/spare-parts`
* **Access:** `WORKSHOP_STAFF`, `INVENTORY_STAFF`, `ADMIN`, `MANAGEMENT`
* **Query Params:** `categoryId`, `lowStockOnly=true`

#### 10.2 `POST /api/spare-parts/:id/adjust-stock`
* **Access:** `INVENTORY_STAFF`, `ADMIN`
* **Request Body:**
```json
{
  "type": "RESTOCK", // RESTOCK | CORRECTION_MANUAL
  "quantityDelta": 50,
  "referenceNote": "Restock Invoice PO-9921 from Astra Otoparts"
}
```

---

### Module 11: Executive Dashboard & Reports (`/api/reports`)

#### 11.1 `GET /api/reports/dashboard`
* **Access:** `MANAGEMENT`, `ADMIN`
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "vehicles": { "total": 120, "available": 85, "reserved": 15, "sold": 20 },
    "sales": { "monthlyRevenue": 8450000000, "activeLeads": 38, "testDrivesThisMonth": 24 },
    "workshop": { "activeWorkOrders": 6, "completedThisMonth": 48 },
    "inventoryAlerts": { "lowStockPartsCount": 3 }
  }
}
```

---

### Module 12: AI Vehicle Assistant (`/api/ai`)

#### 12.1 `POST /api/ai/chat`
* **Access:** Public / Customer
* **Request Body:**
```json
{
  "sessionId": "b8f8a192-3490-4e3a-a1b2-...",
  "message": "Saya punya budget 350 juta, butuh mobil hemat bensin untuk keluarga 5 orang"
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "reply": "Berdasarkan budget Rp350 juta dan kebutuhan keluarga, kami sangat merekomendasikan **Toyota Yaris Cross 1.5 G CVT** (Rp345.000.000). Mobil ini menawarkan konsumsi bahan bakar yang sangat efisien, kabin 5 penumpang yang lega, serta ground clearance tinggi untuk mobilitas harian.",
    "recommendedVehicles": [
      {
        "id": 105,
        "name": "Toyota Yaris Cross 1.5 G CVT",
        "price": 345000000,
        "fuelType": "PETROL",
        "seatCapacity": 5,
        "status": "AVAILABLE"
      }
    ],
    "suggestedActions": [
      { "label": "Jadwalkan Test Drive", "actionType": "OPEN_TEST_DRIVE_MODAL", "vehicleId": 105 },
      { "label": "Ajukan Inquiry", "actionType": "OPEN_INQUIRY_FORM", "vehicleId": 105 }
    ]
  }
}
```
