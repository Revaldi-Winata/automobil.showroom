/**
 * AutoMobil Integrated Dealer Management System (IMS)
 * Automated Security Verification Test Suite
 *
 * Menguji kepatuhan terhadap kontrol keamanan RBAC, OWASP Top 10,
 * integritas otentikasi JWT, sanitasi informasi sensitif, dan skenario uji TC-SEC-01 & TC-SEC-02.
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';
import { ValidationPipe, INestApplication } from '@nestjs/common';

interface TestResult {
  id: string;
  name: string;
  expectedStatus: number;
  actualStatus: number;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function recordTest(result: TestResult) {
  results.push(result);
  const icon = result.passed ? '✅ [PASS]' : '❌ [FAIL]';
  console.log(`${icon} ${result.id}: ${result.name}`);
  console.log(`     Expected: HTTP ${result.expectedStatus} | Actual: HTTP ${result.actualStatus}`);
  console.log(`     Details: ${result.details}\n`);
}

async function runSecurityTests() {
  console.log('================================================================');
  console.log('🛡️  AUTOMOBIL IMS - SPRINT 3 AUTOMATED SECURITY TEST SUITE');
  console.log('================================================================\n');

  // 1. Inisialisasi NestJS Application pada ephemeral port
  console.log('⏳ Memulai NestJS testing instance...');
  const app: INestApplication = await NestFactory.create(AppModule, {
    logger: false, // Menekan log framework agar output pengujian bersih
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.setGlobalPrefix('api');
  await app.listen(0);

  const baseUrl = await app.getUrl();
  console.log(`🚀 Instance aktif di: ${baseUrl}/api\n`);

  try {
    // -------------------------------------------------------------
    // TEST 1: TC-SEC-01 - Unauthenticated request to /api/users returns 401
    // -------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/api/users`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json().catch(() => ({}));

      recordTest({
        id: 'TC-SEC-01',
        name: 'Public unauthenticated request to /api/users returns 401 Unauthorized',
        expectedStatus: 401,
        actualStatus: res.status,
        passed: res.status === 401,
        details: res.status === 401
          ? `Guard JwtAuthGuard menolak request tanpa token dengan pesan: "${data.message || 'Unauthorized'}"`
          : `Gagal: Endpoint mengembalikan HTTP ${res.status}`,
      });
    }

    // -------------------------------------------------------------
    // SETUP: Login sebagai CUSTOMER dan ADMIN untuk uji coba RBAC
    // -------------------------------------------------------------
    let customerToken = '';
    let adminToken = '';
    let inventoryStaffToken = '';
    let adminUserId = 1;

    // Login Customer
    {
      const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'customer@automobil.com',
          password: 'Password123!',
        }),
      });
      const loginData = await loginRes.json();
      if (loginRes.status === 200 && loginData.data?.accessToken) {
        customerToken = loginData.data.accessToken;
      }
    }

    // Login Admin
    {
      const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@automobil.com',
          password: 'Password123!',
        }),
      });
      const loginData = await loginRes.json();
      if (loginRes.status === 200 && loginData.data?.accessToken) {
        adminToken = loginData.data.accessToken;
        adminUserId = loginData.data.user.id;
      }
    }

    // Login Inventory Staff
    {
      const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'inventory@automobil.com',
          password: 'Password123!',
        }),
      });
      const loginData = await loginRes.json();
      if (loginRes.status === 200 && loginData.data?.accessToken) {
        inventoryStaffToken = loginData.data.accessToken;
      }
    }

    // -------------------------------------------------------------
    // TEST 2: TC-SEC-02 - Role CUSTOMER calling POST /api/vehicles returns 403 Forbidden
    // -------------------------------------------------------------
    {
      const vehiclePayload = {
        variantId: 1,
        vin: 'MH3SECURITYTEST001',
        engineNumber: 'ENGTESTSEC001',
        plateNumber: 'B 9999 SEC',
        color: 'Monochrome Silver',
        manufactureYear: 2024,
        price: 650000000,
        odometer: 100,
      };

      const res = await fetch(`${baseUrl}/api/vehicles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify(vehiclePayload),
      });
      const data = await res.json().catch(() => ({}));

      recordTest({
        id: 'TC-SEC-02',
        name: 'User with role CUSTOMER calling POST /api/vehicles returns 403 Forbidden',
        expectedStatus: 403,
        actualStatus: res.status,
        passed: res.status === 403,
        details: res.status === 403
          ? `Guard RolesGuard menolak role 'CUSTOMER': "${data.message || 'Forbidden'}"`
          : `Gagal: Endpoint mengembalikan HTTP ${res.status}`,
      });
    }

    // -------------------------------------------------------------
    // TEST 3: Login with invalid credentials returns 401
    // -------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@automobil.com',
          password: 'WrongPasswordSec2026!',
        }),
      });
      const data = await res.json().catch(() => ({}));

      recordTest({
        id: 'TC-SEC-03',
        name: 'Login with invalid credentials returns 401 Unauthorized',
        expectedStatus: 401,
        actualStatus: res.status,
        passed: res.status === 401,
        details: res.status === 401
          ? `Bcrypt perbandingan password ditolak dengan benar: "${data.message}"`
          : `Gagal: Endpoint mengembalikan HTTP ${res.status}`,
      });
    }

    // -------------------------------------------------------------
    // TEST 4: User registration with invalid payload fails with 400 Bad Request
    // -------------------------------------------------------------
    {
      const invalidPayload = {
        fullName: 'Test Short Password',
        email: 'not-a-valid-email-format',
        password: '123', // Kurang dari 8 karakter
        phone: '08123456789',
        unauthorizedField: 'malicious_injection', // Non-whitelisted field
      };

      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });
      const data = await res.json().catch(() => ({}));

      recordTest({
        id: 'TC-SEC-04',
        name: 'User registration with invalid payload fails with 400 Bad Request',
        expectedStatus: 400,
        actualStatus: res.status,
        passed: res.status === 400,
        details: res.status === 400
          ? `ValidationPipe menolak payload tidak valid: ${JSON.stringify(data.message)}`
          : `Gagal: Endpoint mengembalikan HTTP ${res.status}`,
      });
    }

    // -------------------------------------------------------------
    // TEST 5: User password hashes are excluded from responses
    // -------------------------------------------------------------
    {
      let passwordLeakFound = false;
      const leakLocations: string[] = [];

      // 5a. Cek respons login
      const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@automobil.com', password: 'Password123!' }),
      });
      const loginBody = await loginRes.text();
      if (loginBody.includes('passwordHash') || loginBody.includes('$2a$') || loginBody.includes('$2b$')) {
        passwordLeakFound = true;
        leakLocations.push('POST /api/auth/login');
      }

      // 5b. Cek respons /api/auth/me
      const meRes = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const meBody = await meRes.text();
      if (meBody.includes('passwordHash') || meBody.includes('$2a$') || meBody.includes('$2b$')) {
        passwordLeakFound = true;
        leakLocations.push('GET /api/auth/me');
      }

      // 5c. Cek respons /api/users
      const usersRes = await fetch(`${baseUrl}/api/users`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const usersBody = await usersRes.text();
      if (usersBody.includes('passwordHash') || usersBody.includes('$2a$') || usersBody.includes('$2b$')) {
        passwordLeakFound = true;
        leakLocations.push('GET /api/users');
      }

      recordTest({
        id: 'TC-SEC-05',
        name: 'Sensitive data exposure check: password hashes are excluded from all responses',
        expectedStatus: 200,
        actualStatus: 200,
        passed: !passwordLeakFound,
        details: !passwordLeakFound
          ? 'Verifikasi berhasil: Tidak ada passwordHash maupun pola bcrypt hash yang bocor di respons HTTP.'
          : `VULNERABILITY: Password hash ditemukan di endpoint: ${leakLocations.join(', ')}`,
      });
    }

    // -------------------------------------------------------------
    // TEST 6: Public read endpoints do NOT expose internal base pricing or statusHistories
    // -------------------------------------------------------------
    let validVehicleId = 1;
    {
      // Ambil ID kendaraan valid dari katalog
      const catalogRes = await fetch(`${baseUrl}/api/vehicles`);
      const catalogData = await catalogRes.json();
      if (catalogData.data?.items?.length > 0) {
        validVehicleId = catalogData.data.items[0].id;
      }

      const publicVehicleRes = await fetch(`${baseUrl}/api/vehicles/${validVehicleId}`);
      const publicData = await publicVehicleRes.json();
      const vehicle = publicData.data || {};

      const hasBasePrice = vehicle.variant && 'basePrice' in vehicle.variant;
      const hasStatusHistories = 'statusHistories' in vehicle && vehicle.statusHistories !== undefined;

      // Cek varian publik
      const publicVariantsRes = await fetch(`${baseUrl}/api/variants`);
      const variantsData = await publicVariantsRes.json();
      const sampleVariant = variantsData.data?.[0] || {};
      const variantHasBasePrice = 'basePrice' in sampleVariant;

      const pricingSecured = publicVehicleRes.status === 200 && !hasBasePrice && !hasStatusHistories && !variantHasBasePrice;

      recordTest({
        id: 'TC-SEC-06',
        name: 'Public read endpoints strictly shield internal basePrice and statusHistories',
        expectedStatus: 200,
        actualStatus: publicVehicleRes.status,
        passed: pricingSecured,
        details: pricingSecured
          ? 'Verifikasi berhasil: variant.basePrice dan statusHistories disembunyikan dari akses publik.'
          : `Kebocoran terdeteksi atau status bukan 200: status=${publicVehicleRes.status}, hasBasePrice=${hasBasePrice}, hasStatusHistories=${hasStatusHistories}, variantHasBasePrice=${variantHasBasePrice}`,
      });
    }

    // -------------------------------------------------------------
    // TEST 7: Catalog status filter bypass protection
    // -------------------------------------------------------------
    {
      // Request publik mencoba mengakses unit dengan status non-AVAILABLE via query
      const bypassRes = await fetch(`${baseUrl}/api/vehicles?status=SOLD`);
      const bypassData = await bypassRes.json();
      const items: any[] = bypassData.data?.items || [];

      // Semua unit yang dikembalikan ke publik wajib berstatus AVAILABLE
      const nonAvailableFound = items.some((item) => item.status !== 'AVAILABLE');

      recordTest({
        id: 'TC-SEC-07',
        name: 'Public catalog status enforcement: non-staff cannot query RESERVED/SOLD/INACTIVE units',
        expectedStatus: 200,
        actualStatus: bypassRes.status,
        passed: !nonAvailableFound,
        details: !nonAvailableFound
          ? 'Enforcement berhasil: Publik hanya mendapatkan unit AVAILABLE meskipun mengirim ?status=SOLD.'
          : 'Kebocoran inventaris: Unit berstatus non-AVAILABLE dapat diakses oleh publik.',
      });
    }

    // -------------------------------------------------------------
    // TEST 8: Admin self-deactivation & demotion lockout protection
    // -------------------------------------------------------------
    {
      const deactiveRes = await fetch(`${baseUrl}/api/users/${adminUserId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ isActive: false }),
      });
      const data = await deactiveRes.json().catch(() => ({}));

      recordTest({
        id: 'TC-SEC-08',
        name: 'Self-deactivation lockout protection: Admin cannot deactivate their own active account',
        expectedStatus: 400,
        actualStatus: deactiveRes.status,
        passed: deactiveRes.status === 400,
        details: deactiveRes.status === 400
          ? `Sistem menolak self-deactivation: "${data.message}"`
          : `Gagal: Endpoint mengembalikan HTTP ${deactiveRes.status}`,
      });
    }

    // -------------------------------------------------------------
    // TEST 9: Staff access verification: Authorized staff CAN view internal basePrice
    // -------------------------------------------------------------
    {
      const staffVehicleRes = await fetch(`${baseUrl}/api/vehicles/${validVehicleId}`, {
        headers: { Authorization: `Bearer ${inventoryStaffToken}` },
      });
      const staffData = await staffVehicleRes.json();
      const staffVehicle = staffData.data || {};

      const staffHasBasePrice = staffVehicle.variant && typeof staffVehicle.variant.basePrice === 'number';
      const staffHasHistory = Array.isArray(staffVehicle.statusHistories);

      recordTest({
        id: 'TC-SEC-09',
        name: 'Authorized staff access: Inventory Staff CAN view basePrice and audit statusHistories',
        expectedStatus: 200,
        actualStatus: staffVehicleRes.status,
        passed: Boolean(staffVehicleRes.status === 200 && staffHasBasePrice && staffHasHistory),
        details: staffVehicleRes.status === 200 && staffHasBasePrice && staffHasHistory
          ? 'Akses staf valid: basePrice dan statusHistories disajikan lengkap untuk Inventory Staff.'
          : `Gagal: status=${staffVehicleRes.status}, staffHasBasePrice=${staffHasBasePrice}, staffHasHistory=${staffHasHistory}`,
      });
    }

  } finally {
    console.log('🏁 Menutup testing instance NestJS...');
    await app.close();
  }

  // -------------------------------------------------------------
  // REKAPITULASI HASIL AUDIT
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('📊 REKAPITULASI HASIL VERIFIKASI KEAMANAN (SECURITY TEST RESULTS)');
  console.log('================================================================');

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;

  console.log(`Total Pengujian : ${results.length}`);
  console.log(`Lulus (PASS)    : ${passedCount}`);
  console.log(`Gagal (FAIL)    : ${failedCount}`);
  console.log('================================================================\n');

  if (failedCount > 0) {
    console.error(`❌ TERDETEKSI ${failedCount} KEGAGALAN UJI KEAMANAN.`);
    process.exit(1);
  } else {
    console.log('🎉 SELURUH KONTROL KEAMANAN DAN TEST SCENARIO DINYATAKAN LULUS 100%!');
    process.exit(0);
  }
}

runSecurityTests().catch((err) => {
  console.error('Fatal Error running security test suite:', err);
  process.exit(1);
});
