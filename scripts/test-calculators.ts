import assert from 'node:assert/strict';
import {
  DEFAULT_CALCULATOR_CONFIG,
  calculateHealthCoverageNeed,
  calculateLifeClaimIllustration,
  calculateLifeNeeds,
  calculateMediclaimEstimate,
  formatINR,
  formatINRShort,
  toGapBand,
} from '../src/shared/calculators';

let passed = 0;

function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

function assertMediclaimInvariant(res: ReturnType<typeof calculateMediclaimEstimate>) {
  assert.equal(
    res.estimatedInsurerPayable + res.estimatedUncoveredExpenses,
    res.totalBill,
    `Invariant violated: payable(${res.estimatedInsurerPayable}) + uncovered(${res.estimatedUncoveredExpenses}) !== total(${res.totalBill})`,
  );
  assert.ok(res.estimatedInsurerPayable >= 0);
  assert.ok(res.estimatedUncoveredExpenses >= 0);
  assert.ok(res.remainingCoverageAfterClaim >= 0);
  assert.ok(res.coveredSharePct >= 0 && res.coveredSharePct <= 100);
}

// ---------- Mediclaim Estimator ----------

test('Mediclaim: zero hospital bill yields zero payout and preserves remaining cover', () => {
  const res = calculateMediclaimEstimate({
    totalBill: 0,
    sumInsured: 500000,
    remainingCover: 400000,
    deductible: 25000,
    coPayPercent: 10,
    roomRentLimitPerDay: 5000,
    actualRoomRentPerDay: 8000,
    roomCategoryUsed: 'Single Private AC Room',
    nonPayableExpenses: 10000,
    subLimitCap: 0,
    hasWaitingPeriodOrExclusion: false,
  });
  assert.equal(res.estimatedInsurerPayable, 0);
  assert.equal(res.estimatedUncoveredExpenses, 0);
  assert.equal(res.remainingCoverageAfterClaim, 400000);
  assert.equal(res.roomRentProportionPct, 100);
  assertMediclaimInvariant(res);
});

test('Mediclaim: normal clean claim pays admissible balance minus non-payables', () => {
  const res = calculateMediclaimEstimate({
    totalBill: 200000,
    sumInsured: 500000,
    remainingCover: null,
    deductible: 0,
    coPayPercent: 0,
    roomRentLimitPerDay: 0,
    actualRoomRentPerDay: 0,
    roomCategoryUsed: 'Single Private AC Room',
    nonPayableExpenses: 20000,
    subLimitCap: 0,
    hasWaitingPeriodOrExclusion: false,
  });
  assert.equal(res.estimatedEligibleExpenses, 180000);
  assert.equal(res.estimatedInsurerPayable, 180000);
  assert.equal(res.estimatedUncoveredExpenses, 20000);
  assert.equal(res.remainingCoverageAfterClaim, 320000);
  assert.equal(res.coveredSharePct, 90);
  assertMediclaimInvariant(res);
});

test('Mediclaim: room-rent cap triggers proportionate deduction', () => {
  const res = calculateMediclaimEstimate({
    totalBill: 300000,
    sumInsured: 1000000,
    remainingCover: 1000000,
    deductible: 0,
    coPayPercent: 0,
    roomRentLimitPerDay: 5000,
    actualRoomRentPerDay: 10000,
    roomCategoryUsed: 'Deluxe / Suite Room',
    nonPayableExpenses: 0,
    subLimitCap: 0,
    hasWaitingPeriodOrExclusion: false,
  });
  assert.equal(res.roomRentProportionPct, 50);
  assert.equal(res.estimatedEligibleExpenses, 150000);
  assert.equal(res.roomRentDeduction, 150000);
  assert.equal(res.estimatedInsurerPayable, 150000);
  assertMediclaimInvariant(res);
});

test('Mediclaim: sub-limit, deductible, and co-pay apply in strict sequence', () => {
  const res = calculateMediclaimEstimate({
    totalBill: 400000,
    sumInsured: 1000000,
    remainingCover: 1000000,
    deductible: 20000,
    coPayPercent: 20,
    roomRentLimitPerDay: 0,
    actualRoomRentPerDay: 0,
    roomCategoryUsed: 'Single Private AC Room',
    nonPayableExpenses: 50000,
    subLimitCap: 220000,
    hasWaitingPeriodOrExclusion: false,
  });
  // 400k - 50k = 350k; capped at sub-limit 220k (subLimitDeduction=130k)
  // 220k - 20k deductible = 200k
  // 20% co-pay of 200k = 40k -> payable 160k
  assert.equal(res.estimatedEligibleExpenses, 350000);
  assert.equal(res.subLimitDeduction, 130000);
  assert.equal(res.estimatedDeductible, 20000);
  assert.equal(res.estimatedCoPayment, 40000);
  assert.equal(res.estimatedInsurerPayable, 160000);
  assert.equal(res.estimatedUncoveredExpenses, 240000);
  assertMediclaimInvariant(res);
});

test('Mediclaim: sum-insured excess caps payout at remaining cover', () => {
  const res = calculateMediclaimEstimate({
    totalBill: 800000,
    sumInsured: 500000,
    remainingCover: 300000,
    deductible: 0,
    coPayPercent: 0,
    roomRentLimitPerDay: 0,
    actualRoomRentPerDay: 0,
    roomCategoryUsed: 'ICU',
    nonPayableExpenses: 50000,
    subLimitCap: 0,
    hasWaitingPeriodOrExclusion: false,
  });
  assert.equal(res.estimatedInsurerPayable, 300000);
  assert.equal(res.sumInsuredExcess, 450000);
  assert.equal(res.remainingCoverageAfterClaim, 0);
  assertMediclaimInvariant(res);
});

test('Mediclaim: active waiting period or exclusion yields zero payable', () => {
  const res = calculateMediclaimEstimate({
    totalBill: 250000,
    sumInsured: 1000000,
    remainingCover: 1000000,
    deductible: 0,
    coPayPercent: 0,
    roomRentLimitPerDay: 0,
    actualRoomRentPerDay: 0,
    roomCategoryUsed: 'Semi-Private Room',
    nonPayableExpenses: 10000,
    subLimitCap: 0,
    hasWaitingPeriodOrExclusion: true,
  });
  assert.equal(res.estimatedInsurerPayable, 0);
  assert.equal(res.waitingPeriodExclusionAmount, 250000);
  assert.equal(res.remainingCoverageAfterClaim, 1000000);
  assertMediclaimInvariant(res);
});

test('Mediclaim: negative and NaN inputs clamp safely without breaking invariant', () => {
  const res = calculateMediclaimEstimate({
    totalBill: 100000,
    sumInsured: -50000,
    remainingCover: Number.NaN,
    deductible: -100,
    coPayPercent: 180,
    roomRentLimitPerDay: -200,
    actualRoomRentPerDay: Number.NaN,
    roomCategoryUsed: 'General Ward',
    nonPayableExpenses: 999999,
    subLimitCap: -1,
    hasWaitingPeriodOrExclusion: false,
  });
  assert.equal(res.nonPayableExpenses, 100000);
  assert.equal(res.estimatedInsurerPayable, 0);
  assert.equal(res.availableCoverBeforeClaim, 0);
  assertMediclaimInvariant(res);
});

// ---------- Health Coverage Calculator ----------

test('Health Coverage: Metro recommendation exceeds Tier 2 & 3 for identical household', () => {
  const base = {
    age: 35,
    familyMembers: 3,
    childrenCount: 1,
    adultsCount: 2,
    seniorsCount: 0,
    cityName: 'Test',
    existingCoverage: 500000,
    protectionLevel: 'Balanced' as const,
    coverType: 'Family Floater' as const,
  };
  const metro = calculateHealthCoverageNeed({ ...base, cityTier: 'Metro' }, DEFAULT_CALCULATOR_CONFIG);
  const tier2 = calculateHealthCoverageNeed({ ...base, cityTier: 'Tier 2 & 3' }, DEFAULT_CALCULATOR_CONFIG);
  assert.ok(metro.suggestedMin > tier2.suggestedMin);
  assert.ok(metro.suggestedMax > tier2.suggestedMax);
  assert.ok(metro.gapMin >= 0 && metro.gapMax >= metro.gapMin);
  assert.ok(metro.coveragePctOfRecommended >= 0 && metro.coveragePctOfRecommended <= 100);
});

test('Health Coverage: senior add-on increases suggested range and adds senior guidance', () => {
  const withoutSeniors = calculateHealthCoverageNeed({
    age: 38,
    familyMembers: 2,
    childrenCount: 0,
    adultsCount: 2,
    seniorsCount: 0,
    cityTier: 'Tier 1',
    cityName: 'Pune',
    existingCoverage: 1000000,
    protectionLevel: 'Essential',
    coverType: 'Family Floater',
  });
  const withSeniors = calculateHealthCoverageNeed({
    age: 38,
    familyMembers: 4,
    childrenCount: 0,
    adultsCount: 2,
    seniorsCount: 2,
    cityTier: 'Tier 1',
    cityName: 'Pune',
    existingCoverage: 1000000,
    protectionLevel: 'Essential',
    coverType: 'Family Floater',
  });
  assert.ok(withSeniors.suggestedMin > withoutSeniors.suggestedMin);
  assert.ok(withSeniors.explanation.some((e) => e.toLowerCase().includes('senior')));
});

test('Health Coverage: existing cover above range yields zero gap and Within Illustrative Range', () => {
  const res = calculateHealthCoverageNeed({
    age: 29,
    familyMembers: 1,
    childrenCount: 0,
    adultsCount: 1,
    seniorsCount: 0,
    cityTier: 'Tier 2 & 3',
    cityName: 'Jaipur',
    existingCoverage: 5000000,
    protectionLevel: 'Essential',
    coverType: 'Individual',
  });
  assert.equal(res.gapMin, 0);
  assert.equal(res.gapMax, 0);
  assert.equal(res.assessmentLabel, 'Within Illustrative Range');
  assert.equal(res.coveragePctOfRecommended, 100);
});

// ---------- Life Insurance Needs Calculator ----------

test('Life Needs: chooses Income Replacement when higher than projected expenses', () => {
  const res = calculateLifeNeeds({
    annualIncome: 2000000,
    monthlyExpenses: 60000,
    outstandingLoans: 3000000,
    dependants: 2,
    childrenEducationCost: 2000000,
    existingLifeCover: 5000000,
    existingLiquidAssets: 1000000,
  });
  // Income: 20L * 12 = 2.4Cr; Expense: 60k*12*15 = 1.08Cr
  assert.equal(res.baselineMethod, 'Income Replacement');
  assert.equal(res.baselineNeed, 24000000);
  assert.equal(res.totalObligations, 29000000);
  assert.equal(res.totalExistingResources, 6000000);
  assert.equal(res.protectionGap, 23000000);
});

test('Life Needs: chooses Household Expenses when higher than income replacement', () => {
  const res = calculateLifeNeeds({
    annualIncome: 500000,
    monthlyExpenses: 80000,
    outstandingLoans: 1000000,
    dependants: 3,
    childrenEducationCost: 500000,
    existingLifeCover: 20000000,
    existingLiquidAssets: 5000000,
  });
  // Income: 5L * 12 = 60L; Expense: 80k*12*15 = 1.44Cr
  assert.equal(res.baselineMethod, 'Household Expenses');
  assert.equal(res.baselineNeed, 14400000);
  assert.equal(res.protectionGap, 0);
  assert.equal(res.coveragePct, 100);
});

// ---------- Life Claim Estimator ----------

test('Life Claim: calculates net payout minus loans and unpaid premiums', () => {
  const res = calculateLifeClaimIllustration({
    policySumAssured: 1000000,
    declaredBonus: 250000,
    riderBenefit: 100000,
    policyLoanDue: 150000,
    unpaidPremiums: 25000,
    hasPolicyExclusionOrLapse: false,
  });
  assert.equal(res.grossBenefit, 1350000);
  assert.equal(res.totalDeductions, 175000);
  assert.equal(res.estimatedIllustrativePayout, 1175000);
});

test('Life Claim: lapse or exclusion returns zero payout', () => {
  const res = calculateLifeClaimIllustration({
    policySumAssured: 1000000,
    declaredBonus: 200000,
    riderBenefit: 0,
    policyLoanDue: 0,
    unpaidPremiums: 0,
    hasPolicyExclusionOrLapse: true,
  });
  assert.equal(res.estimatedIllustrativePayout, 0);
});

test('Life Claim: deductions exceeding gross clamp payout to zero', () => {
  const res = calculateLifeClaimIllustration({
    policySumAssured: 100000,
    declaredBonus: 0,
    riderBenefit: 0,
    policyLoanDue: 150000,
    unpaidPremiums: 50000,
    hasPolicyExclusionOrLapse: false,
  });
  assert.equal(res.estimatedIllustrativePayout, 0);
});

// ---------- Formatting & Gap Bands ----------

test('Formatting helpers render INR amounts and gap bands accurately', () => {
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(formatINRShort(15000000), '₹1.5 Cr');
  assert.equal(formatINRShort(750000), '₹7.5 L');
  assert.equal(formatINRShort(45000), '₹45,000');
  assert.equal(toGapBand(0), 'No Gap');
  assert.equal(toGapBand(300000), 'Under ₹5L');
  assert.equal(toGapBand(1200000), '₹5L – ₹15L');
  assert.equal(toGapBand(3500000), '₹15L – ₹50L');
  assert.equal(toGapBand(8000000), 'Above ₹50L');
});

console.log(`\nAll ${passed} calculator tests passed.`);
