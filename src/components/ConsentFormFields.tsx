import {
  DPDP_CONSULTATION_CONSENT_TEXT,
  DPDP_FOLLOWUP_CONSENT_TEXT,
  DPDP_WHATSAPP_CONSENT_TEXT,
  type RouteId,
} from '../shared/types.ts';

interface ConsentFormFieldsProps {
  purposeConsultation: boolean;
  purposeFollowup: boolean;
  purposeWhatsapp: boolean;
  onChange: (next: {
    purposeConsultation?: boolean;
    purposeFollowup?: boolean;
    purposeWhatsapp?: boolean;
  }) => void;
  onNavigate: (route: RouteId) => void;
  dark?: boolean;
}

export function ConsentFormFields({
  purposeConsultation,
  purposeFollowup,
  purposeWhatsapp,
  onChange,
  onNavigate,
  dark = false,
}: ConsentFormFieldsProps) {
  const textTone = dark ? 'text-slate-300' : 'text-[#3B485C]';
  const strongTone = dark ? 'text-[#FAF8F4]' : 'text-[#162033]';
  const linkTone = dark
    ? 'text-[#DFC48C] underline underline-offset-4 hover:text-white'
    : 'text-[#0E1A30] underline underline-offset-4 hover:text-[#A8884E]';
  const borderTone = dark ? 'border-white/15 bg-white/[0.03]' : 'border-[#162033]/12 bg-[#FAF8F4]';

  return (
    <div className={`space-y-3 rounded-lg border p-4 ${borderTone}`}>
      <p className={`text-xs leading-relaxed ${textTone}`}>
        <span className={`font-semibold ${strongTone}`}>Privacy &amp; Consent Notice:</span> Your
        details are collected only for the purpose you select below and never sold or shared for
        unrelated marketing. Review our standalone{' '}
        <button
          type="button"
          onClick={() => onNavigate('privacy')}
          className={`font-medium ${linkTone}`}
        >
          Privacy Notice
        </button>{' '}
        or{' '}
        <button
          type="button"
          onClick={() => onNavigate('data-rights')}
          className={`font-medium ${linkTone}`}
        >
          withdraw consent
        </button>{' '}
        at any time.
      </p>

      <label className={`flex cursor-pointer items-start gap-3 text-xs leading-relaxed ${textTone}`}>
        <input
          type="checkbox"
          required
          checked={purposeConsultation}
          onChange={(e) => onChange({ purposeConsultation: e.target.checked })}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-400 accent-[#C9A96E]"
        />
        <span>
          <strong className={strongTone}>Required:</strong> {DPDP_CONSULTATION_CONSENT_TEXT}
        </span>
      </label>

      <label className={`flex cursor-pointer items-start gap-3 text-xs leading-relaxed ${textTone}`}>
        <input
          type="checkbox"
          checked={purposeWhatsapp}
          onChange={(e) => onChange({ purposeWhatsapp: e.target.checked })}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-400 accent-[#C9A96E]"
        />
        <span>{DPDP_WHATSAPP_CONSENT_TEXT}</span>
      </label>

      <label className={`flex cursor-pointer items-start gap-3 text-xs leading-relaxed ${textTone}`}>
        <input
          type="checkbox"
          checked={purposeFollowup}
          onChange={(e) => onChange({ purposeFollowup: e.target.checked })}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-400 accent-[#C9A96E]"
        />
        <span>{DPDP_FOLLOWUP_CONSENT_TEXT}</span>
      </label>
    </div>
  );
}
