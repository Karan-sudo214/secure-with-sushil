import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import {
  ADVISORY_TOPICS,
  MEETING_MODES,
  TIME_SLOTS,
  buildInstagramUrl,
  buildWhatsAppUrl,
  type AdvisoryTopic,
  type MeetingMode,
  type PracticeSettings,
  type RouteId,
  type UtmParams,
} from '../shared/types.ts';
import { ConsentFormFields } from '../components/ConsentFormFields.tsx';

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

interface ConversionPageProps {
  settings: PracticeSettings;
  utm: UtmParams;
  onNavigate: (route: RouteId) => void;
}

export function BookConsultationPage({ settings, utm, onNavigate }: ConversionPageProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [topic, setTopic] = useState<AdvisoryTopic>('LIC & Life Insurance');
  const [meetingMode, setMeetingMode] = useState<MeetingMode>('Phone Call');
  const [scheduledDate, setScheduledDate] = useState<string>(getTomorrowIso());
  const [scheduledSlot, setScheduledSlot] = useState<string>(TIME_SLOTS[0]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const [purposeConsultation, setPurposeConsultation] = useState(false);
  const [purposeWhatsapp, setPurposeWhatsapp] = useState(false);
  const [purposeFollowup, setPurposeFollowup] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{
    appointmentReference: string;
    scheduledDate: string;
    scheduledSlot: string;
    meetingMode: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    fetch(`/api/public/slots?date=${encodeURIComponent(scheduledDate)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const booked: string[] = Array.isArray(data.bookedSlots) ? data.bookedSlots : [];
        setBookedSlots(booked);
        if (booked.includes(scheduledSlot)) {
          const open = TIME_SLOTS.find((s) => !booked.includes(s));
          if (open) setScheduledSlot(open);
        }
      })
      .catch(() => {
        if (active) setBookedSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [scheduledDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          city,
          topic,
          meetingMode,
          scheduledDate,
          scheduledSlot,
          message,
          purposeConsultation,
          purposeFollowup,
          purposeWhatsapp,
          sourceChannel: 'Book Consultation',
          ...utm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not complete booking.');
      setConfirmation({
        appointmentReference: data.appointmentReference,
        scheduledDate: data.scheduledDate,
        scheduledSlot: data.scheduledSlot,
        meetingMode: data.meetingMode,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book slot right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    const waUrl = buildWhatsAppUrl(
      settings.whatsappNumber,
      `Hello Sushil, I just requested consultation ${confirmation.appointmentReference} for ${confirmation.scheduledDate} at ${confirmation.scheduledSlot} (${confirmation.meetingMode}) regarding ${topic}.`,
    );

    return (
      <section className="bg-[#FAF8F4] py-20">
        <div className="mx-auto max-w-2xl px-5 sm:px-8">
          <div className="rounded-xl border border-[#C9A96E]/40 bg-white p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-3 text-[#A8884E]">
              <CheckCircle2 className="h-6 w-6" />
              <h1 className="font-display text-3xl text-[#162033]">Consultation Requested</h1>
            </div>
            <p className="text-sm leading-relaxed text-[#465469]">
              Your appointment request has been recorded safely along with your consent preferences.
              Sushil will confirm your slot during advisory hours ({settings.officeHours}).
            </p>
            <dl className="grid gap-4 border-y border-[#162033]/12 py-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#526075]">Reference ID</dt>
                <dd className="mt-1 font-mono font-semibold text-[#162033]">
                  {confirmation.appointmentReference}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#526075]">Topic</dt>
                <dd className="mt-1 font-medium text-[#162033]">{topic}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#526075]">Preferred Date &amp; Time</dt>
                <dd className="mt-1 font-medium text-[#162033]">
                  {confirmation.scheduledDate} · {confirmation.scheduledSlot}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#526075]">Format</dt>
                <dd className="mt-1 font-medium text-[#162033]">{confirmation.meetingMode}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-4">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md bg-[#081020] px-5 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#162642]"
                >
                  <MessageCircle className="h-4 w-4 text-[#C9A96E]" />
                  <span>Share Summary on WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigate('knowledge')}
                className="rounded-md border border-[#162033]/20 px-5 py-3 text-sm font-medium text-[#162033] hover:border-[#C9A96E]"
              >
                Read Preparation Guide
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div>
      <section className="bg-[#081020] py-14 text-[#FAF8F4]">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <p className="text-xs font-medium tracking-widest text-[#DFC48C]">Private Consultation</p>
          <h1 className="mt-3 font-display text-3xl font-normal sm:text-5xl">
            Book a 20-minute family protection review
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
            No pressure, no obligation, and no need to upload ID documents beforehand. Just a calm,
            structured conversation about your questions.
          </p>
        </div>
      </section>

      <section className="bg-[#FAF8F4] py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          {/* Step Progress */}
          <div className="mb-8 flex items-center gap-6 border-b border-[#162033]/12 pb-5 text-xs font-medium">
            {[
              { n: 1 as const, label: '01. Topic & Format' },
              { n: 2 as const, label: '02. Date & Time' },
              { n: 3 as const, label: '03. Details & Consent' },
            ].map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => s.n < step && setStep(s.n)}
                className={`whitespace-nowrap shrink-0 pb-1 ${
                  step === s.n
                    ? 'border-b-2 border-[#C9A96E] text-[#162033]'
                    : s.n < step
                      ? 'text-[#A8884E]'
                      : 'text-[#526075]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[#162033]/12 bg-white p-6 sm:p-9 space-y-7"
          >
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl text-[#162033]">
                    What would you like to discuss?
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {ADVISORY_TOPICS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className={`rounded-lg border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                          topic === t
                            ? 'border-[#C9A96E] bg-[#081020] text-[#FAF8F4]'
                            : 'border-[#162033]/15 bg-[#FAF8F4] text-[#162033] hover:border-[#C9A96E]/60'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#162033]">Preferred meeting format</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-4">
                    {MEETING_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setMeetingMode(mode)}
                        className={`rounded-lg border px-3 py-2.5 text-center text-xs font-medium transition-colors ${
                          meetingMode === mode
                            ? 'border-[#C9A96E] bg-[#081020] text-[#DFC48C]'
                            : 'border-[#162033]/15 bg-white text-[#465469] hover:border-[#C9A96E]/60'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-6 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C]"
                  >
                    <span>Choose Date &amp; Time</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#162033]">
                    <Calendar className="h-4 w-4 text-[#A8884E]" />
                    <span>Select Preferred Date</span>
                  </label>
                  <input
                    type="date"
                    min={getTomorrowIso()}
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#162033] sm:w-64"
                  />
                </div>

                <div>
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#162033]">
                    <Clock className="h-4 w-4 text-[#A8884E]" />
                    <span>Available Slots ({settings.officeHours})</span>
                  </div>
                  {loadingSlots ? (
                    <p className="text-xs text-[#526075]">Checking availability…</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {TIME_SLOTS.map((slot) => {
                        const isBooked = bookedSlots.includes(slot);
                        const active = scheduledSlot === slot && !isBooked;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={isBooked}
                            onClick={() => setScheduledSlot(slot)}
                            className={`rounded-lg border px-4 py-3 text-xs font-medium tabular-nums transition-colors ${
                              isBooked
                                ? 'cursor-not-allowed border-[#162033]/10 bg-slate-100 text-slate-400 line-through'
                                : active
                                  ? 'border-[#C9A96E] bg-[#081020] text-[#DFC48C]'
                                  : 'border-[#162033]/15 bg-[#FAF8F4] text-[#162033] hover:border-[#C9A96E]/60'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526075] hover:text-[#162033]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    disabled={bookedSlots.includes(scheduledSlot)}
                    className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-6 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C] disabled:opacity-50"
                  >
                    <span>Enter Details</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="rounded-lg bg-[#F1EFEA] px-4 py-3 text-xs text-[#3B485C]">
                  <span className="font-semibold text-[#162033]">Selected:</span> {topic} ·{' '}
                  {meetingMode} · {scheduledDate} at {scheduledSlot}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
                      City (Optional)
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Mumbai / Delhi / Pune"
                      className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
                    Notes (Optional — do not include Aadhaar, PAN, or medical reports)
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Briefly share what prompted this conversation."
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                  />
                </div>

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
                  onNavigate={onNavigate}
                />

                {error && (
                  <div className="rounded-md border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526075] hover:text-[#162033]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-md bg-[#C9A96E] px-7 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C] disabled:opacity-60"
                  >
                    {submitting ? 'Confirming Request…' : 'Confirm Consultation Request'}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}

export function ContactPage({ settings, utm, onNavigate }: ConversionPageProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [topic, setTopic] = useState<AdvisoryTopic>('General Guidance');
  const [message, setMessage] = useState('');
  const [purposeConsultation, setPurposeConsultation] = useState(false);
  const [purposeWhatsapp, setPurposeWhatsapp] = useState(false);
  const [purposeFollowup, setPurposeFollowup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [refCode, setRefCode] = useState<string | null>(null);

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello Sushil, I am reaching out from the Contact page of Secure with Sushil.',
  );
  const igUrl = buildInstagramUrl(settings.instagramHandle);
  const igLabel = settings.instagramHandle
    ? `@${settings.instagramHandle.replace(/^@+/, '')}`
    : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          city,
          topic,
          sourceChannel: 'Contact Page',
          message,
          purposeConsultation,
          purposeFollowup,
          purposeWhatsapp,
          ...utm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit message.');
      setRefCode(data.referenceCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-[#081020] py-16 text-[#FAF8F4]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <p className="text-xs font-medium tracking-widest text-[#DFC48C]">Contact</p>
          <h1 className="mt-3 font-display text-4xl font-normal sm:text-5xl">
            Reach Secure with Sushil directly
          </h1>
          <p className="mt-4 max-w-xl text-base text-slate-300">
            Whether you are reviewing existing LIC or health policies or simply have a question,
            send a note below.
          </p>
        </div>
      </section>

      <section className="bg-[#FAF8F4] py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <h2 className="font-display text-2xl text-[#162033]">Direct Advisory Desk</h2>
            <dl className="space-y-5 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-[#A8884E]" />
                <div>
                  <dt className="text-xs text-[#526075]">Telephone</dt>
                  <dd className="font-medium text-[#162033]">{settings.phoneDisplay}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-[#A8884E]" />
                <div>
                  <dt className="text-xs text-[#526075]">Email</dt>
                  <dd className="font-medium text-[#162033]">{settings.contactEmail}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-[#A8884E]" />
                <div>
                  <dt className="text-xs text-[#526075]">Office Address</dt>
                  <dd className="font-medium text-[#162033]">{settings.officeAddress}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 text-[#A8884E]" />
                <div>
                  <dt className="text-xs text-[#526075]">Advisory Hours</dt>
                  <dd className="font-medium text-[#162033]">{settings.officeHours}</dd>
                </div>
              </div>
              {igUrl && (
                <div className="flex items-start gap-3">
                  <Instagram className="mt-0.5 h-4 w-4 text-[#A8884E]" />
                  <div>
                    <dt className="text-xs text-[#526075]">Instagram</dt>
                    <dd>
                      <a
                        href={igUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#162033] underline decoration-[#C9A96E]/60 underline-offset-4 hover:text-[#A8884E]"
                      >
                        {igLabel}
                      </a>
                    </dd>
                  </div>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap gap-3">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md bg-[#081020] px-5 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#162642]"
                >
                  <MessageCircle className="h-4 w-4 text-[#C9A96E]" />
                  <span>Start WhatsApp Conversation</span>
                </a>
              )}
              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-[#162033]/20 bg-white px-5 py-3 text-sm font-medium text-[#162033] hover:border-[#C9A96E]"
                >
                  <Instagram className="h-4 w-4 text-[#A8884E]" />
                  <span>Follow {igLabel}</span>
                </a>
              )}
            </div>

            <div className="border-t border-[#162033]/12 pt-5 text-xs text-[#526075]">
              For privacy, consent withdrawal, or data access requests, visit our{' '}
              <button
                type="button"
                onClick={() => onNavigate('data-rights')}
                className="font-medium text-[#0E1A30] underline underline-offset-4"
              >
                Data Rights portal
              </button>
              . Grievance contact: {settings.grievanceEmail}.
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[#162033]/12 bg-white p-7 sm:p-8">
              {refCode ? (
                <div className="space-y-4 py-6">
                  <div className="flex items-center gap-2 text-[#A8884E]">
                    <CheckCircle2 className="h-5 w-5" />
                    <h3 className="font-display text-2xl text-[#162033]">Message Received</h3>
                  </div>
                  <p className="text-sm text-[#465469]">
                    Reference code: <span className="font-mono font-semibold">{refCode}</span>. We
                    will reply during advisory hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRefCode(null)}
                    className="text-sm font-medium text-[#0E1A30] underline underline-offset-4"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="font-display text-2xl text-[#162033]">Send an Enquiry</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input
                      required
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full name"
                      className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                    />
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Mobile number (+91)"
                      className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email (optional)"
                      className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                    />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City (optional)"
                      className="rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                    />
                  </div>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value as AdvisoryTopic)}
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                  >
                    {ADVISORY_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can Sushil help? (Please omit sensitive IDs or medical reports.)"
                    className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#162033]"
                  />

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
                    onNavigate={onNavigate}
                  />

                  {error && (
                    <div className="rounded-md border border-red-300 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-md bg-[#C9A96E] px-5 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C] disabled:opacity-60"
                  >
                    {submitting ? 'Sending…' : 'Send Enquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
