import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CalendarCheck,
  ExternalLink,
  FileDown,
  MessageCircle,
  Phone,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  LIC_INDEPENDENT_DISCLAIMER,
  type LicPolicyRecord,
} from '../shared/licPolicies.ts';
import { buildWhatsAppUrl, type PracticeSettings } from '../shared/types.ts';

interface LicPolicyDetailModalProps {
  policy: LicPolicyRecord;
  settings: PracticeSettings;
  isCompared: boolean;
  onClose: () => void;
  onEnquire: (policy: LicPolicyRecord) => void;
  onCalculate: (policy: LicPolicyRecord) => void;
  onToggleCompare: (policy: LicPolicyRecord) => void;
  onBook: () => void;
}

export function LicPolicyDetailModal({
  policy,
  settings,
  isCompared,
  onClose,
  onEnquire,
  onCalculate,
  onToggleCompare,
  onBook,
}: LicPolicyDetailModalProps) {
  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello Sushil ji, I would like verified details and an official illustration for ${policy.name}${policy.planNumber ? ` (Plan ${policy.planNumber})` : ''}.`,
  );

  const statusClass =
    policy.availabilityStatus === 'Available for Sale'
      ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30'
      : policy.availabilityStatus === 'Close-Ended (Limited Window)'
        ? 'bg-amber-500/15 text-amber-200 border-amber-400/30'
        : policy.availabilityStatus === 'Withdrawn / Discontinued'
          ? 'bg-red-500/15 text-red-200 border-red-400/30'
          : 'bg-sky-500/15 text-sky-200 border-sky-400/30';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${policy.name} details`}
    >
      <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#C9A96E]/40 bg-[#FAF8F4] shadow-2xl">
        {/* Sticky Midnight Navy Header */}
        <div className="sticky top-0 z-10 border-b border-[#C9A96E]/25 bg-[#081020] px-6 py-5 text-[#FAF8F4] sm:px-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy details"
            className="absolute right-4 top-4 rounded-md border border-white/15 p-2 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-wrap items-center gap-2 pr-10 text-xs">
            <span className="rounded border border-[#C9A96E]/40 bg-[#C9A96E]/15 px-2.5 py-0.5 font-mono text-[#DFC48C]">
              Plan {policy.planNumber || '—'}
            </span>
            <span className="rounded border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-slate-200">
              UIN: {policy.uin || 'Verify'}
            </span>
            <span className={`rounded border px-2.5 py-0.5 font-medium ${statusClass}`}>
              {policy.availabilityStatus}
            </span>
            <span className="rounded border border-white/10 px-2.5 py-0.5 text-slate-300">
              {policy.category}
            </span>
          </div>

          <h2 className="mt-3 pr-10 font-display text-2xl font-normal sm:text-3xl">
            {policy.name}
          </h2>
          <p className="mt-1 text-xs text-slate-300">{policy.planNature}</p>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CalendarCheck className="h-3.5 w-3.5 text-[#DFC48C]" />
              Last verified: <strong className="text-slate-200">{policy.lastVerifiedDate}</strong>
            </span>
            {policy.launchDate && (
              <span>Launch date: {policy.launchDate}</span>
            )}
            {policy.closeDate && (
              <span className="text-amber-300">Scheduled close: {policy.closeDate}</span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="space-y-6 p-6 sm:p-8">
          {/* Plain-English Overview */}
          <div className="rounded-xl border border-[#C9A96E]/30 bg-white p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A8884E]">
              In Simple Language
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#3B485C]">
              {policy.simpleExplanation || policy.shortSummary}
            </p>
            {policy.marketLinkedNote && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300/60 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{policy.marketLinkedNote}</span>
              </div>
            )}
          </div>

          {/* Key Facts Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Minimum Entry Age', value: policy.minEntryAge },
              { label: 'Maximum Entry Age', value: policy.maxEntryAge },
              { label: 'Policy Term', value: policy.policyTerm },
              { label: 'Premium Payment Term', value: policy.premiumPaymentTerm },
              { label: 'Minimum Sum Assured', value: policy.minSumAssured },
              { label: 'Maximum Sum Assured', value: policy.maxSumAssured },
              { label: 'Payment Options', value: policy.premiumPaymentOptions || 'Verify brochure' },
              { label: 'Loan Facility', value: policy.loanFacility || 'Verify brochure' },
              { label: 'Optional Riders', value: policy.riders || 'Verify brochure' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[#162033]/10 bg-white p-3.5">
                <div className="text-[11px] font-medium text-[#526075]">{item.label}</div>
                <div className="mt-1 text-xs font-semibold leading-snug text-[#162033]">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Benefits Clarity */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-700/15 bg-white p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-4 w-4" />
                <span>Guaranteed vs. Non-Guaranteed Benefits</span>
              </div>
              <p className="text-xs leading-relaxed text-[#3B485C]">
                <strong>Guaranteed Benefits:</strong> {policy.guaranteedBenefits || 'Refer to official policy schedule.'}
              </p>
              <p className="text-xs leading-relaxed text-[#3B485C]">
                <strong>Bonus Eligibility:</strong> {policy.bonusEligibility || 'Verify in official brochure.'}
              </p>
            </div>

            <div className="rounded-xl border border-[#162033]/10 bg-white p-5 space-y-2">
              <h4 className="text-xs font-semibold text-[#162033]">Maturity &amp; Death Benefits</h4>
              <p className="text-xs leading-relaxed text-[#3B485C]">
                <strong>Maturity:</strong> {policy.maturityBenefits || 'Verify in official brochure.'}
              </p>
              <p className="text-xs leading-relaxed text-[#3B485C]">
                <strong>Death Benefit:</strong> {policy.deathBenefits || 'Verify in official brochure.'}
              </p>
            </div>
          </div>

          {/* Surrender, Exclusions & Limitations */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#162033]/10 bg-[#F1EFEA] p-4 space-y-1.5 text-xs text-[#3B485C]">
              <h4 className="font-semibold text-[#162033]">Surrender Conditions</h4>
              <p className="leading-relaxed">{policy.surrenderConditions || 'Refer to official policy wording.'}</p>
            </div>
            <div className="rounded-xl border border-[#162033]/10 bg-[#F1EFEA] p-4 space-y-1.5 text-xs text-[#3B485C]">
              <h4 className="font-semibold text-[#162033]">Exclusions &amp; Important Limitations</h4>
              <p className="leading-relaxed">{policy.exclusionsAndConditions}</p>
              {policy.limitations && (
                <p className="pt-1 leading-relaxed text-[#526075]">
                  <strong>Key Limitation:</strong> {policy.limitations}
                </p>
              )}
            </div>
          </div>

          {/* Official Links */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#162033]/10 bg-white p-4 text-xs">
            <span className="font-medium text-[#526075]">Official References:</span>
            {policy.brochureUrl && (
              <a
                href={policy.brochureUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#C9A96E]/60 px-3 py-1.5 font-semibold text-[#162033] hover:bg-[#FAF8F4]"
              >
                <FileDown className="h-3.5 w-3.5 text-[#A8884E]" />
                <span>Download Uploaded Brochure (PDF)</span>
              </a>
            )}
            <a
              href={policy.officialPageUrl || 'https://licindia.in/web/guest/products'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#162033]/20 px-3 py-1.5 font-semibold text-[#162033] hover:border-[#C9A96E]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#A8884E]" />
              <span>Official LIC Product Page</span>
            </a>
            <span className="text-[11px] text-[#526075]">
              Source: {policy.sourceReference || 'licindia.in'}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="rounded-2xl border border-[#C9A96E]/35 bg-[#081020] p-5 text-[#FAF8F4]">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onEnquire(policy)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#C9A96E] px-4 py-2.5 text-xs font-semibold text-[#081020] hover:bg-[#DFC48C]"
              >
                <span>Enquire About This Policy</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onCalculate(policy)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#C9A96E]/55 px-4 py-2.5 text-xs font-semibold text-[#DFC48C] hover:bg-[#C9A96E]/10"
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Calculate My Premium</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleCompare(policy)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-4 py-2.5 text-xs font-semibold ${
                  isCompared
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/20 text-slate-200 hover:border-[#C9A96E]'
                }`}
              >
                <Scale className="h-3.5 w-3.5" />
                <span>{isCompared ? 'Added to Compare' : 'Compare This Policy'}</span>
              </button>

              <button
                type="button"
                onClick={onBook}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:border-[#C9A96E]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Talk to Sushil</span>
              </button>

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp Consultation</span>
                </a>
              )}
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-[#526075]">
            {LIC_INDEPENDENT_DISCLAIMER}
          </p>
        </div>
      </div>
    </div>
  );
}
