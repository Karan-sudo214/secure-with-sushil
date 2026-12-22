import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileUp,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  LIC_AVAILABILITY_STATUSES,
  LIC_CATEGORIES,
  LIC_OFFICIAL_SOURCES,
  type LicAvailabilityStatus,
  type LicCategory,
  type LicPendingUpdateRecord,
  type LicPolicyRecord,
  type LicReviewState,
} from '../shared/licPolicies.ts';

const EMPTY_POLICY: Omit<LicPolicyRecord, 'id' | 'enquiryCount' | 'updatedAt'> = {
  slug: '',
  name: '',
  planNumber: '',
  uin: '',
  launchGroup: '2026',
  launchDate: new Date().toISOString().slice(0, 10),
  closeDate: '',
  availabilityStatus: 'Verify Current Availability',
  category: 'Endowment & Savings',
  planNature: '',
  shortSummary: '',
  simpleExplanation: '',
  objectives: ['Family financial security'],
  minEntryAge: 'Verify against official LIC brochure',
  maxEntryAge: 'Verify against official LIC brochure',
  policyTerm: 'Verify against official LIC brochure',
  premiumPaymentTerm: 'Verify against official LIC brochure',
  minSumAssured: 'Verify against official LIC brochure',
  maxSumAssured: 'Verify against official LIC brochure',
  premiumPaymentOptions: '',
  maturityBenefits: '',
  deathBenefits: '',
  guaranteedBenefits: '',
  bonusEligibility: '',
  marketLinkedNote: '',
  surrenderConditions: '',
  loanFacility: '',
  riders: '',
  exclusionsAndConditions: 'Verify against official IRDAI-approved brochure.',
  limitations: '',
  brochureUrl: '',
  officialPageUrl: 'https://licindia.in/web/guest/products',
  sourceReference: 'licindia.in',
  lastVerifiedDate: new Date().toISOString().slice(0, 10),
  verifiedFormulaKey: '',
  genderRuleNote: '',
  isFeatured: false,
  isArchived: false,
};

export function LicAdminTab({
  onFlash,
  onError,
  onChanged,
}: {
  onFlash: (msg: string) => void;
  onError: (msg: string) => void;
  onChanged: () => void;
}) {
  const [policies, setPolicies] = useState<LicPolicyRecord[]>([]);
  const [pendingUpdates, setPendingUpdates] = useState<LicPendingUpdateRecord[]>([]);
  const [reviewState, setReviewState] = useState<LicReviewState | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [editing, setEditing] = useState<(Partial<LicPolicyRecord> & typeof EMPTY_POLICY) | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [brochureBusyId, setBrochureBusyId] = useState<number | null>(null);

  // Manual pending update log form
  const [updName, setUpdName] = useState('');
  const [updPlan, setUpdPlan] = useState('');
  const [updSummary, setUpdSummary] = useState('');
  const [updUrl, setUpdUrl] = useState('https://licindia.in/en/web/guest/press-release');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/lic-policies');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load LIC catalogue.');
      setPolicies(data.policies || []);
      setPendingUpdates(data.pendingUpdates || []);
      setReviewState(data.reviewState || null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Load failed.');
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

  const handleCheckSources = async () => {
    setChecking(true);
    onError('');
    try {
      const res = await fetch('/api/admin/lic-review/check-sources', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Source check failed.');
      setReviewState(data.reviewState);
      onFlash('Official LIC portal status checked. No unverified edits were published.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Check failed.');
    } finally {
      setChecking(false);
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    onError('');
    try {
      const autoSlug =
        editing.slug.trim() ||
        editing.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') + (editing.planNumber ? `-${editing.planNumber}` : '');

      const res = await fetch('/api/admin/lic-policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editing, slug: autoSlug }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed.');
      setEditing(null);
      await load();
      onChanged();
      onFlash(`Saved ${data.policy.name}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (policy: LicPolicyRecord) => {
    onError('');
    try {
      const res = await fetch(`/api/admin/lic-policies/${policy.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete policy.');
      await load();
      onChanged();
      onFlash(`Removed ${policy.name}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleBrochureUpload = async (policyId: number, file: File) => {
    if (file.type !== 'application/pdf') {
      onError('Please upload a PDF file only.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onError('PDF brochure must be smaller than 4 MB.');
      return;
    }
    setBrochureBusyId(policyId);
    onError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch(`/api/admin/lic-policies/${policyId}/brochure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Brochure upload failed.');
      await load();
      onChanged();
      onFlash('Official PDF brochure uploaded and attached.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBrochureBusyId(null);
    }
  };

  const handleAddPendingUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    try {
      const res = await fetch('/api/admin/lic-pending-updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policyName: updName,
          planNumber: updPlan,
          summary: updSummary,
          sourceUrl: updUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not log update.');
      setUpdName('');
      setUpdPlan('');
      setUpdSummary('');
      await load();
      onFlash('Pending product update added for human verification.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not add update.');
    }
  };

  const handleReviewDecision = async (id: number, decision: 'Approved' | 'Dismissed') => {
    onError('');
    try {
      const res = await fetch(`/api/admin/lic-pending-updates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reviewerNote: `Reviewed by admin on ${new Date().toISOString().slice(0, 10)}` }),
      });
      if (!res.ok) throw new Error('Could not record decision.');
      await load();
      onChanged();
      onFlash(`Update marked ${decision}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Decision failed.');
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#162033]/10 bg-white p-8 text-xs text-[#526075]">
        Loading LIC Policy Hub management…
      </div>
    );
  }

  const totalEnquiries = policies.reduce((acc, p) => acc + (p.enquiryCount || 0), 0);
  const pendingCount = pendingUpdates.filter((u) => u.status === 'Pending Review').length;

  return (
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
          <div className="text-xs text-[#526075]">Total LIC Plans</div>
          <div className="mt-1 font-display text-3xl text-[#162033] tabular-nums">{policies.length}</div>
        </div>
        <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
          <div className="text-xs text-[#526075]">With Brochure PDF</div>
          <div className="mt-1 font-display text-3xl text-[#162033] tabular-nums">
            {policies.filter((p) => Boolean(p.brochureUrl)).length}
          </div>
        </div>
        <div className="rounded-xl border border-[#162033]/10 bg-white p-5">
          <div className="text-xs text-[#526075]">Pending Updates</div>
          <div className="mt-1 font-display text-3xl text-amber-700 tabular-nums">{pendingCount}</div>
        </div>
        <div className="rounded-xl border border-[#162033]/10 bg-[#081020] p-5 text-white">
          <div className="text-xs text-[#DFC48C]">Policy Enquiries Tracked</div>
          <div className="mt-1 font-display text-3xl tabular-nums">{totalEnquiries}</div>
        </div>
      </div>

      {/* Official Source Review Workflow */}
      <div className="rounded-xl border border-[#C9A96E]/35 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-[#162033]">
              Official LIC Source Review Workflow
            </h2>
            <p className="mt-1 text-xs text-[#526075]">
              Checks accessibility of official licindia.in portals without scraping restricted
              content. Public product pages update only after human verification and approval.
            </p>
          </div>
          <button
            type="button"
            disabled={checking}
            onClick={handleCheckSources}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#081020] px-4 py-2 text-xs font-semibold text-[#DFC48C] hover:bg-[#142544] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking…' : 'Check Official LIC Sources'}</span>
          </button>
        </div>

        {reviewState && (
          <div className="space-y-2 rounded-lg bg-[#FAF8F4] p-4 text-xs text-[#3B485C]">
            <p className="font-medium text-[#162033]">{reviewState.lastCheckSummary}</p>
            <div className="grid gap-2 md:grid-cols-3">
              {reviewState.sourceStatuses.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-[#162033]/10 bg-white p-3 hover:border-[#C9A96E]"
                >
                  <div className="flex items-center justify-between gap-1 font-semibold text-[#162033]">
                    <span>{s.label}</span>
                    <ExternalLink className="h-3 w-3 text-[#A8884E]" />
                  </div>
                  <p className="mt-1 text-[11px] text-[#526075]">{s.note}</p>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Log Pending Update */}
        <form onSubmit={handleAddPendingUpdate} className="grid gap-3 border-t border-[#162033]/10 pt-4 sm:grid-cols-12">
          <input
            required
            value={updName}
            onChange={(e) => setUpdName(e.target.value)}
            placeholder="New / changed LIC plan name"
            className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs sm:col-span-3"
          />
          <input
            value={updPlan}
            onChange={(e) => setUpdPlan(e.target.value)}
            placeholder="Plan No."
            className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs sm:col-span-2"
          />
          <input
            required
            value={updSummary}
            onChange={(e) => setUpdSummary(e.target.value)}
            placeholder="Summary of LIC circular or launch change"
            className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs sm:col-span-4"
          />
          <button
            type="submit"
            className="rounded-md bg-[#C9A96E] px-3 py-2 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C] sm:col-span-3"
          >
            Log Pending Update
          </button>
        </form>

        {pendingUpdates.length > 0 && (
          <div className="space-y-2 pt-2">
            {pendingUpdates.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#162033]/10 bg-[#FAF8F4] px-4 py-3 text-xs"
              >
                <div>
                  <strong className="text-[#162033]">
                    {u.policyName} {u.planNumber ? `(Plan ${u.planNumber})` : ''}
                  </strong>
                  <p className="text-[#465469]">{u.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  {u.status === 'Pending Review' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReviewDecision(u.id, 'Approved')}
                        className="inline-flex items-center gap-1 rounded bg-emerald-700 px-3 py-1 font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewDecision(u.id, 'Dismissed')}
                        className="rounded border border-[#162033]/20 px-3 py-1 font-medium text-[#465469]"
                      >
                        Dismiss
                      </button>
                    </>
                  ) : (
                    <span className="rounded bg-white px-2.5 py-0.5 font-medium text-[#526075]">
                      {u.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Catalogue Table */}
      <div className="rounded-xl border border-[#162033]/10 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-[#162033]">LIC Policy Catalogue</h2>
            <p className="text-xs text-[#526075]">
              Add, edit, verify UINs/plan numbers, attach official brochure PDFs, or mark withdrawn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing({ ...EMPTY_POLICY })}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#C9A96E] px-4 py-2 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C]"
          >
            <Plus className="h-4 w-4" />
            <span>Add New LIC Policy</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-[#162033]/12 text-[#526075]">
              <tr>
                <th className="py-2.5 pr-3">Policy</th>
                <th className="py-2.5 pr-3">Plan / UIN</th>
                <th className="py-2.5 pr-3">Availability</th>
                <th className="py-2.5 pr-3">Verified</th>
                <th className="py-2.5 pr-3">Enquiries</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162033]/8">
              {policies.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-3 font-medium text-[#162033]">
                    {p.name}
                    <div className="text-[11px] font-normal text-[#526075]">{p.category}</div>
                  </td>
                  <td className="py-3 pr-3 font-mono text-[11px] text-[#3B485C]">
                    Plan {p.planNumber || '—'}
                    <div className="text-[#64748B]">{p.uin || 'Verify'}</div>
                  </td>
                  <td className="py-3 pr-3 text-[#3B485C]">{p.availabilityStatus}</td>
                  <td className="py-3 pr-3 text-[#526075] tabular-nums">{p.lastVerifiedDate}</td>
                  <td className="py-3 pr-3 font-semibold text-[#162033] tabular-nums">
                    {p.enquiryCount || 0}
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#162033]/20 px-2 py-1 text-[11px] font-medium text-[#162033] hover:border-[#C9A96E]">
                        <FileUp className="h-3 w-3 text-[#A8884E]" />
                        <span>{brochureBusyId === p.id ? 'Uploading…' : p.brochureUrl ? 'Replace PDF' : 'Upload PDF'}</span>
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleBrochureUpload(p.id, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setEditing({ ...EMPTY_POLICY, ...p })}
                        className="rounded bg-[#081020] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        aria-label={`Delete ${p.name}`}
                        className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Policy Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSavePolicy}
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#C9A96E]/40 bg-white p-6 shadow-2xl space-y-4"
          >
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="absolute right-4 top-4 rounded p-1 text-[#526075] hover:text-[#162033]"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-display text-2xl text-[#162033]">
              {editing.id ? 'Edit LIC Policy' : 'Add LIC Policy'}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Official Name *</label>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">Plan No.</label>
                  <input
                    value={editing.planNumber}
                    onChange={(e) => setEditing({ ...editing, planNumber: e.target.value })}
                    className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3B485C]">UIN</label>
                  <input
                    value={editing.uin}
                    onChange={(e) => setEditing({ ...editing, uin: e.target.value })}
                    className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Category</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as LicCategory })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                >
                  {LIC_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Sales Availability</label>
                <select
                  value={editing.availabilityStatus}
                  onChange={(e) =>
                    setEditing({ ...editing, availabilityStatus: e.target.value as LicAvailabilityStatus })
                  }
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                >
                  {LIC_AVAILABILITY_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Launch Group</label>
                <select
                  value={editing.launchGroup}
                  onChange={(e) => setEditing({ ...editing, launchGroup: e.target.value as '2026' | 'Recent' })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                >
                  <option value="2026">2026 Launch</option>
                  <option value="Recent">Recent Launch</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Last Verified Date</label>
                <input
                  type="date"
                  value={editing.lastVerifiedDate}
                  onChange={(e) => setEditing({ ...editing, lastVerifiedDate: e.target.value })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Short Summary *</label>
                <textarea
                  required
                  rows={2}
                  value={editing.shortSummary}
                  onChange={(e) => setEditing({ ...editing, shortSummary: e.target.value })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Simple Explanation</label>
                <textarea
                  rows={2}
                  value={editing.simpleExplanation}
                  onChange={(e) => setEditing({ ...editing, simpleExplanation: e.target.value })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Official Product Page URL</label>
                <input
                  value={editing.officialPageUrl}
                  onChange={(e) => setEditing({ ...editing, officialPageUrl: e.target.value })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Source Reference</label>
                <input
                  value={editing.sourceReference}
                  onChange={(e) => setEditing({ ...editing, sourceReference: e.target.value })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#3B485C]">Important Limitations</label>
                <input
                  value={editing.limitations}
                  onChange={(e) => setEditing({ ...editing, limitations: e.target.value })}
                  className="w-full rounded border border-[#162033]/20 bg-[#FAF8F4] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#3B485C]">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editing.isArchived}
                  onChange={(e) => setEditing({ ...editing, isArchived: e.target.checked })}
                />
                <span>Archive (hide from public catalogue)</span>
              </label>
              <a
                href={LIC_OFFICIAL_SOURCES[2].url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#A8884E] underline"
              >
                Open Official LIC Products Page
              </a>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#162033]/10 pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-[#162033]/20 px-4 py-2 text-xs font-medium text-[#465469]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#C9A96E] px-5 py-2 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving…' : 'Save Policy'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
