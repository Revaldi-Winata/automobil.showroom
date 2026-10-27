/**
 * AutoMobil IMS - Master System Regression & Invariant Verification Suite (Sprint 8)
 * Author: Tama (Principal Test Engineer / QA) & Tino (Technical Lead)
 *
 * Runs full end-to-end automated verification across all 11 modules:
 * 1. Security & 8-Role RBAC Hardening (TC-SEC-01 to TC-SEC-09)
 * 2. CRM & Commercial Invariants (TC-DRV-01, TC-FIN-01, TC-INV-01, TC-INV-02)
 * 3. Financing & Payment Settlement Invariants (TC-FIN-02, TC-FIN-03, TC-FIN-04, Atomic Refund)
 * 4. After-Sales, Workshop & Spare Parts Invariants (TC-WKS-01, TC-WKS-02, BASTK 10-Point Checklist)
 * 5. Analytics, 15 Operational Reports & AI Assistant Guardrails (TC-AI-01, TC-AI-02, TC-AI-03)
 */

import { execSync } from 'child_process';

interface SuiteResult {
  suiteName: string;
  command: string;
  passed: boolean;
  output: string;
  durationMs: number;
}

const suites: SuiteResult[] = [];

function runSuite(suiteName: string, command: string) {
  console.log(`\n================================================================`);
  console.log(`▶ EXECUTING: ${suiteName}`);
  console.log(`  Command: ${command}`);
  console.log(`================================================================`);

  const startTime = Date.now();
  try {
    const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
    const durationMs = Date.now() - startTime;
    console.log(output);
    suites.push({ suiteName, command, passed: true, output, durationMs });
    console.log(`✅ [SUITE PASSED] ${suiteName} (${durationMs}ms)`);
  } catch (error: any) {
    const durationMs = Date.now() - startTime;
    const output = error.stdout ? error.stdout.toString() : error.message;
    console.error(output);
    suites.push({ suiteName, command, passed: false, output, durationMs });
    console.error(`❌ [SUITE FAILED] ${suiteName} (${durationMs}ms)`);
  }
}

async function main() {
  console.log('#################################################################');
  console.log('#                                                               #');
  console.log('#   AUTOMOBIL IMS - SPRINT 8 MASTER REGRESSION & QUALITY GATE   #');
  console.log('#                                                               #');
  console.log('#################################################################');

  const overallStart = Date.now();

  runSuite('1. Security & RBAC 8-Role Suite', 'npx ts-node test-security.ts');
  runSuite('2. CRM, Test Drive & Sales Invariants', 'npx ts-node test-crm-sales-invariants.ts');
  runSuite('3. Financing, Trade-In & Settlement Invariants', 'npx ts-node test-financing-payment-invariants.ts');
  runSuite('4. After-Sales, Workshop & Spare Parts Invariants', 'npx ts-node test-aftersales-workshop-invariants.ts');
  runSuite('5. Analytics, 15 Reports & AI Assistant Guardrails', 'npx ts-node test-analytics-ai-invariants.ts');

  const overallDuration = ((Date.now() - overallStart) / 1000).toFixed(2);
  const totalSuites = suites.length;
  const passedSuites = suites.filter((s) => s.passed).length;
  const failedSuites = totalSuites - passedSuites;

  console.log('\n=================================================================');
  console.log('🏆 MASTER REGRESSION QUALITY GATE SUMMARY');
  console.log('=================================================================');
  console.log(`Total Verification Suites : ${totalSuites}`);
  console.log(`Suites Passed             : ${passedSuites}`);
  console.log(`Suites Failed             : ${failedSuites}`);
  console.log(`Total Execution Time      : ${overallDuration}s`);
  console.log('=================================================================');

  suites.forEach((s, idx) => {
    const status = s.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`[${idx + 1}] ${status} | ${s.suiteName} (${(s.durationMs / 1000).toFixed(2)}s)`);
  });

  if (failedSuites > 0) {
    console.error('\n❌ QUALITY GATE FAILED: Some regression suites failed.');
    process.exit(1);
  } else {
    console.log('\n🎉 ALL MASTER REGRESSION SUITES PASSED! ZERO CRITICAL DEFECTS.');
    console.log('   Ready for Sprint 8 Final Release Sign-Off.');
  }
}

main().catch((err) => {
  console.error('Fatal regression runner error:', err);
  process.exit(1);
});
