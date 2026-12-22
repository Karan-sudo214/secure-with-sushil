import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Instagram,
  Menu,
  MessageCircle,
  Phone,
  X,
  Calendar,
} from 'lucide-react';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  type PracticeSettings,
  type RouteId,
} from '../shared/types.ts';

interface HeaderProps {
  currentRoute: RouteId;
  onNavigate: (route: RouteId) => void;
}

const ADVISORY_MENU: Array<{ route: RouteId; label: string; desc: string }> = [
  {
    route: 'life',
    label: 'Life & LIC Insurance',
    desc: 'Pure term protection, LIC reviews, and income continuity.',
  },
  {
    route: 'health',
    label: 'Health & Mediclaim',
    desc: 'Family floaters, senior cover, and hospitalisation readiness.',
  },
  {
    route: 'succession',
    label: 'Inheritance & Succession',
    desc: 'Nomination hygiene, family registers, and legacy clarity.',
  },
  {
    route: 'planning',
    label: 'Financial Planning',
    desc: 'Life-stage protection audits without jargon or hype.',
  },
];

export function SiteHeader({ currentRoute, onNavigate }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const isAdvisoryActive = ['life', 'health', 'succession', 'planning'].includes(currentRoute);

  const navTo = (route: RouteId) => {
    onNavigate(route);
    setDropdownOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#C9A96E]/20 bg-[#081020]/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => navTo('home')}
          className="font-display text-lg font-medium tracking-wide text-[#FAF8F4] transition-colors hover:text-[#DFC48C] whitespace-nowrap shrink-0"
        >
          Secure with Sushil
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-slate-300"
          aria-label="Primary navigation"
        >
          <button
            type="button"
            onClick={() => navTo('about')}
            className={`transition-colors hover:text-[#FAF8F4] whitespace-nowrap shrink-0 pb-0.5 ${
              currentRoute === 'about'
                ? 'text-[#DFC48C] border-b border-[#C9A96E]'
                : 'border-b border-transparent'
            }`}
          >
            About
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              aria-expanded={dropdownOpen}
              className={`flex items-center gap-1 transition-colors hover:text-[#FAF8F4] whitespace-nowrap shrink-0 pb-0.5 ${
                isAdvisoryActive
                  ? 'text-[#DFC48C] border-b border-[#C9A96E]'
                  : 'border-b border-transparent'
              }`}
            >
              <span>Advisory</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 top-full mt-3 w-80 rounded-xl border border-[#C9A96E]/25 bg-[#0C172B] p-2 shadow-2xl">
                {ADVISORY_MENU.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => navTo(item.route)}
                    className={`w-full rounded-lg px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.06] ${
                      currentRoute === item.route ? 'bg-white/[0.07]' : ''
                    }`}
                  >
                    <div className="text-sm font-medium text-[#FAF8F4]">{item.label}</div>
                    <div className="mt-0.5 text-xs leading-snug text-slate-400">{item.desc}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navTo('lic-hub')}
            className={`transition-colors hover:text-[#FAF8F4] whitespace-nowrap shrink-0 pb-0.5 ${
              currentRoute === 'lic-hub'
                ? 'text-[#DFC48C] border-b border-[#C9A96E]'
                : 'border-b border-transparent'
            }`}
          >
            LIC Hub
          </button>

          <button
            type="button"
            onClick={() => navTo('calculator')}
            className={`transition-colors hover:text-[#FAF8F4] whitespace-nowrap shrink-0 pb-0.5 ${
              currentRoute === 'calculator'
                ? 'text-[#DFC48C] border-b border-[#C9A96E]'
                : 'border-b border-transparent'
            }`}
          >
            Calculator
          </button>

          <button
            type="button"
            onClick={() => navTo('knowledge')}
            className={`transition-colors hover:text-[#FAF8F4] whitespace-nowrap shrink-0 pb-0.5 ${
              currentRoute === 'knowledge'
                ? 'text-[#DFC48C] border-b border-[#C9A96E]'
                : 'border-b border-transparent'
            }`}
          >
            Knowledge
          </button>

          <button
            type="button"
            onClick={() => navTo('contact')}
            className={`transition-colors hover:text-[#FAF8F4] whitespace-nowrap shrink-0 pb-0.5 ${
              currentRoute === 'contact'
                ? 'text-[#DFC48C] border-b border-[#C9A96E]'
                : 'border-b border-transparent'
            }`}
          >
            Contact
          </button>

          <button
            type="button"
            onClick={() => navTo('admin')}
            className={`transition-colors hover:text-[#FAF8F4] whitespace-nowrap shrink-0 pb-0.5 ${
              currentRoute === 'admin'
                ? 'text-[#DFC48C] border-b border-[#C9A96E]'
                : 'border-b border-transparent'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navTo('book')}
            className="hidden sm:inline-flex items-center rounded-md bg-[#C9A96E] px-4 py-2 text-xs font-semibold tracking-wide text-[#081020] transition-colors hover:bg-[#DFC48C] whitespace-nowrap shrink-0"
          >
            Book Consultation
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 text-[#FAF8F4] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#C9A96E]/20 bg-[#081020] px-5 pb-6 pt-4 md:hidden">
          <div className="flex flex-col space-y-1 text-sm">
            {[
              { id: 'home' as RouteId, label: 'Home' },
              { id: 'about' as RouteId, label: 'About Sushil' },
              { id: 'lic-hub' as RouteId, label: 'LIC Policy Hub' },
              { id: 'calculator' as RouteId, label: 'Smart Calculator' },
              ...ADVISORY_MENU.map((m) => ({ id: m.route, label: m.label })),
              { id: 'knowledge' as RouteId, label: 'Knowledge Centre' },
              { id: 'contact' as RouteId, label: 'Contact' },
              { id: 'admin' as RouteId, label: 'Advisor Admin' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navTo(item.id)}
                className={`rounded-md px-3 py-2.5 text-left font-medium transition-colors ${
                  currentRoute === item.id
                    ? 'bg-white/[0.08] text-[#DFC48C]'
                    : 'text-slate-200 hover:bg-white/[0.05]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navTo('book')}
              className="mt-3 w-full rounded-md bg-[#C9A96E] px-4 py-3 text-center text-sm font-semibold text-[#081020]"
            >
              Book Consultation
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

interface FooterProps {
  settings: PracticeSettings;
  onNavigate: (route: RouteId) => void;
}

export function SiteFooter({ settings, onNavigate }: FooterProps) {
  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello Sushil, I would like to schedule a family protection consultation.',
  );
  const igUrl = buildInstagramUrl(settings.instagramHandle);
  const igLabel = settings.instagramHandle
    ? `@${settings.instagramHandle.replace(/^@+/, '')}`
    : '';

  return (
    <footer className="border-t border-[#C9A96E]/20 bg-[#060C18] text-slate-300 pb-20 md:pb-10">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <div className="font-display text-2xl font-medium text-[#FAF8F4]">
              Secure with Sushil
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Calm, plain-English insurance and family financial protection guidance in India—built
              around clarity, honest comparisons, and claim-time preparedness.
            </p>
            <div className="pt-2 space-y-1 text-xs text-slate-400">
              <div>
                <span className="text-slate-200">Registered Name:</span> {settings.advisorName}
              </div>
              <div>
                <span className="text-slate-200">IRDAI Licence No.:</span>{' '}
                <span className="font-mono">{settings.irdaiLicenseNo}</span>
              </div>
              <div>
                <span className="text-slate-200">Category:</span> {settings.licenseCategory}
              </div>
              <div>
                <span className="text-slate-200">Principal Insurer(s):</span>{' '}
                {settings.principalInsurers}
              </div>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="text-xs font-semibold tracking-wider text-[#DFC48C]">Advisory</div>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button onClick={() => onNavigate('life')} className="hover:text-[#FAF8F4]">
                  Life &amp; LIC
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('health')} className="hover:text-[#FAF8F4]">
                  Health &amp; Mediclaim
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('succession')} className="hover:text-[#FAF8F4]">
                  Succession Planning
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('planning')} className="hover:text-[#FAF8F4]">
                  Financial Planning
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="text-xs font-semibold tracking-wider text-[#DFC48C]">Practice</div>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button onClick={() => onNavigate('about')} className="hover:text-[#FAF8F4]">
                  About Sushil
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('lic-hub')} className="hover:text-[#FAF8F4]">
                  LIC Policy Hub
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('calculator')} className="hover:text-[#FAF8F4]">
                  Smart Calculator
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('knowledge')} className="hover:text-[#FAF8F4]">
                  Knowledge Centre
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('book')} className="hover:text-[#FAF8F4]">
                  Book Consultation
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('contact')} className="hover:text-[#FAF8F4]">
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-semibold tracking-wider text-[#DFC48C]">
              Compliance &amp; Rights
            </div>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button onClick={() => onNavigate('privacy')} className="hover:text-[#FAF8F4]">
                  Privacy Notice (DPDP)
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('terms')} className="hover:text-[#FAF8F4]">
                  Terms &amp; Disclaimer
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('disclosures')} className="hover:text-[#FAF8F4]">
                  IRDAI Disclosures
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('data-rights')} className="hover:text-[#FAF8F4]">
                  Consent &amp; Data Requests
                </button>
              </li>
            </ul>
            <div className="flex flex-col items-start gap-2 pt-2">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#DFC48C] hover:text-[#FAF8F4]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp · {settings.phoneDisplay}</span>
                </a>
              )}
              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#DFC48C] hover:text-[#FAF8F4]"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  <span>Instagram · {igLabel}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="gold-hairline my-10 h-px w-full" />

        <div className="flex flex-col gap-3 text-xs leading-relaxed text-slate-500 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl space-y-1">
            <p className="font-medium text-slate-300">
              Insurance is the subject matter of solicitation.
            </p>
            <p>
              Content on this website is intended strictly for general financial and insurance
              education and does not constitute a guarantee of returns, an offer to sell any
              unverified policy, or personalised legal/tax advice. Grievance / Data Rights Contact:{' '}
              <span className="text-slate-300">{settings.grievanceEmail}</span>.
            </p>
          </div>
          <div className="shrink-0 text-slate-500">
            © {new Date().getFullYear()} Secure with Sushil
          </div>
        </div>
      </div>
    </footer>
  );
}

interface MobileActionBarProps {
  settings: PracticeSettings;
  onNavigate: (route: RouteId) => void;
  onOpenConcierge: () => void;
}

export function MobileActionBar({
  settings,
  onNavigate,
  onOpenConcierge,
}: MobileActionBarProps) {
  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello Sushil, I would like to enquire about family insurance guidance.',
  );

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#C9A96E]/25 bg-[#081020]/95 md:hidden">
      <div className="grid h-14 grid-cols-3 divide-x divide-white/10 text-xs font-medium">
        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 text-slate-200 hover:text-[#DFC48C]"
          >
            <MessageCircle className="h-4 w-4 text-[#C9A96E]" />
            <span>WhatsApp</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="flex items-center justify-center gap-1.5 text-slate-200"
          >
            <Phone className="h-4 w-4 text-[#C9A96E]" />
            <span>Contact</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenConcierge}
          className="flex items-center justify-center gap-1.5 text-slate-200"
        >
          <MessageCircle className="h-4 w-4 text-[#C9A96E]" />
          <span>Assistant</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('book')}
          className="flex items-center justify-center gap-1.5 bg-[#C9A96E] font-semibold text-[#081020]"
        >
          <Calendar className="h-4 w-4" />
          <span>Book</span>
        </button>
      </div>
    </div>
  );
}
