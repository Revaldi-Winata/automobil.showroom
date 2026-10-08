# DATABASE SCHEMA & RELATIONAL SPECIFICATION
## AutoMobil – Integrated Dealer Management System (IMS)

---

## 1. Relational Database Overview

AutoMobil relies on a normalized **MySQL 8.x** relational database orchestrated via **Prisma ORM**. The data architecture enforces strict relational integrity, referential constraints, indexing on lookup columns, and ACID transactions for business critical flows (such as reserving vehicles upon booking and deducting spare parts inventory upon service completion).

---

## 2. Entity Relationship Overview (High-Level Mermaid Diagram)

```mermaid
erDiagram
    USER ||--o{ CUSTOMER : "manages/assigned"
    USER ||--o{ LEAD : "assigned_sales"
    USER ||--o{ TEST_DRIVE : "supervises_sales"
    USER ||--o{ WORK_ORDER : "assigned_mechanic"

    CUSTOMER ||--o{ LEAD : "originates"
    CUSTOMER ||--o{ TEST_DRIVE : "requests"
    CUSTOMER ||--o{ BOOKING : "submits"
    CUSTOMER ||--o{ SALES_ORDER : "purchases"
    CUSTOMER ||--o{ WORK_ORDER : "services"

    BRAND ||--o{ VEHICLE_MODEL : "manufactures"
    VEHICLE_MODEL ||--o{ VEHICLE_VARIANT : "has"
    VEHICLE_VARIANT ||--o{ VEHICLE : "instantiates"

    VEHICLE ||--o{ VEHICLE_PHOTO : "has"
    VEHICLE ||--o{ TEST_DRIVE : "tested_in"
    VEHICLE ||--o{ BOOKING : "reserved_by"
    VEHICLE ||--o{ SALES_ORDER : "sold_in"
    VEHICLE ||--o{ VEHICLE_HANDOVER : "handed_over"
    VEHICLE ||--o{ WARRANTY : "covered_by"
    VEHICLE ||--o{ WORK_ORDER : "maintained_in"
    VEHICLE ||--o{ VEHICLE_STATUS_HISTORY : "tracks"

    SALES_ORDER ||--o{ PAYMENT : "paid_by"
    SALES_ORDER ||--o| FINANCING_APPLICATION : "financed_by"
    SALES_ORDER ||--o| TRADE_IN_RECORD : "offset_by"
    SALES_ORDER ||--o| VEHICLE_HANDOVER : "fulfilled_by"

    WORK_ORDER ||--o{ WORK_ORDER_PART : "consumes"
    SPARE_PART ||--o{ WORK_ORDER_PART : "used_in"
    SPARE_PART_CATEGORY ||--o{ SPARE_PART : "groups"
    SPARE_PART ||--o{ SPARE_PART_STOCK_HISTORY : "records"
```

---

## 3. Complete Prisma Schema (`schema.prisma`)

Below is the definitive, production-ready Prisma schema encapsulating all 11 modules and domain entities:

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// ==========================================
// 1. IDENTITY & ACCESS MANAGEMENT (IAM)
// ==========================================

enum UserRole {
  CUSTOMER
  SALES
  SALES_MANAGER
  INVENTORY_STAFF
  FINANCE_STAFF
  WORKSHOP_STAFF
  ADMIN
  MANAGEMENT
}

model User {
  id               Int          @id @default(autoincrement())
  email            String       @unique @db.VarChar(191)
  passwordHash     String       @db.VarChar(255)
  fullName         String       @db.VarChar(150)
  phone            String?      @db.VarChar(30)
  role             UserRole     @default(CUSTOMER)
  isActive         Boolean      @default(true)
  avatarUrl        String?      @db.VarChar(255)
  createdAt        DateTime     @default(now())
  updatedAt        DateTime     @updatedAt

  // Relationships
  customerProfile      Customer?
  assignedLeads        Lead[]               @relation("SalesAssignedLeads")
  assignedTestDrives   TestDrive[]          @relation("SalesAssignedTestDrives")
  salesOrders          SalesOrder[]         @relation("SalesHandledOrders")
  assignedWorkOrders   WorkOrder[]          @relation("MechanicAssignedWorkOrders")
  statusHistories      VehicleStatusHistory[]
  auditLogs            AuditLog[]

  @@index([role])
  @@index([email])
}

model AuditLog {
  id         Int      @id @default(autoincrement())
  userId     Int?
  user       User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  action     String   @db.VarChar(100)
  module     String   @db.VarChar(50)
  recordId   Int?
  payload    String?  @db.Text
  ipAddress  String?  @db.VarChar(45)
  createdAt  DateTime @default(now())

  @@index([userId])
  @@index([module])
}

// ==========================================
// 2. VEHICLE & INVENTORY MANAGEMENT
// ==========================================

enum VehicleStatus {
  AVAILABLE
  RESERVED
  SOLD
  INACTIVE
}

enum TransmissionType {
  MANUAL
  AUTOMATIC
  CVT
  DUAL_CLUTCH
}

enum FuelType {
  PETROL
  DIESEL
  HYBRID
  ELECTRIC
}

model Brand {
  id          Int            @id @default(autoincrement())
  name        String         @unique @db.VarChar(100)
  country     String?        @db.VarChar(100)
  logoUrl     String?        @db.VarChar(255)
  models      VehicleModel[]
  createdAt   DateTime       @default(now())
}

model VehicleModel {
  id          Int              @id @default(autoincrement())
  brandId     Int
  brand       Brand            @relation(fields: [brandId], references: [id], onDelete: Cascade)
  name        String           @db.VarChar(100)
  category    String           @db.VarChar(50) // SUV, Sedan, MPV, Hatchback, etc.
  variants    VehicleVariant[]
  createdAt   DateTime         @default(now())

  @@index([brandId])
  @@unique([brandId, name])
}

model VehicleVariant {
  id             Int             @id @default(autoincrement())
  modelId        Int
  model          VehicleModel    @relation(fields: [modelId], references: [id], onDelete: Cascade)
  name           String          @db.VarChar(100) // e.g. "2.0 Q Hybrid TSS"
  year           Int
  engineCapacity Int?            // in CC, e.g. 1987
  transmission   TransmissionType
  fuelType       FuelType
  seatCapacity   Int             @default(5)
  basePrice      Decimal         @db.Decimal(15, 2)
  vehicles       Vehicle[]
  createdAt      DateTime        @default(now())

  @@index([modelId])
}

model Vehicle {
  id              Int             @id @default(autoincrement())
  variantId       Int
  variant         VehicleVariant  @relation(fields: [variantId], references: [id], onDelete: Restrict)
  vin             String          @unique @db.VarChar(50) // Chassis Number
  engineNumber    String          @unique @db.VarChar(50)
  plateNumber     String?         @db.VarChar(20)
  color           String          @db.VarChar(50)
  odometer        Int             @default(0) // KM
  manufactureYear Int
  price           Decimal         @db.Decimal(15, 2) // Listed / Selling Price
  status          VehicleStatus   @default(AVAILABLE)
  description     String?         @db.Text
  isTradeInStock  Boolean         @default(false)
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  photos          VehiclePhoto[]
  testDrives      TestDrive[]
  bookings        Booking[]
  salesOrders     SalesOrder[]
  statusHistories VehicleStatusHistory[]
  handovers       VehicleHandover[]
  warranties      Warranty[]
  workOrders      WorkOrder[]

  @@index([status])
  @@index([variantId])
  @@index([price])
}

model VehiclePhoto {
  id         Int      @id @default(autoincrement())
  vehicleId  Int
  vehicle    Vehicle  @relation(fields: [vehicleId], references: [id], onDelete: Cascade)
  photoUrl   String   @db.VarChar(255)
  isPrimary  Boolean  @default(false)
  caption    String?  @db.VarChar(150)
  createdAt  DateTime @default(now())

  @@index([vehicleId])
}

model VehicleStatusHistory {
  id          Int           @id @default(autoincrement())
  vehicleId   Int
  vehicle     Vehicle       @relation(fields: [vehicleId], references: [id], onDelete: Cascade)
  oldStatus   VehicleStatus
  newStatus   VehicleStatus
  changedById Int?
  changedBy   User?         @relation(fields: [changedById], references: [id], onDelete: SetNull)
  notes       String?       @db.VarChar(255)
  createdAt   DateTime      @default(now())

  @@index([vehicleId])
}

// ==========================================
// 3. CUSTOMER & CRM MANAGEMENT
// ==========================================

enum CustomerClassification {
  INDIVIDUAL_REGULAR
  INDIVIDUAL_VIP
  CORPORATE
}

enum LeadSource {
  WALK_IN
  WEBSITE_CATALOG
  AI_ASSISTANT
  PHONE_INQUIRY
  SOCIAL_MEDIA
  REFERRAL
}

enum LeadStatus {
  LEAD
  INQUIRY
  CONTACTED
  INTERESTED
  NEGOTIATION
  BOOKING
  SOLD
  LOST
}

model Customer {
  id              Int                     @id @default(autoincrement())
  userId          Int?                    @unique
  user            User?                   @relation(fields: [userId], references: [id], onDelete: SetNull)
  identityNumber  String?                 @unique @db.VarChar(50) // KTP / NIK / Passport
  fullName        String                  @db.VarChar(150)
  phone           String                  @db.VarChar(30)
  email           String?                 @db.VarChar(191)
  address         String?                 @db.Text
  city            String?                 @db.VarChar(100)
  classification  CustomerClassification  @default(INDIVIDUAL_REGULAR)
  createdAt       DateTime                @default(now())
  updatedAt       DateTime                @updatedAt

  leads           Lead[]
  testDrives      TestDrive[]
  bookings        Booking[]
  salesOrders     SalesOrder[]
  workOrders      WorkOrder[]
  serviceReminders ServiceReminder[]

  @@index([phone])
  @@index([fullName])
}

model Lead {
  id              Int          @id @default(autoincrement())
  customerId      Int
  customer        Customer     @relation(fields: [customerId], references: [id], onDelete: Cascade)
  assignedSalesId Int?
  assignedSales   User?        @relation("SalesAssignedLeads", fields: [assignedSalesId], references: [id], onDelete: SetNull)
  source          LeadSource   @default(WEBSITE_CATALOG)
  status          LeadStatus   @default(LEAD)
  budgetRange     Decimal?     @db.Decimal(15, 2)
  notes           String?      @db.Text
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt

  inquiries       Inquiry[]
  followUps       FollowUp[]
  quotations      Quotation[]

  @@index([status])
  @@index([assignedSalesId])
  @@index([customerId])
}

model Inquiry {
  id           Int      @id @default(autoincrement())
  leadId       Int
  lead         Lead     @relation(fields: [leadId], references: [id], onDelete: Cascade)
  inquiryNotes String   @db.Text
  isAnswered   Boolean  @default(false)
  createdAt    DateTime @default(now())

  @@index([leadId])
}

model FollowUp {
  id              Int       @id @default(autoincrement())
  leadId          Int
  lead            Lead      @relation(fields: [leadId], references: [id], onDelete: Cascade)
  scheduledDate   DateTime
  actualDate      DateTime?
  notes           String    @db.Text
  outcomeStatus   String?   @db.VarChar(100) // e.g. "Customer requested quotation"
  createdAt       DateTime  @default(now())

  @@index([leadId])
}

// ==========================================
// 4. TEST DRIVE MANAGEMENT
// ==========================================

enum TestDriveStatus {
  REQUESTED
  CONFIRMED
  RESCHEDULED
  COMPLETED
  CANCELLED
}

model TestDrive {
  id              Int             @id @default(autoincrement())
  customerId      Int
  customer        Customer        @relation(fields: [customerId], references: [id], onDelete: Restrict)
  vehicleId       Int
  vehicle         Vehicle         @relation(fields: [vehicleId], references: [id], onDelete: Restrict)
  assignedSalesId Int?
  assignedSales   User?           @relation("SalesAssignedTestDrives", fields: [assignedSalesId], references: [id], onDelete: SetNull)
  scheduledDate   DateTime
  status          TestDriveStatus @default(REQUESTED)
  driverLicenseNo String?         @db.VarChar(50) // SIM A
  customerFeedback String?        @db.Text
  salesNotes      String?         @db.Text
  completedAt     DateTime?
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  @@index([status])
  @@index([scheduledDate])
  @@index([customerId])
  @@index([vehicleId])
}

// ==========================================
// 5. SALES, QUOTATION & BOOKING MANAGEMENT
// ==========================================

enum QuotationStatus {
  DRAFT
  ISSUED
  ACCEPTED
  REJECTED
  EXPIRED
}

enum BookingStatus {
  PENDING
  CONFIRMED
  CANCELLED
  EXPIRED
  CONVERTED_TO_ORDER
}

enum SalesOrderStatus {
  DRAFT
  CONFIRMED
  PROCESSING_FINANCE
  PAID
  DELIVERED
  CANCELLED
}

model Quotation {
  id              Int             @id @default(autoincrement())
  quotationNumber String          @unique @db.VarChar(50)
  leadId          Int
  lead            Lead            @relation(fields: [leadId], references: [id], onDelete: Restrict)
  vehicleId       Int
  vehiclePrice    Decimal         @db.Decimal(15, 2)
  discountAmount  Decimal         @default(0) @db.Decimal(15, 2)
  estimatedTradeIn Decimal        @default(0) @db.Decimal(15, 2)
  netQuotation    Decimal         @db.Decimal(15, 2)
  status          QuotationStatus @default(DRAFT)
  validUntil      DateTime
  notes           String?         @db.Text
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  bookings        Booking[]

  @@index([leadId])
}

model Booking {
  id              Int           @id @default(autoincrement())
  bookingNumber   String        @unique @db.VarChar(50)
  customerId      Int
  customer        Customer      @relation(fields: [customerId], references: [id], onDelete: Restrict)
  vehicleId       Int
  vehicle         Vehicle       @relation(fields: [vehicleId], references: [id], onDelete: Restrict)
  quotationId     Int?
  quotation       Quotation?    @relation(fields: [quotationId], references: [id], onDelete: SetNull)
  bookingFee      Decimal       @db.Decimal(15, 2)
  bookingDate     DateTime      @default(now())
  status          BookingStatus @default(PENDING)
  notes           String?       @db.Text
  expiresAt       DateTime
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  salesOrder      SalesOrder?

  @@index([customerId])
  @@index([vehicleId])
  @@index([status])
}

model SalesOrder {
  id                 Int              @id @default(autoincrement())
  orderNumber        String           @unique @db.VarChar(50)
  customerId         Int
  customer           Customer         @relation(fields: [customerId], references: [id], onDelete: Restrict)
  vehicleId          Int
  vehicle            Vehicle          @relation(fields: [vehicleId], references: [id], onDelete: Restrict)
  salesId            Int?
  sales              User?            @relation("SalesHandledOrders", fields: [salesId], references: [id], onDelete: SetNull)
  bookingId          Int?             @unique
  booking            Booking?         @relation(fields: [bookingId], references: [id], onDelete: SetNull)
  
  // Price Breakdown
  vehiclePrice       Decimal          @db.Decimal(15, 2)
  discountApplied    Decimal          @default(0) @db.Decimal(15, 2)
  tradeInAllowance   Decimal          @default(0) @db.Decimal(15, 2)
  bookingFeeCredit   Decimal          @default(0) @db.Decimal(15, 2)
  additionalCosts    Decimal          @default(0) @db.Decimal(15, 2)
  totalOrderPrice    Decimal          @db.Decimal(15, 2)
  totalPaidAmount    Decimal          @default(0) @db.Decimal(15, 2)
  outstandingBalance Decimal          @db.Decimal(15, 2)

  status             SalesOrderStatus @default(DRAFT)
  orderDate          DateTime         @default(now())
  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt

  financing          FinancingApplication?
  tradeIn            TradeInRecord?
  payments           Payment[]
  handover           VehicleHandover?

  @@index([customerId])
  @@index([vehicleId])
  @@index([status])
}

// ==========================================
// 6. FINANCING & TRADE-IN MANAGEMENT
// ==========================================

enum FinancingStatus {
  SUBMITTED
  UNDER_REVIEW
  APPROVED
  REJECTED
  CANCELLED
}

enum TradeInStatus {
  PENDING_INSPECTION
  APPRAISED
  ACCEPTED
  REJECTED
}

model FinancingApplication {
  id                   Int             @id @default(autoincrement())
  salesOrderId         Int             @unique
  salesOrder           SalesOrder      @relation(fields: [salesOrderId], references: [id], onDelete: Cascade)
  leasingProviderName  String          @db.VarChar(100) // e.g. BCA Finance, Mandiri Tunas Finance
  downPayment          Decimal         @db.Decimal(15, 2)
  financedAmount       Decimal         @db.Decimal(15, 2)
  tenorMonths          Int             // 12, 24, 36, 48, 60
  annualInterestRate   Decimal         @db.Decimal(5, 2) // e.g. 4.50%
  estimatedMonthlyCost Decimal         @db.Decimal(15, 2)
  status               FinancingStatus @default(SUBMITTED)
  approvalNotes        String?         @db.Text
  createdAt            DateTime        @default(now())
  updatedAt            DateTime        @updatedAt
}

model TradeInRecord {
  id                 Int           @id @default(autoincrement())
  salesOrderId       Int           @unique
  salesOrder         SalesOrder    @relation(fields: [salesOrderId], references: [id], onDelete: Cascade)
  vehicleBrand       String        @db.VarChar(100)
  vehicleModel       String        @db.VarChar(100)
  manufactureYear    Int
  odometerReading    Int
  licensePlate       String        @db.VarChar(20)
  overallCondition   String        @db.VarChar(100) // Good, Fair, Poor
  inspectionReport   String?       @db.Text
  appraisedValue     Decimal       @db.Decimal(15, 2)
  status             TradeInStatus @default(PENDING_INSPECTION)
  createdAt          DateTime      @default(now())
  updatedAt          DateTime      @updatedAt
}

// ==========================================
// 7. TRANSACTION, PAYMENTS & REFUNDS
// ==========================================

enum PaymentMethod {
  BANK_TRANSFER
  CASH
  DEBIT_CARD
  CREDIT_CARD
  LEASING_DISBURSEMENT
}

enum PaymentType {
  BOOKING_FEE
  DOWN_PAYMENT
  SETTLEMENT
  SERVICE_FEE
}

enum PaymentStatus {
  PENDING_VERIFICATION
  VERIFIED
  REJECTED
  REFUNDED
}

model Payment {
  id             Int           @id @default(autoincrement())
  paymentNumber  String        @unique @db.VarChar(50)
  salesOrderId   Int?
  salesOrder     SalesOrder?   @relation(fields: [salesOrderId], references: [id], onDelete: SetNull)
  workOrderId    Int?
  workOrder      WorkOrder?    @relation(fields: [workOrderId], references: [id], onDelete: SetNull)
  amount         Decimal       @db.Decimal(15, 2)
  paymentType    PaymentType
  paymentMethod  PaymentMethod
  referenceProof String?       @db.VarChar(255) // Transfer receipt screenshot
  status         PaymentStatus @default(PENDING_VERIFICATION)
  paidAt         DateTime      @default(now())
  verifiedById   Int?
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt

  refund         Refund?

  @@index([salesOrderId])
  @@index([workOrderId])
  @@index([status])
}

model Refund {
  id             Int       @id @default(autoincrement())
  paymentId      Int       @unique
  payment        Payment   @relation(fields: [paymentId], references: [id], onDelete: Restrict)
  refundAmount   Decimal   @db.Decimal(15, 2)
  reason         String    @db.Text
  isProcessed    Boolean   @default(false)
  processedAt    DateTime?
  createdAt      DateTime  @default(now())
}

// ==========================================
// 8. AFTER-SALES, HANDOVER & WARRANTY
// ==========================================

enum HandoverStatus {
  SCHEDULED
  COMPLETED
  RESCHEDULED
}

enum WarrantyStatus {
  ACTIVE
  EXPIRED
  VOID
}

model VehicleHandover {
  id               Int            @id @default(autoincrement())
  salesOrderId     Int            @unique
  salesOrder       SalesOrder     @relation(fields: [salesOrderId], references: [id], onDelete: Restrict)
  vehicleId        Int
  vehicle          Vehicle        @relation(fields: [vehicleId], references: [id], onDelete: Restrict)
  scheduledDate    DateTime
  actualHandoverDate DateTime?
  status           HandoverStatus @default(SCHEDULED)
  checklistDocument String?       @db.Text // JSON string or text checklist
  customerSignUrl  String?        @db.VarChar(255)
  notes            String?        @db.Text
  createdAt        DateTime       @default(now())
  updatedAt        DateTime       @updatedAt

  @@index([vehicleId])
}

model Warranty {
  id             Int            @id @default(autoincrement())
  vehicleId      Int
  vehicle        Vehicle        @relation(fields: [vehicleId], references: [id], onDelete: Restrict)
  warrantyCode   String         @unique @db.VarChar(50)
  durationMonths Int            @default(36) // e.g. 3 Years
  maxMileage     Int            @default(100000) // e.g. 100,000 KM
  startDate      DateTime
  endDate        DateTime
  status         WarrantyStatus @default(ACTIVE)
  terms          String?        @db.Text
  createdAt      DateTime       @default(now())

  @@index([vehicleId])
}

model ServiceReminder {
  id             Int       @id @default(autoincrement())
  customerId     Int
  customer       Customer  @relation(fields: [customerId], references: [id], onDelete: Cascade)
  reminderDate   DateTime
  serviceMileage Int       // e.g. 10,000 KM
  reminderNotes  String    @db.VarChar(255)
  isSent         Boolean   @default(false)
  createdAt      DateTime  @default(now())

  @@index([customerId])
}

// ==========================================
// 9. WORKSHOP & WORK ORDER MANAGEMENT
// ==========================================

enum WorkOrderStatus {
  REQUESTED
  IN_PROGRESS
  WAITING_PARTS
  COMPLETED
  CANCELLED
}

model WorkOrder {
  id                 Int             @id @default(autoincrement())
  orderNumber        String          @unique @db.VarChar(50)
  customerId         Int
  customer           Customer        @relation(fields: [customerId], references: [id], onDelete: Restrict)
  vehicleId          Int
  vehicle            Vehicle         @relation(fields: [vehicleId], references: [id], onDelete: Restrict)
  assignedMechanicId Int?
  assignedMechanic   User?           @relation("MechanicAssignedWorkOrders", fields: [assignedMechanicId], references: [id], onDelete: SetNull)
  currentMileage     Int
  customerComplaint  String          @db.Text
  diagnosticResult   String?         @db.Text
  actionsTaken       String?         @db.Text
  laborCost          Decimal         @default(0) @db.Decimal(15, 2)
  partsCost          Decimal         @default(0) @db.Decimal(15, 2)
  totalCost          Decimal         @default(0) @db.Decimal(15, 2)
  status             WorkOrderStatus @default(REQUESTED)
  scheduledDate      DateTime
  completedAt        DateTime?
  createdAt          DateTime        @default(now())
  updatedAt          DateTime        @updatedAt

  partsUsed          WorkOrderPart[]
  payments           Payment[]

  @@index([customerId])
  @@index([vehicleId])
  @@index([status])
  @@index([assignedMechanicId])
}

model WorkOrderPart {
  id          Int       @id @default(autoincrement())
  workOrderId Int
  workOrder   WorkOrder @relation(fields: [workOrderId], references: [id], onDelete: Cascade)
  sparePartId Int
  sparePart   SparePart @relation(fields: [sparePartId], references: [id], onDelete: Restrict)
  quantity    Int       @default(1)
  unitPrice   Decimal   @db.Decimal(15, 2)
  subtotal    Decimal   @db.Decimal(15, 2)

  @@index([workOrderId])
  @@index([sparePartId])
}

// ==========================================
// 10. SPARE PARTS INVENTORY
// ==========================================

model SparePartCategory {
  id          Int         @id @default(autoincrement())
  name        String      @unique @db.VarChar(100)
  description String?     @db.VarChar(255)
  parts       SparePart[]
}

model SparePart {
  id                 Int               @id @default(autoincrement())
  partNumber         String            @unique @db.VarChar(50) // e.g. 04152-YZZA6 (Oil Filter)
  name               String            @db.VarChar(150)
  categoryId         Int
  category           SparePartCategory @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  stockQuantity      Int               @default(0)
  minStockThreshold  Int               @default(5) // Low stock warning trigger
  unitPrice          Decimal           @db.Decimal(15, 2)
  unitOfMeasure      String            @default("PCS") @db.VarChar(20)
  createdAt          DateTime          @default(now())
  updatedAt          DateTime          @updatedAt

  workOrderParts     WorkOrderPart[]
  stockHistories     SparePartStockHistory[]

  @@index([categoryId])
  @@index([stockQuantity])
}

enum StockAdjustmentType {
  RESTOCK
  CONSUMPTION_WORK_ORDER
  CORRECTION_MANUAL
}

model SparePartStockHistory {
  id             Int                 @id @default(autoincrement())
  sparePartId    Int
  sparePart      SparePart           @relation(fields: [sparePartId], references: [id], onDelete: Cascade)
  type           StockAdjustmentType
  quantityDelta  Int                 // Positive for Restock, Negative for Work Order
  balanceAfter   Int
  referenceNote  String?             @db.VarChar(255)
  createdAt      DateTime            @default(now())

  @@index([sparePartId])
}

// ==========================================
// 11. AI VEHICLE ASSISTANT CONVERSATION LOGS
// ==========================================

model AIChatSession {
  id           String          @id @default(uuid())
  customerIp   String?         @db.VarChar(45)
  userId       Int?
  startedAt    DateTime        @default(now())
  messages     AIChatMessage[]

  @@index([userId])
}

model AIChatMessage {
  id           Int           @id @default(autoincrement())
  sessionId    String
  session      AIChatSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  role         String        @db.VarChar(20) // "user" or "model"
  content      String        @db.Text
  recommendedIds String?     @db.VarChar(255) // comma-separated vehicle IDs
  createdAt    DateTime      @default(now())

  @@index([sessionId])
}
```

---

## 4. Key Relational Invariants & Data Integrity Rules

1. **VIN & Engine Uniqueness:** Every physical unit in `Vehicle` has a strictly unique `vin` and `engineNumber` to prevent duplicate vehicle registration.
2. **Booking Concurrency Lock:** When a booking is submitted for a vehicle with status `AVAILABLE`, the transaction verifies `vehicle.status == AVAILABLE` before updating to `RESERVED`. If another concurrent transaction attempts to book the same vehicle, the constraint rejects the duplicate.
3. **Cascading Safety:** Critical entities like `Vehicle`, `Customer`, and `SparePart` utilize `onDelete: Restrict` on operational records (e.g., you cannot delete a vehicle that has associated sales orders or work orders).
4. **Spare Part Stock Mutation:** Any change to `SparePart.stockQuantity` must be accompanied by an entry in `SparePartStockHistory` within the same transaction.
5. **Decimals for Financial Precision:** All monetary amounts (`price`, `bookingFee`, `totalCost`, `amount`, `discount`) use `Decimal(15, 2)` to eliminate floating-point rounding inaccuracies.
