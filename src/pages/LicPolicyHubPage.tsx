import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Layers,
  MessageCircle,
  Scale,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  LIC_CATEGORIES,
  LIC_INDEPENDENT_DISCLAIMER,
  LIC_OBJECTIVES,
  LIC_OFFICIAL_SOURCES,
  computeVerifiedStructuralIllustration,
  matchLicPolicies,
  type LicCategory,
  type LicObjective,
  type LicPolicyRecord,
  type PolicyFinderInput,
} from '../shared/licPolicies.ts';
import {
  buildWhatsAppUrl,
  type PracticeSettings,
  type RouteId,
  type UtmParams,
} from '../shared/types.ts';
import { formatINR } from '../shared/calculators.ts';
import { LicScene3D } from '../components/LazyScenes.tsx';
import { LicPolicyDetailModal } from '../components/LicPolicyDetailModal.tsx';
import { ConsentFormFields } from '../components/ConsentFormFields.tsx';

type HubTab = 'catalogue' | 'finder' | 'calculator' | 'compare';

interface LicPolicyHubPageProps {
  policies: LicPolicyRecord[];
  settings: PracticeSettings;
  utm: UtmParams;
  onNavigate: (route: RouteId) => void;
}

const COMPARE_ROWS: Array<{ key: keyof LicPolicyRecord; label: string }> = [
  { key: 'planNumber', label: 'Plan Number' },
  { key: 'uin', label: 'UIN' },
  { key: 'availabilityStatus', label: 'Sales Availability' },
  { key: 'category', label: 'Policy Category' },
  { key: 'shortSummary', label: 'Policy Purpose' },
  { key: 'deathBenefits', label: 'Protection / Death Benefits' },
  { key: 'maturityBenefits', label: 'Savings / Maturity Benefits' },
  { key: 'premiumPaymentTerm', label: 'Premium Payment Structure' },
  { key: 'policyTerm', label: 'Policy Term' },
  { key: 'guaranteedBenefits', label: 'Guaranteed Additions / Benefits' },
  { key: 'bonusEligibility', label: 'Bonus Structure' },
  { key: 'riders', label: 'Optional Riders' },
  { key: 'minEntryAge', label: 'Minimum Entry Age' },
  { key: 'surrenderConditions', label: 'Liquidity & Surrender' },
  { key: 'limitations', label: 'Important Limitations' },
];

export function LicPolicyHubPage({
  policies,
  settings,
  utm,
  onNavigate,
}: LicPolicyHubPageProps) {
  const [tab, setTab] = useState<HubTab>('catalogue');
  const [launchFilter, setLaunchFilter] = useState<'All' | '2026' | 'Recent'>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | LicCategory>('All');
  const [search, setSearch] = useState('');

  const [detailPolicy, setDetailPolicy] = useState<LicPolicyRecord | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>(() =>
    policies.slice(0, 2).map((p) => p.id),
  );

  // Finder state
  const [finder, setFinder] = useState<PolicyFinderInput>({
    age: 34,
    objectives: ['Family financial security', 'Savings'],
    budgetLabel: '₹50,000 – ₹1,00,000 / year',
    goalAmount: 1500000,
    frequency: 'Any',
    scope: 'Couple / Family',
    wantsRegularIncome: false,
  });

  // Calculator state
  const [calcPolicyId, setCalcPolicyId] = useState<number>(() => policies[1]?.id ?? policies[0]?.id ?? 1);
  const [calcAge, setCalcAge] = useState(35);
  const [calcGender, setCalcGender] = useState<'Female' | 'Male' | 'Other'>('Female');
  const [calcSumAssured, setCalcSumAssured] = useState(1000000);
  const [calcTerm, setCalcTerm] = useState(15);
  const [calcPpt, setCalcPpt] = useState(10);
  const [calcFrequency, setCalcFrequency] = useState<'Yearly' | 'Half-Yearly' | 'Quarterly' | 'Monthly' | 'Single'>('Yearly');
  const [calcRidersNote, setCalcRidersNote] = useState('None selected');

  // Enquiry / Callback modal state
  const [enquiryPolicy, setEnquiryPolicy] = useState<LicPolicyRecord | null>(null);
  const [enqName, setEnqName] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqMode, setEnqMode] = useState('Phone Call');
  const [purposeConsultation, setPurposeConsultation] = useState(false);
  const [purposeWhatsapp, setPurposeWhatsapp] = useState(false);
  const [purposeFollowup, setPurposeFollowup] = useState(false);
  const [enqBusy, setEnqBusy] = useState(false);
  const [enqErr, setEnqErr] = useState('');
  const [enqRef, setEnqRef] = useState<string | null>(null);

  const visiblePolicies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return policies.filter((p) => {
      if (launchFilter !== 'All' && p.launchGroup !== launchFilter) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.planNumber.toLowerCase().includes(q) ||
        p.uin.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortSummary.toLowerCase().includes(q)
      );
    });
  }, [policies, launchFilter, categoryFilter, search]);

  const finderMatches = useMemo(
    () => matchLicPolicies(policies, finder),
    [policies, finder],
  );

  const activeCalcPolicy = useMemo(
    () => policies.find((p) => p.id === calcPolicyId) ?? policies[0] ?? null,
    [policies, calcPolicyId],
  );

  const structuralResult = useMemo(() => {
    if (!activeCalcPolicy) return null;
    return computeVerifiedStructuralIllustration(activeCalcPolicy, calcSumAssured, calcTerm);
  }, [activeCalcPolicy, calcSumAssured, calcTerm]);

  const comparedPolicies = useMemo(
    () => compareIds.map((id) => policies.find((p) => p.id === id)).filter(Boolean) as LicPolicyRecord[],
    [compareIds, policies],
  );

  const toggleCompare = (policy: LicPolicyRecord) => {
    setCompareIds((prev) => {
      if (prev.includes(policy.id)) return prev.filter((id) => id !== policy.id);
      if (prev.length >= 3) return [...prev.slice(1), policy.id];
      return [...prev, policy.id];
    });
  };

  const toggleObjective = (obj: LicObjective) => {
    setFinder((prev) => ({
      ...prev,
      objectives: prev.objectives.includes(obj)
        ? prev.objectives.filter((o) => o !== obj)
        : [...prev.objectives, obj],
    }));
  };

  const openEnquiry = (policy: LicPolicyRecord) => {
    setDetailPolicy(null);
    setEnquiryPolicy(policy);
    setEnqRef(null);
    setEnqErr('');
  };

  const openCalculatorFor = (policy: LicPolicyRecord) => {
    setDetailPolicy(null);
    setCalcPolicyId(policy.id);
    setTab('calculator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryPolicy) return;
    setEnqBusy(true);
    setEnqErr('');
    try {
      const topic =
        enquiryPolicy.category === 'Health & Cancer Cover'
          ? 'Health & Mediclaim'
          : 'LIC & Life Insurance';
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: enqName,
          phone: enqPhone,
          email: enqEmail,
          topic,
          sourceChannel: `LIC Policy Hub: Plan ${enquiryPolicy.planNumber || enquiryPolicy.name}`,
          message: `Policy: ${enquiryPolicy.name} (Plan ${enquiryPolicy.planNumber || '—'}, UIN ${enquiryPolicy.uin || 'Verify'}) | Preferred: ${enqMode}`,
          purposeConsultation,
          purposeFollowup,
          purposeWhatsapp,
          licPolicyId: enquiryPolicy.id,
          ...utm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit enquiry.');
      setEnqRef(data.referenceCode);
    } catch (err) {
      setEnqErr(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setEnqBusy(false);
    }
  };

  const waGeneralUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello Sushil ji, I was exploring the LIC Policy Hub on Secure with Sushil and would like personal guidance.',
  );

  const count2026 = policies.filter((p) => p.launchGroup === '2026').length;
  const countRecent = policies.filter((p) => p.launchGroup === 'Recent').length;

  return (
    <div className="bg-[#FAF8F4]">
      {/* Hero */}
      <section className="hero-atmosphere border-b border-[#C9A96E]/25 text-[#FAF8F4]">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:py-16">
          <div className="space-y-4 lg:col-span-7">
            <p className="text-xs font-medium tracking-widest text-[#DFC48C]">
              Independent LIC Discovery Centre · Secure with Sushil
            </p>
            <h1 className="font-display text-3xl font-normal leading-tight sm:text-5xl">
              LIC Policy Hub
            </h1>
            <p className="font-display text-lg text-[#DFC48C]">
              Explore. Understand. Compare.
            </p>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Discover LIC Plans. Understand Your Benefits. Choose With Confidence.
              Every listing shows its UIN, last verification date, and plain-English limitations.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-300">
              <span className="rounded border border-[#C9A96E]/35 bg-[#C9A96E]/10 px-3 py-1.5 text-[#DFC48C]">
                {count2026} Plans (2026 Launches)
              </span>
              <span className="rounded border border-white/15 bg-white/5 px-3 py-1.5">
                {countRecent} Recent Launches
              </span>
              <span className="rounded border border-white/15 bg-white/5 px-3 py-1.5">
                Independent Educational Platform
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <LicScene3D
              mode={tab}
              metricRatio={Math.min(1, calcSumAssured / 5000000)}
              count={Math.max(1, comparedPolicies.length)}
              caption={
                tab === 'catalogue'
                  ? `Showing ${visiblePolicies.length} LIC plans with UIN & verification date`
                  : tab === 'finder'
                    ? `${finderMatches.length} plans matched your stated objectives`
                    : tab === 'calculator'
                      ? `Sum Assured input: ${formatINR(calcSumAssured)} · Term: ${calcTerm} yrs`
                      : `Comparing ${comparedPolicies.length} of 3 policies side by side`
              }
            />
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-6xl px-5 pb-6 sm:px-8">
          <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="LIC Policy Hub sections">
            {[
              { id: 'catalogue' as HubTab, label: 'Explore Plans', icon: Layers },
              { id: 'finder' as HubTab, label: 'Smart Policy Finder', icon: Compass },
              { id: 'calculator' as HubTab, label: 'Premium & Benefit Calculator', icon: Calculator },
              { id: 'compare' as HubTab, label: `Compare (${comparedPolicies.length}/3)`, icon: Scale },
            ].map((item) => {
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
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-6xl space-y-10 px-5 py-12 sm:px-8">
        {/* ---------------- TAB 1: CATALOGUE ---------------- */}
        {tab === 'catalogue' && (
          <div className="space-y-7">
            {/* Search & Filters */}
            <div className="rounded-2xl border border-[#162033]/12 bg-white p-5 shadow-sm space-y-4">
              <div className="grid gap-4 md:grid-cols-12">
                <div className="relative md:col-span-5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search plan name, number (e.g. 883), or UIN…"
                    className="w-full rounded-lg border border-[#162033]/20 bg-[#FAF8F4] py-2.5 pl-9 pr-3 text-sm text-[#162033] focus:border-[#C9A96E] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 md:col-span-4">
                  {(['All', '2026', 'Recent'] as const).map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setLaunchFilter(grp)}
                      className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                        launchFilter === grp
                          ? 'border-[#081020] bg-[#081020] text-[#DFC48C]'
                          : 'border-[#162033]/15 bg-[#FAF8F4] text-[#465469] hover:border-[#C9A96E]'
                      }`}
                    >
                      {grp === 'All' ? 'All Plans' : grp === '2026' ? '2026 Launches' : 'Recent Launches'}
                    </button>
                  ))}
                </div>
                <div className="md:col-span-3">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as 'All' | LicCategory)}
                    className="w-full rounded-lg border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2.5 text-xs font-medium text-[#162033] focus:border-[#C9A96E] focus:outline-none"
                  >
                    <option value="All">All Categories</option>
                    {LIC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526075]">
                <span>
                  Showing <strong>{visiblePolicies.length}</strong> plan{visiblePolicies.length === 1 ? '' : 's'}. Availability should always be confirmed against official LIC channels before purchasing.
                </span>
                <div className="flex flex-wrap gap-3">
                  {LIC_OFFICIAL_SOURCES.map((s) => (
                    <a
                      key={s.url}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#A8884E] underline hover:text-[#162033]"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Policy Grid */}
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visiblePolicies.map((policy) => {
                const compared = compareIds.includes(policy.id);
                const badgeStyle =
                  policy.availabilityStatus === 'Close-Ended (Limited Window)'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : policy.availabilityStatus === 'Withdrawn / Discontinued'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : policy.availabilityStatus === 'Available for Sale'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-sky-50 text-sky-800 border-sky-200';

                return (
                  <article
                    key={policy.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#162033]/12 bg-white p-6 shadow-sm transition-colors hover:border-[#C9A96E]/70"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="rounded bg-[#081020] px-2 py-0.5 font-mono text-[#DFC48C]">
                          Plan {policy.planNumber || '—'}
                        </span>
                        <span className={`rounded border px-2 py-0.5 font-medium ${badgeStyle}`}>
                          {policy.availabilityStatus}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-xl font-normal text-[#162033]">
                          {policy.name}
                        </h3>
                        <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                          UIN: {policy.uin || 'Verify'} · {policy.category}
                        </p>
                      </div>

                      <p className="text-xs leading-relaxed text-[#465469]">
                        {policy.shortSummary}
                      </p>

                      {policy.category === 'ULIP (Market-Linked)' && (
                        <div className="flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>Market-linked ULIP — returns not guaranteed.</span>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 text-[11px] text-[#526075]">
                        <CalendarCheck className="h-3.5 w-3.5 text-[#A8884E]" />
                        <span>Verified: {policy.lastVerifiedDate}</span>
                        {policy.launchDate && <span>· Launched {policy.launchDate}</span>}
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#162033]/8 pt-4 text-xs">
                      <button
                        type="button"
                        onClick={() => setDetailPolicy(policy)}
                        className="rounded-md bg-[#081020] px-3 py-2 font-semibold text-[#FAF8F4] hover:bg-[#142544]"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openEnquiry(policy)}
                        className="rounded-md bg-[#C9A96E] px-3 py-2 font-semibold text-[#081020] hover:bg-[#DFC48C]"
                      >
                        Enquire
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCompare(policy)}
                        className={`rounded-md border px-3 py-1.5 font-medium ${
                          compared
                            ? 'border-emerald-500/50 bg-emerald-50 text-emerald-800'
                            : 'border-[#162033]/15 text-[#465469] hover:border-[#C9A96E]'
                        }`}
                      >
                        {compared ? 'In Compare ✓' : '+ Compare'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openCalculatorFor(policy)}
                        className="rounded-md border border-[#162033]/15 px-3 py-1.5 font-medium text-[#465469] hover:border-[#C9A96E]"
                      >
                        Calculate
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {visiblePolicies.length === 0 && (
              <div className="rounded-2xl border border-[#162033]/12 bg-white p-10 text-center text-sm text-[#526075]">
                No LIC policies match your current search or filter. Try clearing the search box.
              </div>
            )}
          </div>
        )}

        {/* ---------------- TAB 2: SMART POLICY FINDER ---------------- */}
        {tab === 'finder' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#162033]/12 bg-white p-6 shadow-sm space-y-5 lg:col-span-5">
              <div>
                <h2 className="font-display text-2xl text-[#162033]">Smart LIC Policy Finder</h2>
                <p className="mt-1 text-xs text-[#526075]">
                  Select your priorities to explore relevant LIC policy categories. This tool never
                  automatically recommends purchasing any plan.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">Your Age</label>
                  <input
                    type="number"
                    min={18}
                    max={80}
                    value={finder.age}
                    onChange={(e) => setFinder({ ...finder, age: Number(e.target.value) || 18 })}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Objective Scope
                  </label>
                  <select
                    value={finder.scope}
                    onChange={(e) =>
                      setFinder({
                        ...finder,
                        scope: e.target.value as PolicyFinderInput['scope'],
                      })
                    }
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                  >
                    <option value="Individual">Individual</option>
                    <option value="Couple / Family">Couple / Family</option>
                    <option value="Any">Either</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-[#3B485C]">
                  Main Financial Objectives (select all that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {LIC_OBJECTIVES.map((obj) => {
                    const active = finder.objectives.includes(obj);
                    return (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => toggleObjective(obj)}
                        className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-[#C9A96E] bg-[#081020] text-[#DFC48C]'
                            : 'border-[#162033]/15 bg-[#FAF8F4] text-[#465469] hover:border-[#C9A96E]'
                        }`}
                      >
                        {obj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Budget Range
                  </label>
                  <select
                    value={finder.budgetLabel}
                    onChange={(e) => setFinder({ ...finder, budgetLabel: e.target.value })}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                  >
                    <option>Under ₹25,000 / year</option>
                    <option>₹25,000 – ₹50,000 / year</option>
                    <option>₹50,000 – ₹1,00,000 / year</option>
                    <option>₹1,00,000+ / year or lump sum</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Preferred Payment Style
                  </label>
                  <select
                    value={finder.frequency}
                    onChange={(e) =>
                      setFinder({
                        ...finder,
                        frequency: e.target.value as PolicyFinderInput['frequency'],
                      })
                    }
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                  >
                    <option value="Any">Open to all</option>
                    <option value="Single">Single Premium (one-time)</option>
                    <option value="Limited">Limited Premium</option>
                    <option value="Regular">Regular Premium</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 items-end">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Desired Goal / Cover (₹)
                  </label>
                  <input
                    type="number"
                    step={100000}
                    min={0}
                    value={finder.goalAmount}
                    onChange={(e) =>
                      setFinder({ ...finder, goalAmount: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <label className="flex items-center gap-2 rounded-md border border-[#162033]/12 bg-[#FAF8F4] px-3 py-2.5 text-xs text-[#3B485C]">
                  <input
                    type="checkbox"
                    checked={finder.wantsRegularIncome}
                    onChange={(e) => setFinder({ ...finder, wantsRegularIncome: e.target.checked })}
                    className="accent-[#081020]"
                  />
                  <span>Need regular/retirement income</span>
                </label>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-[#C9A96E]/35 bg-[#F1EFEA] px-5 py-3.5 text-xs text-[#3B485C]">
                <strong>Educational Matching Only:</strong> These LIC plans align with the
                categories you selected above. Always book a personal consultation to verify
                eligibility, exact brochures, and suitability.
              </div>

              {finderMatches.map(({ policy, matchReasons }) => (
                <div
                  key={policy.id}
                  className="rounded-2xl border border-[#162033]/12 bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] text-[#A8884E]">
                        Plan {policy.planNumber} · UIN {policy.uin}
                      </span>
                      <h3 className="font-display text-xl text-[#162033]">{policy.name}</h3>
                    </div>
                    <span className="rounded border border-[#162033]/15 bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] text-[#465469]">
                      {policy.category}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-[#3B485C]">
                    <p className="font-semibold text-[#162033]">Why it appeared:</p>
                    <ul className="list-disc space-y-0.5 pl-4">
                      {matchReasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg bg-[#F1EFEA] px-3.5 py-2.5 text-[11px] text-[#526075]">
                    <strong className="text-[#162033]">Important limitation:</strong>{' '}
                    {policy.limitations}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDetailPolicy(policy)}
                      className="rounded-md bg-[#081020] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#142544]"
                    >
                      Inspect Full Terms
                    </button>
                    <button
                      type="button"
                      onClick={() => openEnquiry(policy)}
                      className="rounded-md bg-[#C9A96E] px-3.5 py-2 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C]"
                    >
                      Discuss With Sushil
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(policy)}
                      className="rounded-md border border-[#162033]/20 px-3.5 py-2 text-xs font-medium text-[#162033] hover:border-[#C9A96E]"
                    >
                      {compareIds.includes(policy.id) ? 'In Compare ✓' : 'Add to Compare'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ---------------- TAB 3: PREMIUM & BENEFIT CALCULATOR ---------------- */}
        {tab === 'calculator' && activeCalcPolicy && structuralResult && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#162033]/12 bg-white p-6 shadow-sm space-y-5 lg:col-span-6">
              <div>
                <h2 className="font-display text-2xl text-[#162033]">
                  LIC Premium &amp; Benefit Calculator
                </h2>
                <p className="mt-1 text-xs text-[#526075]">
                  Displays ONLY verified structural benefit rules. Official tabular premiums are
                  never invented or guessed.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                  Select LIC Policy
                </label>
                <select
                  value={calcPolicyId}
                  onChange={(e) => setCalcPolicyId(Number(e.target.value))}
                  className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2.5 text-sm font-medium text-[#162033]"
                >
                  {policies.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.planNumber ? `(Plan ${p.planNumber})` : ''}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#526075]">{activeCalcPolicy.genderRuleNote}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">Age</label>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={calcAge}
                    onChange={(e) => setCalcAge(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                {activeCalcPolicy.planNumber === '881' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                      Gender (Official Rule)
                    </label>
                    <select
                      value={calcGender}
                      onChange={(e) => setCalcGender(e.target.value as 'Female' | 'Male' | 'Other')}
                      className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                    >
                      <option value="Female">Female (Eligible)</option>
                      <option value="Male">Male (Check Plan 881 rules)</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Sum Assured / Cover (₹)
                  </label>
                  <input
                    type="number"
                    step={100000}
                    min={0}
                    value={calcSumAssured}
                    onChange={(e) => setCalcSumAssured(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Policy Term (Years)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={calcTerm}
                    onChange={(e) => setCalcTerm(Math.max(1, Math.min(40, Number(e.target.value))))}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Premium Payment Term (Years)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={calcPpt}
                    onChange={(e) => setCalcPpt(Math.max(1, Math.min(40, Number(e.target.value))))}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Premium Frequency
                  </label>
                  <select
                    value={calcFrequency}
                    onChange={(e) =>
                      setCalcFrequency(e.target.value as typeof calcFrequency)
                    }
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                  >
                    <option value="Single">Single Premium</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Half-Yearly">Half-Yearly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Riders to Discuss (optional)
                  </label>
                  <input
                    type="text"
                    value={calcRidersNote}
                    onChange={(e) => setCalcRidersNote(e.target.value)}
                    placeholder="e.g., Accidental Benefit Rider, Term Rider"
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-6">
              {/* Official Calculation Status Card */}
              <div className="rounded-2xl border border-[#C9A96E]/40 bg-[#081020] p-6 text-[#FAF8F4] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#DFC48C]">
                    {activeCalcPolicy.name} · Plan {activeCalcPolicy.planNumber}
                  </span>
                  <span className="rounded border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-amber-200">
                    Official Rate Table Unavailable
                  </span>
                </div>

                <div>
                  <div className="text-xs text-slate-400">Estimated Premium</div>
                  <div className="mt-1 font-display text-2xl text-white">
                    Official Quote Required
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {structuralResult.premiumStatusText}
                  </p>
                </div>

                <div className="grid gap-3 border-t border-white/10 pt-4 text-xs sm:grid-cols-2">
                  <div>
                    <div className="text-slate-400">Basic Sum Assured Entered</div>
                    <div className="mt-0.5 font-semibold text-[#DFC48C] tabular-nums">
                      {formatINR(calcSumAssured)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Schedule Entered</div>
                    <div className="mt-0.5 font-semibold text-white">
                      {calcTerm} yrs · {calcFrequency} ({calcPpt} yr PPT)
                    </div>
                  </div>
                </div>

                {structuralResult.guaranteedAdditionsTotal !== null && (
                  <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Verified Structural Guaranteed Additions Illustration</span>
                    </div>
                    <div className="mt-1 font-display text-2xl text-white tabular-nums">
                      {formatINR(structuralResult.guaranteedAdditionsTotal)}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openEnquiry(activeCalcPolicy)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#C9A96E] px-4 py-2.5 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C]"
                  >
                    <span>Request Official LIC Quotation</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {waGeneralUrl && (
                    <a
                      href={buildWhatsAppUrl(
                        settings.whatsappNumber,
                        `Hello Sushil ji, please share an official LIC quotation for ${activeCalcPolicy.name} (Plan ${activeCalcPolicy.planNumber}), Age ${calcAge}, Sum Assured ${formatINR(calcSumAssured)}, Term ${calcTerm} yrs, ${calcFrequency}.`,
                      ) || waGeneralUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#C9A96E]/50 px-4 py-2.5 text-xs font-semibold text-[#DFC48C] hover:bg-[#C9A96E]/10"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp Quotation Request</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Benefit Breakdown & Assumptions */}
              <div className="rounded-2xl border border-[#162033]/12 bg-white p-6 space-y-4 text-xs text-[#3B485C]">
                <div>
                  <h3 className="font-semibold text-[#162033]">Illustrative Structural Notes</h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 leading-relaxed">
                    {structuralResult.verifiedNotes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-[#162033]">Death Benefit Explanation</h3>
                  <p className="mt-1 leading-relaxed">{structuralResult.deathBenefitSummary}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#162033]">Assumptions Displayed</h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 leading-relaxed text-[#526075]">
                    {structuralResult.assumptions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 4: COMPARE POLICIES ---------------- */}
        {tab === 'compare' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#162033]/12 bg-white p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl text-[#162033]">
                    Compare Up to 3 LIC Policies
                  </h2>
                  <p className="text-xs text-[#526075]">
                    Highlights factual structural differences only. No policy is labelled as
                    universally “best” — suitability depends on your personal objectives.
                  </p>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {[0, 1, 2].map((slot) => {
                  const selectedId = compareIds[slot] ?? '';
                  return (
                    <div key={slot}>
                      <label className="mb-1 block text-[11px] font-medium text-[#526075]">
                        Policy Slot {slot + 1}
                      </label>
                      <select
                        value={selectedId}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setCompareIds((prev) => {
                            const next = [...prev];
                            if (!val) {
                              next.splice(slot, 1);
                            } else {
                              next[slot] = val;
                            }
                            return Array.from(new Set(next)).slice(0, 3);
                          });
                        }}
                        className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#162033]"
                      >
                        <option value="">— Select LIC Policy —</option>
                        {policies.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Plan {p.planNumber})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            {comparedPolicies.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-[#162033]/12 bg-white shadow-sm">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#C9A96E]/30 bg-[#081020] text-[#FAF8F4]">
                      <th className="w-52 px-4 py-4 font-semibold text-[#DFC48C]">Dimension</th>
                      {comparedPolicies.map((p) => (
                        <th key={p.id} className="px-4 py-4">
                          <div className="font-display text-base font-normal text-white">
                            {p.name}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-[#DFC48C]">
                            Plan {p.planNumber} · {p.uin}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#162033]/8">
                    {COMPARE_ROWS.map((row) => {
                      const vals = comparedPolicies.map((p) => String(p[row.key] || 'Verify brochure'));
                      const differs = new Set(vals).size > 1;
                      return (
                        <tr
                          key={row.key}
                          className={differs ? 'bg-[#C9A96E]/[0.06]' : 'bg-white'}
                        >
                          <td className="px-4 py-3 font-semibold text-[#162033] align-top">
                            {row.label}
                            {differs && (
                              <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#C9A96E]" title="Values differ across selected plans" />
                            )}
                          </td>
                          {vals.map((val, idx) => (
                            <td
                              key={`${row.key}-${idx}`}
                              className="px-4 py-3 leading-relaxed text-[#3B485C] align-top"
                            >
                              {val}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Independent Advisory Disclaimer (Required Verbatim) */}
        <div className="rounded-xl border border-[#162033]/12 bg-[#F1EFEA] px-6 py-4 text-xs leading-relaxed text-[#465469]">
          <strong className="text-[#162033]">Important Disclosure:</strong>{' '}
          {LIC_INDEPENDENT_DISCLAIMER}
        </div>
      </section>

      {/* Policy Detail Modal */}
      {detailPolicy && (
        <LicPolicyDetailModal
          policy={detailPolicy}
          settings={settings}
          isCompared={compareIds.includes(detailPolicy.id)}
          onClose={() => setDetailPolicy(null)}
          onEnquire={openEnquiry}
          onCalculate={openCalculatorFor}
          onToggleCompare={toggleCompare}
          onBook={() => {
            setDetailPolicy(null);
            onNavigate('book');
          }}
        />
      )}

      {/* Policy Enquiry / Callback Modal */}
      {enquiryPolicy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#C9A96E]/40 bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setEnquiryPolicy(null)}
              aria-label="Close enquiry modal"
              className="absolute right-4 top-4 rounded-md p-1.5 text-[#526075] hover:text-[#162033]"
            >
              <X className="h-5 w-5" />
            </button>

            {enqRef ? (
              <div className="space-y-4 py-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <h3 className="font-display text-2xl text-[#162033]">Enquiry Recorded</h3>
                <p className="text-sm text-[#465469]">
                  Reference: <strong className="font-mono text-[#162033]">{enqRef}</strong>. Sushil
                  Madan will contact you regarding{' '}
                  <strong>{enquiryPolicy.name}</strong> during advisory hours.
                </p>
                <button
                  type="button"
                  onClick={() => setEnquiryPolicy(null)}
                  className="rounded-md bg-[#081020] px-6 py-2.5 text-xs font-semibold text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-4">
                <div>
                  <p className="text-[11px] font-medium text-[#A8884E]">
                    LIC Policy Hub Enquiry · Plan {enquiryPolicy.planNumber || '—'}
                  </p>
                  <h3 className="font-display text-2xl text-[#162033]">{enquiryPolicy.name}</h3>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">Full Name *</label>
                  <input
                    required
                    value={enqName}
                    onChange={(e) => setEnqName(e.target.value)}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                      Mobile Number *
                    </label>
                    <input
                      required
                      value={enqPhone}
                      onChange={(e) => setEnqPhone(e.target.value)}
                      placeholder="+91 98xxxxxxxx"
                      className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                      Email (optional)
                    </label>
                    <input
                      type="email"
                      value={enqEmail}
                      onChange={(e) => setEnqEmail(e.target.value)}
                      className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">
                    Consultation Preference
                  </label>
                  <select
                    value={enqMode}
                    onChange={(e) => setEnqMode(e.target.value)}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm"
                  >
                    <option>Phone Call</option>
                    <option>WhatsApp Consultation</option>
                    <option>Video Call</option>
                    <option>In-Person Meeting</option>
                  </select>
                </div>

                <ConsentFormFields
                  purposeConsultation={purposeConsultation}
                  purposeFollowup={purposeFollowup}
                  purposeWhatsapp={purposeWhatsapp}
                  onChange={(next) => {
                    if (next.purposeConsultation !== undefined)
                      setPurposeConsultation(next.purposeConsultation);
                    if (next.purposeFollowup !== undefined)
                      setPurposeFollowup(next.purposeFollowup);
                    if (next.purposeWhatsapp !== undefined)
                      setPurposeWhatsapp(next.purposeWhatsapp);
                  }}
                  onNavigate={(r) => {
                    setEnquiryPolicy(null);
                    onNavigate(r);
                  }}
                />

                {enqErr && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {enqErr}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={enqBusy}
                  className="w-full rounded-md bg-[#C9A96E] px-5 py-3 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C] disabled:opacity-60"
                >
                  {enqBusy ? 'Submitting…' : 'Submit Policy Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
