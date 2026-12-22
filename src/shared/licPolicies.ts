import { z } from 'zod';

export const LIC_INDEPENDENT_DISCLAIMER =
  "Secure with Sushil is an independent advisory platform and is not the official website of Life Insurance Corporation of India. Product information is provided for educational purposes and is subject to official LIC policy documents, terms and conditions, eligibility and availability. Please verify all details through LIC's official channels before making a decision.";

export const LIC_OFFICIAL_SOURCES = [
  { label: 'LIC Official Website', url: 'https://licindia.in/' },
  { label: 'LIC Press Releases', url: 'https://licindia.in/en/web/guest/press-release' },
  { label: 'LIC Products Catalogue', url: 'https://licindia.in/web/guest/products' },
] as const;

export const LIC_CATEGORIES = [
  'Whole Life & Income',
  'Joint Life Savings',
  'Endowment & Savings',
  'Pure Term Protection',
  'Pension & Annuity',
  'Health & Cancer Cover',
  'ULIP (Market-Linked)',
  'Micro Insurance',
] as const;

export type LicCategory = (typeof LIC_CATEGORIES)[number];

export const LIC_AVAILABILITY_STATUSES = [
  'Available for Sale',
  'Close-Ended (Limited Window)',
  'Verify Current Availability',
  'Withdrawn / Discontinued',
] as const;

export type LicAvailabilityStatus = (typeof LIC_AVAILABILITY_STATUSES)[number];

export const LIC_OBJECTIVES = [
  'Life protection',
  'Family financial security',
  'Savings',
  'Long-term wealth accumulation',
  'Retirement income',
  'Pension planning',
  'Child-related financial planning',
  'Health protection',
  'Cancer-related financial protection',
  'Joint-life protection',
] as const;

export type LicObjective = (typeof LIC_OBJECTIVES)[number];

export interface LicPolicyRecord {
  id: number;
  slug: string;
  name: string;
  planNumber: string;
  uin: string;
  launchGroup: '2026' | 'Recent';
  launchDate: string;
  closeDate: string;
  availabilityStatus: LicAvailabilityStatus;
  category: LicCategory;
  planNature: string;
  shortSummary: string;
  simpleExplanation: string;
  objectives: LicObjective[];
  minEntryAge: string;
  maxEntryAge: string;
  policyTerm: string;
  premiumPaymentTerm: string;
  minSumAssured: string;
  maxSumAssured: string;
  premiumPaymentOptions: string;
  maturityBenefits: string;
  deathBenefits: string;
  guaranteedBenefits: string;
  bonusEligibility: string;
  marketLinkedNote: string;
  surrenderConditions: string;
  loanFacility: string;
  riders: string;
  exclusionsAndConditions: string;
  limitations: string;
  brochureUrl: string;
  officialPageUrl: string;
  sourceReference: string;
  lastVerifiedDate: string;
  /** Optional verified structural rule for educational benefit illustration ONLY (never invents premiums). */
  verifiedFormulaKey: '' | 'plan_888_ga' | 'plan_908_fixed_cancer';
  genderRuleNote: string;
  isFeatured: boolean;
  isArchived: boolean;
  enquiryCount: number;
  updatedAt: string;
}

export interface LicPendingUpdateRecord {
  id: number;
  policyId: number | null;
  policyName: string;
  planNumber: string;
  summary: string;
  sourceUrl: string;
  detectedAt: string;
  status: 'Pending Review' | 'Approved' | 'Dismissed';
  reviewedAt: string | null;
  reviewerNote: string;
}

export interface LicReviewState {
  lastOfficialCheckAt: string | null;
  lastCheckSummary: string;
  sourceStatuses: Array<{ label: string; url: string; reachable: boolean; checkedAt: string; note: string }>;
}

const VERIFIED_DATE = '2026-12-22';

export const INITIAL_LIC_POLICIES: LicPolicyRecord[] = [
  {
    id: 1,
    slug: 'lic-jeevan-utsav-single-premium-883',
    name: "LIC's Jeevan Utsav Single Premium",
    planNumber: '883',
    uin: '512N392V01',
    launchGroup: '2026',
    launchDate: '2026-01-12',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Whole Life & Income',
    planNature: 'Non-Linked, Non-Participating, Individual, Savings, Whole Life',
    shortSummary:
      'A one-time payment whole-life savings plan combining lifelong protection with a choice of regular or flexible income payouts after a chosen guaranteed addition period.',
    simpleExplanation:
      'You pay the premium once instead of every year. During the initial guaranteed addition period, fixed additions accrue as per policy rules. After that, the policyholder chooses either a Regular Income Benefit or a Flexi Income Benefit while life cover continues up to age 100.',
    objectives: ['Life protection', 'Family financial security', 'Savings', 'Retirement income'],
    minEntryAge: '30 days (verify option-wise terms)',
    maxEntryAge: '65 years (varies by option/term)',
    policyTerm: 'Whole life (up to age 100); GA period 7–17 years',
    premiumPaymentTerm: 'Single Premium (one-time payment)',
    minSumAssured: 'Verify against official LIC brochure',
    maxSumAssured: 'Verify against official LIC brochure (subject to underwriting)',
    premiumPaymentOptions: 'Single Premium only',
    maturityBenefits: 'Whole-life income structure; verify exact maturity/survival payout rules in official brochure.',
    deathBenefits: 'As per chosen Death Benefit option and official LIC policy schedule.',
    guaranteedBenefits: 'Guaranteed Additions accrue during the chosen Guaranteed Addition Period (exact rate per official brochure).',
    bonusEligibility: 'Non-participating — no reversionary or terminal bonuses apply.',
    marketLinkedNote: 'Non-linked — benefits are not dependent on stock market movements.',
    surrenderConditions: 'Permitted as per official single-premium surrender value rules in the policy wording.',
    loanFacility: 'Verify eligibility and waiting period in official LIC brochure.',
    riders: 'Verify optional riders compatible with Plan 883 on licindia.in.',
    exclusionsAndConditions: 'Standard suicide exclusion and policy terms apply as per IRDAI-approved brochure.',
    limitations: 'Requires a lump-sum upfront commitment; early surrender values may be lower than single premium paid.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official announcement (Jan 2026) & licindia.in product listing',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Check official brochure for any gender-specific underwriting rules.',
    isFeatured: true,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 2,
    slug: 'lic-new-jeevan-sathi-single-premium-888',
    name: "LIC's New Jeevan Sathi – Single Premium",
    planNumber: '888',
    uin: '512N393V01',
    launchGroup: '2026',
    launchDate: '2026-06-01',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Joint Life Savings',
    planNature: 'Non-Linked, Non-Participating, Joint Life, Individual, Savings',
    shortSummary:
      'A one-time payment joint-life savings and protection plan covering a married couple (primary and secondary life assured) under a single policy with guaranteed additions.',
    simpleExplanation:
      'Designed specifically for married couples who prefer managing one policy together. You pay once, both spouses receive life cover under defined options, and guaranteed additions of ₹70 per ₹1,000 Basic Sum Assured accrue each policy year as per official product terms.',
    objectives: ['Joint-life protection', 'Family financial security', 'Savings'],
    minEntryAge: '18 years completed (both spouses)',
    maxEntryAge: 'Option I: up to 60 yrs; Option II: up to 35 yrs (nearer birthday)',
    policyTerm: 'Verify exact term options in official LIC brochure',
    premiumPaymentTerm: 'Single Premium (one-time payment)',
    minSumAssured: '₹3,00,000',
    maxSumAssured: 'No upper limit (subject to underwriting)',
    premiumPaymentOptions: 'Single Premium only',
    maturityBenefits: 'Basic Sum Assured plus accrued Guaranteed Additions (subject to policy surviving to maturity).',
    deathBenefits: 'As per selected joint-life death benefit option; surviving spouse succeeds as policyholder if primary assured passes away.',
    guaranteedBenefits: 'Guaranteed Additions of ₹70 per ₹1,000 Basic Sum Assured per policy year (verify exact applicability against brochure).',
    bonusEligibility: 'Non-participating — no participating bonuses declared.',
    marketLinkedNote: 'Non-linked — not exposed to equity or NAV fluctuations.',
    surrenderConditions: 'Verify exact surrender value formula and lock-in conditions in official LIC brochure.',
    loanFacility: 'Verify policy loan availability in official LIC brochure.',
    riders: 'Verify compatible optional riders in official LIC brochure.',
    exclusionsAndConditions: 'Standard marital eligibility, underwriting, and suicide clause apply.',
    limitations: 'Covers only legally married spouses; requires lump-sum payment upfront.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official product launch (Jun 2026) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: 'plan_888_ga',
    genderRuleNote: 'Check official brochure for primary/secondary life underwriting rules.',
    isFeatured: true,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 3,
    slug: 'lic-new-jeevan-sathi-limited-premium-889',
    name: "LIC's New Jeevan Sathi – Limited Premium",
    planNumber: '889',
    uin: '512N394V01',
    launchGroup: '2026',
    launchDate: '2026-06-01',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Joint Life Savings',
    planNature: 'Non-Linked, Non-Participating, Joint Life, Individual, Savings',
    shortSummary:
      'A limited-premium joint-life plan for married couples offering combined savings and dual life protection without paying premiums for the entire policy duration.',
    simpleExplanation:
      'Similar in spirit to Plan 888, this version spreads premium payments over a limited period instead of requiring one lump sum. It covers both spouses under one shared policy with guaranteed additions and structured death/maturity provisions.',
    objectives: ['Joint-life protection', 'Family financial security', 'Savings'],
    minEntryAge: '18 years completed (both spouses)',
    maxEntryAge: 'Verify option-wise limits in official LIC brochure',
    policyTerm: 'Verify exact term options in official LIC brochure',
    premiumPaymentTerm: 'Limited Premium (shorter than policy term)',
    minSumAssured: '₹3,00,000',
    maxSumAssured: 'No upper limit (subject to underwriting)',
    premiumPaymentOptions: 'Yearly / Half-Yearly / Quarterly / Monthly (verify NACH rules)',
    maturityBenefits: 'Basic Sum Assured plus accrued Guaranteed Additions as per official brochure.',
    deathBenefits: 'Defined joint-life protection payouts per chosen option and policy terms.',
    guaranteedBenefits: 'Includes Guaranteed Additions (verify exact rate per ₹1,000 in official brochure).',
    bonusEligibility: 'Non-participating — no variable bonuses.',
    marketLinkedNote: 'Non-linked — no market-linked return component.',
    surrenderConditions: 'Surrender and paid-up benefits apply after minimum premiums paid (verify brochure).',
    loanFacility: 'Verify policy loan availability and interest rate in official brochure.',
    riders: 'Verify compatible optional riders on licindia.in.',
    exclusionsAndConditions: 'Standard joint-life underwriting, proof of marriage, and exclusions apply.',
    limitations: 'Missing limited-term renewals can affect guaranteed benefits and lapse cover.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official product launch (Jun 2026) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Check official brochure for spouse age difference & underwriting rules.',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 4,
    slug: 'lic-new-bima-jyoti-890',
    name: "LIC's New Bima Jyoti",
    planNumber: '890',
    uin: '512N395V01',
    launchGroup: '2026',
    launchDate: '2026-08-10',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Endowment & Savings',
    planNature: 'Non-Linked, Non-Participating, Individual, Savings Life Insurance',
    shortSummary:
      'Updated 2026 version of LIC’s guaranteed-addition endowment savings plan (replacing older Plan 860 series for new sales).',
    simpleExplanation:
      'Combines disciplined fixed-term savings with life insurance protection and guaranteed additions declared at the outset of the policy. Note that this is Plan 890 (UIN 512N395V01), distinct from earlier Plan 860 versions.',
    objectives: ['Savings', 'Family financial security', 'Child-related financial planning'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact policy terms in official brochure',
    premiumPaymentTerm: 'Verify limited-term payment schedule in official brochure',
    minSumAssured: 'Verify against official LIC brochure',
    maxSumAssured: 'No upper limit (verify underwriting)',
    premiumPaymentOptions: 'Yearly / Half-Yearly / Quarterly / Monthly (verify brochure)',
    maturityBenefits: 'Sum Assured on Maturity plus accrued Guaranteed Additions (as per official terms).',
    deathBenefits: 'Sum Assured on Death plus accrued Guaranteed Additions (verify exact definition).',
    guaranteedBenefits: 'Guaranteed Additions accrue as specified in the Plan 890 official brochure.',
    bonusEligibility: 'Non-participating — no variable bonuses.',
    marketLinkedNote: 'Non-linked — does not depend on market returns.',
    surrenderConditions: 'Check official surrender & paid-up conditions in brochure.',
    loanFacility: 'Verify policy loan eligibility in official brochure.',
    riders: 'Verify optional riders in official brochure.',
    exclusionsAndConditions: 'Standard suicide exclusion and IRDAI policy terms apply.',
    limitations: 'Traditional savings plans generally offer lower pure-risk cover per rupee than pure term plans.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'licindia.in product page (Plan 890, UIN 512N395V01)',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Refer to official brochure for eligibility criteria.',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 5,
    slug: 'lic-bima-platinum-770',
    name: "LIC's Bima Platinum",
    planNumber: '770',
    uin: '512N397V01',
    launchGroup: '2026',
    launchDate: '2026-09-07',
    closeDate: '2027-03-31',
    availabilityStatus: 'Close-Ended (Limited Window)',
    category: 'Endowment & Savings',
    planNature: 'Close-Ended, Non-Linked, Non-Participating, Individual, Savings',
    shortSummary:
      'A limited-window savings plan launched around LIC’s 70th Anniversary, featuring limited premium payment, guaranteed additions, and structured Regular & Booster Income payouts.',
    simpleExplanation:
      'This is a close-ended offering — LIC schedules a fixed sales closing date (currently noted as 31 March 2027). It aims to combine limited-period premium payments with guaranteed additions and periodic income payouts.',
    objectives: ['Savings', 'Family financial security', 'Retirement income'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact term options in official brochure',
    premiumPaymentTerm: 'Limited Premium (verify exact PPT options)',
    minSumAssured: 'Verify against official LIC brochure',
    maxSumAssured: 'Verify underwriting limits in official brochure',
    premiumPaymentOptions: 'Verify allowed frequencies in official brochure',
    maturityBenefits: 'Structured Regular Income, Booster Income, and maturity benefits per official brochure.',
    deathBenefits: 'Defined death benefit as per official Plan 770 schedule.',
    guaranteedBenefits: 'Guaranteed Additions and structured income benefits as defined in official brochure.',
    bonusEligibility: 'Non-participating — no variable bonuses.',
    marketLinkedNote: 'Non-linked — not tied to market indices.',
    surrenderConditions: 'Verify surrender penalties and lock-in period in official brochure.',
    loanFacility: 'Verify policy loan availability in official brochure.',
    riders: 'Verify optional riders in official brochure.',
    exclusionsAndConditions: 'Close-ended plan; availability ends on official closing date (31 Mar 2027 unless revised by LIC).',
    limitations: 'Limited sales window — confirm live availability before planning.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC 70th Anniversary launch announcement (Sep 2026)',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Confirm eligibility and rates in official LIC brochure.',
    isFeatured: true,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 6,
    slug: 'lic-jeevan-raksha-894',
    name: "LIC's Jeevan Raksha",
    planNumber: '894',
    uin: '512N368V01',
    launchGroup: '2026',
    launchDate: '2026-09-07',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Pure Term Protection',
    planNature: 'Non-Linked, Non-Participating, Individual, Pure Risk (Term) Plan',
    shortSummary:
      'A pure protection term insurance plan providing family financial cover without savings or maturity components, with simplified medical norms for eligible applicants.',
    simpleExplanation:
      'Built strictly to replace family income if the life assured passes away during the policy term. Because there is no maturity payout, premiums go toward pure risk protection. Confirm medical-test exemptions and sum assured bands directly in the official brochure.',
    objectives: ['Life protection', 'Family financial security'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact term options in official brochure',
    premiumPaymentTerm: 'Verify Regular / Limited / Single options in official brochure',
    minSumAssured: 'Verify against official LIC brochure',
    maxSumAssured: 'Verify underwriting limits in official brochure',
    premiumPaymentOptions: 'Verify frequencies in official brochure',
    maturityBenefits: 'None — pure risk term plan (no maturity benefit on survival).',
    deathBenefits: 'Sum Assured on Death payable to nominee subject to policy wording.',
    guaranteedBenefits: 'Guaranteed protection sum assured upon valid claim; no guaranteed savings/maturity.',
    bonusEligibility: 'Non-participating — no bonuses.',
    marketLinkedNote: 'Non-linked — pure risk protection.',
    surrenderConditions: 'Generally limited or nil surrender value for pure term plans (verify PPT variant).',
    loanFacility: 'No policy loan facility available on pure term plans.',
    riders: 'Verify compatible accidental riders in official brochure.',
    exclusionsAndConditions: 'Standard suicide exclusion and accurate health/income disclosure mandatory.',
    limitations: 'No money back if you outlive the policy term; medical exemption applies only to eligible categories.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official product launch (Sep 2026) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Confirm whether smoker/non-smoker or gender rates apply per brochure.',
    isFeatured: true,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 7,
    slug: 'lic-new-jeevan-dhara-ii-892',
    name: "LIC's New Jeevan Dhara-II",
    planNumber: '892',
    uin: '512N398V01',
    launchGroup: '2026',
    launchDate: '2026-10-19',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Pension & Annuity',
    planNature: 'Non-Linked, Non-Participating, Individual, Savings, Deferred Annuity Plan',
    shortSummary:
      'A deferred annuity pension plan allowing individuals to lock in guaranteed lifetime annuity payouts after a chosen deferment period.',
    simpleExplanation:
      'You contribute now (single or regular payment per option) and wait through a deferment period before your pension begins. Once annuity starts, payouts are guaranteed according to the chosen single-life or joint-life annuity option.',
    objectives: ['Retirement income', 'Pension planning', 'Family financial security'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Deferment period + lifetime annuity phase',
    premiumPaymentTerm: 'Single or Regular Premium (verify option)',
    minSumAssured: 'Annuity-based (minimum purchase price per official brochure)',
    maxSumAssured: 'No upper limit (subject to underwriting)',
    premiumPaymentOptions: 'Verify allowed frequencies and annuity payout modes (monthly/yearly).',
    maturityBenefits: 'Periodic guaranteed annuity income begins after deferment period (not a traditional lump-sum endowment).',
    deathBenefits: 'As per selected annuity option (e.g., return of purchase price options — verify brochure).',
    guaranteedBenefits: 'Guaranteed annuity rates locked at policy inception as per official schedule.',
    bonusEligibility: 'Non-participating — no participating bonuses.',
    marketLinkedNote: 'Non-linked — annuity rates do not fluctuate with equity markets.',
    surrenderConditions: 'Permitted only under specific options/conditions per IRDAI annuity rules.',
    loanFacility: 'Verify loan conditions during deferment period in official brochure.',
    riders: 'Verify compatible riders (if any) in official brochure.',
    exclusionsAndConditions: 'Annuity option once selected cannot normally be changed.',
    limitations: 'Pension payouts are generally taxable as income under prevailing Indian tax laws; verify before purchasing.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official product launch (Oct 2026) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Annuity rates may vary by age and life option; verify official brochure.',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 8,
    slug: 'lic-health-shield-907',
    name: "LIC's Health Shield",
    planNumber: '907',
    uin: '512N369V01',
    launchGroup: '2026',
    launchDate: '2026-10',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Health & Cancer Cover',
    planNature: 'Non-Linked, Non-Participating, Health Insurance (Fixed-Benefit Plan)',
    shortSummary:
      'A fixed-benefit health insurance plan paying defined cash benefits for hospitalisation, listed surgeries, and daycare procedures independent of actual hospital bills.',
    simpleExplanation:
      'Important distinction: this is a fixed-benefit plan, NOT a reimbursement mediclaim policy. It pays agreed lump-sum or daily cash amounts for qualifying hospital stays/procedures, which can supplement — not necessarily replace — an indemnity mediclaim policy.',
    objectives: ['Health protection', 'Family financial security'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact renewal/policy term in official brochure',
    premiumPaymentTerm: 'Verify regular payment options in official brochure',
    minSumAssured: 'Verify Principal Sum Insured bands in official brochure',
    maxSumAssured: 'Verify maximum benefit limits in official brochure',
    premiumPaymentOptions: 'Verify frequencies in official brochure',
    maturityBenefits: 'None — health benefit protection plan (no maturity payout).',
    deathBenefits: 'No standard life-insurance death benefit (health benefit plan).',
    guaranteedBenefits: 'Fixed scheduled benefits payable strictly upon qualifying medical events per policy terms.',
    bonusEligibility: 'Non-participating — no bonuses.',
    marketLinkedNote: 'Non-linked health benefit policy.',
    surrenderConditions: 'No surrender value (health protection plan).',
    loanFacility: 'No loan facility.',
    riders: 'Verify optional riders/family member add-ons in official brochure.',
    exclusionsAndConditions: 'Waiting periods, pre-existing disease exclusions, and listed surgery schedules apply strictly.',
    limitations: 'Does NOT reimburse total hospital bills; actual treatment costs may exceed fixed payouts.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official health product launch (Oct 2026) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Check official brochure for age, health declaration, and member rules.',
    isFeatured: true,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 9,
    slug: 'lic-new-cancer-cover-908',
    name: "LIC's New Cancer Cover",
    planNumber: '908',
    uin: '512N370V01',
    launchGroup: '2026',
    launchDate: '2026-10',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Health & Cancer Cover',
    planNature: 'Non-Linked, Non-Participating, Health, Individual, Pure Risk Plan',
    shortSummary:
      'A standalone fixed-benefit cancer protection plan offering defined lump-sum payouts on early-stage or major-stage cancer diagnosis, plus premium waiver and income support on major stage.',
    simpleExplanation:
      'Designed specifically to support families against cancer-related medical and income disruptions. On early-stage diagnosis, a fixed 25% payout plus premium waiver applies (per brochure rules); on major-stage diagnosis, 100% benefit (adjusted for prior early claim if applicable) plus 10 years of monthly income support applies.',
    objectives: ['Cancer-related financial protection', 'Health protection', 'Family financial security'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact policy term options in official brochure',
    premiumPaymentTerm: 'Regular Premium (verify exact payment terms)',
    minSumAssured: 'Verify against official LIC brochure',
    maxSumAssured: 'Verify maximum Sum Insured in official brochure',
    premiumPaymentOptions: 'Verify allowed frequencies in official brochure',
    maturityBenefits: 'None — pure risk health plan.',
    deathBenefits: 'None — pays upon qualifying cancer diagnosis only.',
    guaranteedBenefits: 'Early-stage: 25% lump sum + waiver. Major-stage: 100% lump sum + monthly income support for 10 years (verify exact terms & waiting periods in brochure).',
    bonusEligibility: 'Non-participating — no bonuses.',
    marketLinkedNote: 'Non-linked fixed-benefit cancer cover.',
    surrenderConditions: 'No surrender value.',
    loanFacility: 'No loan facility.',
    riders: 'None / verify official brochure.',
    exclusionsAndConditions: 'Covers specified stages of cancer only; waiting period, survival period, and pre-existing exclusions strictly apply.',
    limitations: 'Does NOT cover non-cancer illnesses, heart conditions, or hospitalisation bills directly.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official health product launch (Oct 2026) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: 'plan_908_fixed_cancer',
    genderRuleNote: 'Refer to official brochure for underwriting & medical disclosure norms.',
    isFeatured: true,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 10,
    slug: 'lic-smart-pension-879',
    name: "LIC's Smart Pension",
    planNumber: '879',
    uin: '512N386V01',
    launchGroup: 'Recent',
    launchDate: '2025-02',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Pension & Annuity',
    planNature: 'Non-Linked, Non-Participating, Individual/Group, Savings, Immediate Annuity',
    shortSummary:
      'An immediate annuity pension plan converting a single lump sum into guaranteed regular income starting immediately for single or joint lives.',
    simpleExplanation:
      'Suited for people nearing or already in retirement who want regular predictable pension payouts right away instead of waiting years. Multiple single-life and joint-life options exist alongside defined liquidity options.',
    objectives: ['Retirement income', 'Pension planning', 'Joint-life protection'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify option-wise limits in official LIC brochure',
    policyTerm: 'Lifetime annuity',
    premiumPaymentTerm: 'Single Premium (one-time purchase price)',
    minSumAssured: 'Minimum purchase price per official brochure',
    maxSumAssured: 'No upper limit (verify brochure)',
    premiumPaymentOptions: 'Single Premium; annuity payout monthly / quarterly / half-yearly / yearly.',
    maturityBenefits: 'No maturity lump sum — provides ongoing guaranteed pension payouts.',
    deathBenefits: 'Depends on selected annuity option (e.g., return of purchase price options).',
    guaranteedBenefits: 'Guaranteed immediate annuity rates confirmed at policy issuance.',
    bonusEligibility: 'Non-participating — no bonuses.',
    marketLinkedNote: 'Non-linked immediate annuity.',
    surrenderConditions: 'Liquidity/partial withdrawal permitted only under selected options per official rules.',
    loanFacility: 'Verify policy loan availability per option in official brochure.',
    riders: 'Verify compatible options in official brochure.',
    exclusionsAndConditions: 'Selected annuity option is irrevocable once issued.',
    limitations: 'Annuity payouts are taxable per prevailing income tax law; verify liquidity before committing.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official launch (Feb 2025) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Annuity depends on age(s) and chosen option.',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 11,
    slug: 'lic-nav-jeevan-shree-912',
    name: "LIC's Nav Jeevan Shree",
    planNumber: '912',
    uin: '512N387V01',
    launchGroup: 'Recent',
    launchDate: '2025-07-04',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Endowment & Savings',
    planNature: 'Non-Linked, Non-Participating, Individual, Savings (Limited Premium)',
    shortSummary:
      'A limited-premium endowment savings plan with guaranteed additions designed for structured medium- to long-term financial goals.',
    simpleExplanation:
      'You pay premiums for a fixed limited period (6, 8, 10, 12, or 15 years as verified on licindia.in) while cover and guaranteed additions continue for the full policy term.',
    objectives: ['Savings', 'Family financial security', 'Child-related financial planning'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact term mapping per PPT in official brochure',
    premiumPaymentTerm: 'Limited Premium: 6, 8, 10, 12, or 15 years',
    minSumAssured: 'Verify against official LIC brochure',
    maxSumAssured: 'Verify underwriting limits',
    premiumPaymentOptions: 'Yearly / Half-Yearly / Quarterly / Monthly (verify brochure)',
    maturityBenefits: 'Sum Assured on Maturity plus accrued Guaranteed Additions.',
    deathBenefits: 'Sum Assured on Death plus accrued Guaranteed Additions.',
    guaranteedBenefits: 'Guaranteed Additions accrue across policy duration as per official brochure.',
    bonusEligibility: 'Non-participating — no participating bonuses.',
    marketLinkedNote: 'Non-linked — benefits are fixed by contract.',
    surrenderConditions: 'Check official surrender & paid-up terms.',
    loanFacility: 'Verify policy loan availability.',
    riders: 'Verify compatible optional riders.',
    exclusionsAndConditions: 'Standard suicide clause and accurate disclosure rules apply.',
    limitations: 'Returns are modest compared to higher-risk market investments; evaluate liquidity carefully.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official launch (Jul 2025) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Confirm eligibility in official brochure.',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 12,
    slug: 'lic-nav-jeevan-shree-single-premium-911',
    name: "LIC's Nav Jeevan Shree – Single Premium",
    planNumber: '911',
    uin: '512N390V01',
    launchGroup: 'Recent',
    launchDate: '2025-07-04',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Endowment & Savings',
    planNature: 'Non-Linked, Non-Participating, Individual, Savings (Single Premium)',
    shortSummary:
      'Single-premium companion to Nav Jeevan Shree, offering guaranteed additions and life cover from a single upfront payment.',
    simpleExplanation:
      'Designed for savers who prefer deploying one lump sum instead of committing to annual renewals, combining contractually defined guaranteed additions with life protection.',
    objectives: ['Savings', 'Family financial security', 'Child-related financial planning'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact policy terms in official brochure',
    premiumPaymentTerm: 'Single Premium (one-time payment)',
    minSumAssured: 'Verify against official LIC brochure',
    maxSumAssured: 'Verify underwriting limits',
    premiumPaymentOptions: 'Single Premium only',
    maturityBenefits: 'Sum Assured on Maturity plus accrued Guaranteed Additions.',
    deathBenefits: 'Sum Assured on Death plus accrued Guaranteed Additions.',
    guaranteedBenefits: 'Guaranteed Additions accrue per official Plan 911 schedule.',
    bonusEligibility: 'Non-participating — no participating bonuses.',
    marketLinkedNote: 'Non-linked guaranteed-addition savings structure.',
    surrenderConditions: 'Check official single-premium surrender terms.',
    loanFacility: 'Verify loan availability in official brochure.',
    riders: 'Verify compatible riders.',
    exclusionsAndConditions: 'Standard exclusions and underwriting terms apply.',
    limitations: 'Requires lump-sum capital upfront; early exit may result in lower surrender value.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official launch (Jul 2025) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Confirm eligibility in official brochure.',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 13,
    slug: 'lic-jan-suraksha-880',
    name: "LIC's Jan Suraksha",
    planNumber: '880',
    uin: '512N388V01',
    launchGroup: 'Recent',
    launchDate: '2025-10-15',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Micro Insurance',
    planNature: 'Non-Linked, Non-Participating, Individual, Savings, Life Micro Insurance',
    shortSummary:
      'A micro-insurance savings and protection plan aimed at accessible life cover with limited premium payments, guaranteed additions, and loan access.',
    simpleExplanation:
      'Introduced to bring straightforward life protection and disciplined small-ticket savings to households seeking simpler eligibility and predictable guaranteed additions.',
    objectives: ['Family financial security', 'Savings', 'Life protection'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact terms in official brochure',
    premiumPaymentTerm: 'Limited Premium (verify official schedule)',
    minSumAssured: 'Micro-insurance range (verify official brochure)',
    maxSumAssured: 'Verify upper cap under micro-insurance rules',
    premiumPaymentOptions: 'Verify allowed modes in official brochure',
    maturityBenefits: 'Sum Assured on Maturity plus accrued Guaranteed Additions.',
    deathBenefits: 'Defined micro-insurance death benefit plus accrued Guaranteed Additions.',
    guaranteedBenefits: 'Guaranteed Additions accrue from inception to maturity per official wording.',
    bonusEligibility: 'Non-participating — no variable bonuses.',
    marketLinkedNote: 'Non-linked — benefits are not market-linked.',
    surrenderConditions: 'Permitted per micro-insurance surrender terms.',
    loanFacility: 'Loan facility available as per official product terms.',
    riders: 'Verify optional riders in official brochure.',
    exclusionsAndConditions: 'Standard exclusions and micro-insurance guidelines apply.',
    limitations: 'Lower maximum sum assured cap compared to standard individual life plans.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official launch (Oct 2025) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Refer to official brochure for micro-insurance eligibility.',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 14,
    slug: 'lic-bima-lakshmi-881',
    name: "LIC's Bima Lakshmi",
    planNumber: '881',
    uin: '512N389V01',
    launchGroup: 'Recent',
    launchDate: '2025-10-15',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Endowment & Savings',
    planNature: 'Non-Linked, Non-Participating, Individual, Savings (Exclusively for Females)',
    shortSummary:
      'A dedicated savings, protection, and survival-benefit plan crafted exclusively for women, backed by guaranteed additions and flexible payout choices.',
    simpleExplanation:
      'Open exclusively to female lives assured, combining regular life protection with periodic survival payouts and guaranteed additions to support personal, family, or milestone goals.',
    objectives: ['Savings', 'Family financial security', 'Child-related financial planning', 'Long-term wealth accumulation'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact terms in official brochure',
    premiumPaymentTerm: 'Verify limited/regular options in official brochure',
    minSumAssured: 'Verify against official LIC brochure',
    maxSumAssured: 'Verify underwriting limits',
    premiumPaymentOptions: 'Verify allowed modes in official brochure',
    maturityBenefits: 'Survival benefits plus maturity benefit and accrued Guaranteed Additions (per brochure).',
    deathBenefits: 'Defined death benefit without deducting earlier survival payouts (verify exact wording).',
    guaranteedBenefits: 'Guaranteed Additions accrue as defined in the Plan 881 official brochure.',
    bonusEligibility: 'Non-participating — no participating bonuses.',
    marketLinkedNote: 'Non-linked — not exposed to stock market movements.',
    surrenderConditions: 'Verify surrender & paid-up conditions in brochure.',
    loanFacility: 'Verify policy loan availability.',
    riders: 'Verify female-specific or standard optional riders in official brochure.',
    exclusionsAndConditions: 'Available exclusively for female applicants; standard exclusions apply.',
    limitations: 'Gender-restricted product; confirm full benefit schedule on licindia.in.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official launch (Oct 2025) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Exclusively for female lives assured (official product rule).',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 15,
    slug: 'lic-protection-plus-886',
    name: "LIC's Protection Plus",
    planNumber: '886',
    uin: '512L361V01',
    launchGroup: 'Recent',
    launchDate: '2025-12-03',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'ULIP (Market-Linked)',
    planNature: 'Non-Participating, Unit-Linked (ULIP), Individual, Savings Life Insurance',
    shortSummary:
      'A unit-linked insurance plan (ULIP) combining life cover with market-linked investment fund choices, top-up flexibility, and refund of mortality charges at maturity.',
    simpleExplanation:
      'Unlike traditional LIC plans, premiums (after charges) are invested in market-linked funds whose value (NAV) fluctuates daily. Returns are NOT guaranteed — the policyholder bears the investment risk, alongside life protection during the policy term.',
    objectives: ['Long-term wealth accumulation', 'Life protection', 'Child-related financial planning'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact ULIP term options in official brochure',
    premiumPaymentTerm: 'Verify regular/limited payment options in official brochure',
    minSumAssured: 'Verify Sum Assured multiples in official brochure',
    maxSumAssured: 'Verify underwriting limits',
    premiumPaymentOptions: 'Regular/Limited premiums + optional top-ups (verify brochure)',
    maturityBenefits: 'Unit Fund Value on maturity (market-linked, NOT guaranteed) + refund of mortality charges per policy terms.',
    deathBenefits: 'As per IRDAI ULIP rules (higher of Sum Assured, Fund Value, or 105% of total premiums paid — verify brochure).',
    guaranteedBenefits: 'None on investment growth — market-linked returns carry investment risk.',
    bonusEligibility: 'No traditional bonuses apply to ULIP plans.',
    marketLinkedNote: 'IMPORTANT: Market-linked ULIP. Investment risk in the investment portfolio is borne by the policyholder.',
    surrenderConditions: 'Standard 5-year ULIP lock-in period applies; discontinued funds moved per IRDAI rules.',
    loanFacility: 'No loan facility on ULIPs.',
    riders: 'Verify compatible optional riders in official brochure.',
    exclusionsAndConditions: 'ULIP charges (allocation, mortality, fund management, switching) apply as disclosed in official brochure.',
    limitations: 'No guaranteed maturity amount; 5-year lock-in restricts early liquidity.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official launch (Dec 2025) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Check official brochure for fund options and mortality charges.',
    isFeatured: false,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
  {
    id: 16,
    slug: 'lic-bima-kavach-887',
    name: "LIC's Bima Kavach",
    planNumber: '887',
    uin: '512N360V01',
    launchGroup: 'Recent',
    launchDate: '2025-12-03',
    closeDate: '',
    availabilityStatus: 'Verify Current Availability',
    category: 'Pure Term Protection',
    planNature: 'Non-Linked, Non-Participating, Individual, Pure Risk Term Assurance',
    shortSummary:
      'A high-cover pure term insurance plan offering family protection with level or increasing sum assured options.',
    simpleExplanation:
      'Focuses exclusively on large life-cover protection for dependants at pure-risk premiums, with choices between level or increasing cover to help address inflation and rising family commitments over time.',
    objectives: ['Life protection', 'Family financial security'],
    minEntryAge: 'Verify against official LIC brochure',
    maxEntryAge: 'Verify against official LIC brochure',
    policyTerm: 'Verify exact term options in official brochure',
    premiumPaymentTerm: 'Verify Regular / Limited / Single options in official brochure',
    minSumAssured: 'Large minimum Sum Assured (verify official brochure)',
    maxSumAssured: 'No upper limit (subject to income & medical underwriting)',
    premiumPaymentOptions: 'Verify allowed modes in official brochure',
    maturityBenefits: 'None — pure risk term assurance.',
    deathBenefits: 'Level or Increasing Sum Assured on Death payable to nominee as selected.',
    guaranteedBenefits: 'Contractual sum assured on valid claim; no maturity or investment returns.',
    bonusEligibility: 'Non-participating — no bonuses.',
    marketLinkedNote: 'Non-linked pure risk term policy.',
    surrenderConditions: 'Verify limited/single-pay exit rules (generally nil on regular-pay term plans).',
    loanFacility: 'No policy loan facility.',
    riders: 'Verify compatible accidental riders in official brochure.',
    exclusionsAndConditions: 'Standard suicide exclusion and accurate financial/medical disclosures required.',
    limitations: 'No maturity benefit upon survival; rigorous underwriting for high sums assured.',
    brochureUrl: '',
    officialPageUrl: 'https://licindia.in/web/guest/products',
    sourceReference: 'LIC official launch (Dec 2025) & licindia.in',
    lastVerifiedDate: VERIFIED_DATE,
    verifiedFormulaKey: '',
    genderRuleNote: 'Confirm smoker/non-smoker and gender pricing rules in official brochure.',
    isFeatured: true,
    isArchived: false,
    enquiryCount: 0,
    updatedAt: `${VERIFIED_DATE}T09:00:00.000Z`,
  },
];

// ---------- Smart Policy Finder Matching ----------

export interface PolicyFinderInput {
  age: number;
  objectives: LicObjective[];
  budgetLabel: string;
  goalAmount: number;
  frequency: 'Single' | 'Limited' | 'Regular' | 'Any';
  scope: 'Individual' | 'Couple / Family' | 'Any';
  wantsRegularIncome: boolean;
}

export interface PolicyFinderMatch {
  policy: LicPolicyRecord;
  matchReasons: string[];
  score: number;
}

export function matchLicPolicies(
  policies: LicPolicyRecord[],
  input: PolicyFinderInput,
): PolicyFinderMatch[] {
  const active = policies.filter(
    (p) => !p.isArchived && p.availabilityStatus !== 'Withdrawn / Discontinued',
  );

  const scored: PolicyFinderMatch[] = [];
  for (const policy of active) {
    let score = 0;
    const matchReasons: string[] = [];

    const matchedObjectives = policy.objectives.filter((o) => input.objectives.includes(o));
    if (matchedObjectives.length > 0) {
      score += matchedObjectives.length * 3;
      matchReasons.push(`Addresses stated interest: ${matchedObjectives.join(', ')}.`);
    }

    if (input.frequency === 'Single' && /single/i.test(policy.premiumPaymentTerm)) {
      score += 2;
      matchReasons.push('Matches your preference for a one-time single-premium structure.');
    } else if (input.frequency === 'Limited' && /limited/i.test(policy.premiumPaymentTerm)) {
      score += 2;
      matchReasons.push('Matches your preference for a limited premium-payment duration.');
    } else if (input.frequency === 'Regular' && /regular|yearly/i.test(policy.premiumPaymentTerm)) {
      score += 2;
      matchReasons.push('Matches your preference for ongoing regular premiums.');
    }

    if (
      input.scope === 'Couple / Family' &&
      (policy.category === 'Joint Life Savings' ||
        policy.objectives.includes('Family financial security') ||
        policy.objectives.includes('Joint-life protection'))
    ) {
      score += 1.5;
      matchReasons.push('Structured around couple or family protection objectives.');
    }

    if (
      input.wantsRegularIncome &&
      (policy.category === 'Pension & Annuity' || policy.category === 'Whole Life & Income')
    ) {
      score += 2.5;
      matchReasons.push('Built around periodic or retirement income payout structures.');
    }

    if (input.age >= 55 && policy.category === 'Pension & Annuity') {
      score += 1.5;
      matchReasons.push('Often explored during retirement-transition planning (verify entry age).');
    }

    if (score > 0 || input.objectives.length === 0) {
      if (matchReasons.length === 0) {
        matchReasons.push(`General exploration under ${policy.category}.`);
      }
      scored.push({ policy, matchReasons, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, 6);
}

// ---------- Verified Structural Benefit Illustration (Zero Invented Premiums) ----------

export interface StructuralBenefitIllustration {
  premiumAvailable: boolean;
  premiumStatusText: string;
  guaranteedAdditionsTotal: number | null;
  verifiedNotes: string[];
  assumptions: string[];
  deathBenefitSummary: string;
}

export function computeVerifiedStructuralIllustration(
  policy: LicPolicyRecord,
  sumAssured: number,
  policyTermYears: number,
): StructuralBenefitIllustration {
  const safeSA = Math.max(0, Number.isFinite(sumAssured) ? sumAssured : 0);
  const safeTerm = Math.max(1, Math.min(40, Math.round(Number.isFinite(policyTermYears) ? policyTermYears : 10)));

  if (policy.verifiedFormulaKey === 'plan_888_ga') {
    const gaTotal = Math.round((safeSA / 1000) * 70 * safeTerm);
    return {
      premiumAvailable: false,
      premiumStatusText:
        'Official tabular single-premium rate is not loaded on this platform. Request a verified quotation from Sushil Madan or LIC.',
      guaranteedAdditionsTotal: gaTotal,
      verifiedNotes: [
        `Illustrative Guaranteed Additions only (₹70 per ₹1,000 Basic Sum Assured × ${safeTerm} years) = ₹${gaTotal.toLocaleString('en-IN')}.`,
        'This does NOT quote your premium or confirm policy term eligibility — verify exact Plan 888 options in LIC’s official brochure.',
      ],
      assumptions: [
        'Uses publicly reported Plan 888 Guaranteed Addition rate of ₹70 per ₹1,000 Basic Sum Assured.',
        'Assumes policy stays in force for the full entered term and minimum Sum Assured (₹3,00,000) rules are met.',
        'Does not estimate taxes, riders, underwriting loadings, or single-premium amount.',
      ],
      deathBenefitSummary: policy.deathBenefits,
    };
  }

  if (policy.verifiedFormulaKey === 'plan_908_fixed_cancer') {
    const earlyPayout = Math.round(safeSA * 0.25);
    const majorPayout = Math.round(safeSA);
    return {
      premiumAvailable: false,
      premiumStatusText:
        'Official age/gender tabular premiums are not loaded on this platform. Request a verified quotation from Sushil Madan or LIC.',
      guaranteedAdditionsTotal: null,
      verifiedNotes: [
        `Early-stage diagnosis structure (25% of Sum Insured): ₹${earlyPayout.toLocaleString('en-IN')} + eligible premium waiver (subject to policy wording & waiting periods).`,
        `Major-stage diagnosis structure (100% of Sum Insured): ₹${majorPayout.toLocaleString('en-IN')} (adjusted for any prior early claim if applicable) + monthly income support per brochure terms.`,
      ],
      assumptions: [
        'Reflects fixed-benefit structural percentages reported for LIC’s New Cancer Cover (Plan 908).',
        'Strictly subject to waiting periods, survival period, medical definitions, and exclusions in the official policy document.',
        'Does NOT guarantee claim approval or quote a payable premium.',
      ],
      deathBenefitSummary: policy.deathBenefits,
    };
  }

  return {
    premiumAvailable: false,
    premiumStatusText:
      'Official calculation data unavailable — verified tabular premium & benefit rates for this plan are not loaded yet. Please request a personalised official quotation.',
    guaranteedAdditionsTotal: null,
    verifiedNotes: [
      'Secure with Sushil never invents premiums, guaranteed additions, bonuses, or maturity payouts.',
      'Use the buttons below to request an official LIC illustration prepared directly from LIC’s approved sales system.',
    ],
    assumptions: [
      'No premium or maturity calculation has been estimated.',
      `Last policy catalogue verification: ${policy.lastVerifiedDate}.`,
    ],
    deathBenefitSummary: policy.deathBenefits,
  };
}

// ---------- Zod Schemas ----------

export const licPolicySchema = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().trim().min(3).max(160),
  name: z.string().trim().min(3).max(180),
  planNumber: z.string().trim().max(20).default(''),
  uin: z.string().trim().max(40).default(''),
  launchGroup: z.enum(['2026', 'Recent']).default('2026'),
  launchDate: z.string().trim().max(40).default(''),
  closeDate: z.string().trim().max(40).default(''),
  availabilityStatus: z.enum(LIC_AVAILABILITY_STATUSES),
  category: z.enum(LIC_CATEGORIES),
  planNature: z.string().trim().max(220).default(''),
  shortSummary: z.string().trim().min(10).max(800),
  simpleExplanation: z.string().trim().max(1500).default(''),
  objectives: z.array(z.enum(LIC_OBJECTIVES)).default([]),
  minEntryAge: z.string().trim().max(160).default('Verify against official LIC brochure'),
  maxEntryAge: z.string().trim().max(160).default('Verify against official LIC brochure'),
  policyTerm: z.string().trim().max(200).default('Verify against official LIC brochure'),
  premiumPaymentTerm: z.string().trim().max(200).default('Verify against official LIC brochure'),
  minSumAssured: z.string().trim().max(160).default('Verify against official LIC brochure'),
  maxSumAssured: z.string().trim().max(160).default('Verify against official LIC brochure'),
  premiumPaymentOptions: z.string().trim().max(200).default(''),
  maturityBenefits: z.string().trim().max(600).default(''),
  deathBenefits: z.string().trim().max(600).default(''),
  guaranteedBenefits: z.string().trim().max(600).default(''),
  bonusEligibility: z.string().trim().max(400).default(''),
  marketLinkedNote: z.string().trim().max(400).default(''),
  surrenderConditions: z.string().trim().max(500).default(''),
  loanFacility: z.string().trim().max(300).default(''),
  riders: z.string().trim().max(400).default(''),
  exclusionsAndConditions: z.string().trim().max(600).default(''),
  limitations: z.string().trim().max(500).default(''),
  brochureUrl: z.string().trim().max(400).default(''),
  officialPageUrl: z.string().trim().max(400).default('https://licindia.in/web/guest/products'),
  sourceReference: z.string().trim().max(300).default(''),
  lastVerifiedDate: z.string().trim().max(40).default(VERIFIED_DATE),
  verifiedFormulaKey: z.enum(['', 'plan_888_ga', 'plan_908_fixed_cancer']).default(''),
  genderRuleNote: z.string().trim().max(300).default(''),
  isFeatured: z.boolean().default(false),
  isArchived: z.boolean().default(false),
});

export const licPendingUpdateSchema = z.object({
  policyId: z.number().int().positive().nullable().optional().default(null),
  policyName: z.string().trim().min(3).max(180),
  planNumber: z.string().trim().max(20).optional().default(''),
  summary: z.string().trim().min(8).max(1000),
  sourceUrl: z.string().trim().max(400).optional().default('https://licindia.in/en/web/guest/press-release'),
});
