import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AfterSalesService } from './after-sales.service';
import { WorkshopService } from '../workshop/workshop.service';
import { SparePartsService } from '../spare-parts/spare-parts.service';
import {
  VehicleStatus,
  HandoverStatus,
  WarrantyStatus,
  SalesOrderStatus,
  WorkOrderStatus,
  StockAdjustmentType,
} from '@prisma/client';

async function testAftersalesAndWorkshopInvariants() {
  console.log('--- Testing TASK-010 After-Sales, Workshop & Spare Parts Invariants ---');

  // ==========================================
  // PART 1: TC-INV-04 (Handover -> SOLD + Warranty)
  // ==========================================
  console.log('\n[TEST 1] TC-INV-04: Testing Handover Completion & Warranty Issuance...');

  let testVehicle: any = {
    id: 101,
    vin: 'VIN-TEST-HANDOVER-01',
    status: VehicleStatus.RESERVED,
    odometer: 15,
  };

  let testSalesOrder: any = {
    id: 401,
    vehicleId: 101,
    customerId: 501,
    status: SalesOrderStatus.PAID,
  };

  let testHandover: any = {
    id: 1,
    salesOrderId: 401,
    vehicleId: 101,
    scheduledDate: new Date('2026-10-25T10:00:00Z'),
    status: HandoverStatus.SCHEDULED,
    checklistDocument: null,
    customerSignUrl: null,
    notes: null,
    salesOrder: testSalesOrder,
    vehicle: testVehicle,
  };

  const vehicleStatusHistories: any[] = [];
  const warrantiesCreated: any[] = [];
  const serviceRemindersCreated: any[] = [];

  const mockAfterSalesPrisma: any = {
    $transaction: async (cb: any) => {
      const tx = {
        vehicleHandover: {
          findUnique: async ({ where }: any) => {
            if (where.id === testHandover.id) {
              return {
                ...testHandover,
                salesOrder: { ...testSalesOrder },
                vehicle: { ...testVehicle },
              };
            }
            return null;
          },
          update: async ({ where, data }: any) => {
            if (where.id === testHandover.id) {
              testHandover = { ...testHandover, ...data };
              return testHandover;
            }
          },
        },
        vehicle: {
          update: async ({ where, data }: any) => {
            if (where.id === testVehicle.id) {
              testVehicle = { ...testVehicle, ...data };
              return testVehicle;
            }
          },
        },
        vehicleStatusHistory: {
          create: async ({ data }: any) => {
            vehicleStatusHistories.push(data);
            return { id: vehicleStatusHistories.length, ...data };
          },
        },
        warranty: {
          create: async ({ data }: any) => {
            warrantiesCreated.push(data);
            return { id: warrantiesCreated.length, ...data };
          },
        },
        serviceReminder: {
          create: async ({ data }: any) => {
            serviceRemindersCreated.push(data);
            return { id: serviceRemindersCreated.length, ...data };
          },
        },
        salesOrder: {
          update: async ({ where, data }: any) => {
            if (where.id === testSalesOrder.id) {
              testSalesOrder = { ...testSalesOrder, ...data };
              return testSalesOrder;
            }
          },
        },
      };
      return cb(tx);
    },
  };

  const afterSalesService = new AfterSalesService(mockAfterSalesPrisma);

  const completeResult = await afterSalesService.completeHandover(
    1,
    {
      checklistDocument: {
        keys: true,
        stnkBpkb: true,
        toolKit: true,
        cleanliness: true,
      },
      customerSignUrl: '/signatures/customer-sig-401.png',
      notes: 'Unit diserahkan dengan kelengkapan penuh.',
      durationMonths: 36,
      maxMileage: 100000,
    },
    { id: 10 },
  );

  // Invariant assertions for TC-INV-04
  if (testVehicle.status !== VehicleStatus.SOLD) {
    throw new Error(
      `TC-INV-04 FAILED: Expected vehicle status SOLD, got ${testVehicle.status}`,
    );
  }
  if (testHandover.status !== HandoverStatus.COMPLETED) {
    throw new Error(
      `TC-INV-04 FAILED: Expected handover status COMPLETED, got ${testHandover.status}`,
    );
  }
  if (warrantiesCreated.length !== 1 || warrantiesCreated[0].status !== WarrantyStatus.ACTIVE) {
    throw new Error('TC-INV-04 FAILED: Warranty was not created with ACTIVE status');
  }
  if (warrantiesCreated[0].durationMonths !== 36 || warrantiesCreated[0].maxMileage !== 100000) {
    throw new Error('TC-INV-04 FAILED: Warranty terms (36 mos / 100k km) incorrect');
  }
  if (vehicleStatusHistories.length !== 1 || vehicleStatusHistories[0].newStatus !== VehicleStatus.SOLD) {
    throw new Error('TC-INV-04 FAILED: VehicleStatusHistory audit trail missing');
  }
  if (testSalesOrder.status !== SalesOrderStatus.DELIVERED) {
    throw new Error('TC-INV-04 FAILED: SalesOrder status should be DELIVERED');
  }
  console.log('✅ TC-INV-04 PASSED: Handover transitioned vehicle to SOLD and issued 3-Year / 100k KM Warranty certificate.');

  // ==========================================
  // PART 2: TC-WKS-01 & TC-WKS-02 (Atomic Parts Deduction & Insufficient Stock Check)
  // ==========================================
  console.log('\n[TEST 2] TC-WKS-01 & TC-WKS-02: Testing Work Order Completion & Atomic Spare Parts...');

  let testSparePart: any = {
    id: 15,
    partNumber: '04152-YZZA6',
    name: 'Oil Filter Element Toyota Original',
    stockQuantity: 10,
    minStockThreshold: 5,
    unitPrice: 85000,
  };

  let testWorkOrder: any = {
    id: 77,
    orderNumber: 'WO-2026-9901',
    customerId: 501,
    vehicleId: 101,
    currentMileage: 10500,
    customerComplaint: 'Ganti oli & filter berkala',
    laborCost: 150000,
    partsCost: 340000,
    totalCost: 490000,
    status: WorkOrderStatus.IN_PROGRESS,
    partsUsed: [
      {
        id: 1,
        workOrderId: 77,
        sparePartId: 15,
        quantity: 4,
        unitPrice: 85000,
        subtotal: 340000,
      },
    ],
    vehicle: { id: 101, odometer: 10000 },
  };

  const stockHistories: any[] = [];

  const mockWorkshopPrisma: any = {
    $transaction: async (cb: any) => {
      const tx = {
        workOrder: {
          findUnique: async ({ where }: any) => {
            if (where.id === testWorkOrder.id) {
              return {
                ...testWorkOrder,
                partsUsed: testWorkOrder.partsUsed.map((p: any) => ({
                  ...p,
                  sparePart: { ...testSparePart },
                })),
                vehicle: { ...testWorkOrder.vehicle },
              };
            }
            return null;
          },
          update: async ({ where, data }: any) => {
            if (where.id === testWorkOrder.id) {
              testWorkOrder = { ...testWorkOrder, ...data };
              return testWorkOrder;
            }
          },
        },
        sparePart: {
          findUnique: async ({ where }: any) => {
            if (where.id === testSparePart.id) {
              return { ...testSparePart };
            }
            return null;
          },
          update: async ({ where, data }: any) => {
            if (where.id === testSparePart.id) {
              if (data.stockQuantity?.decrement) {
                testSparePart.stockQuantity -= data.stockQuantity.decrement;
              }
              return testSparePart;
            }
          },
        },
        sparePartStockHistory: {
          create: async ({ data }: any) => {
            stockHistories.push(data);
            return { id: stockHistories.length, ...data };
          },
        },
        vehicle: {
          update: async ({ where, data }: any) => {
            testWorkOrder.vehicle = { ...testWorkOrder.vehicle, ...data };
            return testWorkOrder.vehicle;
          },
        },
      };
      return cb(tx);
    },
  };

  const workshopService = new WorkshopService(mockWorkshopPrisma);

  // Run TC-WKS-01: Stock starts at 10, WO uses 4 units. Expected remaining stock: 6
  console.log('Running TC-WKS-01: Completing work order with 4 units of Part #15 (initial stock: 10)...');
  await workshopService.completeWorkOrder(77, {
    laborCost: 150000,
    diagnosticResult: 'Oli diganti dengan viskositas 0W-20, filter oli baru terpasang.',
    actionsTaken: 'Flush oli mesin lama dan pasang filter oli baru.',
  });

  if (testWorkOrder.status !== WorkOrderStatus.COMPLETED) {
    throw new Error(`TC-WKS-01 FAILED: Expected WO status COMPLETED, got ${testWorkOrder.status}`);
  }
  if (testSparePart.stockQuantity !== 6) {
    throw new Error(`TC-WKS-01 FAILED: Expected spare part stock 6, got ${testSparePart.stockQuantity}`);
  }
  if (stockHistories.length !== 1 || stockHistories[0].quantityDelta !== -4) {
    throw new Error('TC-WKS-01 FAILED: SparePartStockHistory was not recorded with delta -4');
  }
  console.log('✅ TC-WKS-01 PASSED: Work Order completed, stock decremented atomically from 10 to 6, and history logged.');

  // Run TC-WKS-02: Attempt work order requiring 10 units when stock is only 6
  console.log('\nRunning TC-WKS-02: Attempting work order completion requiring 10 units when stock is only 6...');
  testWorkOrder.status = WorkOrderStatus.IN_PROGRESS; // Reset to in progress for test
  testWorkOrder.partsUsed = [
    {
      id: 2,
      workOrderId: 77,
      sparePartId: 15,
      quantity: 10, // Stock is 6!
      unitPrice: 85000,
      subtotal: 850000,
    },
  ];

  try {
    await workshopService.completeWorkOrder(77);
    throw new Error('TC-WKS-02 FAILED: Expected BadRequestException for insufficient stock');
  } catch (err: any) {
    if (err instanceof BadRequestException) {
      console.log('✅ TC-WKS-02 PASSED: Insufficient stock correctly rejected with error:', err.message);
    } else {
      throw err;
    }
  }

  // Ensure stock was NOT decremented on failed transaction
  if (testSparePart.stockQuantity !== 6) {
    throw new Error(`TC-WKS-02 FAILED: Stock should have remained 6 after rejection, got ${testSparePart.stockQuantity}`);
  }

  // ==========================================
  // PART 3: TC-WKS-03 (Low Stock Alert Detection)
  // ==========================================
  console.log('\n[TEST 3] TC-WKS-03: Testing Low Stock Threshold Detection...');
  const catalogParts = [
    { id: 1, partNumber: 'P1', name: 'Air Filter', stockQuantity: 3, minStockThreshold: 5 }, // Low stock!
    { id: 2, partNumber: 'P2', name: 'Brake Fluid', stockQuantity: 20, minStockThreshold: 8 }, // Safe
    { id: 3, partNumber: 'P3', name: 'Brake Pads', stockQuantity: 4, minStockThreshold: 4 }, // Low stock! (equal to threshold)
  ];

  const mockPartsPrisma: any = {
    sparePart: {
      findMany: async () => [...catalogParts],
    },
  };

  const sparePartsService = new SparePartsService(mockPartsPrisma);
  const lowStockItems = await sparePartsService.findLowStock();

  if (lowStockItems.length !== 2) {
    throw new Error(`TC-WKS-03 FAILED: Expected 2 low stock items, found ${lowStockItems.length}`);
  }
  const lowIds = lowStockItems.map((p) => p.id);
  if (!lowIds.includes(1) || !lowIds.includes(3)) {
    throw new Error('TC-WKS-03 FAILED: Items P1 and P3 should be flagged as low stock');
  }
  console.log(`✅ TC-WKS-03 PASSED: Identified ${lowStockItems.length} low stock parts (P1 & P3) at or below minStockThreshold.`);

  console.log('\n🎉 ALL ACCEPTANCE CRITERIA INVARIANT TESTS (TC-INV-04, TC-WKS-01, TC-WKS-02, TC-WKS-03) PASSED SUCCESSFULLY!\n');
}

testAftersalesAndWorkshopInvariants().catch((e) => {
  console.error('Test Invariants Failed:', e);
  process.exit(1);
});
