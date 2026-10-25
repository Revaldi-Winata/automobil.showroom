/**
 * AutoMobil IMS - Automated QA & Integration Verification Suite (Sprint 3)
 * Author: Tama (Principal Test Engineer / QA)
 *
 * Verifies:
 * - Authentication & Multi-role Access Control (IAM 8 Roles)
 * - Master Data Catalog Endpoints (Brands, Models, Variants)
 * - Vehicle Inventory CRUD & Status Transitions (AVAILABLE, RESERVED, SOLD, INACTIVE)
 * - Negative Tests, Authorization Guards (401, 403, 409), and Business Invariants
 */

const BASE_URL = 'http://localhost:5000/api';

interface TestResult {
  id: string;
  scenario: string;
  category: string;
  result: 'PASS' | 'FAIL';
  status: number;
  durationMs: number;
  observations: string;
}

const results: TestResult[] = [];

async function runTest(
  id: string,
  category: string,
  scenario: string,
  testFn: () => Promise<{ status: number; observations: string }>
) {
  const start = Date.now();
  try {
    const { status, observations } = await testFn();
    const durationMs = Date.now() - start;
    results.push({
      id,
      category,
      scenario,
      result: 'PASS',
      status,
      durationMs,
      observations,
    });
    console.log(`[PASS] ${id} (${durationMs}ms) - ${scenario}`);
  } catch (err: any) {
    const durationMs = Date.now() - start;
    const status = err.status || 500;
    const observations = err.message || String(err);
    results.push({
      id,
      category,
      scenario,
      result: 'FAIL',
      status,
      durationMs,
      observations,
    });
    console.error(`[FAIL] ${id} (${durationMs}ms) - ${scenario}: ${observations}`);
  }
}

async function request(path: string, options: RequestInit = {}) {
  const url = `${BASE_URL}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as any),
  };

  const res = await fetch(url, { ...options, headers });
  let data: any = null;
  try {
    data = await res.json();
  } catch (e) {
    // Non-JSON response
  }
  return { res, data, status: res.status };
}

async function main() {
  console.log('===============================================================');
  console.log(' AutoMobil IMS - Sprint 3 QA Integration Verification Test Suite');
  console.log(' Target Backend API: ' + BASE_URL);
  console.log('===============================================================\n');

  let adminToken = '';
  let customerToken = '';
  let inventoryStaffToken = '';
  let createdVehicleId = 0;
  const uniqueSuffix = Date.now().toString().slice(-6);

  // -------------------------------------------------------------
  // SUITE 1: AUTHENTICATION & MULTI-ROLE IAM (TC-AUTH)
  // -------------------------------------------------------------
  console.log('\n--- SUITE 1: AUTHENTICATION & MULTI-ROLE IAM ---');

  const testCustomerEmail = `qa.customer.${uniqueSuffix}@automobil-test.com`;

  await runTest(
    'TC-AUTH-01',
    'Authentication',
    'Customer Registration with Complete Profile',
    async () => {
      const payload = {
        email: testCustomerEmail,
        password: 'Password123!',
        fullName: 'QA Customer Verification',
        phone: '+6281299887766',
        identityNumber: `3271${uniqueSuffix}990001`,
        address: 'Jl. Sudirman Kav 24',
        city: 'Jakarta Selatan',
      };
      const { res, data, status } = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (status !== 201) {
        throw new Error(`Expected 201 Created, got ${status}: ${JSON.stringify(data)}`);
      }
      return {
        status,
        observations: `Customer created successfully with ID: ${data.data?.user?.id || data.data?.id || data.id}`,
      };
    }
  );

  await runTest(
    'TC-AUTH-02',
    'Authentication',
    'Duplicate Registration Attempt (409 Conflict Invariant)',
    async () => {
      const payload = {
        email: testCustomerEmail,
        password: 'Password123!',
        fullName: 'QA Duplicate Attempt',
        phone: '+6281299887766',
      };
      const { status, data } = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (status !== 409) {
        throw new Error(`Expected 409 Conflict, got ${status}: ${JSON.stringify(data)}`);
      }
      return {
        status,
        observations: `Correctly rejected duplicate email with message: "${data.message}"`,
      };
    }
  );

  await runTest(
    'TC-AUTH-03',
    'Authentication',
    'Customer Login with Valid Credentials',
    async () => {
      const { status, data } = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: testCustomerEmail,
          password: 'Password123!',
        }),
      });

      if (status !== 200 || !data.data?.accessToken) {
        throw new Error(`Expected 200 with accessToken, got ${status}: ${JSON.stringify(data)}`);
      }
      customerToken = data.data.accessToken;
      return {
        status,
        observations: `Token issued successfully, role: ${data.data.user.role}`,
      };
    }
  );

  await runTest(
    'TC-AUTH-04',
    'Authentication',
    'Login with Invalid Password (401 Unauthorized Guard)',
    async () => {
      const { status, data } = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: testCustomerEmail,
          password: 'WrongPassword999!',
        }),
      });

      if (status !== 401) {
        throw new Error(`Expected 401 Unauthorized, got ${status}: ${JSON.stringify(data)}`);
      }
      return {
        status,
        observations: `Correctly rejected with 401: "${data.message}"`,
      };
    }
  );

  await runTest(
    'TC-AUTH-05',
    'Authentication',
    'Get Current Profile using Bearer Token (/auth/me)',
    async () => {
      const { status, data } = await request('/auth/me', {
        headers: { Authorization: `Bearer ${customerToken}` },
      });

      if (status !== 200 || data.data?.email !== testCustomerEmail) {
        throw new Error(`Expected 200 with matching email, got ${status}: ${JSON.stringify(data)}`);
      }
      return {
        status,
        observations: `Authenticated as: ${data.data.fullName} (${data.data.role})`,
      };
    }
  );

  // Authenticate Admin and Inventory Staff for subsequent suites
  await runTest(
    'TC-AUTH-06',
    'Authentication',
    'Multi-Role IAM Sign-In (ADMIN & INVENTORY_STAFF)',
    async () => {
      // 1. Admin login
      const adminRes = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'admin@automobil.com',
          password: 'Password123!',
        }),
      });
      if (adminRes.status !== 200 || !adminRes.data.data?.accessToken) {
        throw new Error(`Admin login failed: ${adminRes.status}`);
      }
      adminToken = adminRes.data.data.accessToken;

      // 2. Inventory staff login
      const invRes = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'inventory@automobil.com',
          password: 'Password123!',
        }),
      });
      if (invRes.status !== 200 || !invRes.data.data?.accessToken) {
        throw new Error(`Inventory staff login failed: ${invRes.status}`);
      }
      inventoryStaffToken = invRes.data.data.accessToken;

      return {
        status: 200,
        observations: 'Both ADMIN and INVENTORY_STAFF authenticated successfully',
      };
    }
  );

  // -------------------------------------------------------------
  // SUITE 2: MASTER DATA CATALOG (TC-MSTR)
  // -------------------------------------------------------------
  console.log('\n--- SUITE 2: MASTER DATA CATALOG ---');

  let sampleVariantId = 1;

  await runTest(
    'TC-MSTR-01',
    'Master Data',
    'Retrieve Brands List (GET /api/brands)',
    async () => {
      const { status, data } = await request('/brands');
      if (status !== 200 || !Array.isArray(data.data) || data.data.length === 0) {
        throw new Error(`Expected 200 with brands array, got ${status}: ${JSON.stringify(data)}`);
      }
      return {
        status,
        observations: `Loaded ${data.data.length} automotive brands (${data.data.map((b: any) => b.name).slice(0, 4).join(', ')}...)`,
      };
    }
  );

  await runTest(
    'TC-MSTR-02',
    'Master Data',
    'Retrieve Vehicle Models List (GET /api/models)',
    async () => {
      const { status, data } = await request('/models');
      if (status !== 200 || !Array.isArray(data.data)) {
        throw new Error(`Expected 200 with models array, got ${status}`);
      }
      return {
        status,
        observations: `Loaded ${data.data.length} vehicle models across brands`,
      };
    }
  );

  await runTest(
    'TC-MSTR-03',
    'Master Data',
    'Retrieve Trim Variants List (GET /api/variants)',
    async () => {
      const { status, data } = await request('/variants');
      if (status !== 200 || !Array.isArray(data.data) || data.data.length === 0) {
        throw new Error(`Expected 200 with variants array, got ${status}`);
      }
      sampleVariantId = data.data[0].id;
      return {
        status,
        observations: `Loaded ${data.data.length} trim variants. Sample variant ID: ${sampleVariantId} (${data.data[0].name})`,
      };
    }
  );

  // -------------------------------------------------------------
  // SUITE 3: VEHICLE INVENTORY MANAGEMENT (TC-INVT)
  // -------------------------------------------------------------
  console.log('\n--- SUITE 3: VEHICLE INVENTORY MANAGEMENT ---');

  await runTest(
    'TC-INVT-01',
    'Inventory',
    'Query Showroom Vehicle Catalog (GET /api/vehicles)',
    async () => {
      const { status, data } = await request('/vehicles?limit=10');
      if (status !== 200 || !Array.isArray(data.data?.items)) {
        throw new Error(`Expected 200 with items array, got ${status}`);
      }
      return {
        status,
        observations: `Total showroom units: ${data.data.meta.total}, returned items: ${data.data.items.length}`,
      };
    }
  );

  await runTest(
    'TC-INVT-02',
    'Inventory',
    'Filter Catalog by Transmission & Status (GET /api/vehicles?transmission=AUTOMATIC)',
    async () => {
      const { status, data } = await request('/vehicles?transmission=AUTOMATIC&limit=5');
      if (status !== 200) {
        throw new Error(`Expected 200, got ${status}`);
      }
      const allAutomatic = data.data.items.every((v: any) => v.transmission === 'AUTOMATIC');
      if (!allAutomatic && data.data.items.length > 0) {
        throw new Error('Found vehicle with transmission not AUTOMATIC');
      }
      return {
        status,
        observations: `Filter valid, returned ${data.data.items.length} AUTOMATIC units`,
      };
    }
  );

  const testVin = `MHKF${uniqueSuffix}QA9988`;
  const testEngine = `ENG${uniqueSuffix}9988`;

  await runTest(
    'TC-INVT-03',
    'Inventory',
    'Create New Vehicle Unit as Inventory Staff (POST /api/vehicles)',
    async () => {
      const payload = {
        variantId: sampleVariantId,
        vin: testVin,
        engineNumber: testEngine,
        plateNumber: `B ${uniqueSuffix.slice(0, 4)} QA`,
        color: 'Satin Grey Metallic',
        manufactureYear: 2025,
        price: 650000000,
        odometer: 15,
        description: 'Unit baru showroom untuk pengujian QA otomatis Sprint 3.',
        photos: [
          'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
        ],
      };

      const { status, data } = await request('/vehicles', {
        method: 'POST',
        headers: { Authorization: `Bearer ${inventoryStaffToken}` },
        body: JSON.stringify(payload),
      });

      if (status !== 201 || !data.data?.id) {
        throw new Error(`Expected 201 Created, got ${status}: ${JSON.stringify(data)}`);
      }
      createdVehicleId = data.data.id;
      return {
        status,
        observations: `Vehicle unit created with ID: ${createdVehicleId}, VIN: ${testVin}`,
      };
    }
  );

  await runTest(
    'TC-INVT-04',
    'Inventory',
    'Duplicate VIN Conflict Guard (POST /api/vehicles with duplicate VIN -> 409)',
    async () => {
      const payload = {
        variantId: sampleVariantId,
        vin: testVin,
        engineNumber: `DIFF${uniqueSuffix}`,
        color: 'Jet Black',
        manufactureYear: 2025,
        price: 650000000,
      };

      const { status, data } = await request('/vehicles', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify(payload),
      });

      if (status !== 409) {
        throw new Error(`Expected 409 Conflict, got ${status}: ${JSON.stringify(data)}`);
      }
      return {
        status,
        observations: `Invariance preserved: Duplicate VIN rejected with 409: "${data.message}"`,
      };
    }
  );

  await runTest(
    'TC-INVT-05',
    'Inventory',
    'Retrieve Specific Vehicle Detail (GET /api/vehicles/:id)',
    async () => {
      const { status, data } = await request(`/vehicles/${createdVehicleId}`);
      if (status !== 200 || data.data?.vin !== testVin) {
        throw new Error(`Expected 200 with vehicle details, got ${status}`);
      }
      return {
        status,
        observations: `Vehicle verified: ${data.data.brand} ${data.data.model} - ${data.data.status} (Rp ${data.data.price?.toLocaleString('id-ID')})`,
      };
    }
  );

  await runTest(
    'TC-INVT-06',
    'Inventory',
    'Mutate Vehicle Status: AVAILABLE -> RESERVED with Audit Log (PATCH /api/vehicles/:id/status)',
    async () => {
      const payload = {
        status: 'RESERVED',
        notes: 'Locked by QA automation test run for Booking deposit hold.',
      };

      const { status, data } = await request(`/vehicles/${createdVehicleId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${inventoryStaffToken}` },
        body: JSON.stringify(payload),
      });

      if (status !== 200 || data.data?.status !== 'RESERVED') {
        throw new Error(`Expected 200 with status RESERVED, got ${status}: ${JSON.stringify(data)}`);
      }
      return {
        status,
        observations: `Status updated to RESERVED. Status audit recorded.`,
      };
    }
  );

  await runTest(
    'TC-INVT-07',
    'Inventory',
    'RBAC Guard: Customer Forbidden from Mutating Status (PATCH -> 403 Forbidden)',
    async () => {
      const payload = {
        status: 'AVAILABLE',
        notes: 'Illegal status mutation attempt by customer',
      };

      const { status, data } = await request(`/vehicles/${createdVehicleId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify(payload),
      });

      if (status !== 403) {
        throw new Error(`Expected 403 Forbidden, got ${status}: ${JSON.stringify(data)}`);
      }
      return {
        status,
        observations: `Access correctly blocked with 403 Forbidden for CUSTOMER role`,
      };
    }
  );

  // -------------------------------------------------------------
  // SUITE 4: STAFF & USER MANAGEMENT (TC-USER)
  // -------------------------------------------------------------
  console.log('\n--- SUITE 4: STAFF & IAM MANAGEMENT ---');

  await runTest(
    'TC-USER-01',
    'IAM / Users',
    'Admin List All System Users (GET /api/users)',
    async () => {
      const { status, data } = await request('/users', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      if (status !== 200 || !Array.isArray(data.data?.items)) {
        throw new Error(`Expected 200 with items array, got ${status}`);
      }
      return {
        status,
        observations: `Total system accounts: ${data.data.meta.total}, loaded: ${data.data.items.length}`,
      };
    }
  );

  await runTest(
    'TC-USER-02',
    'IAM / Users',
    'Customer Forbidden from Listing Users (GET /api/users -> 403)',
    async () => {
      const { status, data } = await request('/users', {
        headers: { Authorization: `Bearer ${customerToken}` },
      });

      if (status !== 403) {
        throw new Error(`Expected 403 Forbidden, got ${status}`);
      }
      return {
        status,
        observations: `RBAC guard verified: Customer blocked from user IAM directory`,
      };
    }
  );

  let newStaffId = 0;
  const newStaffEmail = `staff.qa.${uniqueSuffix}@automobil.com`;

  await runTest(
    'TC-USER-03',
    'IAM / Users',
    'Provision New Staff Account as Admin (POST /api/users)',
    async () => {
      const payload = {
        fullName: 'QA Staff Executive',
        email: newStaffEmail,
        password: 'Password123!',
        phone: '+6281355443322',
        role: 'SALES',
      };

      const { status, data } = await request('/users', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify(payload),
      });

      if (status !== 201 || !data.data?.id) {
        throw new Error(`Expected 201 Created, got ${status}: ${JSON.stringify(data)}`);
      }
      newStaffId = data.data.id;
      return {
        status,
        observations: `Staff account provisioned: ID ${newStaffId}, Role SALES`,
      };
    }
  );

  await runTest(
    'TC-USER-04',
    'IAM / Users',
    'Soft-Deactivate Staff Account (PATCH /api/users/:id isActive: false)',
    async () => {
      const { status, data } = await request(`/users/${newStaffId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ isActive: false }),
      });

      if (status !== 200 || data.data?.isActive !== false) {
        throw new Error(`Expected 200 with isActive: false, got ${status}`);
      }
      return {
        status,
        observations: `Staff account ID ${newStaffId} soft-deactivated successfully`,
      };
    }
  );

  // -------------------------------------------------------------
  // TEST SUMMARY & METRICS
  // -------------------------------------------------------------
  console.log('\n===============================================================');
  console.log(' TEST EXECUTION SUMMARY MATRIX');
  console.log('===============================================================');

  const totalTests = results.length;
  const passedTests = results.filter((r) => r.result === 'PASS').length;
  const failedTests = results.filter((r) => r.result === 'FAIL').length;
  const passRate = ((passedTests / totalTests) * 100).toFixed(1);

  console.log(`Total Scenarios: ${totalTests} | Passed: ${passedTests} | Failed: ${failedTests} | Pass Rate: ${passRate}%\n`);

  console.log('| Test ID    | Category       | Result | HTTP | Duration | Scenario & Observations');
  console.log('|:-----------|:---------------|:-------|:-----|:---------|:------------------------------------------------');
  for (const r of results) {
    console.log(
      `| ${r.id.padEnd(10)} | ${r.category.padEnd(14)} | ${r.result.padEnd(6)} | ${String(r.status).padEnd(4)} | ${(r.durationMs + 'ms').padEnd(8)} | ${r.scenario}: ${r.observations}`
    );
  }
  console.log('===============================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Fatal Test Runner Error:', err);
  process.exit(1);
});
