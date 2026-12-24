import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Download,
  HeartPulse,
  MessageCircle,
  Scale,
  Shield,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import {
  CALCULATOR_DISCLAIMER,
  CALCULATOR_LABELS,
  calculateHealthCoverageNeed,
  calculateLifeClaimIllustration,
  calculateLifeNeeds,
  calculateMediclaimEstimate,
  formatINR,
  formatINRShort,
  toGapBand,
  type CalculatorConfig,
  type CalculatorTabId,
  type HealthCoverageInput,
  type LifeClaimInput,
  type LifeNeedsInput,
  type MediclaimInput,
  type PolicyCompareItem,
} from '../shared/calculators.ts';
import {
  buildWhatsAppUrl,
  type PracticeSettings,
  type RouteId,
  type UtmParams,
} from '../shared/types.ts';
import { CalculatorScene3D } from '../components/LazyScenes.tsx';
import {
  HealthCoverageInputs,
  HealthCoverageResults,
  LifeClaimInputs,
  LifeClaimResults,
  LifeNeedsInputs,
  LifeNeedsResults,
  MediclaimInputs,
  MediclaimResults,
  PolicyComparisonTool,
} from '../components/CalculatorModules.tsx';
import { ConsentFormFields } from '../components/ConsentFormFields.tsx';

interface SmartCalculatorPageProps {
  settings: PracticeSettings;
  calculatorConfig: CalculatorConfig;
  utm: UtmParams;
  initialTab?: CalculatorTabId;
  onNavigate: (route: RouteId) => void;
}

const TABS: Array<{ id: CalculatorTabId; label: string; short: string; icon: typeof Calculator }> = [
  { id: 'mediclaim', label: 'Mediclaim Estimator', short: 'Mediclaim', icon: HeartPulse },
  { id: 'health', label: 'Health Coverage', short: 'Health Cover', icon: Shield },
  { id: 'life', label: 'Life Needs', short: 'Life Needs', icon: Calculator },
  { id: 'compare', label: 'Policy Comparison', short: 'Compare', icon: Scale },
  { id: 'claim', label: 'Claim Estimator', short: 'Claim Est.', icon: FileSpreadsheet },
];

export function SmartCalculatorPage({
  settings,
  calculatorConfig,
  utm,
  initialTab = 'mediclaim',
  onNavigate,
}: SmartCalculatorPageProps) {
  const [tab, setTab] = useState<CalculatorTabId>(initialTab);
  const [claimMode, setClaimMode] = useState<'cashless' | 'reimbursement' | 'life'>('cashless');

  // States for each calculator
  const [mediclaimInput, setMediclaimInput] = useState<MediclaimInput>({
    totalBill: 350000,
    sumInsured: 1000000,
    remainingCover: 1000000,
    deductible: 0,
    coPayPercent: 10,
    roomRentLimitPerDay: 5000,
    actualRoomRentPerDay: 6000,
    roomCategoryUsed: 'Single Private AC Room',
    nonPayableExpenses: 22000,
    subLimitCap: 0,
    hasWaitingPeriodOrExclusion: false,
  });

  const [healthInput, setHealthInput] = useState<HealthCoverageInput>({
    age: 36,
    familyMembers: 4,
    childrenCount: 1,
    adultsCount: 2,
    seniorsCount: 1,
    cityTier: 'Metro',
    cityName: '',
    existingCoverage: 500000,
    protectionLevel: 'Balanced',
    coverType: 'Family Floater',
  });

  const [lifeInput, setLifeInput] = useState<LifeNeedsInput>({
    annualIncome: 1800000,
    monthlyExpenses: 65000,
    outstandingLoans: 3500000,
    dependants: 3,
    childrenEducationCost: 2500000,
    existingLifeCover: 5000000,
    existingLiquidAssets: 1200000,
  });

  const [policies, setPolicies] = useState<PolicyCompareItem[]>([
    {
      id: 'pol-1',
      label: 'Policy A',
      insurerName: '',
      sumInsured: 1000000,
      annualPremium: 0,
      deductible: 0,
      coPayPercent: 0,
      waitingPeriodText: '30 days initial · Verify PED',
      roomRentLimit: 'Single Private AC',
      exclusions: '',
      restorationBenefit: '',
      noClaimBonus: '',
      networkHospitals: '',
      conditions: '',
    },
    {
      id: 'pol-2',
      label: 'Policy B',
      insurerName: '',
      sumInsured: 1500000,
      annualPremium: 0,
      deductible: 25000,
      coPayPercent: 10,
      waitingPeriodText: '30 days initial · Verify PED',
      roomRentLimit: 'No room-rent cap',
      exclusions: '',
      restorationBenefit: '',
      noClaimBonus: '',
      networkHospitals: '',
      conditions: '',
    },
  ]);

  const [lifeClaimInput, setLifeClaimInput] = useState<LifeClaimInput>({
    policySumAssured: 5000000,
    declaredBonus: 0,
    riderBenefit: 0,
    policyLoanDue: 0,
    unpaidPremiums: 0,
    hasPolicyExclusionOrLapse: false,
  });

  // Derived results (instant reactive math)
  const mediclaimRes = useMemo(() => calculateMediclaimEstimate(mediclaimInput), [mediclaimInput]);
  const healthRes = useMemo(
    () => calculateHealthCoverageNeed(healthInput, calculatorConfig),
    [healthInput, calculatorConfig],
  );
  const lifeRes = useMemo(
    () => calculateLifeNeeds(lifeInput, calculatorConfig),
    [lifeInput, calculatorConfig],
  );
  const lifeClaimRes = useMemo(
    () => calculateLifeClaimIllustration(lifeClaimInput),
    [lifeClaimInput],
  );

  // Anonymous telemetry tracker (throttled per tab session)
  const loggedSessions = useRef<Set<string>>(new Set());
  const logEvent = (
    calculatorType: CalculatorTabId,
    eventType: 'session' | 'completed' | 'pdf_download' | 'lead_submitted',
    gapBand = '',
  ) => {
    void fetch('/api/calculator/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        calculatorType,
        eventType,
        gapBand,
        source: utm.utmSource || 'Smart Calculator',
      }),
    }).catch(() => {});
  };

  useEffect(() => {
    if (!loggedSessions.current.has(tab)) {
      loggedSessions.current.add(tab);
      logEvent(tab, 'session');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // Callback Modal state
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [cbName, setCbName] = useState('');
  const [cbPhone, setCbPhone] = useState('');
  const [cbEmail, setCbEmail] = useState('');
  const [cbMethod, setCbMethod] = useState('Phone Call');
  const [includeSummary, setIncludeSummary] = useState(false);
  const [purposeConsultation, setPurposeConsultation] = useState(false);
  const [purposeWhatsapp, setPurposeWhatsapp] = useState(false);
  const [purposeFollowup, setPurposeFollowup] = useState(false);
  const [cbBusy, setCbBusy] = useState(false);
  const [cbErr, setCbErr] = useState('');
  const [cbRef, setCbRef] = useState<string | null>(null);

  // Active summary for 3D visual, PDF & WhatsApp
  const activeMeta = useMemo(() => {
    if (tab === 'mediclaim') {
      return {
        ratio: mediclaimRes.coveredSharePct / 100,
        caption: `Estimated Insurer Share: ${mediclaimRes.coveredSharePct}% · Out-of-Pocket: ${100 - mediclaimRes.coveredSharePct}%`,
        gapBand: toGapBand(mediclaimRes.estimatedUncoveredExpenses),
        summaryText: `Hospital Bill: ${formatINR(mediclaimRes.totalBill)}, Sum Insured: ${formatINR(mediclaimInput.sumInsured)}, Eligible: ${formatINR(mediclaimRes.estimatedEligibleExpenses)}, Insurer Payable: ${formatINR(mediclaimRes.estimatedInsurerPayable)}, Out-of-Pocket: ${formatINR(mediclaimRes.estimatedUncoveredExpenses)}, Room-rent deduction: ${formatINR(mediclaimRes.roomRentDeduction)}, Non-payables: ${formatINR(mediclaimRes.nonPayableExpenses)}, Co-pay: ${formatINR(mediclaimRes.estimatedCoPayment)}.`,
        eduNote: calculatorConfig.mediclaimExplanation,
        topic: 'Health & Mediclaim' as const,
      };
    }
    if (tab === 'health') {
      return {
        ratio: healthRes.coveragePctOfRecommended / 100,
        caption: `Existing Cover covers ~${healthRes.coveragePctOfRecommended}% of upper illustrative range`,
        gapBand: toGapBand(healthRes.gapMin),
        summaryText: `City Tier: ${healthInput.cityTier}, Adults: ${healthInput.adultsCount}, Kids: ${healthInput.childrenCount}, Seniors: ${healthInput.seniorsCount}, Suggested Range: ${formatINRShort(healthRes.suggestedMin)} to ${formatINRShort(healthRes.suggestedMax)}, Existing Cover: ${formatINRShort(healthRes.existingCoverage)}, Gap Range: ${formatINRShort(healthRes.gapMin)} to ${formatINRShort(healthRes.gapMax)}.`,
        eduNote: calculatorConfig.healthExplanation,
        topic: 'Health & Mediclaim' as const,
      };
    }
    if (tab === 'life') {
      return {
        ratio: lifeRes.coveragePct / 100,
        caption: `Blue: Obligations · Green: Existing Protection (${lifeRes.coveragePct}%) · Amber: Gap`,
        gapBand: toGapBand(lifeRes.protectionGap),
        summaryText: `Total Obligations: ${formatINRShort(lifeRes.totalObligations)}, Baseline (${lifeRes.baselineMethod}): ${formatINRShort(lifeRes.baselineNeed)}, Loans: ${formatINRShort(lifeRes.outstandingLoans)}, Education: ${formatINRShort(lifeRes.childrenEducationCost)}, Existing Cover + Assets: ${formatINRShort(lifeRes.totalExistingResources)}, Estimated Gap: ${formatINRShort(lifeRes.protectionGap)}.`,
        eduNote: calculatorConfig.lifeExplanation,
        topic: 'LIC & Life Insurance' as const,
      };
    }
    if (tab === 'compare') {
      return {
        ratio: 0.7,
        secondaryRatio: policies.length / 3,
        caption: `Comparing ${policies.length} user-supplied polic${policies.length === 1 ? 'y' : 'ies'} side by side`,
        gapBand: 'Comparison',
        summaryText: policies
          .map(
            (p) =>
              `${p.label} (${p.insurerName || 'Unspecified'}): SI ${formatINRShort(p.sumInsured)}, Deductible ${formatINR(p.deductible)}, Co-pay ${p.coPayPercent}%, Room: ${p.roomRentLimit || 'Not entered'}, Waiting: ${p.waitingPeriodText || 'Not entered'}.`,
          )
          .join(' | '),
        eduNote: calculatorConfig.compareExplanation,
        topic: 'Existing Policy Review' as const,
      };
    }
    const isLifeClaim = claimMode === 'life';
    return {
      ratio: isLifeClaim
        ? lifeClaimRes.grossBenefit > 0
          ? lifeClaimRes.estimatedIllustrativePayout / lifeClaimRes.grossBenefit
          : 0
        : mediclaimRes.coveredSharePct / 100,
      caption: isLifeClaim
        ? `Illustrative Life Benefit Payout Ratio`
        : `${claimMode === 'cashless' ? 'Cashless' : 'Reimbursement'} Claim Split`,
      gapBand: toGapBand(
        isLifeClaim ? lifeClaimRes.totalDeductions : mediclaimRes.estimatedUncoveredExpenses,
      ),
      summaryText: isLifeClaim
        ? `Life Benefit Illustration: Gross ${formatINR(lifeClaimRes.grossBenefit)}, Deductions ${formatINR(lifeClaimRes.totalDeductions)}, Illustrative Payout ${formatINR(lifeClaimRes.estimatedIllustrativePayout)}.`
        : `Health ${claimMode} claim: Bill ${formatINR(mediclaimRes.totalBill)}, Est. Payable ${formatINR(mediclaimRes.estimatedInsurerPayable)}, Out-of-Pocket ${formatINR(mediclaimRes.estimatedUncoveredExpenses)}.`,
      eduNote: calculatorConfig.claimExplanation,
      topic: (isLifeClaim ? 'LIC & Life Insurance' : 'Health & Mediclaim') as
        | 'LIC & Life Insurance'
        | 'Health & Mediclaim',
    };
  }, [
    tab,
    claimMode,
    mediclaimRes,
    mediclaimInput.sumInsured,
    healthRes,
    healthInput,
    lifeRes,
    policies,
    lifeClaimRes,
    calculatorConfig,
  ]);

  const handleDownloadPdf = async () => {
    // The PDF library is only downloaded when someone asks for a report.
    const { downloadCalculationPdf } = await import('../lib/pdfReport.ts');
    logEvent(tab, 'pdf_download', activeMeta.gapBand);
    logEvent(tab, 'completed', activeMeta.gapBand);

    if (tab === 'mediclaim' || (tab === 'claim' && claimMode !== 'life')) {
      downloadCalculationPdf({
        calculatorType: tab,
        headlineLabel: 'Estimated Insurer-Payable Amount',
        headlineValue: formatINR(mediclaimRes.estimatedInsurerPayable),
        summaryRows: [
          { label: 'Total Hospital Bill', value: formatINR(mediclaimRes.totalBill) },
          { label: 'Estimated Eligible Expenses', value: formatINR(mediclaimRes.estimatedEligibleExpenses) },
          { label: 'Non-Payable Expenses', value: formatINR(mediclaimRes.nonPayableExpenses) },
          { label: 'Room-Rent Proportionate Deduction', value: formatINR(mediclaimRes.roomRentDeduction) },
          { label: 'Sub-Limit Deduction', value: formatINR(mediclaimRes.subLimitDeduction) },
          { label: 'Estimated Deductible', value: formatINR(mediclaimRes.estimatedDeductible) },
          { label: 'Estimated Co-Payment', value: formatINR(mediclaimRes.estimatedCoPayment) },
          { label: 'Estimated Out-of-Pocket Expenses', value: formatINR(mediclaimRes.estimatedUncoveredExpenses), highlight: true },
          { label: 'Estimated Insurer-Payable Amount', value: formatINR(mediclaimRes.estimatedInsurerPayable), highlight: true },
          { label: 'Remaining Coverage After Claim', value: formatINR(mediclaimRes.remainingCoverageAfterClaim) },
        ],
        detailRows: [
          { label: 'Policy Sum Insured', value: formatINR(mediclaimInput.sumInsured) },
          { label: 'Room Category Used', value: mediclaimInput.roomCategoryUsed },
          { label: 'Waiting Period / Exclusion Flagged', value: mediclaimInput.hasWaitingPeriodOrExclusion ? 'Yes' : 'No' },
        ],
        notes: mediclaimRes.notes,
        settings,
      });
      return;
    }

    if (tab === 'health') {
      downloadCalculationPdf({
        calculatorType: 'health',
        headlineLabel: 'Illustrative Health Coverage Range',
        headlineValue: `${formatINRShort(healthRes.suggestedMin)} - ${formatINRShort(healthRes.suggestedMax)}`,
        summaryRows: [
          { label: 'Assessment', value: healthRes.assessmentLabel, highlight: true },
          { label: 'Existing Health Cover', value: formatINR(healthRes.existingCoverage) },
          {
            label: 'Estimated Coverage Gap',
            value:
              healthRes.gapMax === 0
                ? 'No gap in range'
                : `${formatINRShort(healthRes.gapMin)} - ${formatINRShort(healthRes.gapMax)}`,
            highlight: true,
          },
          { label: 'City Tier', value: healthInput.cityTier },
          { label: 'Coverage Structure', value: healthInput.coverType },
          { label: 'Protection Level', value: healthInput.protectionLevel },
        ],
        notes: [...healthRes.explanation, ...healthRes.assumptions],
        settings,
      });
      return;
    }

    if (tab === 'life') {
      downloadCalculationPdf({
        calculatorType: 'life',
        headlineLabel: 'Estimated Life Protection Gap',
        headlineValue: formatINR(lifeRes.protectionGap),
        summaryRows: [
          { label: `${lifeRes.baselineMethod} Need`, value: formatINR(lifeRes.baselineNeed) },
          { label: 'Outstanding Loans', value: formatINR(lifeRes.outstandingLoans) },
          { label: 'Children Education Goal', value: formatINR(lifeRes.childrenEducationCost) },
          { label: 'Total Estimated Obligations', value: formatINR(lifeRes.totalObligations), highlight: true },
          { label: 'Existing Life Cover', value: formatINR(lifeRes.existingLifeCover) },
          { label: 'Existing Financial Assets', value: formatINR(lifeRes.existingLiquidAssets) },
          { label: 'Estimated Protection Gap', value: formatINR(lifeRes.protectionGap), highlight: true },
        ],
        notes: lifeRes.assumptions,
        settings,
      });
      return;
    }

    if (tab === 'compare') {
      downloadCalculationPdf({
        calculatorType: 'compare',
        headlineLabel: 'User-Supplied Policies Compared',
        headlineValue: `${policies.length} Polic${policies.length === 1 ? 'y' : 'ies'}`,
        summaryRows: policies.map((p) => ({
          label: `${p.label}${p.insurerName ? ` (${p.insurerName})` : ''}`,
          value: `SI ${formatINRShort(p.sumInsured)} | Ded ${formatINRShort(p.deductible)} | Co-Pay ${p.coPayPercent}%`,
        })),
        detailRows: policies.flatMap((p) => [
          { label: `${p.label} — Room Rent`, value: p.roomRentLimit || 'Not entered' },
          { label: `${p.label} — Waiting Periods`, value: p.waitingPeriodText || 'Not entered' },
          { label: `${p.label} — Restoration / NCB`, value: `${p.restorationBenefit || '—'} / ${p.noClaimBonus || '—'}` },
          { label: `${p.label} — Exclusions`, value: p.exclusions || 'Review policy wording' },
        ]),
        notes: [calculatorConfig.compareExplanation],
        settings,
      });
      return;
    }

    downloadCalculationPdf({
      calculatorType: 'claim',
      headlineLabel: 'Illustrative Life Benefit Payout',
      headlineValue: formatINR(lifeClaimRes.estimatedIllustrativePayout),
      summaryRows: [
        { label: 'Policy Sum Assured', value: formatINR(lifeClaimInput.policySumAssured) },
        { label: 'Vested / Declared Bonus', value: formatINR(lifeClaimInput.declaredBonus) },
        { label: 'Eligible Rider Benefit', value: formatINR(lifeClaimInput.riderBenefit) },
        { label: 'Gross Benefit', value: formatINR(lifeClaimRes.grossBenefit), highlight: true },
        { label: 'Policy Loan / Unpaid Premiums', value: formatINR(lifeClaimRes.totalDeductions) },
        { label: 'Illustrative Payout', value: formatINR(lifeClaimRes.estimatedIllustrativePayout), highlight: true },
      ],
      notes: lifeClaimRes.notes,
      settings,
    });
  };

  const handleCallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCbErr('');
    setCbBusy(true);
    try {
      // Strictly avoid sending raw sensitive medical or financial inputs unless explicitly opted in
      const safeNote = includeSummary
        ? `Calculator: ${CALCULATOR_LABELS[tab]} | Preferred: ${cbMethod} | Result Band: ${activeMeta.gapBand}`
        : `Calculator: ${CALCULATOR_LABELS[tab]} | Preferred: ${cbMethod} (detailed figures kept private for call)`;

      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: cbName,
          phone: cbPhone,
          email: cbEmail,
          topic: activeMeta.topic,
          sourceChannel: `Calculator: ${CALCULATOR_LABELS[tab]}`,
          message: safeNote,
          purposeConsultation,
          purposeFollowup,
          purposeWhatsapp,
          ...utm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save callback request.');
      setCbRef(data.referenceCode);
      logEvent(tab, 'lead_submitted', activeMeta.gapBand);
    } catch (err) {
      setCbErr(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setCbBusy(false);
    }
  };

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello Sushil ji, I tried the ${CALCULATOR_LABELS[tab]} on Secure with Sushil (result band: ${activeMeta.gapBand}) and would like personal guidance.`,
  );

  return (
    <div className="bg-[#FAF8F4]">
      {/* Hero Header */}
      <section className="hero-atmosphere border-b border-[#C9A96E]/25 text-[#FAF8F4]">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-medium tracking-widest text-[#DFC48C]">
              Interactive Protection Suite · Secure with Sushil
            </p>
            <h1 className="font-display text-3xl font-normal leading-tight sm:text-5xl">
              Smart Insurance &amp; Mediclaim Calculator
            </h1>
            <p className="text-base text-slate-300">
              Understand Your Coverage. Estimate Your Protection. Make Informed Decisions.
            </p>
          </div>

          {/* Tab Navigation */}
          <div
            className="mt-9 flex gap-2 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Calculator tools"
          >
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors sm:text-sm ${
                    active
                      ? 'border-[#C9A96E] bg-[#C9A96E] text-[#081020]'
                      : 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-[#C9A96E]/55 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.short}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Calculator Workspace */}
      <section className="mx-auto max-w-6xl space-y-10 px-5 py-12 sm:px-8">
        {tab === 'compare' ? (
          <div className="space-y-8">
            <CalculatorScene3D
              mode="compare"
              primaryRatio={activeMeta.ratio}
              secondaryRatio={activeMeta.secondaryRatio}
              caption={activeMeta.caption}
            />
            <PolicyComparisonTool policies={policies} onChange={setPolicies} />
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: Inputs Card */}
            <div className="space-y-6 lg:col-span-6">
              <div className="rounded-2xl border border-[#162033]/12 bg-white p-6 shadow-sm sm:p-7">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-normal text-[#162033]">
                      {CALCULATOR_LABELS[tab]}
                    </h2>
                    <p className="mt-1 text-xs text-[#526075]">{activeMeta.eduNote}</p>
                  </div>
                </div>

                {tab === 'claim' && (
                  <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-lg bg-[#F1EFEA] p-1">
                    {[
                      { id: 'cashless', label: 'Cashless Health' },
                      { id: 'reimbursement', label: 'Reimbursement' },
                      { id: 'life', label: 'Life Benefit' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setClaimMode(m.id as 'cashless' | 'reimbursement' | 'life')}
                        className={`rounded-md px-2 py-2 text-xs font-medium transition-colors ${
                          claimMode === m.id
                            ? 'bg-[#081020] text-[#DFC48C]'
                            : 'text-[#465469] hover:text-[#162033]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}

                {tab === 'mediclaim' && (
                  <MediclaimInputs value={mediclaimInput} onChange={setMediclaimInput} />
                )}
                {tab === 'health' && (
                  <HealthCoverageInputs value={healthInput} onChange={setHealthInput} />
                )}
                {tab === 'life' && <LifeNeedsInputs value={lifeInput} onChange={setLifeInput} />}
                {tab === 'claim' &&
                  (claimMode === 'life' ? (
                    <LifeClaimInputs value={lifeClaimInput} onChange={setLifeClaimInput} />
                  ) : (
                    <MediclaimInputs value={mediclaimInput} onChange={setMediclaimInput} />
                  ))}
              </div>
            </div>

            {/* Right: Live 3D Visual + Animated Results */}
            <div className="space-y-6 lg:col-span-6">
              <CalculatorScene3D
                mode={tab}
                primaryRatio={activeMeta.ratio}
                caption={activeMeta.caption}
              />

              {tab === 'mediclaim' && <MediclaimResults result={mediclaimRes} />}
              {tab === 'health' && <HealthCoverageResults result={healthRes} />}
              {tab === 'life' && <LifeNeedsResults result={lifeRes} />}
              {tab === 'claim' &&
                (claimMode === 'life' ? (
                  <LifeClaimResults result={lifeClaimRes} />
                ) : (
                  <MediclaimResults result={mediclaimRes} />
                ))}
            </div>
          </div>
        )}

        {/* Personal Consultation Conversion Card */}
        <div className="rounded-2xl border border-[#C9A96E]/40 bg-[#F1EFEA] p-7 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-medium tracking-widest text-[#A8884E]">Next Step</p>
              <h3 className="font-display text-2xl font-normal text-[#162033] sm:text-3xl">
                Want to Understand Your Insurance Better?
              </h3>
              <p className="text-sm text-[#465469]">
                Speak with {settings.advisorName} for Personal Guidance — unhurried, plain-English
                review of your existing policies and real claim-time clauses.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="inline-flex items-center gap-2 rounded-md bg-[#081020] px-5 py-3 text-xs font-semibold text-[#FAF8F4] hover:bg-[#13223D]"
              >
                <span>Book an Initial Consultation</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#DFC48C]" />
              </button>

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-5 py-3 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp Sushil</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setCbRef(null);
                  setCbErr('');
                  setCallbackOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-md border border-[#162033]/25 bg-white px-5 py-3 text-xs font-semibold text-[#162033] hover:border-[#C9A96E]"
              >
                <span>Request a Callback</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 rounded-md border border-[#C9A96E]/60 bg-white px-5 py-3 text-xs font-semibold text-[#162033] hover:bg-[#FAF8F4]"
              >
                <Download className="h-3.5 w-3.5 text-[#A8884E]" />
                <span>Download My Calculation Report</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mandatory Verbatim Disclaimer */}
        <div className="rounded-xl border border-[#162033]/12 bg-white px-6 py-4 text-xs leading-relaxed text-[#526075]">
          <strong className="text-[#162033]">Important Disclaimer:</strong> {CALCULATOR_DISCLAIMER}
        </div>
      </section>

      {/* Consent-Based Callback Modal */}
      {callbackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/65 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#C9A96E]/35 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#162033]/10 pb-4">
              <div>
                <p className="text-xs font-medium text-[#A8884E]">{CALCULATOR_LABELS[tab]}</p>
                <h3 className="font-display text-2xl text-[#162033]">Request a Callback</h3>
              </div>
              <button
                type="button"
                onClick={() => setCallbackOpen(false)}
                className="rounded-md border border-[#162033]/15 p-1.5"
                aria-label="Close callback form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {cbRef ? (
              <div className="space-y-4 py-6">
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-display text-xl text-[#162033]">Callback Request Saved</span>
                </div>
                <p className="text-sm text-[#465469]">
                  Reference: <strong className="font-mono">{cbRef}</strong>. Sushil Madan will reach
                  out via {cbMethod} during advisory hours.
                </p>
                <button
                  type="button"
                  onClick={() => setCallbackOpen(false)}
                  className="rounded-md bg-[#081020] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4]"
                >
                  Return to Calculator
                </button>
              </div>
            ) : (
              <form onSubmit={handleCallbackSubmit} className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Full name"
                    value={cbName}
                    onChange={(e) => setCbName(e.target.value)}
                    className="rounded-lg border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    type="tel"
                    placeholder="Mobile number (+91)"
                    value={cbPhone}
                    onChange={(e) => setCbPhone(e.target.value)}
                    className="rounded-lg border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={cbEmail}
                    onChange={(e) => setCbEmail(e.target.value)}
                    className="rounded-lg border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm"
                  />
                  <select
                    value={cbMethod}
                    onChange={(e) => setCbMethod(e.target.value)}
                    className="rounded-lg border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm"
                  >
                    <option>Phone Call</option>
                    <option>WhatsApp Message</option>
                    <option>Video Call</option>
                  </select>
                </div>

                <label className="flex items-start gap-2.5 rounded-lg bg-[#FAF8F4] p-3 text-xs leading-relaxed text-[#465469]">
                  <input
                    type="checkbox"
                    checked={includeSummary}
                    onChange={(e) => setIncludeSummary(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#081020]"
                  />
                  <span>
                    Optional: Share only my general result band ({activeMeta.gapBand}). Detailed
                    income, loan, or medical bill figures are never sent automatically.
                  </span>
                </label>

                <ConsentFormFields
                  purposeConsultation={purposeConsultation}
                  purposeFollowup={purposeFollowup}
                  purposeWhatsapp={purposeWhatsapp}
                  onChange={(n) => {
                    if (n.purposeConsultation !== undefined)
                      setPurposeConsultation(n.purposeConsultation);
                    if (n.purposeFollowup !== undefined) setPurposeFollowup(n.purposeFollowup);
                    if (n.purposeWhatsapp !== undefined) setPurposeWhatsapp(n.purposeWhatsapp);
                  }}
                  onNavigate={(r) => {
                    setCallbackOpen(false);
                    onNavigate(r);
                  }}
                />

                {cbErr && (
                  <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {cbErr}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={cbBusy}
                  className="w-full rounded-md bg-[#C9A96E] px-5 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C] disabled:opacity-60"
                >
                  {cbBusy ? 'Submitting…' : 'Submit Callback Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
