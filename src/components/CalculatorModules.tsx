import { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  CITY_TIERS,
  PROTECTION_LEVELS,
  ROOM_CATEGORIES,
  formatINR,
  formatINRShort,
  type CityTier,
  type HealthCoverageInput,
  type HealthCoverageResult,
  type LifeClaimInput,
  type LifeClaimResult,
  type LifeNeedsInput,
  type LifeNeedsResult,
  type MediclaimInput,
  type MediclaimResult,
  type PolicyCompareItem,
  type ProtectionLevel,
} from '../shared/calculators.ts';
import { AnimatedDonutChart, ProtectionProgressBar } from './CalculatorCharts.tsx';

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 500000000,
  step = 1000,
  hint,
  prefix = '₹',
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  prefix?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-[#3B485C]">
        <span>{label}</span>
        {hint && <span className="text-[11px] font-normal text-[#6B7A90]">{hint}</span>}
      </label>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#6B7A90]">
            {prefix}
          </span>
        )}
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isFinite(parsed)) {
              onChange(min);
              return;
            }
            onChange(Math.min(max, Math.max(min, parsed)));
          }}
          className={`w-full rounded-lg border border-[#162033]/18 bg-[#FAF8F4] py-2.5 pr-3.5 text-sm font-medium text-[#162033] tabular-nums focus:border-[#C9A96E] focus:outline-none ${
            prefix ? 'pl-8' : 'pl-3.5'
          }`}
        />
      </div>
    </div>
  );
}

// ---------------- 1. Mediclaim Estimator ----------------

export function MediclaimInputs({
  value,
  onChange,
}: {
  value: MediclaimInput;
  onChange: (next: MediclaimInput) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          label="Total Hospital Bill"
          value={value.totalBill}
          step={10000}
          onChange={(totalBill) => onChange({ ...value, totalBill })}
        />
        <NumberField
          label="Policy Sum Insured"
          value={value.sumInsured}
          step={50000}
          onChange={(sumInsured) =>
            onChange({
              ...value,
              sumInsured,
              remainingCover:
                value.remainingCover !== null ? Math.min(value.remainingCover, sumInsured) : null,
            })
          }
        />
        <NumberField
          label="Remaining Cover (if known)"
          hint="Defaults to Sum Insured"
          value={value.remainingCover ?? value.sumInsured}
          step={50000}
          onChange={(remainingCover) => onChange({ ...value, remainingCover })}
        />
        <NumberField
          label="Deductible (if any)"
          value={value.deductible}
          step={5000}
          onChange={(deductible) => onChange({ ...value, deductible })}
        />
        <NumberField
          label="Co-Payment (%)"
          prefix="%"
          min={0}
          max={80}
          step={1}
          value={value.coPayPercent}
          onChange={(coPayPercent) => onChange({ ...value, coPayPercent })}
        />
        <NumberField
          label="Non-Payable Expenses"
          hint="Consumables, kits, etc."
          value={value.nonPayableExpenses}
          step={2500}
          onChange={(nonPayableExpenses) => onChange({ ...value, nonPayableExpenses })}
        />
        <NumberField
          label="Room Rent Limit / Day"
          hint="0 = No room cap"
          value={value.roomRentLimitPerDay}
          step={500}
          onChange={(roomRentLimitPerDay) => onChange({ ...value, roomRentLimitPerDay })}
        />
        <NumberField
          label="Actual Room Rent / Day"
          value={value.actualRoomRentPerDay}
          step={500}
          onChange={(actualRoomRentPerDay) => onChange({ ...value, actualRoomRentPerDay })}
        />
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
            Room Category Used
          </label>
          <select
            value={value.roomCategoryUsed}
            onChange={(e) => onChange({ ...value, roomCategoryUsed: e.target.value })}
            className="w-full rounded-lg border border-[#162033]/18 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033] focus:border-[#C9A96E] focus:outline-none"
          >
            {ROOM_CATEGORIES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <NumberField
          label="Disease / Procedure Sub-Limit"
          hint="0 = No sub-limit"
          value={value.subLimitCap}
          step={10000}
          onChange={(subLimitCap) => onChange({ ...value, subLimitCap })}
        />
      </div>

      <label className="flex items-start gap-3 rounded-lg border border-[#162033]/12 bg-[#FAF8F4] p-3.5 text-xs leading-relaxed text-[#3B485C] cursor-pointer">
        <input
          type="checkbox"
          checked={value.hasWaitingPeriodOrExclusion}
          onChange={(e) => onChange({ ...value, hasWaitingPeriodOrExclusion: e.target.checked })}
          className="mt-0.5 h-4 w-4 rounded accent-[#081020]"
        />
        <span>
          A <strong>waiting period or policy exclusion</strong> may apply to this treatment (flags
          bill as potentially non-admissible for educational clarity).
        </span>
      </label>
    </div>
  );
}

export function MediclaimResults({ result }: { result: MediclaimResult }) {
  const segments = [
    { label: 'Est. Insurer Payable', value: result.estimatedInsurerPayable, color: '#10B981' },
    { label: 'Non-Payable Items', value: result.nonPayableExpenses, color: '#F59E0B' },
    {
      label: 'Room-Rent / Sub-Limit',
      value: result.roomRentDeduction + result.subLimitDeduction,
      color: '#EA580C',
    },
    {
      label: 'Deductible & Co-Pay',
      value: result.estimatedDeductible + result.estimatedCoPayment,
      color: '#6366F1',
    },
    {
      label: 'Sum Insured / Exclusion Gap',
      value: result.sumInsuredExcess + result.waitingPeriodExclusionAmount,
      color: '#DC2626',
    },
  ].filter((s) => s.value > 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#10B981]/30 bg-emerald-50/70 p-4">
          <div className="text-[11px] font-medium text-emerald-800">Est. Insurer Liability</div>
          <div className="mt-1 font-display text-2xl text-emerald-950 tabular-nums">
            {formatINR(result.estimatedInsurerPayable)}
          </div>
        </div>
        <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 p-4">
          <div className="text-[11px] font-medium text-amber-800">Est. Out-of-Pocket</div>
          <div className="mt-1 font-display text-2xl text-amber-950 tabular-nums">
            {formatINR(result.estimatedUncoveredExpenses)}
          </div>
        </div>
        <div className="col-span-2 rounded-xl border border-[#162033]/12 bg-[#F1EFEA] p-4 sm:col-span-1">
          <div className="text-[11px] font-medium text-[#526075]">Cover Left After Claim</div>
          <div className="mt-1 font-display text-2xl text-[#162033] tabular-nums">
            {formatINR(result.remainingCoverageAfterClaim)}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
        <AnimatedDonutChart
          segments={
            segments.length > 0
              ? segments
              : [{ label: 'Total Hospital Bill', value: result.totalBill || 1, color: '#CBD5E1' }]
          }
          centerLabel="Est. Covered"
          centerValue={`${result.coveredSharePct}%`}
        />
      </div>

      {/* Itemised Bill Transformation Table */}
      <div className="overflow-hidden rounded-xl border border-[#162033]/10 bg-white">
        <div className="border-b border-[#162033]/10 bg-[#FAF8F4] px-4 py-2.5 text-xs font-semibold text-[#162033]">
          Hospital Bill → Estimated Claim Breakdown
        </div>
        <dl className="divide-y divide-[#162033]/8 text-xs">
          {[
            ['1. Total Hospital Bill', formatINR(result.totalBill), false],
            ['2. Estimated Eligible Expenses', formatINR(result.estimatedEligibleExpenses), false],
            ['3. Estimated Deductible', formatINR(result.estimatedDeductible), false],
            ['4. Estimated Co-Payment', formatINR(result.estimatedCoPayment), false],
            ['5. Estimated Uncovered / Out-of-Pocket', formatINR(result.estimatedUncoveredExpenses), false],
            ['6. Estimated Insurer-Payable Amount', formatINR(result.estimatedInsurerPayable), true],
            ['7. Remaining Coverage After Claim', formatINR(result.remainingCoverageAfterClaim), false],
          ].map(([k, v, bold]) => (
            <div
              key={String(k)}
              className={`flex items-center justify-between px-4 py-2.5 ${
                bold ? 'bg-[#081020] text-[#FAF8F4] font-semibold' : 'text-[#3B485C]'
              }`}
            >
              <dt>{k}</dt>
              <dd className={`tabular-nums ${bold ? 'text-[#DFC48C]' : 'font-medium text-[#162033]'}`}>
                {v}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="space-y-2 rounded-xl border border-[#C9A96E]/35 bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#465469]">
        {result.notes.map((n, i) => (
          <div key={i} className="flex items-start gap-2">
            {result.waitingPeriodExclusionAmount > 0 || result.sumInsuredExcess > 0 ? (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            )}
            <span>{n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- 2. Health Coverage Calculator ----------------

export function HealthCoverageInputs({
  value,
  onChange,
}: {
  value: HealthCoverageInput;
  onChange: (next: HealthCoverageInput) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          label="Primary Member Age"
          prefix=""
          min={18}
          max={99}
          step={1}
          value={value.age}
          onChange={(age) => onChange({ ...value, age })}
        />
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">City Tier</label>
          <select
            value={value.cityTier}
            onChange={(e) => onChange({ ...value, cityTier: e.target.value as CityTier })}
            className="w-full rounded-lg border border-[#162033]/18 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
          >
            {CITY_TIERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">City (Optional)</label>
          <input
            type="text"
            placeholder="e.g., Delhi / Mumbai / Jaipur"
            value={value.cityName}
            onChange={(e) => onChange({ ...value, cityName: e.target.value })}
            className="w-full rounded-lg border border-[#162033]/18 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
          />
        </div>
        <NumberField
          label="Existing Health Cover"
          value={value.existingCoverage}
          step={100000}
          onChange={(existingCoverage) => onChange({ ...value, existingCoverage })}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField
          label="Adults (18–59)"
          prefix=""
          min={1}
          max={8}
          step={1}
          value={value.adultsCount}
          onChange={(adultsCount) =>
            onChange({
              ...value,
              adultsCount,
              familyMembers: adultsCount + value.childrenCount + value.seniorsCount,
            })
          }
        />
        <NumberField
          label="Children (0–17)"
          prefix=""
          min={0}
          max={8}
          step={1}
          value={value.childrenCount}
          onChange={(childrenCount) =>
            onChange({
              ...value,
              childrenCount,
              familyMembers: value.adultsCount + childrenCount + value.seniorsCount,
            })
          }
        />
        <NumberField
          label="Seniors (60+)"
          prefix=""
          min={0}
          max={6}
          step={1}
          value={value.seniorsCount}
          onChange={(seniorsCount) =>
            onChange({
              ...value,
              seniorsCount,
              familyMembers: value.adultsCount + value.childrenCount + seniorsCount,
            })
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
            Desired Protection Level
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {PROTECTION_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onChange({ ...value, protectionLevel: lvl as ProtectionLevel })}
                className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                  value.protectionLevel === lvl
                    ? 'border-[#C9A96E] bg-[#081020] text-[#DFC48C]'
                    : 'border-[#162033]/15 bg-[#FAF8F4] text-[#3B485C]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">Coverage Structure</label>
          <div className="grid grid-cols-2 gap-1.5">
            {(['Family Floater', 'Individual'] as const).map((ct) => (
              <button
                key={ct}
                type="button"
                onClick={() => onChange({ ...value, coverType: ct })}
                className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                  value.coverType === ct
                    ? 'border-[#C9A96E] bg-[#081020] text-[#DFC48C]'
                    : 'border-[#162033]/15 bg-[#FAF8F4] text-[#3B485C]'
                }`}
              >
                {ct}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function HealthCoverageResults({ result }: { result: HealthCoverageResult }) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#C9A96E]/35 bg-[#081020] p-6 text-[#FAF8F4]">
        <div className="text-xs tracking-wide text-[#DFC48C]">Illustrative Coverage Range</div>
        <div className="mt-1.5 font-display text-3xl sm:text-4xl tabular-nums">
          {formatINRShort(result.suggestedMin)} – {formatINRShort(result.suggestedMax)}
        </div>
        <div className="mt-2 text-xs text-slate-300">
          Assessment: <strong className="text-white">{result.assessmentLabel}</strong>
        </div>
      </div>

      <div className="rounded-xl border border-[#162033]/10 bg-white p-5 space-y-4">
        <ProtectionProgressBar
          label={`Existing Cover (${formatINRShort(result.existingCoverage)}) vs. Upper Range (${formatINRShort(result.suggestedMax)})`}
          current={result.existingCoverage}
          target={result.suggestedMax}
          color={result.gapMin > 0 ? '#C9A96E' : '#10B981'}
        />
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg bg-[#FAF8F4] p-3">
            <div className="text-[#526075]">Existing Health Cover</div>
            <div className="mt-0.5 text-base font-semibold text-[#162033] tabular-nums">
              {formatINR(result.existingCoverage)}
            </div>
          </div>
          <div className="rounded-lg bg-amber-50/70 p-3">
            <div className="text-amber-800">Estimated Gap Range</div>
            <div className="mt-0.5 text-base font-semibold text-amber-950 tabular-nums">
              {result.gapMax === 0
                ? 'No gap in range'
                : `${formatINRShort(result.gapMin)} – ${formatINRShort(result.gapMax)}`}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-[#162033]/10 bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#465469]">
        {result.explanation.map((line, i) => (
          <p key={i}>• {line}</p>
        ))}
        <div className="border-t border-[#162033]/10 pt-2 text-[11px] text-[#6B7A90]">
          <strong>Assumptions:</strong> {result.assumptions.join(' ')}
        </div>
      </div>
    </div>
  );
}

// ---------------- 3. Life Insurance Needs Calculator ----------------

export function LifeNeedsInputs({
  value,
  onChange,
}: {
  value: LifeNeedsInput;
  onChange: (next: LifeNeedsInput) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <NumberField
        label="Current Annual Income"
        value={value.annualIncome}
        step={100000}
        onChange={(annualIncome) => onChange({ ...value, annualIncome })}
      />
      <NumberField
        label="Monthly Household Expenses"
        value={value.monthlyExpenses}
        step={5000}
        onChange={(monthlyExpenses) => onChange({ ...value, monthlyExpenses })}
      />
      <NumberField
        label="Outstanding Loans"
        hint="Home, auto, business"
        value={value.outstandingLoans}
        step={100000}
        onChange={(outstandingLoans) => onChange({ ...value, outstandingLoans })}
      />
      <NumberField
        label="Number of Dependants"
        prefix=""
        min={0}
        max={15}
        step={1}
        value={value.dependants}
        onChange={(dependants) => onChange({ ...value, dependants })}
      />
      <NumberField
        label="Children's Future Education"
        value={value.childrenEducationCost}
        step={100000}
        onChange={(childrenEducationCost) => onChange({ ...value, childrenEducationCost })}
      />
      <NumberField
        label="Existing Life Cover"
        hint="Term / LIC sum assured"
        value={value.existingLifeCover}
        step={100000}
        onChange={(existingLifeCover) => onChange({ ...value, existingLifeCover })}
      />
      <div className="sm:col-span-2">
        <NumberField
          label="Existing Financial Assets for Family Protection"
          hint="FDs, mutual funds, liquid savings"
          value={value.existingLiquidAssets}
          step={100000}
          onChange={(existingLiquidAssets) => onChange({ ...value, existingLiquidAssets })}
        />
      </div>
    </div>
  );
}

export function LifeNeedsResults({ result }: { result: LifeNeedsResult }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#162033]/12 bg-[#081020] p-4 text-[#FAF8F4]">
          <div className="text-[11px] text-[#DFC48C]">Total Obligations</div>
          <div className="mt-1 font-display text-2xl tabular-nums">
            {formatINRShort(result.totalObligations)}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/70 p-4">
          <div className="text-[11px] text-emerald-800">Existing Protection</div>
          <div className="mt-1 font-display text-2xl text-emerald-950 tabular-nums">
            {formatINRShort(result.totalExistingResources)}
          </div>
        </div>
        <div className="col-span-2 rounded-xl border border-amber-500/35 bg-amber-50/70 p-4 sm:col-span-1">
          <div className="text-[11px] text-amber-800">Est. Protection Gap</div>
          <div className="mt-1 font-display text-2xl text-amber-950 tabular-nums">
            {formatINRShort(result.protectionGap)}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
        <AnimatedDonutChart
          segments={[
            { label: `${result.baselineMethod} Need`, value: result.baselineNeed, color: '#1E40AF' },
            { label: 'Outstanding Loans', value: result.outstandingLoans, color: '#6366F1' },
            { label: 'Education Goal', value: result.childrenEducationCost, color: '#C9A96E' },
          ]}
          centerLabel="Funded"
          centerValue={`${result.coveragePct}%`}
        />
        <div className="mt-5">
          <ProtectionProgressBar
            label="Existing Cover + Assets vs. Estimated Need"
            current={result.totalExistingResources}
            target={result.totalObligations}
            color={result.protectionGap > 0 ? '#C9A96E' : '#10B981'}
          />
        </div>
      </div>

      <div className="rounded-xl border border-[#162033]/10 bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#465469] space-y-1.5">
        <div className="font-semibold text-[#162033]">Calculation Assumptions</div>
        {result.assumptions.map((a, i) => (
          <p key={i}>• {a}</p>
        ))}
      </div>
    </div>
  );
}

// ---------------- 4. Policy Comparison Tool ----------------

export function PolicyComparisonTool({
  policies,
  onChange,
}: {
  policies: PolicyCompareItem[];
  onChange: (next: PolicyCompareItem[]) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const addPolicy = () => {
    if (policies.length >= 3) return;
    const idx = policies.length + 1;
    onChange([
      ...policies,
      {
        id: `pol-${Date.now()}`,
        label: `Policy ${String.fromCharCode(64 + idx)}`,
        insurerName: '',
        sumInsured: 1000000,
        annualPremium: 0,
        deductible: 0,
        coPayPercent: 0,
        waitingPeriodText: '',
        roomRentLimit: '',
        exclusions: '',
        restorationBenefit: '',
        noClaimBonus: '',
        networkHospitals: '',
        conditions: '',
      },
    ]);
  };

  const update = (id: string, patch: Partial<PolicyCompareItem>) => {
    onChange(policies.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const remove = (id: string) => {
    if (policies.length <= 1) return;
    onChange(policies.filter((p) => p.id !== id));
  };

  const hasDiff = (getter: (p: PolicyCompareItem) => string) => {
    const vals = new Set(policies.map((p) => getter(p).trim().toLowerCase()));
    return vals.size > 1;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#526075]">
          Enter details from official policy brochures or your existing schedules (up to 3 policies).
          This tool highlights factual differences only and does not declare a winner.
        </p>
        {policies.length < 3 && (
          <button
            type="button"
            onClick={addPolicy}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#081020] px-3.5 py-2 text-xs font-medium text-[#FAF8F4]"
          >
            <Plus className="h-3.5 w-3.5 text-[#DFC48C]" />
            <span>Add Policy ({policies.length}/3)</span>
          </button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {policies.map((pol) => {
          const isOpen = expandedId === pol.id;
          return (
            <div
              key={pol.id}
              className="rounded-xl border border-[#162033]/14 bg-white p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  value={pol.label}
                  onChange={(e) => update(pol.id, { label: e.target.value })}
                  className="font-display text-lg text-[#162033] bg-transparent border-b border-transparent focus:border-[#C9A96E] focus:outline-none w-full"
                />
                {policies.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(pol.id)}
                    aria-label="Remove policy"
                    className="text-[#6B7A90] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <input
                placeholder="Insurer & plan name (user-supplied)"
                value={pol.insurerName}
                onChange={(e) => update(pol.id, { insurerName: e.target.value })}
                className="w-full rounded-md border border-[#162033]/16 bg-[#FAF8F4] px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <NumberField
                  label="Sum Insured"
                  value={pol.sumInsured}
                  step={100000}
                  onChange={(sumInsured) => update(pol.id, { sumInsured })}
                />
                <NumberField
                  label="Annual Premium"
                  value={pol.annualPremium}
                  step={1000}
                  onChange={(annualPremium) => update(pol.id, { annualPremium })}
                />
                <NumberField
                  label="Deductible"
                  value={pol.deductible}
                  step={5000}
                  onChange={(deductible) => update(pol.id, { deductible })}
                />
                <NumberField
                  label="Co-Pay (%)"
                  prefix="%"
                  min={0}
                  max={80}
                  step={1}
                  value={pol.coPayPercent}
                  onChange={(coPayPercent) => update(pol.id, { coPayPercent })}
                />
              </div>

              <input
                placeholder="Waiting periods (e.g., 30 days / 2–4 yrs PED)"
                value={pol.waitingPeriodText}
                onChange={(e) => update(pol.id, { waitingPeriodText: e.target.value })}
                className="w-full rounded-md border border-[#162033]/16 bg-[#FAF8F4] px-3 py-2 text-xs"
              />
              <input
                placeholder="Room rent limit (e.g., No cap / Single private)"
                value={pol.roomRentLimit}
                onChange={(e) => update(pol.id, { roomRentLimit: e.target.value })}
                className="w-full rounded-md border border-[#162033]/16 bg-[#FAF8F4] px-3 py-2 text-xs"
              />

              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : pol.id)}
                className="flex w-full items-center justify-between border-t border-[#162033]/10 pt-2.5 text-xs font-medium text-[#0E1A30]"
              >
                <span>{isOpen ? 'Hide extra clauses' : 'More policy details'}</span>
                {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>

              {isOpen && (
                <div className="space-y-2.5 pt-1">
                  <input
                    placeholder="Restoration benefit"
                    value={pol.restorationBenefit}
                    onChange={(e) => update(pol.id, { restorationBenefit: e.target.value })}
                    className="w-full rounded-md border border-[#162033]/16 bg-[#FAF8F4] px-3 py-2 text-xs"
                  />
                  <input
                    placeholder="No-claim bonus"
                    value={pol.noClaimBonus}
                    onChange={(e) => update(pol.id, { noClaimBonus: e.target.value })}
                    className="w-full rounded-md border border-[#162033]/16 bg-[#FAF8F4] px-3 py-2 text-xs"
                  />
                  <input
                    placeholder="Network hospitals (if verified)"
                    value={pol.networkHospitals}
                    onChange={(e) => update(pol.id, { networkHospitals: e.target.value })}
                    className="w-full rounded-md border border-[#162033]/16 bg-[#FAF8F4] px-3 py-2 text-xs"
                  />
                  <input
                    placeholder="Important exclusions"
                    value={pol.exclusions}
                    onChange={(e) => update(pol.id, { exclusions: e.target.value })}
                    className="w-full rounded-md border border-[#162033]/16 bg-[#FAF8F4] px-3 py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    placeholder="Other conditions or notes"
                    value={pol.conditions}
                    onChange={(e) => update(pol.id, { conditions: e.target.value })}
                    className="w-full rounded-md border border-[#162033]/16 bg-[#FAF8F4] px-3 py-2 text-xs"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Side-by-Side Comparison Matrix */}
      <div className="overflow-x-auto rounded-xl border border-[#162033]/12 bg-white">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="border-b border-[#162033]/12 bg-[#081020] text-[#FAF8F4]">
            <tr>
              <th className="px-4 py-3 font-medium text-[#DFC48C]">Comparison Point</th>
              {policies.map((p) => (
                <th key={p.id} className="px-4 py-3 font-medium">
                  <div>{p.label}</div>
                  {p.insurerName && <div className="text-[11px] font-normal text-slate-300">{p.insurerName}</div>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#162033]/8">
            {[
              { label: 'Sum Insured', get: (p: PolicyCompareItem) => formatINRShort(p.sumInsured) },
              {
                label: 'Annual Premium (User-Supplied)',
                get: (p: PolicyCompareItem) => (p.annualPremium > 0 ? formatINR(p.annualPremium) : 'Not entered'),
              },
              { label: 'Deductible', get: (p: PolicyCompareItem) => formatINR(p.deductible) },
              { label: 'Co-Payment', get: (p: PolicyCompareItem) => `${p.coPayPercent}%` },
              { label: 'Waiting Periods', get: (p: PolicyCompareItem) => p.waitingPeriodText || 'Not entered' },
              { label: 'Room Rent Limit', get: (p: PolicyCompareItem) => p.roomRentLimit || 'Not entered' },
              { label: 'Restoration Benefit', get: (p: PolicyCompareItem) => p.restorationBenefit || 'Not entered' },
              { label: 'No-Claim Bonus', get: (p: PolicyCompareItem) => p.noClaimBonus || 'Not entered' },
              { label: 'Network Hospitals', get: (p: PolicyCompareItem) => p.networkHospitals || 'Verify on insurer site' },
              { label: 'Important Exclusions', get: (p: PolicyCompareItem) => p.exclusions || 'Review policy wording' },
              { label: 'Conditions', get: (p: PolicyCompareItem) => p.conditions || '—' },
            ].map((row) => {
              const diff = policies.length > 1 && hasDiff(row.get);
              return (
                <tr key={row.label} className={diff ? 'bg-amber-50/45' : ''}>
                  <td className="px-4 py-3 font-medium text-[#162033]">
                    {row.label}
                    {diff && (
                      <span className="ml-2 text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                        Differs
                      </span>
                    )}
                  </td>
                  {policies.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-[#465469] tabular-nums">
                      {row.get(p)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- 5. Life Claim Illustration Inputs & Result ----------------

export function LifeClaimInputs({
  value,
  onChange,
}: {
  value: LifeClaimInput;
  onChange: (next: LifeClaimInput) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          label="Policy Sum Assured"
          value={value.policySumAssured}
          step={100000}
          onChange={(policySumAssured) => onChange({ ...value, policySumAssured })}
        />
        <NumberField
          label="Vested / Declared Bonus (if any)"
          value={value.declaredBonus}
          step={25000}
          onChange={(declaredBonus) => onChange({ ...value, declaredBonus })}
        />
        <NumberField
          label="Eligible Rider Benefit (if any)"
          value={value.riderBenefit}
          step={50000}
          onChange={(riderBenefit) => onChange({ ...value, riderBenefit })}
        />
        <NumberField
          label="Policy Loan / Interest Due"
          value={value.policyLoanDue}
          step={10000}
          onChange={(policyLoanDue) => onChange({ ...value, policyLoanDue })}
        />
        <div className="sm:col-span-2">
          <NumberField
            label="Unpaid Modal Premiums (if any)"
            value={value.unpaidPremiums}
            step={5000}
            onChange={(unpaidPremiums) => onChange({ ...value, unpaidPremiums })}
          />
        </div>
      </div>

      <label className="flex items-start gap-3 rounded-lg border border-[#162033]/12 bg-[#FAF8F4] p-3.5 text-xs text-[#3B485C] cursor-pointer">
        <input
          type="checkbox"
          checked={value.hasPolicyExclusionOrLapse}
          onChange={(e) => onChange({ ...value, hasPolicyExclusionOrLapse: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-[#081020]"
        />
        <span>Policy may be lapsed outside grace period or subject to an exclusion clause.</span>
      </label>
    </div>
  );
}

export function LifeClaimResults({ result }: { result: LifeClaimResult }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#C9A96E]/35 bg-[#081020] p-6 text-[#FAF8F4]">
        <div className="text-xs text-[#DFC48C]">Illustrative Policy Benefit Payout</div>
        <div className="mt-1 font-display text-3xl sm:text-4xl tabular-nums">
          {formatINR(result.estimatedIllustrativePayout)}
        </div>
        <div className="mt-3 flex flex-wrap gap-5 text-xs text-slate-300">
          <span>Gross Benefit: {formatINR(result.grossBenefit)}</span>
          <span>Deductions: {formatINR(result.totalDeductions)}</span>
        </div>
      </div>
      <div className="space-y-1.5 rounded-xl border border-[#162033]/10 bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#465469]">
        {result.notes.map((n, i) => (
          <p key={i}>• {n}</p>
        ))}
      </div>
    </div>
  );
}
