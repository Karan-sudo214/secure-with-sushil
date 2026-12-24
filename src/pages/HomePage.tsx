import { useState } from 'react';
import { ArrowRight, CheckCircle2, Instagram, MessageCircle } from 'lucide-react';
import {
  ADVISORY_TOPICS,
  MEDIA_ASSETS,
  buildInstagramUrl,
  buildWhatsAppUrl,
  type AdvisoryTopic,
  type ArticleRecord,
  type PracticeSettings,
  type RouteId,
  type TestimonialRecord,
  type UtmParams,
} from '../shared/types.ts';
import { HeroSculpture3D } from '../components/LazyScenes.tsx';
import { ConsentFormFields } from '../components/ConsentFormFields.tsx';

interface HomePageProps {
  settings: PracticeSettings;
  articles: ArticleRecord[];
  testimonials: TestimonialRecord[];
  utm: UtmParams;
  onNavigate: (route: RouteId, slug?: string) => void;
  onOpenConcierge: () => void;
}

export function HomePage({
  settings,
  articles,
  testimonials,
  utm,
  onNavigate,
  onOpenConcierge,
}: HomePageProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<AdvisoryTopic>('LIC & Life Insurance');
  const [message, setMessage] = useState('');
  const [purposeConsultation, setPurposeConsultation] = useState(false);
  const [purposeWhatsapp, setPurposeWhatsapp] = useState(false);
  const [purposeFollowup, setPurposeFollowup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successRef, setSuccessRef] = useState<string | null>(null);

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello Sushil, I visited Secure with Sushil and would like guidance on my family’s insurance protection.',
  );
  const igUrl = buildInstagramUrl(settings.instagramHandle);
  const igLabel = settings.instagramHandle
    ? `@${settings.instagramHandle.replace(/^@+/, '')}`
    : '';

  const portraitSrc = settings.portraitUrl || MEDIA_ASSETS.advisorPortrait || MEDIA_ASSETS.studioDesk;
  const videoTestimonials = testimonials.filter((t) => Boolean(t.videoUrl));
  const textTestimonials = testimonials.filter((t) => !t.videoUrl);

  const handleQuickLead = async (e: React.FormEvent) => {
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
          topic,
          sourceChannel: 'Homepage Callback',
          message,
          purposeConsultation,
          purposeFollowup,
          purposeWhatsapp,
          ...utm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit your request.');
      setSuccessRef(data.referenceCode);
      setFullName('');
      setPhone('');
      setEmail('');
      setMessage('');
      setPurposeConsultation(false);
      setPurposeWhatsapp(false);
      setPurposeFollowup(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. Cinematic 3D Midnight Navy Hero */}
      <section className="hero-atmosphere relative text-[#FAF8F4]">
        <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:py-16">
          <div className="page-enter space-y-7 lg:col-span-6">
            <p className="text-xs font-medium tracking-widest text-[#DFC48C]">
              Family Protection &amp; Insurance Advisory · {settings.city}
            </p>

            <h1 className="font-display text-4xl font-normal leading-[1.12] tracking-tight text-[#FAF8F4] sm:text-5xl lg:text-[3.45rem]">
              Thoughtful protection for the life your family is building.
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-slate-300">
              Calm, plain-English LIC, life insurance, health mediclaim, and succession planning
              guidance—shaped around real household responsibilities and claim-time readiness.
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-6 py-3.5 text-sm font-semibold text-[#081020] transition-colors hover:bg-[#DFC48C]"
              >
                <span>Book a Consultation</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {waUrl ? (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-b border-white/30 pb-1 text-sm font-medium text-[#FAF8F4] transition-colors hover:border-[#C9A96E] hover:text-[#DFC48C]"
                >
                  <MessageCircle className="h-4 w-4 text-[#C9A96E]" />
                  <span>Ask on WhatsApp</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onOpenConcierge}
                  className="inline-flex items-center gap-2 border-b border-white/30 pb-1 text-sm font-medium text-[#FAF8F4] transition-colors hover:border-[#C9A96E] hover:text-[#DFC48C]"
                >
                  <span>Ask the Advisory Assistant</span>
                  <ArrowRight className="h-4 w-4 text-[#C9A96E]" />
                </button>
              )}

              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 transition-colors hover:text-[#DFC48C]"
                >
                  <Instagram className="h-4 w-4 text-[#C9A96E]" />
                  <span>{igLabel}</span>
                </a>
              )}
            </div>
          </div>

          <div className="relative h-[320px] sm:h-[400px] lg:col-span-6 lg:h-[520px]">
            <HeroSculpture3D />
          </div>
        </div>

        {/* Quiet Compliance Strip */}
        <div className="border-t border-[#C9A96E]/20 bg-[#060C18]/70">
          <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-5 py-3.5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <span>Insurance products are subject to solicitation and individual underwriting terms.</span>
            <span>
              {settings.irdaiLicenseNo && settings.irdaiLicenseNo !== 'Pending Verification' ? (
                <>
                  IRDAI Licence No.:{' '}
                  <span className="font-mono text-slate-200">{settings.irdaiLicenseNo}</span>
                </>
              ) : (
                <span className="text-slate-300">
                  {settings.advisorName} · 15+ Years Experience · {settings.phoneDisplay}
                </span>
              )}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Meet Sushil Madan Prominent Showcase (Immediately Below Hero) */}
      <section className="bg-[#F1EFEA] py-20 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-12">
          <div className="flex flex-col lg:col-span-5">
            <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-[#C9A96E]/40 bg-white p-3 shadow-md">
              <div className="aspect-[4/5] overflow-hidden rounded-xl bg-white">
                <img
                  src={portraitSrc}
                  alt={`Portrait of ${settings.advisorName}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="pt-3.5 pb-1 text-center">
                <div className="font-display text-xl text-[#162033]">{settings.advisorName}</div>
                <div className="text-xs text-[#526075]">
                  Senior Financial Advisor · LIC &amp; Mediclaim
                </div>
                {igUrl && (
                  <a
                    href={igUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#755B29] hover:text-[#162033]"
                  >
                    <Instagram className="h-3.5 w-3.5" />
                    <span>{igLabel}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center space-y-6 lg:col-span-7">
            <p className="text-xs font-medium tracking-widest text-[#755B29]">
              Meet {settings.advisorName}
            </p>
            <h2 className="font-display text-3xl font-normal leading-tight text-[#162033] sm:text-4xl">
              15 years of experience. 1,000+ clients served. A commitment to protecting families.
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-[#465469]">
              For Sushil Madan, insurance is not simply about selling policies. It is about
              building relationships, explaining terms plainly, and standing by families through
              mediclaim and insurance claim processes when they need guidance the most.
            </p>
            <p className="max-w-xl text-sm leading-relaxed text-[#526075]">
              As an MDRT-recognised professional, he brings dedicated, approachable support long
              after the initial policy purchase—so your household always has someone dependable to
              call.
            </p>

            <div className="grid grid-cols-3 gap-5 border-y border-[#162033]/12 py-5 max-w-lg">
              <div>
                <div className="font-display text-2xl text-[#162033] sm:text-3xl tabular-nums">
                  15+
                </div>
                <div className="mt-0.5 text-xs text-[#526075]">Years Experience</div>
              </div>
              <div>
                <div className="font-display text-2xl text-[#162033] sm:text-3xl tabular-nums">
                  1,000+
                </div>
                <div className="mt-0.5 text-xs text-[#526075]">Clients Served</div>
              </div>
              <div>
                <div className="font-display text-2xl text-[#162033] sm:text-3xl">MDRT</div>
                <div className="mt-0.5 text-xs text-[#526075]">Recognised Advisor</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 border-b border-[#0E1A30]/40 pb-1 text-sm font-semibold text-[#0E1A30] transition-colors hover:border-[#755B29] hover:text-[#755B29]"
              >
                <span>Read more about Sushil</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#526075] transition-colors hover:text-[#755B29]"
                >
                  <Instagram className="h-4 w-4 text-[#755B29]" />
                  <span>Follow {igLabel}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Advisory Pillars (Warm Alabaster, Asymmetric Editorial Grid) */}
      <section className="bg-[#FAF8F4] py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-14 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-widest text-[#755B29]">
                Core Practice Areas
              </p>
              <h2 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#162033] sm:text-4xl">
                Four pillars of lasting household protection
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#526075]">
              Every conversation begins with what your family already holds—never a rushed product
              pitch.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* 01. Marquee Life & LIC Card */}
            <button
              type="button"
              onClick={() => onNavigate('life')}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#162033]/10 bg-white text-left transition-colors hover:border-[#C9A96E]/60 lg:col-span-7"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#0E1A30]">
                <img
                  src={MEDIA_ASSETS.lifeFamily}
                  loading="lazy"
                  decoding="async"
                  alt="Modern Indian family residence glowing calmly at twilight"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-7 sm:p-8">
                <div>
                  <p className="text-xs font-medium text-[#755B29]">01 · Life &amp; LIC Advisory</p>
                  <h3 className="mt-2 font-display text-2xl font-normal text-[#162033]">
                    LIC &amp; Life Insurance Guidance
                  </h3>
                  <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#526075]">
                    Income-replacement clarity, pure term vs. traditional savings education,
                    existing LIC portfolio reviews, and lapsed-policy guidance.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0E1A30] group-hover:text-[#755B29]">
                  <span>Explore life protection</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>

            {/* 02. Health & Mediclaim */}
            <button
              type="button"
              onClick={() => onNavigate('health')}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#162033]/10 bg-white text-left transition-colors hover:border-[#C9A96E]/60 lg:col-span-5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E9E6DF]">
                <img
                  src={MEDIA_ASSETS.healthCalm}
                  loading="lazy"
                  decoding="async"
                  alt="Serene sunlit architectural courtyard representing family calm and care"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-7">
                <div>
                  <p className="text-xs font-medium text-[#755B29]">02 · Medical Readiness</p>
                  <h3 className="mt-2 font-display text-2xl font-normal text-[#162033]">
                    Health Insurance &amp; Mediclaim
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#526075]">
                    Room-rent limits, waiting periods, co-pay clauses, senior cover for parents,
                    and super top-up concepts explained plainly.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0E1A30] group-hover:text-[#755B29]">
                  <span>Explore mediclaim</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>

            {/* 03. Inheritance & Succession */}
            <button
              type="button"
              onClick={() => onNavigate('succession')}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#162033]/10 bg-white text-left transition-colors hover:border-[#C9A96E]/60 lg:col-span-5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE6DE]">
                <img
                  src={MEDIA_ASSETS.legacyDesk}
                  loading="lazy"
                  decoding="async"
                  alt="Archival linen folders and brass paperweight on travertine stone"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-7">
                <div>
                  <p className="text-xs font-medium text-[#755B29]">03 · Legacy Order</p>
                  <h3 className="mt-2 font-display text-2xl font-normal text-[#162033]">
                    Inheritance &amp; Succession
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#526075]">
                    Nominee hygiene, beneficial-nomination awareness, and a structured family
                    policy register so loved ones never struggle for records.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0E1A30] group-hover:text-[#755B29]">
                  <span>Explore succession</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>

            {/* 04. Financial Planning Guidance */}
            <button
              type="button"
              onClick={() => onNavigate('planning')}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#162033]/10 bg-[#081020] text-left transition-colors hover:border-[#C9A96E]/70 lg:col-span-7"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#0E1A30]">
                <img
                  src={MEDIA_ASSETS.knowledgeLibrary}
                  loading="lazy"
                  decoding="async"
                  alt="Private midnight navy study representing disciplined long-term planning"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-7 sm:p-8 text-[#FAF8F4]">
                <div>
                  <p className="text-xs font-medium text-[#DFC48C]">04 · Life-Stage Structure</p>
                  <h3 className="mt-2 font-display text-2xl font-normal text-[#FAF8F4]">
                    Financial Protection &amp; Planning
                  </h3>
                  <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-slate-300">
                    Step-by-step protection readiness across career growth, home loans, children&apos;s
                    education, and retirement transitions.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#DFC48C] group-hover:text-white">
                  <span>Open readiness checklist</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Smart Calculator & LIC Policy Hub Showcase Band */}
      <section className="border-y border-[#C9A96E]/25 bg-gradient-to-br from-[#081020] via-[#0D1E40] to-[#081020] py-16 text-[#FAF8F4] sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 sm:px-8 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-[#C9A96E]/30 bg-white/[0.04] p-7 sm:p-8">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-widest text-[#DFC48C]">
                Interactive Protection Tools
              </p>
              <h2 className="font-display text-2xl font-normal leading-tight sm:text-3xl">
                Smart Insurance &amp; Mediclaim Calculator
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Estimate potential mediclaim payouts, room-rent deductions, family health coverage
                ranges, life protection gaps, and compare up to three policies side by side—with
                downloadable PDF reports.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('calculator')}
                className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-5 py-3 text-xs font-semibold text-[#081020] transition-colors hover:bg-[#DFC48C]"
              >
                <span>Launch Smart Calculator</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="text-xs text-slate-400">Instant INR breakdown</span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#1E40AF]/45 bg-gradient-to-br from-[#0C1D3E]/90 to-[#081020] p-7 sm:p-8">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-widest text-[#DFC48C]">
                Explore. Understand. Compare.
              </p>
              <h2 className="font-display text-2xl font-normal leading-tight sm:text-3xl">
                LIC Policy Hub — Latest Plans
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Discover 2026 and recent LIC launches with verified Plan Numbers, UINs, last
                verification dates, plain-English limitations, Smart Policy Finder, and 3-plan
                comparison.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('lic-hub')}
                className="inline-flex items-center gap-2 rounded-md border border-[#C9A96E] bg-transparent px-5 py-3 text-xs font-semibold text-[#DFC48C] transition-colors hover:bg-[#C9A96E] hover:text-[#081020]"
              >
                <span>Explore LIC Policy Hub</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="text-xs text-slate-400">Independent educational guide</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. How a Consultation Works */}
      <section className="bg-[#FAF8F4] py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-widest text-[#755B29]">Our Process</p>
            <h2 className="mt-3 font-display text-3xl font-normal text-[#162033] sm:text-4xl">
              Unhurried decisions in three clear steps
            </h2>
          </div>

          <div className="mt-12 grid gap-10 border-t border-[#162033]/12 pt-10 md:grid-cols-3">
            {[
              {
                num: '01.',
                title: 'Listen & Map',
                body: 'A 20-minute introductory call to understand your family structure, responsibilities, and any existing LIC or health policies.',
              },
              {
                num: '02.',
                title: 'Plain-English Review',
                body: 'Clear explanation of protection gaps, waiting periods, exclusions, and official insurer brochures—never rushed projections.',
              },
              {
                num: '03.',
                title: 'Ongoing Support',
                body: 'Structured policy documentation, nominee checks, renewal reminders, and calm guidance when a family needs to file a claim.',
              },
            ].map((step) => (
              <div key={step.num} className="space-y-3">
                <div className="font-display text-2xl text-[#C9A96E]">{step.num}</div>
                <h3 className="font-display text-xl text-[#162033]">{step.title}</h3>
                <p className="text-sm leading-relaxed text-[#526075]">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Dual Conversion Band: AI Concierge + Callback Form (Midnight Navy) */}
      <section className="bg-[#081020] py-20 text-[#FAF8F4] sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between space-y-8 lg:col-span-5">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-widest text-[#DFC48C]">
                Start a Conversation
              </p>
              <h2 className="font-display text-3xl font-normal leading-tight text-[#FAF8F4] sm:text-4xl">
                Questions first. Paperwork only when you are ready.
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Use our educational assistant to clarify insurance terms right away, or share your
                preferred callback details below with explicit DPDP consent.
              </p>
            </div>

            <div className="space-y-4 border-t border-white/15 pt-6">
              <div className="text-sm font-medium text-[#FAF8F4]">
                Prefer exploring concepts quietly first?
              </div>
              <button
                type="button"
                onClick={onOpenConcierge}
                className="inline-flex items-center gap-2 rounded-md border border-[#C9A96E]/55 px-5 py-3 text-sm font-medium text-[#DFC48C] transition-colors hover:bg-[#C9A96E]/10 hover:text-white"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Open Advisory Assistant</span>
              </button>
              <p className="text-xs leading-relaxed text-slate-400">
                The assistant helps clarify basic rules and terminology. For tailored advice and policy recommendations, speak directly with an advisor.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[#C9A96E]/25 bg-[#0D182D] p-6 sm:p-8">
              {successRef ? (
                <div className="space-y-4 py-6">
                  <div className="flex items-center gap-2.5 text-[#DFC48C]">
                    <CheckCircle2 className="h-5 w-5" />
                    <h3 className="font-display text-2xl font-normal text-[#FAF8F4]">
                      Thank you — enquiry received
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-300">
                    Your reference code is{' '}
                    <span className="font-mono text-white">{successRef}</span>. Sushil will review
                    your request during advisory hours ({settings.officeHours}).
                  </p>
                  <button
                    type="button"
                    onClick={() => setSuccessRef(null)}
                    className="text-sm font-medium text-[#DFC48C] underline underline-offset-4 hover:text-white"
                  >
                    Submit another enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleQuickLead} className="space-y-4">
                  <h3 className="font-display text-2xl font-normal text-[#FAF8F4]">
                    Request a Private Callback
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-300">Full Name</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-md border border-white/15 bg-[#081020] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#C9A96E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-300">Mobile Number</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full rounded-md border border-white/15 bg-[#081020] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#C9A96E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-300">
                        Email (Optional)
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full rounded-md border border-white/15 bg-[#081020] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#C9A96E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-300">Advisory Topic</label>
                      <select
                        value={topic}
                        onChange={(e) => setTopic(e.target.value as AdvisoryTopic)}
                        className="w-full rounded-md border border-white/15 bg-[#081020] px-3.5 py-2.5 text-sm text-white focus:border-[#C9A96E] focus:outline-none"
                      >
                        {ADVISORY_TOPICS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs text-slate-300">
                      Brief Note (Optional — please omit IDs or medical records)
                    </label>
                    <textarea
                      rows={2}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="e.g., Looking to review existing LIC policies and parents' mediclaim."
                      className="w-full rounded-md border border-white/15 bg-[#081020] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#C9A96E] focus:outline-none"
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
                    onNavigate={(r) => onNavigate(r)}
                    dark
                  />

                  {error && (
                    <div className="rounded-md border border-red-400/35 bg-red-950/50 px-3.5 py-2 text-xs text-red-200">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-md bg-[#C9A96E] px-5 py-3 text-sm font-semibold text-[#081020] transition-colors hover:bg-[#DFC48C] disabled:opacity-60"
                  >
                    {submitting ? 'Submitting Enquiry…' : 'Request Private Callback'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Knowledge Centre Preview */}
      <section className="bg-[#FAF8F4] py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium tracking-widest text-[#755B29]">
                Knowledge Centre
              </p>
              <h2 className="mt-3 font-display text-3xl font-normal text-[#162033] sm:text-4xl">
                Plain-English guides for Indian families
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('knowledge')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E1A30] hover:text-[#755B29]"
            >
              <span>View all guides</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-8 border-t border-[#162033]/12 pt-10 md:grid-cols-3">
            {articles.slice(0, 3).map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => onNavigate('knowledge', art.slug)}
                className="group flex flex-col justify-between text-left"
              >
                <div>
                  <div className="text-xs text-[#526075]">
                    <span>{art.category}</span>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    <span>{art.readMinutes} min read</span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-normal leading-snug text-[#162033] transition-colors group-hover:text-[#755B29]">
                    {art.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#526075]">{art.excerpt}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#0E1A30] group-hover:text-[#755B29]">
                  <span>Read guide</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Client Testimonials (Verification-Gated Layout) */}
      <section className="bg-[#F1EFEA] py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-widest text-[#755B29]">
                Client Testimonials
              </p>
              <h2 className="mt-3 font-display text-3xl font-normal text-[#162033] sm:text-4xl">
                Words from families we have guided
              </h2>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-[#526075]">
              Genuine client stories published strictly with written permission.
            </p>
          </div>

          {testimonials.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-[#162033]/20 bg-[#FAF8F4] p-8 text-center text-sm text-[#526075]">
              Verified client stories will appear here once approved in Admin → Testimonials.
            </div>
          ) : (
            <div className="mt-10 space-y-10">
              {videoTestimonials.length > 0 && (
                <div className="space-y-8">
                  {videoTestimonials.map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid items-center gap-8 rounded-2xl border border-[#C9A96E]/30 bg-white p-6 sm:p-10 lg:grid-cols-12"
                    >
                      <div
                        className={`mx-auto w-full max-w-[290px] lg:col-span-4 ${
                          idx % 2 === 1 ? 'lg:order-2' : ''
                        }`}
                      >
                        <div className="overflow-hidden rounded-xl border border-[#C9A96E]/35 bg-[#081020] shadow-lg">
                          <video
                            src={item.videoUrl}
                            controls
                            preload="metadata"
                            playsInline
                            aria-label={`Client story video from ${item.clientName}`}
                            className="aspect-[9/16] w-full object-cover"
                          />
                        </div>
                        <p className="mt-2.5 text-center text-[11px] text-[#526075]">
                          Client story reel · Hindi with English captions
                        </p>
                      </div>

                      <div
                        className={`space-y-6 lg:col-span-8 ${
                          idx % 2 === 1 ? 'lg:order-1 lg:pr-4' : 'lg:pl-4'
                        }`}
                      >
                        <div className="text-xs font-medium tracking-widest text-[#755B29]">
                          {idx === 0 ? 'Featured Client Story' : 'Client Story'} ·{' '}
                          {item.serviceCategory}
                        </div>
                        <blockquote className="font-display text-xl leading-relaxed text-[#162033] sm:text-2xl">
                          &ldquo;{item.quoteText}&rdquo;
                        </blockquote>
                        <div className="border-t border-[#162033]/12 pt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="text-sm font-semibold text-[#162033]">
                              {item.clientName}
                            </div>
                            <div className="text-xs text-[#526075]">
                              {item.clientContext ? `${item.clientContext} · ` : ''}
                              Individual experience. Outcomes may vary.
                            </div>
                          </div>
                          {igUrl && (
                            <a
                              href={igUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-xs font-semibold text-[#0E1A30] hover:text-[#755B29]"
                            >
                              <Instagram className="h-4 w-4 text-[#755B29]" />
                              <span>Follow {igLabel}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {textTestimonials.length > 0 && (
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                  {textTestimonials.map((t) => (
                    <figure
                      key={t.id}
                      className="flex flex-col justify-between rounded-xl border border-[#162033]/10 bg-white p-8"
                    >
                      <blockquote className="font-display text-lg leading-relaxed text-[#162033]">
                        &ldquo;{t.quoteText}&rdquo;
                      </blockquote>
                      <figcaption className="mt-6 border-t border-[#162033]/10 pt-4 text-xs text-[#526075]">
                        <span className="font-semibold text-[#162033]">{t.clientName}</span>
                        {t.clientContext ? ` · ${t.clientContext}` : ''}
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        <span>{t.serviceCategory}</span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
