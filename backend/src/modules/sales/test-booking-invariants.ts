import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SalesService } from './sales.service';
import { VehicleStatus, BookingStatus, UserRole } from '@prisma/client';

async function testInvariants() {
  console.log('--- Testing TC-INV-01 & TC-INV-02 Invariants ---');

  let vehicleState: any = {
    id: 101,
    vin: 'VIN-TEST-001',
    status: VehicleStatus.AVAILABLE,
    price: 850000000,
    variant: { name: 'Apex GT' },
  };

  const statusHistories: any[] = [];
  const bookingsCreated: any[] = [];

  // Mock PrismaService
  const mockPrisma: any = {
    $transaction: async (cb: any) => {
      const tx = {
        vehicle: {
          findUnique: async ({ where }: any) => {
            if (where.id === vehicleState.id) {
              return { ...vehicleState };
            }
            return null;
          },
          update: async ({ where, data }: any) => {
            if (where.id === vehicleState.id) {
              vehicleState = { ...vehicleState, ...data };
              return vehicleState;
            }
          },
        },
        booking: {
          findFirst: async ({ where }: any) => {
            return bookingsCreated.find(
              (b) =>
                b.vehicleId === where.vehicleId &&
                where.status.in.includes(b.status),
            ) || null;
          },
          create: async ({ data }: any) => {
            const newBooking = { id: bookingsCreated.length + 1, ...data };
            bookingsCreated.push(newBooking);
            return newBooking;
          },
        },
        customer: {
          findFirst: async () => ({ id: 1, fullName: 'Test Customer' }),
          create: async ({ data }: any) => ({ id: 1, ...data }),
        },
        vehicleStatusHistory: {
          create: async ({ data }: any) => {
            statusHistories.push(data);
            return { id: statusHistories.length, ...data };
          },
        },
        lead: {
          findFirst: async () => null,
        },
      };
      return cb(tx);
    },
  };

  const salesService = new SalesService(mockPrisma);

  // Test 1 (TC-INV-01): Status mobil otomatis berubah menjadi RESERVED ketika booking dibuat
  console.log('1. Running TC-INV-01: Booking available vehicle...');
  const booking1 = await salesService.createBooking(
    {
      vehicleId: 101,
      bookingFee: 5000000,
      customerName: 'Bambang Sutrisno',
      phone: '0811987654',
    },
    { id: 1, role: UserRole.SALES },
  );

  if (vehicleState.status !== VehicleStatus.RESERVED) {
    throw new Error(`TC-INV-01 FAILED: Expected RESERVED but got ${vehicleState.status}`);
  }
  if (statusHistories.length !== 1 || statusHistories[0].newStatus !== VehicleStatus.RESERVED) {
    throw new Error(`TC-INV-01 FAILED: VehicleStatusHistory was not created correctly`);
  }
  console.log('✅ TC-INV-01 PASSED: Vehicle status atomically transitioned to RESERVED and audit trail recorded.');

  // Test 2 (TC-INV-02): Sistem menolak pemesanan ganda pada mobil berstatus RESERVED atau SOLD
  console.log('2. Running TC-INV-02: Double-booking on RESERVED vehicle...');
  try {
    await salesService.createBooking(
      {
        vehicleId: 101,
        bookingFee: 5000000,
        customerName: 'Another Customer',
        phone: '0812345678',
      },
      { id: 2, role: UserRole.SALES },
    );
    throw new Error('TC-INV-02 FAILED: Expected BadRequestException but booking succeeded');
  } catch (err: any) {
    if (err instanceof BadRequestException) {
      console.log('✅ TC-INV-02 PASSED: Double booking was rejected with BadRequestException:', err.message);
    } else {
      throw err;
    }
  }

  // Test 3 (TC-INV-02 with SOLD status):
  console.log('3. Running TC-INV-02 on SOLD vehicle...');
  vehicleState.status = VehicleStatus.SOLD;
  bookingsCreated.length = 0; // Clear bookings to test status check directly
  try {
    await salesService.createBooking(
      {
        vehicleId: 101,
        bookingFee: 5000000,
        customerName: 'Third Customer',
        phone: '0812345679',
      },
      { id: 2, role: UserRole.SALES },
    );
    throw new Error('TC-INV-02 FAILED: Expected BadRequestException on SOLD vehicle');
  } catch (err: any) {
    if (err instanceof BadRequestException) {
      console.log('✅ TC-INV-02 PASSED: Booking on SOLD vehicle was rejected:', err.message);
    } else {
      throw err;
    }
  }

  console.log('🎉 ALL INVARIANT TESTS PASSED SUCCESSFULLY!');
}

testInvariants().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
