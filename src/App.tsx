import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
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

// Route-level code splitting keeps the first page load small. Less-used pages,
// calculators and the admin workspace are downloaded only when visitors open them.
const HomePage = lazy(() => import('./pages/HomePage.tsx').then((m) => ({ default: m.HomePage })));
const AboutPage = lazy(() => import('./pages/AdvisoryPages.tsx').then((m) => ({ default: m.AboutPage })));
const FinancialPlanningPage = lazy(() => import('./pages/AdvisoryPages.tsx').then((m) => ({ default: m.FinancialPlanningPage })));
const HealthInsurancePage = lazy(() => import('./pages/AdvisoryPages.tsx').then((m) => ({ default: m.HealthInsurancePage })));
const LifeInsurancePage = lazy(() => import('./pages/AdvisoryPages.tsx').then((m) => ({ default: m.LifeInsurancePage })));
const SuccessionPlanningPage = lazy(() => import('./pages/AdvisoryPages.tsx').then((m) => ({ default: m.SuccessionPlanningPage })));
const KnowledgePage = lazy(() => import('./pages/KnowledgePage.tsx').then((m) => ({ default: m.KnowledgePage })));
const BookConsultationPage = lazy(() => import('./pages/ConversionPages.tsx').then((m) => ({ default: m.BookConsultationPage })));
const ContactPage = lazy(() => import('./pages/ConversionPages.tsx').then((m) => ({ default: m.ContactPage })));
const SmartCalculatorPage = lazy(() => import('./pages/SmartCalculatorPage.tsx').then((m) => ({ default: m.SmartCalculatorPage })));
const LicPolicyHubPage = lazy(() => import('./pages/LicPolicyHubPage.tsx').then((m) => ({ default: m.LicPolicyHubPage })));
const DataRightsPage = lazy(() => import('./pages/CompliancePages.tsx').then((m) => ({ default: m.DataRightsPage })));
const DisclosuresPage = lazy(() => import('./pages/CompliancePages.tsx').then((m) => ({ default: m.DisclosuresPage })));
const PrivacyNoticePage = lazy(() => import('./pages/CompliancePages.tsx').then((m) => ({ default: m.PrivacyNoticePage })));
const TermsPage = lazy(() => import('./pages/CompliancePages.tsx').then((m) => ({ default: m.TermsPage })));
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
    const onPop = () => setRoute(readInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: RouteId, slug?: string) => {
    setRoute(next);
    setArticleSlug(slug || null);
    const nextPath = ROUTE_TO_PATH[next] || '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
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
