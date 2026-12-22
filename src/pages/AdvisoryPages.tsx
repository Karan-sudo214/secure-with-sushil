import { useState } from 'react';
import { ArrowRight, CheckSquare, ChevronDown, Instagram, MessageCircle, Square } from 'lucide-react';
import {
  MEDIA_ASSETS,
  buildInstagramUrl,
  buildWhatsAppUrl,
  type PracticeSettings,
  type RouteId,
} from '../shared/types.ts';

interface AdvisoryPageProps {
  settings: PracticeSettings;
  onNavigate: (route: RouteId) => void;
  onOpenConcierge: () => void;
}

function FaqAccordion({ items }: { items: Array<{ q: string; a: string }> }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="divide-y divide-[#162033]/12 border-y border-[#162033]/12">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-5 text-left"
            >
              <span className="font-display text-lg text-[#162033]">{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#A8884E] transition-transform duration-150 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <p className="pb-5 pr-8 text-sm leading-relaxed text-[#526075]">{item.a}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function EducationNotice() {
  return (
    <div className="rounded-xl border border-[#C9A96E]/35 bg-[#FAF8F4] px-6 py-4 text-xs leading-relaxed text-[#526075]">
      <strong className="text-[#162033]">Educational Notice:</strong> Information on this page is
      general educational guidance only and does not recommend a specific insurer product, promise
      financial returns, or substitute for a review of official policy documents (UIN). Insurance is
      the subject matter of solicitation.
    </div>
  );
}

function PageHeroBand({
  kicker,
  title,
  subtitle,
  image,
  imageAlt,
  primaryLabel,
  onPrimary,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  image?: string;
  imageAlt?: string;
  primaryLabel: string;
  onPrimary: () => void;
}) {
  return (
    <section className="bg-[#081020] text-[#FAF8F4]">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-20">
        <div className="space-y-6 lg:col-span-7">
          <p className="text-xs font-medium tracking-widest text-[#DFC48C]">{kicker}</p>
          <h1 className="font-display text-3xl font-normal leading-tight sm:text-5xl">{title}</h1>
          <p className="max-w-xl text-base leading-relaxed text-slate-300">{subtitle}</p>
          <button
            type="button"
            onClick={onPrimary}
            className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-6 py-3 text-sm font-semibold text-[#081020] transition-colors hover:bg-[#DFC48C]"
          >
            <span>{primaryLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {image && (
          <div className="overflow-hidden rounded-xl border border-[#C9A96E]/25 bg-[#0E1A30] lg:col-span-5">
            <img
              src={image}
              alt={imageAlt || title}
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        )}
      </div>
    </section>
  );
}

export function AboutPage({ settings, onNavigate }: AdvisoryPageProps) {
  const portraitSrc = settings.portraitUrl || MEDIA_ASSETS.advisorPortrait || MEDIA_ASSETS.studioDesk;
  const igUrl = buildInstagramUrl(settings.instagramHandle);
  const igLabel = settings.instagramHandle
    ? `@${settings.instagramHandle.replace(/^@+/, '')}`
    : '';
  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello Sushil, I would like to book a personal consultation.',
  );

  return (
    <div>
      {/* Executive Hero Band */}
      <section className="bg-[#081020] text-[#FAF8F4]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <p className="text-xs font-medium tracking-widest text-[#DFC48C]">
              Meet {settings.advisorName}
            </p>
            <h1 className="font-display text-3xl font-normal leading-tight sm:text-5xl">
              15 Years of Experience. 1,000+ Clients Served. A Commitment to Protecting Families.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-300">
              Experience, trust and dedication — built over 15 years. Helping individuals and
              families make confident decisions across life insurance, health insurance, mediclaim,
              and long-term financial protection.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-6 py-3 text-sm font-semibold text-[#081020] transition-colors hover:bg-[#DFC48C]"
              >
                <span>Book a Personal Consultation</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-[#C9A96E]/45 px-5 py-3 text-sm font-medium text-[#DFC48C] transition-colors hover:bg-[#C9A96E]/10 hover:text-white"
                >
                  <Instagram className="h-4 w-4" />
                  <span>{igLabel}</span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border border-[#C9A96E]/40 bg-white p-3.5 shadow-2xl">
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
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#A8884E] hover:text-[#162033]"
                  >
                    <Instagram className="h-3.5 w-3.5" />
                    <span>{igLabel}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Story & Highlights */}
      <section className="bg-[#FAF8F4] py-20 sm:py-24">
        <div className="mx-auto max-w-5xl space-y-16 px-5 sm:px-8">
          <div className="grid grid-cols-2 gap-8 border-b border-[#162033]/12 pb-12 sm:grid-cols-4">
            {[
              { value: '15 Years', label: 'Dedicated experience' },
              { value: '1,000+', label: 'Clients served' },
              { value: 'MDRT', label: 'Recognised professional' },
              { value: 'Claim-Time', label: 'Continued support' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="font-display text-2xl font-normal text-[#162033] sm:text-3xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs text-[#526075]">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-12 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <p className="text-xs font-medium tracking-widest text-[#A8884E]">
                Experience &amp; Dedication
              </p>
              <h2 className="font-display text-3xl font-normal leading-tight text-[#162033]">
                More Than an Advisor — A Long-Term Support System
              </h2>
            </div>

            <div className="space-y-5 text-base leading-[1.75] text-[#465469] lg:col-span-8">
              <p>
                For <strong className="font-semibold text-[#162033]">Sushil Madan</strong>,
                insurance is not simply about selling policies. It is about building relationships,
                protecting families and being there when people need guidance the most.
              </p>
              <p>
                With over <strong className="font-semibold text-[#162033]">15 years of dedicated experience</strong>{' '}
                in the insurance and financial protection industry, Sushil has helped more than{' '}
                <strong className="font-semibold text-[#162033]">1,000 clients</strong> navigate
                important decisions concerning life insurance, health insurance and family financial
                security.
              </p>
              <p>
                As an <strong className="font-semibold text-[#162033]">MDRT-recognised professional</strong>,
                he brings a commitment to professional excellence, client relationships and
                continuous improvement.
              </p>
              <p>
                What sets him apart is his dedication beyond the initial consultation. He believes
                that an advisor&apos;s responsibility does not end when a policy is purchased. From
                understanding coverage and explaining policy terms to helping clients navigate
                mediclaim and insurance claim processes, he strives to provide continued support
                whenever his clients need it.
              </p>
            </div>
          </div>

          {/* 5 Core Pillars */}
          <div className="grid gap-x-10 gap-y-10 border-t border-[#162033]/12 pt-14 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                num: '01.',
                title: '15 Years of Dedicated Experience',
                desc: 'A decade and a half of commitment to helping individuals and families understand insurance and financial protection.',
              },
              {
                num: '02.',
                title: '1,000+ Clients Served',
                desc: 'Experience built through working with individuals and families with different protection needs and financial priorities.',
              },
              {
                num: '03.',
                title: 'MDRT Recognition',
                desc: 'A professional achievement reflecting his commitment to high standards in the financial services profession.',
              },
              {
                num: '04.',
                title: 'Support Beyond Policy Purchase',
                desc: 'Committed to helping clients understand their policies and navigate the claim process, including mediclaim-related assistance.',
              },
              {
                num: '05.',
                title: 'Dedicated and Approachable',
                desc: 'Believes in being accessible, responsive and dependable when clients need guidance and assistance.',
              },
            ].map((p) => (
              <div key={p.num} className="space-y-2.5">
                <div className="font-display text-xl text-[#C9A96E]">{p.num}</div>
                <h3 className="font-display text-xl text-[#162033]">{p.title}</h3>
                <p className="text-sm leading-relaxed text-[#526075]">{p.desc}</p>
              </div>
            ))}
          </div>

          {/* Philosophy Pull Quote */}
          <div className="rounded-2xl border border-[#C9A96E]/35 bg-[#F1EFEA] p-8 sm:p-12">
            <p className="text-xs font-medium tracking-widest text-[#A8884E]">His Philosophy</p>
            <blockquote className="mt-4 font-display text-2xl italic leading-relaxed text-[#162033] sm:text-3xl">
              &ldquo;An insurance policy is a promise of protection, and an advisor should stand by
              that promise through guidance and support. My responsibility is not just to help
              people choose insurance, but also to be there when they need assistance the
              most.&rdquo;
            </blockquote>
            <div className="mt-5 text-sm font-medium text-[#526075]">— {settings.advisorName}</div>
          </div>

          {/* Areas of Expertise + Relationship */}
          <div className="grid gap-12 border-t border-[#162033]/12 pt-14 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-medium tracking-widest text-[#A8884E]">
                Areas of Expertise
              </p>
              <ul className="space-y-3 text-sm text-[#162033]">
                {[
                  'LIC and life insurance guidance',
                  'Health insurance and mediclaim',
                  'Insurance claim assistance',
                  'Family financial protection',
                  'Insurance awareness and education',
                  'Inheritance and succession planning awareness',
                ].map((area) => (
                  <li
                    key={area}
                    className="flex items-start gap-3 border-b border-[#162033]/10 pb-3"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9A96E]" />
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-center space-y-5 lg:col-span-7 lg:pl-6">
              <p className="text-xs font-medium tracking-widest text-[#A8884E]">
                A Relationship Built on Trust
              </p>
              <h2 className="font-display text-3xl font-normal leading-tight text-[#162033]">
                Your family&apos;s protection deserves experience, dedication and personal
                attention.
              </h2>
              <p className="text-base leading-relaxed text-[#465469]">
                At Secure with Sushil, every client relationship is treated as a long-term
                commitment. The objective is simple: make insurance easier to understand, provide
                dependable guidance and help families approach their financial future with greater
                confidence.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border border-[#162033]/20 bg-white px-5 py-2.5 text-sm font-medium text-[#162033] hover:border-[#C9A96E]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#A8884E]" />
                    <span>WhatsApp {settings.phoneDisplay}</span>
                  </a>
                )}
                {igUrl && (
                  <a
                    href={igUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border border-[#162033]/20 bg-white px-5 py-2.5 text-sm font-medium text-[#162033] hover:border-[#C9A96E]"
                  >
                    <Instagram className="h-4 w-4 text-[#A8884E]" />
                    <span>Instagram {igLabel}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-5 rounded-xl border border-[#C9A96E]/35 bg-[#081020] p-8 text-[#FAF8F4] sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl space-y-1.5">
              <h3 className="font-display text-2xl font-normal">
                Book a personal consultation with Sushil Madan.
              </h3>
              <p className="text-sm text-slate-300">
                Bring your questions—and any existing policy list—to a relaxed, unhurried
                introductory conversation.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="inline-flex items-center gap-2 rounded-md bg-[#C9A96E] px-5 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C]"
              >
                <span>Book Consultation</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#162033]/12 pt-6 text-xs text-[#526075]">
            <span>Insurance is the subject matter of solicitation.</span>
            <button
              type="button"
              onClick={() => onNavigate('disclosures')}
              className="font-medium text-[#0E1A30] underline underline-offset-4 hover:text-[#A8884E]"
            >
              Regulatory &amp; IRDAI Disclosures
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export function LifeInsurancePage({ onNavigate, onOpenConcierge }: AdvisoryPageProps) {
  return (
    <div>
      <PageHeroBand
        kicker="01 · Life & LIC Insurance Advisory"
        title="Protect the income your family depends on today."
        subtitle="Guidance covering pure term insurance concepts, LIC portfolio reviews, traditional savings structures, and keeping every policy current and claim-ready."
        image={MEDIA_ASSETS.lifeFamily}
        imageAlt="Modern Indian family home at twilight"
        primaryLabel="Request a Life Policy Review"
        onPrimary={() => onNavigate('book')}
      />

      <section className="bg-[#FAF8F4] py-20">
        <div className="mx-auto max-w-6xl space-y-16 px-5 sm:px-8">
          <div className="grid gap-10 md:grid-cols-3">
            {[
              {
                num: '01.',
                title: 'Pure Term Protection',
                desc: 'Focused purely on life cover during earning years so home loans, education milestones, and household expenses remain protected.',
              },
              {
                num: '02.',
                title: 'LIC & Traditional Reviews',
                desc: 'Organise older endowment, money-back, or whole-life policies to understand exact sum assured, maturity timelines, and bonus mechanics.',
              },
              {
                num: '03.',
                title: 'Nominee & Revival Checks',
                desc: 'Identify lapsed policies, outdated nominee spellings, or mismatched KYC details before your family ever needs to submit a claim.',
              },
            ].map((item) => (
              <div key={item.num} className="border-t border-[#162033]/15 pt-6">
                <div className="font-display text-xl text-[#C9A96E]">{item.num}</div>
                <h2 className="mt-2 font-display text-2xl text-[#162033]">{item.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-[#526075]">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-12 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <h2 className="font-display text-3xl text-[#162033]">Common Questions</h2>
              <p className="text-sm leading-relaxed text-[#526075]">
                Have a question specific to an existing policy schedule? Open the educational
                assistant or book a quiet 20-minute review.
              </p>
              <button
                type="button"
                onClick={onOpenConcierge}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E1A30] hover:text-[#A8884E]"
              >
                <span>Ask the assistant a general term question</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="lg:col-span-7">
              <FaqAccordion
                items={[
                  {
                    q: 'Should I surrender an older LIC policy to buy term insurance?',
                    a: 'Never surrender or discontinue a policy abruptly before comparing paid-up value, remaining term, health eligibility for a new cover, and surrender deductions. A calm side-by-side human review is essential first.',
                  },
                  {
                    q: 'Why does full health and habit disclosure matter?',
                    a: 'Accurate disclosure at the proposal stage protects your family at claim time. Omitting pre-existing conditions or habits can lead to claim complications later.',
                  },
                  {
                    q: 'Is employer-provided life cover enough for a family?',
                    a: 'Employer group cover typically stops when you change jobs or retire and may be lower than long-term household commitments. Personal protection stays with you independently of your employer.',
                  },
                ]}
              />
            </div>
          </div>

          <EducationNotice />
        </div>
      </section>
    </div>
  );
}

export function HealthInsurancePage({ onNavigate }: AdvisoryPageProps) {
  return (
    <div>
      <PageHeroBand
        kicker="02 · Health Insurance & Mediclaim"
        title="Read the fine print before a hospital desk asks for it."
        subtitle="Clear consultancy on family floaters, senior-citizen cover for parents, super top-ups, and the five clauses that determine smooth cashless claims."
        image={MEDIA_ASSETS.healthCalm}
        imageAlt="Calm sunlit limestone courtyard with glass colonnades"
        primaryLabel="Book a Mediclaim Audit"
        onPrimary={() => onNavigate('book')}
      />

      <section className="bg-[#FAF8F4] py-20">
        <div className="mx-auto max-w-6xl space-y-16 px-5 sm:px-8">
          <div>
            <h2 className="font-display text-3xl text-[#162033]">
              Five clauses every household should understand
            </h2>
            <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {[
                ['Room-Rent Sub-Limits', 'Higher room categories can trigger proportionate deductions across linked surgeon, diagnostic, and nursing bills.'],
                ['Waiting Periods', 'Distinguish initial (30-day), specific-illness, and pre-existing disease (PED) waiting windows clearly.'],
                ['Co-Payment Share', 'Know what percentage of every admissible hospital bill remains your out-of-pocket share, especially in senior policies.'],
                ['Consumables & Non-Payables', 'Single-use medical kits and administrative supplies may be excluded unless specifically covered under policy wording.'],
                ['Restoration Benefit', 'Check whether restored sum insured applies to related or unrelated illnesses and when it activates.'],
                ['Super Top-Up Deductible', 'Understand how an annual aggregate deductible complements a base policy for larger hospital bills.'],
              ].map(([title, body]) => (
                <div key={title} className="rounded-xl border border-[#162033]/10 bg-white p-6">
                  <h3 className="font-display text-xl text-[#162033]">{title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#526075]">{body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#162033]/12 bg-[#F1EFEA] p-8 sm:p-10">
            <h3 className="font-display text-2xl text-[#162033]">
              Why parents often need separate coverage
            </h3>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#465469]">
              When senior parents are combined into the same family floater as younger adults and
              children, pricing generally reflects the eldest member&apos;s age band and one major
              hospitalisation can consume the shared pool. Reviewing separate structures helps
              clarify trade-offs honestly.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#081020] px-5 py-3 text-sm font-medium text-[#FAF8F4] hover:bg-[#162642]"
            >
              <span>Schedule a Parents&apos; Mediclaim Review</span>
              <ArrowRight className="h-4 w-4 text-[#C9A96E]" />
            </button>
          </div>

          <EducationNotice />
        </div>
      </section>
    </div>
  );
}

export function SuccessionPlanningPage({ onNavigate }: AdvisoryPageProps) {
  return (
    <div>
      <PageHeroBand
        kicker="03 · Inheritance & Succession Planning"
        title="Make sure your family can actually locate and receive what you built."
        subtitle="Practical education on nomination rules, policy inventories, and organised handovers—plus knowing when to involve a qualified legal professional."
        image={MEDIA_ASSETS.legacyDesk}
        imageAlt="Archival cream folders and brass paperweight on travertine"
        primaryLabel="Request a Legacy Readiness Call"
        onPrimary={() => onNavigate('book')}
      />

      <section className="bg-[#FAF8F4] py-20">
        <div className="mx-auto max-w-6xl space-y-14 px-5 sm:px-8">
          <div className="grid gap-10 md:grid-cols-2">
            <div className="space-y-4">
              <h2 className="font-display text-3xl text-[#162033]">
                Common blind spots across Indian households
              </h2>
              <p className="text-sm leading-relaxed text-[#526075]">
                Even well-insured families sometimes discover during a difficult year that nominee
                details are outdated, policy bonds are missing, or siblings are unaware where
                documents are stored.
              </p>
            </div>
            <ul className="space-y-4 border-t border-[#162033]/12 pt-6 text-sm text-[#3B485C] md:border-t-0 md:pt-0">
              <li className="border-b border-[#162033]/10 pb-3">
                Distinguishing <strong>beneficial nominees</strong> (spouse, parents, children) from
                trustee nominees.
              </li>
              <li className="border-b border-[#162033]/10 pb-3">
                Keeping name spellings consistent across Aadhaar, PAN, bank mandates, and policy
                schedules.
              </li>
              <li className="border-b border-[#162033]/10 pb-3">
                Understanding the Married Women&apos;s Property (MWP) Act concept for creditor-ringfenced
                life policies (consult an advocate for applicability).
              </li>
              <li className="pb-1">
                Maintaining a single physical &amp; encrypted digital Family Protection Register.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#C9A96E]/35 bg-white p-7 text-sm leading-relaxed text-[#526075]">
            <strong className="text-[#162033]">Scope Boundary:</strong> Secure with Sushil provides
            insurance-related organisation and educational awareness only. For drafting Wills,
            family trusts, or complex estate succession across real estate and businesses, we always
            recommend engaging a qualified Indian advocate or estate-planning specialist.
          </div>
        </div>
      </section>
    </div>
  );
}

const CHECKLIST_ITEMS = [
  'I have an updated list of all existing LIC / life and health policies in one place.',
  'My policy nominees reflect current family status and exact KYC name spellings.',
  'My family holds personal health insurance outside of an employer group policy.',
  'I know the waiting periods, co-pay, and room-rent rules on my current mediclaim.',
  'At least one trusted family member knows who to call in a claim emergency.',
  'Active home or business loans have been considered in my life-protection review.',
];

export function FinancialPlanningPage({ onNavigate }: AdvisoryPageProps) {
  const [checked, setChecked] = useState<number[]>([]);

  const toggle = (idx: number) =>
    setChecked((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));

  const remaining = CHECKLIST_ITEMS.length - checked.length;

  return (
    <div>
      <PageHeroBand
        kicker="04 · Financial Protection & Planning"
        title="Protection is the foundation every long-term goal rests on."
        subtitle="Walk through the six-point family protection checklist below to see what is worth discussing at your next review."
        image={MEDIA_ASSETS.knowledgeLibrary}
        imageAlt="Modern private navy study with warm brass lighting"
        primaryLabel="Book a Protection Review"
        onPrimary={() => onNavigate('book')}
      />

      <section className="bg-[#FAF8F4] py-20">
        <div className="mx-auto max-w-4xl space-y-10 px-5 sm:px-8">
          <div>
            <h2 className="font-display text-3xl text-[#162033]">
              Family Protection Readiness Checklist
            </h2>
            <p className="mt-2 text-sm text-[#526075]">
              Tick the items your household already has in order. Nothing is saved or transmitted
              from this checklist—it stays private in your browser.
            </p>
          </div>

          <div className="divide-y divide-[#162033]/12 rounded-xl border border-[#162033]/12 bg-white px-6">
            {CHECKLIST_ITEMS.map((item, idx) => {
              const isDone = checked.includes(idx);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggle(idx)}
                  className="flex w-full items-start gap-4 py-4.5 text-left transition-colors hover:bg-[#FAF8F4]/70"
                >
                  {isDone ? (
                    <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#C9A96E]" />
                  ) : (
                    <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  )}
                  <span
                    className={`text-sm leading-relaxed ${
                      isDone ? 'text-[#162033] font-medium' : 'text-[#465469]'
                    }`}
                  >
                    {item}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-5 rounded-xl border border-[#C9A96E]/35 bg-[#081020] p-7 text-[#FAF8F4] sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="font-display text-xl">
                {remaining === 0
                  ? 'Your household checklist looks well organised.'
                  : `${remaining} of ${CHECKLIST_ITEMS.length} areas worth reviewing together.`}
              </div>
              <p className="text-xs text-slate-300">
                This checklist is a practical self-reflection tool—not a regulated financial score.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="shrink-0 rounded-md bg-[#C9A96E] px-5 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C]"
            >
              Discuss in a Consultation
            </button>
          </div>

          <EducationNotice />
        </div>
      </section>
    </div>
  );
}
