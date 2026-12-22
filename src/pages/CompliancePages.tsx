import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { PracticeSettings, RouteId } from '../shared/types.ts';

interface LegalProps {
  settings: PracticeSettings;
  onNavigate: (route: RouteId) => void;
}

function LegalShell({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[#FAF8F4] py-16 sm:py-20">
      <div className="mx-auto max-w-3xl space-y-6 px-5 sm:px-8">
        <p className="text-xs font-medium tracking-widest text-[#A8884E]">{kicker}</p>
        <h1 className="font-display text-3xl font-normal text-[#162033] sm:text-4xl">{title}</h1>
        <div className="gold-hairline h-px w-full" />
        <div className="space-y-5 text-sm leading-[1.75] text-[#3B485C]">{children}</div>
      </div>
    </div>
  );
}

export function PrivacyNoticePage({ settings, onNavigate }: LegalProps) {
  return (
    <LegalShell
      kicker={`Standalone Privacy Notice · ${settings.privacyNoticeVersion}`}
      title="How Secure with Sushil collects and protects your personal data"
    >
      <p>
        This standalone notice is issued in alignment with the{' '}
        <strong>Digital Personal Data Protection (DPDP) Act, 2023</strong> and the{' '}
        <strong>DPDP Rules, 2025</strong> (India).
      </p>
      <h2 className="font-display text-xl text-[#162033]">1. Personal Data Collected</h2>
      <p>
        On public forms and the advisory assistant, we collect only minimal details voluntarily
        provided by you: full name, mobile number, optional email address, optional city, advisory
        topic, brief enquiry notes, and basic campaign attribution tags (UTM parameters). We do not
        request Aadhaar, PAN, bank account numbers, OTPs, or medical reports through public website
        forms.
      </p>
      <h2 className="font-display text-xl text-[#162033]">2. Specific Purposes of Processing</h2>
      <ul className="ml-5 list-disc space-y-1.5">
        <li>Responding to your enquiry and scheduling requested consultations.</li>
        <li>Sending appointment confirmations on WhatsApp (only if you separately opt in).</li>
        <li>Sending occasional educational insurance guides or renewal reminders (only if you separately opt in).</li>
      </ul>
      <h2 className="font-display text-xl text-[#162033]">3. Retention &amp; Safeguards</h2>
      <p>
        Enquiry records are retained only as long as reasonably required to fulfil the consultation
        purpose or meet applicable regulatory record-keeping duties. Administrative dashboards are
        protected by authenticated access controls.
      </p>
      <h2 className="font-display text-xl text-[#162033]">4. Your Rights &amp; Grievance Contact</h2>
      <p>
        You may request access, correction, erasure, or withdrawal of consent at any time via our{' '}
        <button
          type="button"
          onClick={() => onNavigate('data-rights')}
          className="font-medium text-[#0E1A30] underline underline-offset-4"
        >
          Consent &amp; Data Requests form
        </button>{' '}
        or by contacting our Grievance Officer placeholder at{' '}
        <span className="font-medium text-[#162033]">{settings.grievanceEmail}</span>. You also
        retain the right to escalate unresolved grievances to the Data Protection Board of India
        (DPBI).
      </p>
    </LegalShell>
  );
}

export function TermsPage({ settings }: LegalProps) {
  return (
    <LegalShell kicker="Website Terms & Disclaimers" title="Terms of Use & Educational Scope">
      <p>
        By accessing Secure with Sushil, you acknowledge that all articles, checklists, FAQ answers,
        and AI assistant responses on this website constitute{' '}
        <strong>general insurance and financial protection education</strong>—not personalised
        investment advice, legal counsel, tax advice, or an offer to bind insurance coverage.
      </p>
      <h2 className="font-display text-xl text-[#162033]">No Guaranteed Returns or Quotes</h2>
      <p>
        Premiums, bonuses, waiting periods, exclusions, and claim admissibility are determined
        solely by the concerned insurer under the approved policy contract (UIN) after underwriting.
      </p>
      <h2 className="font-display text-xl text-[#162033]">AI Assistant Boundary</h2>
      <p>
        The website&apos;s educational assistant uses automated language technology to explain
        general terms. It does not substitute for human review by{' '}
        <strong>{settings.advisorName}</strong>.
      </p>
    </LegalShell>
  );
}

export function DisclosuresPage({ settings }: LegalProps) {
  return (
    <LegalShell
      kicker="Regulatory Notice · IRDAI 2024 Framework"
      title="IRDAI Solicitation & Practice Disclosures"
    >
      <p className="rounded-lg border border-[#C9A96E]/40 bg-white p-4 font-semibold text-[#162033]">
        Insurance is the subject matter of solicitation.
      </p>
      <dl className="divide-y divide-[#162033]/12 rounded-xl border border-[#162033]/12 bg-white px-6">
        {[
          ['Brand / Website Name', settings.brandName],
          ['Registered Advisor Name', settings.advisorName],
          ['IRDAI Licence / Registration No.', settings.irdaiLicenseNo],
          ['Licence Category', settings.licenseCategory],
          ['Associated Principal Insurer(s)', settings.principalInsurers],
          ['Office Location', settings.officeAddress],
          ['Grievance Contact', settings.grievanceEmail],
        ].map(([k, v]) => (
          <div key={k} className="py-3.5 sm:grid sm:grid-cols-3 sm:gap-4">
            <dt className="text-xs font-medium text-[#526075]">{k}</dt>
            <dd className="mt-1 font-medium text-[#162033] sm:col-span-2 sm:mt-0">{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        In alignment with the IRDAI (Protection of Policyholders&apos; Interests, Operations and
        Allied Matters of Insurers) Regulations, 2024 and applicable Master Circulars, product
        illustrations, insurer logos, and paid product promotions are published only after insurer
        verification and compliance approval where required. No rebates or inducements are offered.
      </p>
    </LegalShell>
  );
}

export function DataRightsPage({ settings }: LegalProps) {
  const [requesterName, setRequesterName] = useState('');
  const [requesterContact, setRequesterContact] = useState('');
  const [requestType, setRequestType] = useState<
    'Access' | 'Correction' | 'Withdraw Consent' | 'Erasure' | 'Grievance'
  >('Withdraw Consent');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [refCode, setRefCode] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/data-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterName, requesterContact, requestType, details }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not log request.');
      setRefCode(data.referenceCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LegalShell
      kicker="DPDP Act Data Principal Portal"
      title="Consent Withdrawal & Data Rights Request"
    >
      <p>
        Withdrawing consent or requesting erasure is just as simple as submitting an enquiry.
        Reference your mobile number or email used previously. Grievance desk:{' '}
        <span className="font-medium text-[#162033]">{settings.grievanceEmail}</span>.
      </p>

      {refCode ? (
        <div className="rounded-xl border border-[#C9A96E]/40 bg-white p-6 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-[#162033]">
            <CheckCircle2 className="h-5 w-5 text-[#A8884E]" />
            <span>Request Logged</span>
          </div>
          <p className="text-sm text-[#465469]">
            Tracking reference: <span className="font-mono font-semibold">{refCode}</span>. Our
            advisor desk will process and confirm your request.
          </p>
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="space-y-4 rounded-xl border border-[#162033]/12 bg-white p-6 sm:p-8"
        >
          <input
            required
            type="text"
            placeholder="Your full name"
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
            className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
          />
          <input
            required
            type="text"
            placeholder="Email or mobile number used in your enquiry"
            value={requesterContact}
            onChange={(e) => setRequesterContact(e.target.value)}
            className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
          />
          <select
            value={requestType}
            onChange={(e) =>
              setRequestType(
                e.target.value as
                  | 'Access'
                  | 'Correction'
                  | 'Withdraw Consent'
                  | 'Erasure'
                  | 'Grievance',
              )
            }
            className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
          >
            <option value="Withdraw Consent">Withdraw Consent</option>
            <option value="Erasure">Erase My Enquiry Data</option>
            <option value="Access">Request Copy of My Data</option>
            <option value="Correction">Correct My Contact Details</option>
            <option value="Grievance">Privacy Grievance</option>
          </select>
          <textarea
            rows={3}
            placeholder="Optional details or reference code"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
          />
          {error && (
            <div className="rounded-md border border-red-300 bg-red-50 px-3.5 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-[#081020] px-6 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#162642] disabled:opacity-60"
          >
            {submitting ? 'Submitting…' : 'Submit Data Request'}
          </button>
        </form>
      )}
    </LegalShell>
  );
}
