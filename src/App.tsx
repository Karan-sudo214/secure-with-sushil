import {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { MessageCircle } from 'lucide-react';
import {
  DEFAULT_PRACTICE_SETTINGS,
  INITIAL_ARTICLES,
  INITIAL_TESTIMONIALS,
  type ArticleRecord,
  type PracticeSettings,
  type RouteId,
  type TestimonialRecord,
  type UtmParams,
} from './shared/types.ts';
import {
  DEFAULT_CALCULATOR_CONFIG,
  type CalculatorConfig,
} from './shared/calculators.ts';
import {
  INITIAL_LIC_POLICIES,
  type LicPolicyRecord,
} from './shared/licPolicies.ts';
import { MobileActionBar, SiteFooter, SiteHeader } from './components/SiteChrome.tsx';
import { AiConciergeDrawer } from './components/AiConciergeDrawer.tsx';
import { HomePage } from './pages/HomePage.tsx';

// Route-level code splitting keeps the first page load small. The other public
// pages are fetched in the background afterwards so switching to them is instant.
const loadAdvisory = () => import('./pages/AdvisoryPages.tsx');
const loadKnowledge = () => import('./pages/KnowledgePage.tsx');
const loadConversion = () => import('./pages/ConversionPages.tsx');
const loadCalculator = () => import('./pages/SmartCalculatorPage.tsx');
const loadLicHub = () => import('./pages/LicPolicyHubPage.tsx');
const loadCompliance = () => import('./pages/CompliancePages.tsx');
const PRELOAD = [loadAdvisory, loadLicHub, loadCalculator, loadKnowledge, loadConversion, loadCompliance];

const AboutPage = lazy(() => loadAdvisory().then((m) => ({ default: m.AboutPage })));
const FinancialPlanningPage = lazy(() => loadAdvisory().then((m) => ({ default: m.FinancialPlanningPage })));
const HealthInsurancePage = lazy(() => loadAdvisory().then((m) => ({ default: m.HealthInsurancePage })));
const LifeInsurancePage = lazy(() => loadAdvisory().then((m) => ({ default: m.LifeInsurancePage })));
const SuccessionPlanningPage = lazy(() => loadAdvisory().then((m) => ({ default: m.SuccessionPlanningPage })));
const KnowledgePage = lazy(() => loadKnowledge().then((m) => ({ default: m.KnowledgePage })));
const BookConsultationPage = lazy(() => loadConversion().then((m) => ({ default: m.BookConsultationPage })));
const ContactPage = lazy(() => loadConversion().then((m) => ({ default: m.ContactPage })));
const SmartCalculatorPage = lazy(() => loadCalculator().then((m) => ({ default: m.SmartCalculatorPage })));
const LicPolicyHubPage = lazy(() => loadLicHub().then((m) => ({ default: m.LicPolicyHubPage })));
const DataRightsPage = lazy(() => loadCompliance().then((m) => ({ default: m.DataRightsPage })));
const DisclosuresPage = lazy(() => loadCompliance().then((m) => ({ default: m.DisclosuresPage })));
const PrivacyNoticePage = lazy(() => loadCompliance().then((m) => ({ default: m.PrivacyNoticePage })));
const TermsPage = lazy(() => loadCompliance().then((m) => ({ default: m.TermsPage })));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.tsx').then((m) => ({ default: m.AdminDashboard })));

const PATH_TO_ROUTE: Record<string, RouteId> = {
  '/': 'home',
  '/about': 'about',
  '/life-insurance': 'life',
  '/health-insurance': 'health',
  '/succession-planning': 'succession',
  '/financial-planning': 'planning',
  '/knowledge-centre': 'knowledge',
  '/contact': 'contact',
  '/book-consultation': 'book',
  '/calculator': 'calculator',
  '/lic-hub': 'lic-hub',
  '/privacy-notice': 'privacy',
  '/terms': 'terms',
  '/disclosures': 'disclosures',
  '/data-rights': 'data-rights',
  '/admin': 'admin',
};

const ROUTE_TO_PATH: Record<RouteId, string> = {
  home: '/',
  about: '/about',
  life: '/life-insurance',
  health: '/health-insurance',
  succession: '/succession-planning',
  planning: '/financial-planning',
  knowledge: '/knowledge-centre',
  contact: '/contact',
  book: '/book-consultation',
  calculator: '/calculator',
  'lic-hub': '/lic-hub',
  privacy: '/privacy-notice',
  terms: '/terms',
  disclosures: '/disclosures',
  'data-rights': '/data-rights',
  admin: '/admin',
};

function readInitialRoute(): RouteId {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_ROUTE[path] || 'home';
}

function captureUtmParams(): UtmParams {
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source') || '';
    const utmMedium = params.get('utm_medium') || '';
    const utmCampaign = params.get('utm_campaign') || '';
    if (utmSource || utmMedium || utmCampaign) {
      const captured: UtmParams = {
        utmSource,
        utmMedium,
        utmCampaign,
        landingPage: window.location.pathname || '/',
      };
      sessionStorage.setItem('sws_utm', JSON.stringify(captured));
      return captured;
    }
    const stored = sessionStorage.getItem('sws_utm');
    if (stored) {
      return JSON.parse(stored) as UtmParams;
    }
  } catch {
    // ignore storage errors
  }
  return { utmSource: '', utmMedium: '', utmCampaign: '', landingPage: '/' };
}

export default function App() {
  const [route, setRoute] = useState<RouteId>(() => readInitialRoute());
  const [articleSlug, setArticleSlug] = useState<string | null>(null);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [settings, setSettings] = useState<PracticeSettings>(DEFAULT_PRACTICE_SETTINGS);
  const [articles, setArticles] = useState<ArticleRecord[]>(INITIAL_ARTICLES);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>(INITIAL_TESTIMONIALS);
  const [calculatorConfig, setCalculatorConfig] = useState<CalculatorConfig>(
    DEFAULT_CALCULATOR_CONFIG,
  );
  const [licPolicies, setLicPolicies] = useState<LicPolicyRecord[]>(INITIAL_LIC_POLICIES);
  const [utm] = useState<UtmParams>(() => captureUtmParams());

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.articles)) setArticles(data.articles);
      // Keep the verified, bundled client stories visible when the database has no records yet.
      if (Array.isArray(data.testimonials) && data.testimonials.length > 0) {
        setTestimonials(data.testimonials);
      }
      if (data.calculatorConfig) setCalculatorConfig(data.calculatorConfig);
      if (Array.isArray(data.licPolicies)) setLicPolicies(data.licPolicies);
    } catch {
      // Keep default educational placeholders on network blip
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const id = window.setTimeout(() => PRELOAD.forEach((load) => void load().catch(() => {})), 1200);
    return () => window.clearTimeout(id);
  }, []);

  // Scroll to the top only once the new page is on screen, not while the old one is.
  const scrollPending = useRef(false);
  useLayoutEffect(() => {
    if (!scrollPending.current) return;
    scrollPending.current = false;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route, articleSlug]);

  useEffect(() => {
    const onPop = () => startTransition(() => setRoute(readInitialRoute()));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: RouteId, slug?: string) => {
    scrollPending.current = true;
    // A transition keeps the current page visible until the next one is ready.
    startTransition(() => {
      setRoute(next);
      setArticleSlug(slug || null);
    });
    const nextPath = ROUTE_TO_PATH[next] || '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    } else if (!slug) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  if (route === 'admin') {
    return (
      <Suspense fallback={<div className="min-h-screen grid place-items-center bg-[#F1EFEA] text-[#162033]">Loading admin workspace…</div>}>
        <div className="min-h-screen bg-[#F1EFEA] text-[#162033]">
          <AdminDashboard
            onBackToSite={() => navigate('home')}
            onSettingsChanged={refreshBootstrap}
          />
        </div>
      </Suspense>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#081020]">
      <SiteHeader currentRoute={route} onNavigate={navigate} />

      <main className="flex-1">
        <Suspense fallback={<div className="min-h-[50vh] grid place-items-center bg-[#081020] text-[#DFC48C] text-sm">Loading page…</div>}>
        <div key={route} className="page-enter">
        {route === 'home' && (
          <HomePage
            settings={settings}
            articles={articles}
            testimonials={testimonials}
            utm={utm}
            onNavigate={navigate}
            onOpenConcierge={() => setConciergeOpen(true)}
          />
        )}
        {route === 'about' && (
          <AboutPage
            settings={settings}
            onNavigate={navigate}
            onOpenConcierge={() => setConciergeOpen(true)}
          />
        )}
        {route === 'life' && (
          <LifeInsurancePage
            settings={settings}
            onNavigate={navigate}
            onOpenConcierge={() => setConciergeOpen(true)}
          />
        )}
        {route === 'health' && (
          <HealthInsurancePage
            settings={settings}
            onNavigate={navigate}
            onOpenConcierge={() => setConciergeOpen(true)}
          />
        )}
        {route === 'succession' && (
          <SuccessionPlanningPage
            settings={settings}
            onNavigate={navigate}
            onOpenConcierge={() => setConciergeOpen(true)}
          />
        )}
        {route === 'planning' && (
          <FinancialPlanningPage
            settings={settings}
            onNavigate={navigate}
            onOpenConcierge={() => setConciergeOpen(true)}
          />
        )}
        {route === 'knowledge' && (
          <KnowledgePage
            articles={articles}
            initialSlug={articleSlug}
            onNavigate={navigate}
            onOpenConcierge={() => setConciergeOpen(true)}
          />
        )}
        {route === 'book' && (
          <BookConsultationPage settings={settings} utm={utm} onNavigate={navigate} />
        )}
        {route === 'calculator' && (
          <SmartCalculatorPage
            settings={settings}
            calculatorConfig={calculatorConfig}
            utm={utm}
            onNavigate={navigate}
          />
        )}
        {route === 'lic-hub' && (
          <LicPolicyHubPage
            policies={licPolicies}
            settings={settings}
            utm={utm}
            onNavigate={navigate}
          />
        )}
        {route === 'contact' && (
          <ContactPage settings={settings} utm={utm} onNavigate={navigate} />
        )}
        {route === 'privacy' && <PrivacyNoticePage settings={settings} onNavigate={navigate} />}
        {route === 'terms' && <TermsPage settings={settings} onNavigate={navigate} />}
        {route === 'disclosures' && <DisclosuresPage settings={settings} onNavigate={navigate} />}
        {route === 'data-rights' && <DataRightsPage settings={settings} onNavigate={navigate} />}
        </div>
        </Suspense>
      </main>

      <SiteFooter settings={settings} onNavigate={navigate} />

      <MobileActionBar
        settings={settings}
        onNavigate={navigate}
        onOpenConcierge={() => setConciergeOpen(true)}
      />

      {/* Discreet Desktop Concierge Launcher (no pulsing dots) */}
      <button
        type="button"
        onClick={() => setConciergeOpen(true)}
        className="fixed bottom-6 right-6 z-30 hidden items-center gap-2 rounded-md border border-[#C9A96E]/55 bg-[#081020] px-4 py-2.5 text-xs font-semibold tracking-wide text-[#DFC48C] shadow-xl transition-colors hover:bg-[#10203C] hover:text-white md:inline-flex"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Ask Assistant</span>
      </button>

      <AiConciergeDrawer
        open={conciergeOpen}
        onClose={() => setConciergeOpen(false)}
        settings={settings}
        utm={utm}
        onNavigate={navigate}
      />
    </div>
  );
}
