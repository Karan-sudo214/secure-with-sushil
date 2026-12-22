import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Save } from 'lucide-react';
import {
  DEFAULT_CALCULATOR_CONFIG,
  type CalculatorAnalyticsSummary,
  type CalculatorConfig,
} from '../shared/calculators.ts';

export function CalculatorAnalyticsTab({
  onFlash,
  onError,
}: {
  onFlash: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [analytics, setAnalytics] = useState<CalculatorAnalyticsSummary | null>(null);
  const [config, setConfig] = useState<CalculatorConfig>(DEFAULT_CALCULATOR_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/calculator-analytics');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load calculator analytics.');
      setAnalytics(data.analytics);
      setConfig(data.config);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Load error.');
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const refreshFromServer = () => {
      void load();
    };
    window.addEventListener('admin-store-change', refreshFromServer);
    return () => window.removeEventListener('admin-store-change', refreshFromServer);
  }, [load]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    onError('');
    try {
      const res = await fetch('/api/admin/calculator-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incomeReplacementYears: Number(config.incomeReplacementYears),
          expenseProjectionYears: Number(config.expenseProjectionYears),
          metroBaseHealthCover: Number(config.metroBaseHealthCover),
          tier1BaseHealthCover: Number(config.tier1BaseHealthCover),
          tier2BaseHealthCover: Number(config.tier2BaseHealthCover),
          seniorAddonPerMember: Number(config.seniorAddonPerMember),
          mediclaimExplanation: config.mediclaimExplanation,
          healthExplanation: config.healthExplanation,
          lifeExplanation: config.lifeExplanation,
          compareExplanation: config.compareExplanation,
          claimExplanation: config.claimExplanation,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save configuration.');
      setConfig(data.config);
      onFlash('Calculator assumptions and explanations saved.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !analytics) {
    return (
      <div className="rounded-xl border border-[#162033]/10 bg-white p-8 text-xs text-[#526075]">
        Loading anonymous calculator analytics…
      </div>
    );
  }

  const maxUsage = Math.max(1, ...analytics.byCalculator.map((c) => c.sessions + c.completed));

  return (
    <div className="space-y-8">
      {/* Privacy note */}
      <div className="rounded-xl border border-[#C9A96E]/35 bg-[#FAF8F4] px-5 py-3.5 text-xs text-[#465469]">
        <strong className="text-[#162033]">Privacy safeguard:</strong> Analytics are strictly
        aggregated and anonymous—individual income, loans, hospital bills, or medical entries are
        never stored here.
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Sessions', value: analytics.totalSessions },
          { label: 'Completed Estimates', value: analytics.completedCalculations },
          { label: 'Consultation Leads', value: analytics.consultationRequests },
          { label: 'Conversion Rate', value: `${analytics.conversionRatePct}%` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[#162033]/10 bg-white p-5">
            <div className="text-xs text-[#526075]">{kpi.label}</div>
            <div className="mt-1.5 font-display text-3xl text-[#162033] tabular-nums">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#162033]/10 bg-[#081020] p-5 text-[#FAF8F4]">
          <div className="text-xs text-[#DFC48C]">Most Frequently Used</div>
          <div className="mt-1 font-display text-xl">{analytics.mostUsedCalculator}</div>
        </div>
        <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
          <div className="text-xs text-[#526075]">PDF Reports Downloaded</div>
          <div className="mt-1 font-display text-2xl text-[#162033] tabular-nums">
            {analytics.pdfDownloads}
          </div>
        </div>
      </div>

      {/* Breakdown Bars + Gap Bands + Sources */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#162033]/10 bg-white p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#162033]">
            <BarChart3 className="h-4 w-4 text-[#A8884E]" />
            <span>Usage &amp; Leads by Calculator</span>
          </div>
          <div className="space-y-3.5">
            {analytics.byCalculator.map((item) => {
              const total = item.sessions + item.completed;
              const width = Math.round((total / maxUsage) * 100);
              return (
                <div key={item.type} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#162033]">{item.label}</span>
                    <span className="text-[#526075] tabular-nums">
                      {item.sessions} sess · {item.completed} done · {item.leads} leads
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#162033]/8">
                    <div
                      className="h-full rounded-full bg-[#C9A96E] transition-all"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-xl border border-[#162033]/10 bg-white p-6 space-y-3">
            <h3 className="text-sm font-semibold text-[#162033]">Popular Coverage Gap Bands</h3>
            {analytics.popularGapBands.length === 0 ? (
              <p className="text-xs text-[#526075]">No completed estimates logged yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {analytics.popularGapBands.map((g) => (
                  <div
                    key={g.band}
                    className="flex items-center justify-between border-b border-[#162033]/8 pb-1.5"
                  >
                    <span className="text-[#3B485C]">{g.band}</span>
                    <span className="font-semibold text-[#162033] tabular-nums">{g.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#162033]/10 bg-white p-6 space-y-3">
            <h3 className="text-sm font-semibold text-[#162033]">Enquiry Sources</h3>
            {analytics.enquirySources.length === 0 ? (
              <p className="text-xs text-[#526075]">No session sources recorded yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {analytics.enquirySources.map((s) => (
                  <div
                    key={s.source}
                    className="flex items-center justify-between border-b border-[#162033]/8 pb-1.5"
                  >
                    <span className="text-[#3B485C]">{s.source}</span>
                    <span className="font-semibold text-[#162033] tabular-nums">{s.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Editable Assumptions & Educational Explanations */}
      <form
        onSubmit={handleSaveConfig}
        className="space-y-5 rounded-xl border border-[#C9A96E]/35 bg-white p-6 sm:p-7"
      >
        <div>
          <h2 className="font-display text-2xl text-[#162033]">
            Manage Assumptions &amp; Educational Explanations
          </h2>
          <p className="mt-1 text-xs text-[#526075]">
            Changes apply immediately across the Smart Insurance &amp; Mediclaim Calculator.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ['incomeReplacementYears', 'Income Replacement (Years)'],
            ['expenseProjectionYears', 'Expense Projection (Years)'],
            ['metroBaseHealthCover', 'Metro Base Cover (₹)'],
            ['tier1BaseHealthCover', 'Tier 1 Base Cover (₹)'],
            ['tier2BaseHealthCover', 'Tier 2 & 3 Base Cover (₹)'],
            ['seniorAddonPerMember', 'Senior Add-On / Member (₹)'],
          ].map(([key, label]) => (
            <div key={key}>
              <label className="mb-1 block text-xs font-medium text-[#3B485C]">{label}</label>
              <input
                type="number"
                value={config[key as keyof CalculatorConfig] as number}
                onChange={(e) => setConfig({ ...config, [key]: Number(e.target.value) })}
                className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['mediclaimExplanation', 'Mediclaim Educational Explanation'],
            ['healthExplanation', 'Health Coverage Educational Explanation'],
            ['lifeExplanation', 'Life Needs Educational Explanation'],
            ['compareExplanation', 'Policy Comparison Explanation'],
            ['claimExplanation', 'Claim Estimator Explanation'],
          ].map(([key, label]) => (
            <div key={key} className={key === 'claimExplanation' ? 'md:col-span-2' : ''}>
              <label className="mb-1 block text-xs font-medium text-[#3B485C]">{label}</label>
              <textarea
                rows={2}
                value={config[key as keyof CalculatorConfig] as string}
                onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
                className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs leading-relaxed"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-6 py-2.5 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C] disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving…' : 'Save Calculator Settings'}</span>
        </button>
      </form>
    </div>
  );
}
