import { useState, useRef, useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import {
  ADVISORY_TOPICS,
  buildWhatsAppUrl,
  type AdvisoryTopic,
  type PracticeSettings,
  type RouteId,
  type UtmParams,
} from '../shared/types.ts';
import { ConsentFormFields } from './ConsentFormFields.tsx';

interface AiConciergeDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: PracticeSettings;
  utm: UtmParams;
  onNavigate: (route: RouteId) => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  escalation?: boolean;
  degraded?: boolean;
  streaming?: boolean;
}

const STARTER_PROMPTS = [
  'Term insurance vs. savings policy?',
  'What is a mediclaim waiting period?',
  'Difference between nominee and heir?',
  'What should I keep ready for a review?',
];

export function AiConciergeDrawer({
  open,
  onClose,
  settings,
  utm,
  onNavigate,
}: AiConciergeDrawerProps) {
  const [sessionId] = useState(() => `ses_${window.crypto.randomUUID()}`);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Welcome to Secure with Sushil. I can explain Indian life insurance, mediclaim terms, and claim-time checklists in plain English, or help arrange a private callback with Sushil. Please avoid sharing Aadhaar, PAN, OTPs, or medical reports here.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detectedTopic, setDetectedTopic] = useState<AdvisoryTopic>('General Guidance');
  const [showEnquiryForm, setShowEnquiryForm] = useState(false);

  // Consent-based callback form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [topic, setTopic] = useState<AdvisoryTopic>('General Guidance');
  const [purposeConsultation, setPurposeConsultation] = useState(false);
  const [purposeWhatsapp, setPurposeWhatsapp] = useState(false);
  const [purposeFollowup, setPurposeFollowup] = useState(false);
  const [submittingLead, setSubmittingLead] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, showEnquiryForm, submittedRef]);

  useEffect(() => {
    if (open) setTopic(detectedTopic);
  }, [detectedTopic, open]);

  if (!open) return null;

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendingRef.current) return;

    sendingRef.current = true;
    setError('');
    // A retry after a failed send reuses the question already on screen.
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      return last.role === 'user' && last.content === trimmed
        ? prev
        : [...prev, { role: 'user', content: trimmed }];
    });
    setLoading(true);
    // Empty the box right away; the question is already shown in the chat.
    setInput((current) => (current.trim() === trimmed ? '' : current));

    const controller = new AbortController();
    let timeoutId = window.setTimeout(() => controller.abort(), 30_000);
    let partial = '';
    // Replaces the half-written answer (if any) with the given messages.
    const replacePartial = (...next: Message[]) =>
      setMessages((prev) => [...prev.filter((m) => !m.streaming), ...next]);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/json' },
        body: JSON.stringify({ sessionId, message: trimmed }),
        signal: controller.signal,
      });

      type ChatApiResponse = {
        reply?: unknown;
        detectedTopic?: unknown;
        escalationNeeded?: unknown;
        degraded?: unknown;
      };
      // Proxies may return HTML or an empty response during an outage.
      // Parse defensively so users never see a raw JSON parsing exception.
      let raw = '';
      if (res.headers.get('content-type')?.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          window.clearTimeout(timeoutId);
          timeoutId = window.setTimeout(() => controller.abort(), 30_000);
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';
          for (const block of events) {
            const event = JSON.parse(block.slice(6)) as { delta?: string; done?: ChatApiResponse };
            if (event.done) raw = JSON.stringify(event.done);
            if (event.delta) {
              partial += event.delta;
              replacePartial({ role: 'assistant', content: partial, streaming: true });
            }
          }
        }
      } else {
        raw = await res.text();
      }
      let data: ChatApiResponse | null = null;
      try {
        data = raw ? (JSON.parse(raw) as ChatApiResponse) : null;
      } catch {
        data = null;
      }

      if (!res.ok || !data || typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error('Assistant response unavailable');
      }
      const response = data as ChatApiResponse;

      replacePartial({
        role: 'assistant',
        content: response.reply as string,
        escalation: Boolean(response.escalationNeeded),
        degraded: Boolean(response.degraded),
      });
      if (
        typeof response.detectedTopic === 'string' &&
        ADVISORY_TOPICS.includes(response.detectedTopic as AdvisoryTopic)
      ) {
        setDetectedTopic(response.detectedTopic as AdvisoryTopic);
      }
    } catch {
      replacePartial();
      // Put the question back so the visitor can retry without retyping,
      // unless they have already started typing the next one.
      setInput((current) => current || trimmed);
      setError(
        "We couldn't connect to the assistant just now. Your question is still in the box—please try again, or request a private callback with Sushil.",
      );
    } finally {
      window.clearTimeout(timeoutId);
      sendingRef.current = false;
      setLoading(false);
    }
  };

  const submitCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmittingLead(true);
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
          sourceChannel: 'AI Concierge',
          message: `Callback requested after concierge conversation on ${topic}.`,
          purposeConsultation,
          purposeFollowup,
          purposeWhatsapp,
          aiSessionId: sessionId,
          ...utm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit request.');
      setSubmittedRef(data.referenceCode);
      setShowEnquiryForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save request.');
    } finally {
      setSubmittingLead(false);
    }
  };

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello Sushil, I had a question about ${detectedTopic} on your website and would appreciate your guidance.`,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-[#040812]/55 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Advisory Assistant"
    >
      <div className="flex h-[88vh] w-full flex-col overflow-hidden border border-[#C9A96E]/30 bg-[#0B1528] text-[#FAF8F4] shadow-2xl sm:h-[640px] sm:max-w-[430px] sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-medium text-[#FAF8F4]">
              Advisory Assistant
            </h2>
            <p className="text-xs text-slate-400">
              General education · Human handoff available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-slate-300 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#C9A96E] text-[#081020] font-medium'
                    : 'border border-white/10 bg-white/[0.04] text-slate-200'
                }`}
              >
                {m.content}
                {m.degraded && (
                  <p className="mt-2 border-t border-white/10 pt-2 text-[11px] text-[#DFC48C]">
                    Live AI temporarily unavailable · General information only; please verify exact terms in your policy wording.
                  </p>
                )}
                {m.escalation && (
                  <div className="mt-3 border-t border-white/10 pt-2.5 text-xs text-[#DFC48C]">
                    This sounds specific to your personal policy or situation.{' '}
                    <button
                      type="button"
                      onClick={() => setShowEnquiryForm(true)}
                      className="underline underline-offset-4 hover:text-white"
                    >
                      Request Sushil&apos;s direct review
                    </button>
                    .
                  </div>
                )}
              </div>
            </div>
          ))}

          {messages.length === 1 && !loading && (
            <div className="space-y-2 pt-1">
              <p className="text-xs text-slate-400">Common questions:</p>
              <div className="flex flex-col gap-2">
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-lg border border-white/12 bg-white/[0.02] px-3.5 py-2.5 text-left text-xs text-slate-200 transition-colors hover:border-[#C9A96E]/50 hover:bg-white/[0.06]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && !messages.some((m) => m.streaming) && (
            <div className="flex justify-start">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-slate-300">
                Preparing a clear explanation…
              </div>
            </div>
          )}

          {submittedRef && (
            <div className="rounded-xl border border-[#C9A96E]/35 bg-[#12203A] p-4 text-sm">
              <div className="flex items-center gap-2 font-medium text-[#DFC48C]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Callback Request Logged</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                Reference <span className="font-mono text-white">{submittedRef}</span>. Your summary
                has been saved for Sushil&apos;s review with your consent record.
              </p>
            </div>
          )}

          {showEnquiryForm && !submittedRef && (
            <form
              onSubmit={submitCallback}
              className="space-y-3 rounded-xl border border-[#C9A96E]/30 bg-[#0F1C34] p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base text-[#FAF8F4]">Request a Private Callback</h3>
                <button
                  type="button"
                  onClick={() => setShowEnquiryForm(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
              <input
                type="text"
                required
                placeholder="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-[#081020] px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
              <input
                type="tel"
                required
                placeholder="Mobile number (+91)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-[#081020] px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-[#081020] px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />
                <input
                  type="text"
                  placeholder="City (optional)"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-[#081020] px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />
              </div>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as AdvisoryTopic)}
                className="w-full rounded-md border border-white/15 bg-[#081020] px-3 py-2 text-xs text-white"
              >
                {ADVISORY_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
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
                  onClose();
                  onNavigate(r);
                }}
                dark
              />
              <button
                type="submit"
                disabled={submittingLead}
                className="w-full rounded-md bg-[#C9A96E] px-4 py-2.5 text-xs font-semibold text-[#081020] transition-colors hover:bg-[#DFC48C] disabled:opacity-60"
              >
                {submittingLead ? 'Submitting…' : 'Send Consent-Based Request'}
              </button>
            </form>
          )}

          {error && (
            <div className="rounded-lg border border-[#C9A96E]/25 bg-[#12203A] px-3.5 py-2.5 text-xs text-[#DFC48C]">
              {error}
            </div>
          )}
        </div>

        {/* Footer Actions & Input */}
        <div className="border-t border-white/10 bg-[#081020] px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowEnquiryForm(true)}
              className="inline-flex items-center gap-1 text-[#DFC48C] hover:text-white"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Request Human Callback</span>
            </button>
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
              >
                <span>WhatsApp</span>
                <ArrowRight className="h-3 w-3" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('book');
                }}
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
              >
                <span>Book Slot</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a general insurance question…"
              maxLength={1200}
              className="flex-1 rounded-md border border-white/15 bg-[#0C172B] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#C9A96E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#C9A96E] text-[#081020] transition-colors hover:bg-[#DFC48C] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
