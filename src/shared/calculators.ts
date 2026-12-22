import { z } from 'zod';

export type CalculatorTabId = 'mediclaim' | 'health' | 'life' | 'compare' | 'claim';

export const CALCULATOR_LABELS: Record<CalculatorTabId, string> = {
  mediclaim: 'Mediclaim Estimator',
  health: 'Health Coverage Calculator',
  life: 'Life Insurance Needs',
  compare: 'Policy Comparison Tool',
  claim: 'Claim Estimator',
};

export const CALCULATOR_DISCLAIMER =
  "This calculator provides illustrative estimates for educational purposes only. Actual insurance premiums, coverage, admissible expenses and claim settlements depend on the applicable insurer's underwriting, policy wording, exclusions, waiting periods, limits and claim assessment. This tool does not guarantee policy eligibility, coverage or claim approval. Please review your policy documents and consult your insurer or authorised advisor for confirmation.";

export const ROOM_CATEGORIES = [
  'General Ward',
  'Semi-Private Room',
  'Single Private AC Room',
  'Deluxe / Suite Room',
  'ICU',
] as const;

export const CITY_TIERS = ['Metro', 'Tier 1', 'Tier 2 & 3'] as const;
export type CityTier = (typeof CITY_TIERS)[number];

export const PROTECTION_LEVELS = ['Essential', 'Balanced', 'Comprehensive'] as const;
export type ProtectionLevel = (typeof PROTECTION_LEVELS)[number];

export interface CalculatorConfig {
  incomeReplacementYears: number;
  expenseProjectionYears: number;
  metroBaseHealthCover: number;
  tier1BaseHealthCover: number;
  tier2BaseHealthCover: number;
  seniorAddonPerMember: number;
  mediclaimExplanation: string;
  healthExplanation: string;
  lifeExplanation: string;
  compareExplanation: string;
  claimExplanation: string;
  updatedAt: string;
}

export const DEFAULT_CALCULATOR_CONFIG: CalculatorConfig = {
  incomeReplacementYears: 12,
  expenseProjectionYears: 15,
  metroBaseHealthCover: 1000000,
  tier1BaseHealthCover: 750000,
  tier2BaseHealthCover: 500000,
  seniorAddonPerMember: 500000,
  mediclaimExplanation:
    'Hospital bills are typically adjusted for non-payable consumables, proportionate room-rent deductions, policy sub-limits, deductibles, and co-payments before finalising insurer liability. Always verify exact clauses against your policy schedule (UIN).',
  healthExplanation:
    'Suggested coverage ranges reflect illustrative medical-inflation benchmarks by city tier, family size, and age mix. Actual healthcare expenses depend on hospital choice, treatment complexity, and future medical inflation.',
  lifeExplanation:
    'Life protection estimates consider income replacement or household living expenses, outstanding liabilities, and children’s education goals—offset by existing life cover and liquid assets intended for family security.',
  compareExplanation:
    'Side-by-side comparison highlights key structural differences from details you supply. Always cross-check official policy brochures, UIN numbers, waiting periods, and exclusions before choosing any insurer.',
  claimExplanation:
    'Health claim settlements depend on pre-authorisation (cashless) or document verification (reimbursement). Life policy illustrations show basic benefit minus disclosed loans or unpaid premiums only.',
  updatedAt: new Date().toISOString(),
};

export interface CalculatorEventRecord {
  id: number;
  calculatorType: CalculatorTabId;
  eventType: 'session' | 'completed' | 'pdf_download' | 'lead_submitted';
  gapBand: string;
  source: string;
  createdAt: string;
}

export interface CalculatorAnalyticsSummary {
  totalSessions: number;
  completedCalculations: number;
  pdfDownloads: number;
  consultationRequests: number;
  conversionRatePct: number;
  mostUsedCalculator: string;
  byCalculator: Array<{
    type: CalculatorTabId;
    label: string;
    sessions: number;
    completed: number;
    leads: number;
  }>;
  popularGapBands: Array<{ band: string; count: number }>;
  enquirySources: Array<{ source: string; count: number }>;
}

// ---------- INR Formatting ----------

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(Math.max(0, amount)) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatINRShort(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  if (safe >= 10000000) {
    const cr = safe / 10000000;
    return `₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2).replace(/\.?0+$/, '')} Cr`;
  }
  if (safe >= 100000) {
    const l = safe / 100000;
    return `₹${l % 1 === 0 ? l.toFixed(0) : l.toFixed(2).replace(/\.?0+$/, '')} L`;
  }
  return formatINR(safe);
}

export function toGapBand(gap: number): string {
  const safe = Math.max(0, Number.isFinite(gap) ? gap : 0);
  if (safe === 0) return 'No Gap';
  if (safe <= 500000) return 'Under ₹5L';
  if (safe <= 1500000) return '₹5L – ₹15L';
  if (safe <= 5000000) return '₹15L – ₹50L';
  return 'Above ₹50L';
}

function clampNonNeg(val: number, max = 1_000_000_000): number {
  if (!Number.isFinite(val)) return 0;
  return Math.min(max, Math.max(0, val));
}

function roundToLakh(val: number): number {
  if (val <= 0) return 0;
  return Math.round(val / 100000) * 100000;
}

// ---------- 1. Mediclaim Estimator ----------

export interface MediclaimInput {
  totalBill: number;
  sumInsured: number;
  remainingCover: number | null;
  deductible: number;
  coPayPercent: number;
  roomRentLimitPerDay: number;
  actualRoomRentPerDay: number;
  roomCategoryUsed: string;
  nonPayableExpenses: number;
  subLimitCap: number;
  hasWaitingPeriodOrExclusion: boolean;
}

export interface MediclaimResult {
  totalBill: number;
  estimatedEligibleExpenses: number;
  nonPayableExpenses: number;
  roomRentDeduction: number;
  roomRentProportionPct: number;
  subLimitDeduction: number;
  estimatedDeductible: number;
  estimatedCoPayment: number;
  sumInsuredExcess: number;
  waitingPeriodExclusionAmount: number;
  estimatedUncoveredExpenses: number;
  estimatedInsurerPayable: number;
  remainingCoverageAfterClaim: number;
  availableCoverBeforeClaim: number;
  coveredSharePct: number;
  notes: string[];
}

export function calculateMediclaimEstimate(raw: MediclaimInput): MediclaimResult {
  const totalBill = clampNonNeg(raw.totalBill);
  const sumInsured = clampNonNeg(raw.sumInsured);
  const availableCoverBeforeClaim =
    raw.remainingCover === null || raw.remainingCover === undefined
      ? sumInsured
      : Math.min(sumInsured, clampNonNeg(raw.remainingCover));
  const deductible = clampNonNeg(raw.deductible);
  const coPayPercent = Math.min(100, clampNonNeg(raw.coPayPercent, 100));
  const roomRentLimitPerDay = clampNonNeg(raw.roomRentLimitPerDay);
  const actualRoomRentPerDay = clampNonNeg(raw.actualRoomRentPerDay);
  const nonPayableExpenses = Math.min(totalBill, clampNonNeg(raw.nonPayableExpenses));
  const subLimitCap = clampNonNeg(raw.subLimitCap);

  const notes: string[] = [];

  if (totalBill === 0) {
    return {
      totalBill: 0,
      estimatedEligibleExpenses: 0,
      nonPayableExpenses: 0,
      roomRentDeduction: 0,
      roomRentProportionPct: 100,
      subLimitDeduction: 0,
      estimatedDeductible: 0,
      estimatedCoPayment: 0,
      sumInsuredExcess: 0,
      waitingPeriodExclusionAmount: 0,
      estimatedUncoveredExpenses: 0,
      estimatedInsurerPayable: 0,
      remainingCoverageAfterClaim: availableCoverBeforeClaim,
      availableCoverBeforeClaim,
      coveredSharePct: 0,
      notes: ['Enter an estimated hospital bill above ₹0 to inspect the claim breakdown.'],
    };
  }

  if (raw.hasWaitingPeriodOrExclusion) {
    notes.push(
      'An active waiting period or policy exclusion generally makes the related treatment non-admissible until the waiting term completes or the insurer reviews medical records.',
    );
    return {
      totalBill,
      estimatedEligibleExpenses: 0,
      nonPayableExpenses,
      roomRentDeduction: 0,
      roomRentProportionPct: 100,
      subLimitDeduction: 0,
      estimatedDeductible: 0,
      estimatedCoPayment: 0,
      sumInsuredExcess: 0,
      waitingPeriodExclusionAmount: totalBill,
      estimatedUncoveredExpenses: totalBill,
      estimatedInsurerPayable: 0,
      remainingCoverageAfterClaim: availableCoverBeforeClaim,
      availableCoverBeforeClaim,
      coveredSharePct: 0,
      notes,
    };
  }

  const afterNonPayables = Math.max(0, totalBill - nonPayableExpenses);

  let roomRentRatio = 1;
  if (roomRentLimitPerDay > 0 && actualRoomRentPerDay > roomRentLimitPerDay) {
    roomRentRatio = roomRentLimitPerDay / actualRoomRentPerDay;
    notes.push(
      `Room rent (${formatINR(actualRoomRentPerDay)}/day) exceeds policy limit (${formatINR(roomRentLimitPerDay)}/day). Proportionate deduction (~${Math.round((1 - roomRentRatio) * 100)}%) is applied illustratively across eligible hospital charges.`,
    );
  }

  const estimatedEligibleExpenses = Math.round(afterNonPayables * roomRentRatio);
  const roomRentDeduction = afterNonPayables - estimatedEligibleExpenses;

  const afterSubLimit =
    subLimitCap > 0 ? Math.min(estimatedEligibleExpenses, subLimitCap) : estimatedEligibleExpenses;
  const subLimitDeduction = estimatedEligibleExpenses - afterSubLimit;
  if (subLimitDeduction > 0) {
    notes.push(
      `Disease/procedure sub-limit of ${formatINR(subLimitCap)} caps admissible expenses before deductible and co-pay.`,
    );
  }

  const estimatedDeductible = Math.min(afterSubLimit, deductible);
  const afterDeductible = Math.max(0, afterSubLimit - estimatedDeductible);

  const estimatedCoPayment = Math.round((afterDeductible * coPayPercent) / 100);
  const admissibleAfterClauses = Math.max(0, afterDeductible - estimatedCoPayment);

  const estimatedInsurerPayable = Math.min(admissibleAfterClauses, availableCoverBeforeClaim);
  const sumInsuredExcess = Math.max(0, admissibleAfterClauses - availableCoverBeforeClaim);
  const estimatedUncoveredExpenses = Math.max(0, totalBill - estimatedInsurerPayable);
  const remainingCoverageAfterClaim = Math.max(0, availableCoverBeforeClaim - estimatedInsurerPayable);
  const coveredSharePct = Math.round((estimatedInsurerPayable / totalBill) * 100);

  if (sumInsuredExcess > 0) {
    notes.push(
      `Admissible claim exceeds your available sum insured (${formatINR(availableCoverBeforeClaim)}) by ${formatINR(sumInsuredExcess)}. Consider reviewing a base upgrade or super top-up concept.`,
    );
  }
  if (nonPayableExpenses > 0) {
    notes.push(
      'Non-payable items (consumables, administrative kits, gloves, etc.) are generally borne out-of-pocket unless specifically covered by a consumables rider.',
    );
  }
  if (estimatedCoPayment > 0) {
    notes.push(`A ${coPayPercent}% co-payment applies to the admissible balance after deductible.`);
  }
  if (notes.length === 0) {
    notes.push(
      'Based on your illustrative inputs, no room-rent cap, sub-limit, deductible, or co-pay deductions were triggered. Final admissibility still depends on policy wording and insurer review.',
    );
  }

  return {
    totalBill,
    estimatedEligibleExpenses,
    nonPayableExpenses,
    roomRentDeduction,
    roomRentProportionPct: Math.round(roomRentRatio * 100),
    subLimitDeduction,
    estimatedDeductible,
    estimatedCoPayment,
    sumInsuredExcess,
    waitingPeriodExclusionAmount: 0,
    estimatedUncoveredExpenses,
    estimatedInsurerPayable,
    remainingCoverageAfterClaim,
    availableCoverBeforeClaim,
    coveredSharePct,
    notes,
  };
}

// ---------- 2. Health Coverage Calculator ----------

export interface HealthCoverageInput {
  age: number;
  familyMembers: number;
  childrenCount: number;
  adultsCount: number;
  seniorsCount: number;
  cityTier: CityTier;
  cityName: string;
  existingCoverage: number;
  protectionLevel: ProtectionLevel;
  coverType: 'Individual' | 'Family Floater';
}

export interface HealthCoverageResult {
  suggestedMin: number;
  suggestedMax: number;
  existingCoverage: number;
  gapMin: number;
  gapMax: number;
  coveragePctOfRecommended: number;
  assessmentLabel: 'Under-Insured' | 'Partially Covered' | 'Within Illustrative Range';
  explanation: string[];
  assumptions: string[];
}

export function calculateHealthCoverageNeed(
  raw: HealthCoverageInput,
  config: CalculatorConfig = DEFAULT_CALCULATOR_CONFIG,
): HealthCoverageResult {
  const age = Math.min(99, Math.max(18, Math.round(clampNonNeg(raw.age, 99))));
  const children = Math.round(clampNonNeg(raw.childrenCount, 8));
  const adults = Math.max(1, Math.round(clampNonNeg(raw.adultsCount, 8)));
  const seniors = Math.round(clampNonNeg(raw.seniorsCount, 6));
  const existingCoverage = clampNonNeg(raw.existingCoverage);

  let cityBase = config.tier2BaseHealthCover;
  if (raw.cityTier === 'Metro') cityBase = config.metroBaseHealthCover;
  else if (raw.cityTier === 'Tier 1') cityBase = config.tier1BaseHealthCover;

  const levelMultiplier =
    raw.protectionLevel === 'Comprehensive' ? 1.5 : raw.protectionLevel === 'Balanced' ? 1.15 : 0.9;

  // Extra member scaling
  const extraAdults = Math.max(0, adults - 1);
  const memberFactor =
    raw.coverType === 'Family Floater'
      ? 1 + extraAdults * 0.28 + children * 0.16
      : 1 + extraAdults * 0.35 + children * 0.22;

  const ageFactor = age >= 50 ? 1.25 : age >= 40 ? 1.12 : 1.0;
  const seniorAddon = seniors * config.seniorAddonPerMember;

  const coreEstimate = cityBase * memberFactor * ageFactor * levelMultiplier + seniorAddon;
  const suggestedMin = Math.max(500000, roundToLakh(coreEstimate * 0.85));
  const suggestedMax = Math.max(suggestedMin + 500000, roundToLakh(coreEstimate * 1.25));

  const gapMin = Math.max(0, suggestedMin - existingCoverage);
  const gapMax = Math.max(0, suggestedMax - existingCoverage);
  const coveragePctOfRecommended =
    suggestedMax > 0 ? Math.min(100, Math.round((existingCoverage / suggestedMax) * 100)) : 0;

  let assessmentLabel: HealthCoverageResult['assessmentLabel'] = 'Within Illustrative Range';
  if (existingCoverage < suggestedMin * 0.65) {
    assessmentLabel = 'Under-Insured';
  } else if (existingCoverage < suggestedMin) {
    assessmentLabel = 'Partially Covered';
  }

  const explanation: string[] = [
    `For a ${raw.cityTier} household (${adults} adult${adults > 1 ? 's' : ''}${children > 0 ? `, ${children} child${children > 1 ? 'ren' : ''}` : ''}${seniors > 0 ? `, ${seniors} senior${seniors > 1 ? 's' : ''}` : ''}) seeking ${raw.protectionLevel.toLowerCase()} protection, an illustrative range is ${formatINRShort(suggestedMin)} – ${formatINRShort(suggestedMax)}.`,
  ];

  if (seniors > 0) {
    explanation.push(
      'Senior family members generally benefit from a separate standalone policy so higher medical utilisation does not exhaust the younger members’ floater cover.',
    );
  }
  if (existingCoverage > 0 && gapMin > 0) {
    explanation.push(
      `Your existing cover of ${formatINRShort(existingCoverage)} leaves an illustrative gap starting around ${formatINRShort(gapMin)}. Families sometimes evaluate a base policy upgrade or super top-up concept.`,
    );
  } else if (existingCoverage === 0) {
    explanation.push(
      'With no active personal health insurance entered, a single major hospitalisation could impact household savings. Employer group cover ends when changing jobs.',
    );
  } else {
    explanation.push(
      'Your entered cover sits at or above the lower illustrative range. Review room-rent limits, waiting periods, consumables, and restoration clauses to verify real-world strength.',
    );
  }

  explanation.push(
    'No suggested sum insured can be guaranteed as sufficient for every medical scenario—actual hospital bills vary widely by city, hospital grade, and treatment.',
  );

  const assumptions = [
    `Base benchmark (${raw.cityTier}): ${formatINRShort(cityBase)} before member and protection multipliers.`,
    `Senior buffer: ${formatINRShort(config.seniorAddonPerMember)} per senior member included illustratively.`,
    `This estimator does not calculate or quote insurance premiums.`,
  ];

  return {
    suggestedMin,
    suggestedMax,
    existingCoverage,
    gapMin,
    gapMax,
    coveragePctOfRecommended,
    assessmentLabel,
    explanation,
    assumptions,
  };
}

// ---------- 3. Life Insurance Needs Calculator ----------

export interface LifeNeedsInput {
  annualIncome: number;
  monthlyExpenses: number;
  outstandingLoans: number;
  dependants: number;
  childrenEducationCost: number;
  existingLifeCover: number;
  existingLiquidAssets: number;
}

export interface LifeNeedsResult {
  incomeReplacementNeed: number;
  expenseNeed: number;
  baselineMethod: 'Income Replacement' | 'Household Expenses';
  baselineNeed: number;
  outstandingLoans: number;
  childrenEducationCost: number;
  totalObligations: number;
  existingLifeCover: number;
  existingLiquidAssets: number;
  totalExistingResources: number;
  protectionGap: number;
  coveragePct: number;
  assumptions: string[];
}

export function calculateLifeNeeds(
  raw: LifeNeedsInput,
  config: CalculatorConfig = DEFAULT_CALCULATOR_CONFIG,
): LifeNeedsResult {
  const annualIncome = clampNonNeg(raw.annualIncome);
  const monthlyExpenses = clampNonNeg(raw.monthlyExpenses);
  const outstandingLoans = clampNonNeg(raw.outstandingLoans);
  const dependants = Math.round(clampNonNeg(raw.dependants, 15));
  const childrenEducationCost = clampNonNeg(raw.childrenEducationCost);
  const existingLifeCover = clampNonNeg(raw.existingLifeCover);
  const existingLiquidAssets = clampNonNeg(raw.existingLiquidAssets);

  const incomeReplacementNeed = Math.round(annualIncome * config.incomeReplacementYears);
  const expenseNeed = Math.round(monthlyExpenses * 12 * config.expenseProjectionYears);
  const baselineMethod =
    incomeReplacementNeed >= expenseNeed ? 'Income Replacement' : 'Household Expenses';
  const baselineNeed = Math.max(incomeReplacementNeed, expenseNeed);

  const totalObligations = baselineNeed + outstandingLoans + childrenEducationCost;
  const totalExistingResources = existingLifeCover + existingLiquidAssets;
  const protectionGap = Math.max(0, totalObligations - totalExistingResources);
  const coveragePct =
    totalObligations > 0 ? Math.min(100, Math.round((totalExistingResources / totalObligations) * 100)) : 100;

  const assumptions = [
    `Income replacement horizon: ${config.incomeReplacementYears} years of annual income.`,
    `Household expense horizon: ${config.expenseProjectionYears} years of current monthly expenses (${dependants} dependant${dependants === 1 ? '' : 's'} noted).`,
    `Baseline takes the higher of income replacement or projected household expenses, then adds outstanding loans and future education expenses.`,
    `Existing life cover and liquid assets designated for family security are deducted to estimate the illustrative protection gap.`,
    `Does not factor future inflation, tax impact, investment returns, or specific insurer product pricing.`,
  ];

  return {
    incomeReplacementNeed,
    expenseNeed,
    baselineMethod,
    baselineNeed,
    outstandingLoans,
    childrenEducationCost,
    totalObligations,
    existingLifeCover,
    existingLiquidAssets,
    totalExistingResources,
    protectionGap,
    coveragePct,
    assumptions,
  };
}

// ---------- 4. Claim Estimator (Health + Life) ----------

export interface LifeClaimInput {
  policySumAssured: number;
  declaredBonus: number;
  riderBenefit: number;
  policyLoanDue: number;
  unpaidPremiums: number;
  hasPolicyExclusionOrLapse: boolean;
}

export interface LifeClaimResult {
  grossBenefit: number;
  totalDeductions: number;
  estimatedIllustrativePayout: number;
  notes: string[];
}

export function calculateLifeClaimIllustration(raw: LifeClaimInput): LifeClaimResult {
  const policySumAssured = clampNonNeg(raw.policySumAssured);
  const declaredBonus = clampNonNeg(raw.declaredBonus);
  const riderBenefit = clampNonNeg(raw.riderBenefit);
  const policyLoanDue = clampNonNeg(raw.policyLoanDue);
  const unpaidPremiums = clampNonNeg(raw.unpaidPremiums);

  if (raw.hasPolicyExclusionOrLapse) {
    return {
      grossBenefit: policySumAssured + declaredBonus + riderBenefit,
      totalDeductions: policyLoanDue + unpaidPremiums,
      estimatedIllustrativePayout: 0,
      notes: [
        'If a policy has lapsed outside the grace period or falls under an applicable exclusion clause, full sum assured may not be payable. Please check paid-up value terms with the insurer.',
      ],
    };
  }

  const grossBenefit = policySumAssured + declaredBonus + riderBenefit;
  const totalDeductions = policyLoanDue + unpaidPremiums;
  const estimatedIllustrativePayout = Math.max(0, grossBenefit - totalDeductions);
  const notes = [
    'This illustration reflects only user-entered values. Actual claim payouts depend on insurer verification, official policy schedule, nominee KYC, and terms.',
  ];
  if (declaredBonus > 0) {
    notes.push('Vested bonuses apply only when officially declared and confirmed on the insurer policy statement.');
  }

  return {
    grossBenefit,
    totalDeductions,
    estimatedIllustrativePayout,
    notes,
  };
}

// ---------- 5. Policy Comparison Model ----------

export interface PolicyCompareItem {
  id: string;
  label: string;
  insurerName: string;
  sumInsured: number;
  annualPremium: number;
  deductible: number;
  coPayPercent: number;
  waitingPeriodText: string;
  roomRentLimit: string;
  exclusions: string;
  restorationBenefit: string;
  noClaimBonus: string;
  networkHospitals: string;
  conditions: string;
}

// ---------- Zod Schemas for API ----------

export const calculatorEventSchema = z.object({
  calculatorType: z.enum(['mediclaim', 'health', 'life', 'compare', 'claim']),
  eventType: z.enum(['session', 'completed', 'pdf_download', 'lead_submitted']),
  gapBand: z.string().trim().max(40).optional().default(''),
  source: z.string().trim().max(80).optional().default('Calculator Hub'),
});

export const calculatorConfigSchema = z.object({
  incomeReplacementYears: z.number().int().min(5).max(30),
  expenseProjectionYears: z.number().int().min(5).max(35),
  metroBaseHealthCover: z.number().min(200000).max(10000000),
  tier1BaseHealthCover: z.number().min(200000).max(10000000),
  tier2BaseHealthCover: z.number().min(200000).max(10000000),
  seniorAddonPerMember: z.number().min(100000).max(5000000),
  mediclaimExplanation: z.string().trim().min(10).max(1200),
  healthExplanation: z.string().trim().min(10).max(1200),
  lifeExplanation: z.string().trim().min(10).max(1200),
  compareExplanation: z.string().trim().min(10).max(1200),
  claimExplanation: z.string().trim().min(10).max(1200),
});
