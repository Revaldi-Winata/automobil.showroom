import { BadRequestException } from '@nestjs/common';
import { TestDriveService } from './test-drive.service';
import { VehicleStatus, TestDriveStatus, UserRole } from '@prisma/client';

async function testTestDriveInvariants() {
  console.log('--- Testing Test Drive Scheduling & Buffer Invariants ---');

  const existingTestDrives: any[] = [];
  let vehicleState: any = {
    id: 10,
    vin: 'VIN-TD-001',
    status: VehicleStatus.AVAILABLE,
    variant: { name: 'Solaris Gran Tourer', model: { brand: { name: 'Solaris' } } },
  };

  const mockPrisma: any = {
    vehicle: {
      findUnique: async ({ where }: any) => {
        if (where.id === vehicleState.id) return { ...vehicleState };
        return null;
      },
    },
    testDrive: {
      findFirst: async ({ where }: any) => {
        return existingTestDrives.find((td) => {
          if (td.vehicleId !== where.vehicleId) return false;
          if (where.status && where.status.in && !where.status.in.includes(td.status)) return false;
          const target = td.scheduledDate.getTime();
          const gte = where.scheduledDate.gte.getTime();
          const lte = where.scheduledDate.lte.getTime();
          return target >= gte && target <= lte;
        }) || null;
      },
      findUnique: async ({ where }: any) => {
        return existingTestDrives.find((td) => td.id === where.id) || null;
      },
      create: async ({ data }: any) => {
        const item = { id: existingTestDrives.length + 1, ...data };
        existingTestDrives.push(item);
        return {
          ...item,
          customer: { fullName: 'VIP Test Customer' },
          vehicle: { variant: { name: 'Solaris Gran Tourer', model: { brand: { name: 'Solaris' } } } },
        };
      },
      update: async ({ where, data }: any) => {
        const idx = existingTestDrives.findIndex((td) => td.id === where.id);
        if (idx >= 0) {
          existingTestDrives[idx] = { ...existingTestDrives[idx], ...data };
          return {
            ...existingTestDrives[idx],
            customer: { fullName: 'VIP Test Customer' },
            vehicle: { variant: { name: 'Solaris Gran Tourer', model: { brand: { name: 'Solaris' } } } },
          };
        }
      },
    },
    customer: {
      findUnique: async () => null,
      findFirst: async () => ({ id: 5, fullName: 'VIP Client' }),
      create: async ({ data }: any) => ({ id: 5, ...data }),
    },
    user: {
      findFirst: async () => ({ id: 41, fullName: 'Faiz Rizqi', role: UserRole.SALES }),
    },
  };

  const testDriveService = new TestDriveService(mockPrisma);

  // Test 1: Prerequisite AVAILABLE status
  console.log('1. Testing non-AVAILABLE vehicle rejection...');
  vehicleState.status = VehicleStatus.RESERVED;
  try {
    await testDriveService.create({
      vehicleId: 10,
      scheduledDate: new Date('2026-10-25T14:00:00Z').toISOString(),
    });
    throw new Error('FAILED: Expected BadRequestException on RESERVED car');
  } catch (err: any) {
    if (err instanceof BadRequestException) {
      console.log('✅ Passed non-AVAILABLE vehicle check:', err.message);
    } else {
      throw err;
    }
  }

  // Restore to AVAILABLE
  vehicleState.status = VehicleStatus.AVAILABLE;

  // Test 2: Successful test drive scheduling
  console.log('2. Testing successful test drive scheduling at 14:00...');
  const td1 = await testDriveService.create({
    vehicleId: 10,
    scheduledDate: new Date('2026-10-25T14:00:00Z').toISOString(),
    customerName: 'Bambang Sutrisno',
    driverLicenseNo: 'SIM-A-998877',
  });
  console.log('✅ Passed initial test drive creation, ID:', td1.id);

  // Test 3: Conflict detection within 2-hour window (e.g. 15:00 is within 2 hours of 14:00)
  console.log('3. Testing 2-hour conflict detection at 15:00 on same unit...');
  try {
    await testDriveService.create({
      vehicleId: 10,
      scheduledDate: new Date('2026-10-25T15:00:00Z').toISOString(),
      customerName: 'Grace Natalie',
    });
    throw new Error('FAILED: Expected 2-hour conflict rejection');
  } catch (err: any) {
    if (err instanceof BadRequestException) {
      console.log('✅ Passed 2-hour conflict detection:', err.message);
    } else {
      throw err;
    }
  }

  // Test 4: Scheduling outside 2-hour window (e.g. 17:00 is 3 hours later)
  console.log('4. Testing scheduling outside 2-hour window at 17:00...');
  const td2 = await testDriveService.create({
    vehicleId: 10,
    scheduledDate: new Date('2026-10-25T17:00:00Z').toISOString(),
    customerName: 'Grace Natalie',
  });
  console.log('✅ Passed non-overlapping slot creation, ID:', td2.id);

  // Test 5: Confirm status requires driverLicenseNo
  console.log('5. Testing confirmation requires driverLicenseNo...');
  try {
    await testDriveService.updateStatus(td2.id, {
      status: TestDriveStatus.CONFIRMED,
      // no license provided and none on record
    });
    throw new Error('FAILED: Expected SIM A validation error');
  } catch (err: any) {
    if (err instanceof BadRequestException) {
      console.log('✅ Passed SIM A validation check:', err.message);
    } else {
      throw err;
    }
  }

  console.log('🎉 ALL TEST DRIVE INVARIANT TESTS PASSED SUCCESSFULLY!');
}

testTestDriveInvariants().catch((err) => {
  console.error('Test Drive test execution failed:', err);
  process.exit(1);
});
