import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Calendar,
  Download,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Quote,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  ADVISORY_TOPICS,
  ARTICLE_CATEGORIES,
  DEFAULT_PRACTICE_SETTINGS,
  LEAD_STAGES,
  buildWhatsAppUrl,
  type AiSessionRecord,
  type AnalyticsSummary,
  type AppointmentRecord,
  type ArticleCategory,
  type ArticleRecord,
  type ConsentRecord,
  type DataRequestRecord,
  type LeadRecord,
  type LeadStage,
  type NotificationOutboxRecord,
  type PracticeSettings,
  type TestimonialRecord,
} from '../shared/types.ts';
import { CalculatorAnalyticsTab } from '../components/CalculatorAnalyticsTab.tsx';
import { LicAdminTab } from '../components/LicAdminTab.tsx';
import { SecurityAdminTab } from '../components/SecurityAdminTab.tsx';

type StaffRole = 'super_admin' | 'admin' | 'advisor' | 'support';

type AdminTab =
  | 'overview'
  | 'calculators'
  | 'lic'
  | 'leads'
  | 'appointments'
  | 'ai'
  | 'articles'
  | 'testimonials'
  | 'compliance'
  | 'security'
  | 'settings';

interface AdminDashboardProps {
  onBackToSite: () => void;
  onSettingsChanged: () => void;
}

export function AdminDashboard({ onBackToSite, onSettingsChanged }: AdminDashboardProps) {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [userLabel, setUserLabel] = useState('');
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentRole, setCurrentRole] = useState<StaffRole>('admin');

  // Login / setup fields
  const [displayName, setDisplayName] = useState('Sushil Advisor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [aiSessions, setAiSessions] = useState<AiSessionRecord[]>([]);
  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [dataRequests, setDataRequests] = useState<DataRequestRecord[]>([]);
  const [outbox, setOutbox] = useState<NotificationOutboxRecord[]>([]);
  const [settingsForm, setSettingsForm] = useState<PracticeSettings>(DEFAULT_PRACTICE_SETTINGS);
  const [notice, setNotice] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [portraitBusy, setPortraitBusy] = useState(false);
  const [testimonialVideoFile, setTestimonialVideoFile] = useState<File | null>(null);
  const [testimonialVideoBusy, setTestimonialVideoBusy] = useState(false);

  // Filters & drawers
  const [leadSearch, setLeadSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [selectedAi, setSelectedAi] = useState<AiSessionRecord | null>(null);

  // Article editor
  const [editingArticle, setEditingArticle] = useState<Partial<ArticleRecord> | null>(null);
  // Testimonial editor
  const [editingTestimonial, setEditingTestimonial] = useState<Partial<TestimonialRecord> | null>(
    null,
  );

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const readJsonSafe = async (res: Response): Promise<Record<string, any> | null> => {
    const raw = await res.text();
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Record<string, any>;
    } catch {
      return null;
    }
  };

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session');
      const data = await readJsonSafe(res);
      if (!data) {
        setAuthenticated(false);
        setAuthError(
          `The backend API is not responding on this deployment (HTTP ${res.status}). Redeploy with the /api serverless route enabled.`,
        );
        return;
      }
      setAuthenticated(Boolean(data.authenticated));
      setNeedsSetup(Boolean(data.needsSetup));
      if (data.user) {
        setUserLabel(data.user.displayName || data.user.email);
        setCurrentUserId(typeof data.user.id === 'number' ? data.user.id : null);
        if (
          data.user.role === 'super_admin' ||
          data.user.role === 'admin' ||
          data.user.role === 'advisor' ||
          data.user.role === 'support'
        ) {
          setCurrentRole(data.user.role);
        }
      }
    } catch {
      setAuthenticated(false);
      setAuthError('Unable to reach the server API. Please check your deployment and try again.');
    } finally {
      setAuthChecked(true);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setErrorBanner('');
    try {
      const [ovRes, lRes, aRes, aiRes, artRes, tRes, cRes] = await Promise.all([
        fetch('/api/admin/overview'),
        fetch('/api/admin/leads'),
        fetch('/api/admin/appointments'),
        fetch('/api/admin/ai-sessions'),
        fetch('/api/admin/articles'),
        fetch('/api/admin/testimonials'),
        fetch('/api/admin/compliance'),
      ]);
      if (ovRes.status === 401) {
        setAuthenticated(false);
        return;
      }
      const [ov, ld, ap, ai, ar, ts, cp] = await Promise.all([
        ovRes.json(),
        lRes.json(),
        aRes.json(),
        aiRes.json(),
        artRes.json(),
        tRes.json(),
        cRes.json(),
      ]);
      setAnalytics(ov.analytics);
      if (ov.settings) setSettingsForm(ov.settings);
      setLeads(ld.leads || []);
      setAppointments(ap.appointments || []);
      setAiSessions(ai.sessions || []);
      setArticles(ar.articles || []);
      setTestimonials(ts.testimonials || []);
      setConsents(cp.consents || []);
      setDataRequests(cp.dataRequests || []);
      setOutbox(cp.outbox || []);
    } catch {
      setErrorBanner('Unable to load CRM records. Please refresh and try again.');
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    if (authenticated) loadAll();
  }, [authenticated, loadAll]);

  // Keep every open admin dashboard synchronized with server-side changes.
  // SSE delivers updates immediately; a quiet polling fallback recovers if a
  // proxy or browser temporarily drops the event stream.
  useEffect(() => {
    if (!authenticated) return;

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        window.dispatchEvent(new Event('admin-store-change'));
        void loadAll();
      }, 180);
    };

    const events = new EventSource('/api/admin/events');
    events.addEventListener('store-change', refresh);
    const fallback = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadAll();
    }, 45000);

    return () => {
      events.close();
      window.clearInterval(fallback);
      if (refreshTimer) clearTimeout(refreshTimer);
    };
  }, [authenticated, loadAll]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const body = needsSetup ? { displayName, email, password } : { email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await readJsonSafe(res);
      if (!data) {
        throw new Error(
          res.status === 404
            ? 'The backend API route (/api/auth/login) was not found on this deployment. Make sure vercel.json and api/index.ts are pushed and redeployed.'
            : `Unexpected server response (HTTP ${res.status}). Please try again after checking server logs.`,
        );
      }
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');
      setAuthenticated(true);
      setNeedsSetup(false);
      setUserLabel(data.user?.displayName || data.user?.email || 'Admin');
      setCurrentUserId(typeof data.user?.id === 'number' ? data.user.id : null);
      if (
        data.user?.role === 'super_admin' ||
        data.user?.role === 'admin' ||
        data.user?.role === 'advisor' ||
        data.user?.role === 'support'
      ) {
        setCurrentRole(data.user.role);
      }
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
    setEmail('');
    setPassword('');
  };

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter((l) => {
      const stageOk = stageFilter === 'All' || l.stage === stageFilter;
      const qOk =
        !q ||
        l.fullName.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.topic.toLowerCase().includes(q) ||
        l.referenceCode.toLowerCase().includes(q);
      return stageOk && qOk;
    });
  }, [leads, leadSearch, stageFilter]);

  const saveLeadPatch = async (
    id: number,
    patch: Partial<Pick<LeadRecord, 'stage' | 'priority' | 'advisorNotes' | 'nextFollowupAt'>>,
  ) => {
    const res = await fetch(`/api/admin/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorBanner(data.error || 'Failed to update lead.');
      return;
    }
    setLeads((prev) => prev.map((l) => (l.id === id ? data.lead : l)));
    if (selectedLead?.id === id) setSelectedLead(data.lead);
    flash('Lead updated.');
    loadAll();
  };

  const updateAppt = async (id: number, status: AppointmentRecord['status']) => {
    const res = await fetch(`/api/admin/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      flash(`Appointment marked ${status}.`);
      loadAll();
    }
  };

  const saveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArticle) return;
    setErrorBanner('');
    const res = await fetch('/api/admin/articles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingArticle.id,
        slug:
          editingArticle.slug ||
          (editingArticle.title || 'guide')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, ''),
        title: editingArticle.title || '',
        category: editingArticle.category || 'Life & LIC',
        excerpt: editingArticle.excerpt || '',
        contentMd: editingArticle.contentMd || '',
        readMinutes: Number(editingArticle.readMinutes || 4),
        status: editingArticle.status || 'Draft',
        isProductSpecific: Boolean(editingArticle.isProductSpecific),
        insurerApproved: Boolean(editingArticle.insurerApproved),
        uinReference: editingArticle.uinReference || '',
        publishedAt: editingArticle.publishedAt || new Date().toISOString().slice(0, 10),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorBanner(data.error || 'Could not save article.');
      return;
    }
    setEditingArticle(null);
    flash('Guide saved.');
    loadAll();
    onSettingsChanged();
  };

  const saveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial || testimonialVideoBusy) return;
    setErrorBanner('');
    setTestimonialVideoBusy(true);
    try {
      let videoUrl = editingTestimonial.videoUrl || '';
      if (testimonialVideoFile) {
        const uploadRes = await fetch('/api/admin/testimonials/video', {
          method: 'POST',
          headers: { 'Content-Type': testimonialVideoFile.type },
          body: testimonialVideoFile,
        });
        const uploadData = await readJsonSafe(uploadRes);
        if (!uploadRes.ok || !uploadData?.videoUrl) {
          throw new Error(String(uploadData?.error || 'Could not upload testimonial video.'));
        }
        videoUrl = String(uploadData.videoUrl);
      }
      const res = await fetch('/api/admin/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingTestimonial.id,
          clientName: editingTestimonial.clientName || '',
          clientContext: editingTestimonial.clientContext || '',
          quoteText: editingTestimonial.quoteText || '',
          serviceCategory: editingTestimonial.serviceCategory || ADVISORY_TOPICS[0],
          videoUrl,
          permissionVerified: Boolean(editingTestimonial.permissionVerified),
          permissionDate: editingTestimonial.permissionDate || '',
          isPublished: Boolean(editingTestimonial.isPublished),
        }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok) throw new Error(String(data?.error || 'Could not save testimonial.'));
      setEditingTestimonial(null);
      setTestimonialVideoFile(null);
      flash('Testimonial saved. Video uploaded and website updated.');
      loadAll();
      onSettingsChanged();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not save testimonial.');
    } finally {
      setTestimonialVideoBusy(false);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner('');
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        advisorName: settingsForm.advisorName,
        irdaiLicenseNo: settingsForm.irdaiLicenseNo,
        licenseCategory: settingsForm.licenseCategory,
        principalInsurers: settingsForm.principalInsurers,
        city: settingsForm.city,
        officeAddress: settingsForm.officeAddress,
        officeHours: settingsForm.officeHours,
        phoneDisplay: settingsForm.phoneDisplay,
        whatsappNumber: settingsForm.whatsappNumber,
        contactEmail: settingsForm.contactEmail,
        grievanceEmail: settingsForm.grievanceEmail,
        instagramHandle: settingsForm.instagramHandle,
        portraitUrl: settingsForm.portraitUrl,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorBanner(data.error || 'Could not update settings.');
      return;
    }
    setSettingsForm(data.settings);
    flash('Verified practice settings saved and applied across the website.');
    onSettingsChanged();
  };

  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorBanner('Please choose a JPG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorBanner('Please choose an image smaller than 2 MB.');
      return;
    }
    setPortraitBusy(true);
    setErrorBanner('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read the selected image.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/settings/portrait', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Could not upload portrait photo.');
        return;
      }
      setSettingsForm(data.settings);
      flash('Advisor portrait uploaded and live across the website.');
      onSettingsChanged();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setPortraitBusy(false);
    }
  };

  const handlePortraitRemove = async () => {
    setPortraitBusy(true);
    setErrorBanner('');
    try {
      const res = await fetch('/api/admin/settings/portrait', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Could not remove portrait photo.');
        return;
      }
      setSettingsForm(data.settings);
      flash('Portrait photo removed.');
      onSettingsChanged();
    } finally {
      setPortraitBusy(false);
    }
  };

  const resolveRequest = async (id: number, status: DataRequestRecord['status']) => {
    const res = await fetch(`/api/admin/data-requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, resolutionNotes: `Updated to ${status}` }),
    });
    if (res.ok) {
      flash(`Request marked ${status}.`);
      loadAll();
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#081020] text-sm text-slate-300">
        Verifying session…
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#081020] px-5 py-12 text-[#FAF8F4]">
        <button
          type="button"
          onClick={onBackToSite}
          className="mb-8 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#DFC48C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Secure with Sushil</span>
        </button>

        <div className="w-full max-w-md rounded-xl border border-[#C9A96E]/30 bg-[#0D182D] p-8 shadow-2xl">
          <p className="text-xs font-medium tracking-widest text-[#DFC48C]">Advisor CRM</p>
          <h1 className="mt-2 font-display text-3xl font-normal">
            {needsSetup ? 'Set up Administrator Account' : 'Sign in to Admin'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {needsSetup
              ? 'No administrator account exists yet. Create your private credentials (stored as a salted scrypt hash).'
              : 'Protected workspace for leads, appointments, AI summaries, content compliance, and practice settings.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {needsSetup && (
              <div>
                <label className="mb-1.5 block text-xs text-slate-300">Display Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-[#081020] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs text-slate-300">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="advisor@yourdomain.in"
                className="w-full rounded-md border border-white/15 bg-[#081020] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-300">
                Password {needsSetup ? '(10+ chars, upper/lower/number/symbol)' : ''}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-[#081020] px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            {authError && (
              <div className="rounded-md border border-red-400/35 bg-red-950/60 px-3.5 py-2 text-xs text-red-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-md bg-[#C9A96E] px-4 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C] disabled:opacity-60"
            >
              {authBusy ? 'Please wait…' : needsSetup ? 'Create Admin Account' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'calculators', label: 'Calculator Analytics', icon: Calculator },
    { id: 'lic', label: 'LIC Products', icon: Layers },
    { id: 'leads', label: 'Leads Pipeline', icon: Users },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'ai', label: 'AI Enquiries', icon: MessageSquare },
    { id: 'articles', label: 'Knowledge CMS', icon: FileText },
    { id: 'testimonials', label: 'Testimonials', icon: Quote },
    { id: 'compliance', label: 'Consent & DPDP', icon: ShieldCheck },
    { id: 'security', label: 'Security & RBAC', icon: ShieldAlert },
    { id: 'settings', label: 'Practice Settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="flex w-full flex-col border-b border-white/10 bg-[#081020] text-[#FAF8F4] md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-5">
          <div>
            <div className="font-display text-lg">Secure with Sushil</div>
            <div className="text-xs text-[#DFC48C]">Advisor CRM</div>
          </div>
        </div>

        <nav className="flex flex-row gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors md:text-sm ${
                  active
                    ? 'bg-[#C9A96E] text-[#081020]'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden space-y-2 border-t border-white/10 p-4 text-xs md:block">
          <div className="truncate text-slate-400">Signed in as {userLabel}</div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="text-slate-300 hover:text-[#DFC48C]"
            >
              View Site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 bg-[#FAF8F4] px-5 py-7 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#162033]/12 pb-4">
            <div>
              <div className="text-xs text-[#526075]">Advisor CRM / {tab}</div>
              <h1 className="font-display text-2xl font-normal text-[#162033] capitalize">
                {navItems.find((i) => i.id === tab)?.label}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              {tab === 'leads' && (
                <a
                  href="/api/admin/leads/export.csv"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#162033]/20 bg-white px-3.5 py-2 text-xs font-medium text-[#162033] hover:border-[#C9A96E]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </a>
              )}
              <button
                type="button"
                onClick={onBackToSite}
                className="rounded-md border border-[#162033]/20 bg-white px-3.5 py-2 text-xs font-medium text-[#162033] hover:border-[#C9A96E] md:hidden"
              >
                Site
              </button>
            </div>
          </div>

          {notice && (
            <div className="rounded-md border border-[#C9A96E]/50 bg-[#081020] px-4 py-2.5 text-xs text-[#DFC48C]">
              {notice}
            </div>
          )}
          {errorBanner && (
            <div className="rounded-md border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {errorBanner}
            </div>
          )}

          {tab === 'calculators' && (
            <CalculatorAnalyticsTab onFlash={flash} onError={setErrorBanner} />
          )}
          {tab === 'lic' && (
            <LicAdminTab
              onFlash={flash}
              onError={setErrorBanner}
              onChanged={onSettingsChanged}
            />
          )}
          {tab === 'security' && (
            <SecurityAdminTab
              currentUserId={currentUserId}
              currentRole={currentRole}
              onFlash={flash}
              onError={setErrorBanner}
            />
          )}

          {/* TAB: OVERVIEW */}
          {tab === 'overview' && analytics && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  ['Total Leads', analytics.totalLeads],
                  ['Open Pipeline', analytics.openLeads],
                  ['Consultations Set', analytics.consultationSet],
                  ['Converted Clients', analytics.convertedLeads],
                  ['Upcoming Appointments', analytics.upcomingAppointments],
                  ['AI Concierge Chats', analytics.aiSessionsCount],
                  ['Escalations Needed', analytics.aiEscalationsCount],
                  ['Open Data Requests', analytics.openDataRequests],
                ].map(([label, val]) => (
                  <div
                    key={label as string}
                    className="rounded-xl border border-[#162033]/10 bg-white p-5"
                  >
                    <div className="text-xs text-[#526075]">{label}</div>
                    <div className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#162033]">
                      {val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 md:grid-cols-3">
                <div className="rounded-xl border border-[#162033]/10 bg-white p-6">
                  <h2 className="font-display text-lg text-[#162033]">Leads by Stage</h2>
                  {analytics.byStage.length === 0 ? (
                    <p className="mt-3 text-xs text-[#526075]">No leads recorded yet.</p>
                  ) : (
                    <ul className="mt-4 divide-y divide-[#162033]/8 text-xs">
                      {analytics.byStage.map((row) => (
                        <li key={row.stage} className="flex justify-between py-2">
                          <span className="text-[#465469]">{row.stage}</span>
                          <span className="font-mono tabular-nums text-[#162033]">{row.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-[#162033]/10 bg-white p-6">
                  <h2 className="font-display text-lg text-[#162033]">Leads by Channel</h2>
                  {analytics.byChannel.length === 0 ? (
                    <p className="mt-3 text-xs text-[#526075]">
                      Channel attribution appears once enquiries arrive.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-[#162033]/8 text-xs">
                      {analytics.byChannel.map((row) => (
                        <li key={row.channel} className="flex justify-between py-2">
                          <span className="text-[#465469]">{row.channel}</span>
                          <span className="font-mono tabular-nums text-[#162033]">{row.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-[#162033]/10 bg-white p-6">
                  <h2 className="font-display text-lg text-[#162033]">Production Launch Readiness</h2>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#465469]">
                    <li>
                      • Neon Postgres schema ready via{' '}
                      <span className="font-mono">DATABASE_URL</span>.
                    </li>
                    <li>• Update verified IRDAI licence &amp; portrait inside Practice Settings.</li>
                    <li>• Connect Resend &amp; WhatsApp Cloud API keys for live auto-replies.</li>
                    <li>
                      • Advisor-first Expo mobile app connects directly to these authenticated CRM
                      APIs.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB: LEADS */}
          {tab === 'leads' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1 rounded-lg bg-[#F1EFEA] p-1">
                  {(['All', ...LEAD_STAGES] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStageFilter(st)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                        stageFilter === st
                          ? 'bg-white text-[#162033] shadow-sm'
                          : 'text-[#526075] hover:text-[#162033]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#526075]" />
                  <input
                    type="search"
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Search name, phone, ref…"
                    className="w-full rounded-md border border-[#162033]/15 bg-white py-2 pl-8 pr-3 text-xs"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#162033]/10 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#162033]/10 bg-[#FAF8F4] text-[#526075]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Reference</th>
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Topic</th>
                      <th className="px-4 py-3 font-medium">Channel</th>
                      <th className="px-4 py-3 font-medium">Stage</th>
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#162033]/8">
                    {filteredLeads.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-[#526075]">
                          No enquiries yet. Leads from the homepage callback, contact page,
                          consultation wizard, and AI concierge appear here automatically.
                        </td>
                      </tr>
                    ) : (
                      filteredLeads.map((l) => (
                        <tr key={l.id} className="hover:bg-[#FAF8F4]">
                          <td className="px-4 py-3 font-mono tabular-nums text-[#526075]">
                            {l.referenceCode}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#162033]">
                            <div>{l.fullName}</div>
                            <div className="text-[11px] font-normal text-[#526075]">{l.phone}</div>
                          </td>
                          <td className="px-4 py-3 text-[#465469]">{l.topic}</td>
                          <td className="px-4 py-3 text-[#526075]">
                            {l.sourceChannel}
                            {l.utmSource ? ` · ${l.utmSource}` : ''}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-medium text-[#162033]">{l.stage}</span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedLead(l)}
                              className="font-medium text-[#0E1A30] underline underline-offset-4 hover:text-[#A8884E]"
                            >
                              Open
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: APPOINTMENTS */}
          {tab === 'appointments' && (
            <div className="overflow-x-auto rounded-xl border border-[#162033]/10 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#162033]/10 bg-[#FAF8F4] text-[#526075]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Client</th>
                    <th className="px-4 py-3 font-medium">Date &amp; Slot</th>
                    <th className="px-4 py-3 font-medium">Mode</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#162033]/8">
                  {appointments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#526075]">
                        No consultation bookings yet.
                      </td>
                    </tr>
                  ) : (
                    appointments.map((a) => (
                      <tr key={a.id} className="hover:bg-[#FAF8F4]">
                        <td className="px-4 py-3 font-mono tabular-nums text-[#526075]">
                          {a.referenceCode}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#162033]">{a.clientName}</div>
                          <div className="text-[11px] text-[#526075]">{a.clientPhone}</div>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-[#3B485C]">
                          {a.scheduledDate} · {a.scheduledSlot}
                        </td>
                        <td className="px-4 py-3 text-[#526075]">{a.meetingMode}</td>
                        <td className="px-4 py-3 font-medium text-[#162033]">{a.status}</td>
                        <td className="px-4 py-3 text-right">
                          <select
                            value={a.status}
                            onChange={(e) =>
                              updateAppt(a.id, e.target.value as AppointmentRecord['status'])
                            }
                            className="rounded border border-[#162033]/20 bg-white px-2 py-1 text-xs"
                          >
                            {['Requested', 'Confirmed', 'Completed', 'Rescheduled', 'Cancelled'].map(
                              (s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ),
                            )}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB: AI ENQUIRIES */}
          {tab === 'ai' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-5">
                {aiSessions.length === 0 ? (
                  <div className="rounded-xl border border-[#162033]/10 bg-white p-6 text-xs text-[#526075]">
                    No AI concierge conversations yet.
                  </div>
                ) : (
                  aiSessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedAi(s)}
                      className={`w-full rounded-xl border p-4 text-left transition-colors ${
                        selectedAi?.id === s.id
                          ? 'border-[#C9A96E] bg-[#081020] text-[#FAF8F4]'
                          : 'border-[#162033]/10 bg-white hover:border-[#C9A96E]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{s.detectedTopic}</span>
                        {s.escalationNeeded && (
                          <span className="text-[11px] text-amber-500">Escalation</span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs opacity-75">
                        {s.summaryText || `${s.messages.length} messages recorded`}
                      </p>
                    </button>
                  ))
                )}
              </div>
              <div className="lg:col-span-7">
                {selectedAi ? (
                  <div className="rounded-xl border border-[#162033]/10 bg-white p-6 space-y-4">
                    <div>
                      <div className="text-xs text-[#526075]">Session {selectedAi.sessionId}</div>
                      <h2 className="font-display text-xl text-[#162033]">
                        {selectedAi.detectedTopic}
                      </h2>
                      {selectedAi.summaryText && (
                        <p className="mt-2 rounded-lg bg-[#F1EFEA] p-3 text-xs leading-relaxed text-[#3B485C]">
                          <strong className="text-[#162033]">AI Summary:</strong>{' '}
                          {selectedAi.summaryText}
                        </p>
                      )}
                    </div>
                    <div className="max-h-96 space-y-3 overflow-y-auto border-t border-[#162033]/10 pt-4">
                      {selectedAi.messages.map((m, i) => (
                        <div key={i} className="text-xs leading-relaxed">
                          <span className="font-semibold text-[#162033]">
                            {m.role === 'user' ? 'Visitor' : 'Assistant'}:
                          </span>{' '}
                          <span className="text-[#465469] whitespace-pre-wrap">{m.content}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#162033]/10 bg-white p-10 text-center text-xs text-[#526075]">
                    Select a conversation to inspect the transcript and AI summary.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: ARTICLES CMS */}
          {tab === 'articles' && (
            <div className="space-y-6">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setEditingArticle({
                      title: '',
                      category: 'Life & LIC',
                      excerpt: '',
                      contentMd: '',
                      readMinutes: 4,
                      status: 'Draft',
                      isProductSpecific: false,
                      insurerApproved: false,
                      uinReference: '',
                      publishedAt: new Date().toISOString().slice(0, 10),
                    })
                  }
                  className="rounded-md bg-[#081020] px-4 py-2 text-xs font-medium text-[#FAF8F4]"
                >
                  New Guide
                </button>
              </div>

              {editingArticle && (
                <form
                  onSubmit={saveArticle}
                  className="space-y-4 rounded-xl border border-[#C9A96E]/45 bg-white p-6"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl text-[#162033]">
                      {editingArticle.id ? 'Edit Guide' : 'New Knowledge Guide'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingArticle(null)}
                      className="text-xs text-[#526075]"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Title"
                      value={editingArticle.title || ''}
                      onChange={(e) =>
                        setEditingArticle({ ...editingArticle, title: e.target.value })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-sm"
                    />
                    <select
                      value={editingArticle.category || 'Life & LIC'}
                      onChange={(e) =>
                        setEditingArticle({
                          ...editingArticle,
                          category: e.target.value as ArticleCategory,
                        })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-sm"
                    >
                      {ARTICLE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    required
                    placeholder="Short excerpt"
                    value={editingArticle.excerpt || ''}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, excerpt: e.target.value })
                    }
                    className="w-full rounded-md border border-[#162033]/20 px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={6}
                    placeholder="Article body (supports ## headings, - bullets, **bold**)"
                    value={editingArticle.contentMd || ''}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, contentMd: e.target.value })
                    }
                    className="w-full rounded-md border border-[#162033]/20 px-3 py-2 text-sm"
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={editingArticle.status || 'Draft'}
                      onChange={(e) =>
                        setEditingArticle({
                          ...editingArticle,
                          status: e.target.value as ArticleRecord['status'],
                        })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-xs"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Compliance Review">Compliance Review</option>
                      <option value="Published">Published</option>
                    </select>
                    <input
                      placeholder="UIN (if product-specific)"
                      value={editingArticle.uinReference || ''}
                      onChange={(e) =>
                        setEditingArticle({ ...editingArticle, uinReference: e.target.value })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={editingArticle.readMinutes || 4}
                      onChange={(e) =>
                        setEditingArticle({
                          ...editingArticle,
                          readMinutes: Number(e.target.value),
                        })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-6 text-xs text-[#3B485C]">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(editingArticle.isProductSpecific)}
                        onChange={(e) =>
                          setEditingArticle({
                            ...editingArticle,
                            isProductSpecific: e.target.checked,
                          })
                        }
                      />
                      <span>Mentions a specific insurer product (triggers IRDAI approval gate)</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(editingArticle.insurerApproved)}
                        onChange={(e) =>
                          setEditingArticle({
                            ...editingArticle,
                            insurerApproved: e.target.checked,
                          })
                        }
                      />
                      <span>Insurer compliance approval verified</span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="rounded-md bg-[#C9A96E] px-5 py-2.5 text-xs font-semibold text-[#081020]"
                  >
                    Save Guide
                  </button>
                </form>
              )}

              <div className="divide-y divide-[#162033]/10 rounded-xl border border-[#162033]/10 bg-white">
                {articles.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#162033]">{a.title}</div>
                      <div className="text-xs text-[#526075]">
                        {a.category} · {a.status} · {a.publishedAt}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingArticle(a)}
                        className="text-xs font-medium text-[#0E1A30] underline underline-offset-4"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/articles/${a.id}`, { method: 'DELETE' });
                          flash('Guide deleted.');
                          loadAll();
                          onSettingsChanged();
                        }}
                        aria-label="Delete guide"
                        className="text-[#526075] hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: TESTIMONIALS */}
          {tab === 'testimonials' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs text-[#526075]">
                  Testimonials publish publicly only when written client permission is verified.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTestimonialVideoFile(null);
                    setEditingTestimonial({
                      clientName: '',
                      clientContext: '',
                      quoteText: '',
                      serviceCategory: ADVISORY_TOPICS[0],
                      permissionVerified: false,
                      permissionDate: '',
                      isPublished: false,
                    });
                  }}
                  className="shrink-0 rounded-md bg-[#081020] px-4 py-2 text-xs font-medium text-[#FAF8F4]"
                >
                  Add Testimonial
                </button>
              </div>

              {editingTestimonial && (
                <form
                  onSubmit={saveTestimonial}
                  className="space-y-4 rounded-xl border border-[#C9A96E]/45 bg-white p-6"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Client name"
                      value={editingTestimonial.clientName || ''}
                      onChange={(e) =>
                        setEditingTestimonial({ ...editingTestimonial, clientName: e.target.value })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Context (e.g. City / Family)"
                      value={editingTestimonial.clientContext || ''}
                      onChange={(e) =>
                        setEditingTestimonial({
                          ...editingTestimonial,
                          clientContext: e.target.value,
                        })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder="Exact verified client quote"
                    value={editingTestimonial.quoteText || ''}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, quoteText: e.target.value })
                    }
                    className="w-full rounded-md border border-[#162033]/20 px-3 py-2 text-sm"
                  />
                  <div className="rounded-lg border border-dashed border-[#C9A96E]/70 bg-[#FAF8F4] p-4">
                    <label className="mb-2 block text-xs font-semibold text-[#162033]">Client testimonial video</label>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        e.target.value = '';
                        if (!file) return;
                        if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)) {
                          setErrorBanner('Choose an MP4, WebM, or MOV video.');
                          return;
                        }
                        if (file.size > 100 * 1024 * 1024) {
                          setErrorBanner('Please choose a video smaller than 100 MB.');
                          return;
                        }
                        setErrorBanner('');
                        setTestimonialVideoFile(file);
                      }}
                      className="block w-full text-xs text-[#526075] file:mr-3 file:rounded-md file:border-0 file:bg-[#081020] file:px-3 file:py-2 file:text-xs file:font-medium file:text-white"
                    />
                    <p className="mt-2 text-[11px] text-[#526075]">MP4, WebM, or MOV · maximum 100 MB. The video is uploaded securely when you save the testimonial.</p>
                    {testimonialVideoFile && <p className="mt-2 text-xs text-[#162033]">Selected: {testimonialVideoFile.name}</p>}
                    {!testimonialVideoFile && editingTestimonial.videoUrl && <p className="mt-2 text-xs text-[#526075]">A video is already attached to this testimonial.</p>}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={editingTestimonial.serviceCategory || ADVISORY_TOPICS[0]}
                      onChange={(e) =>
                        setEditingTestimonial({
                          ...editingTestimonial,
                          serviceCategory: e.target.value,
                        })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-xs"
                    >
                      {ADVISORY_TOPICS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={editingTestimonial.permissionDate || ''}
                      onChange={(e) =>
                        setEditingTestimonial({
                          ...editingTestimonial,
                          permissionDate: e.target.value,
                        })
                      }
                      className="rounded-md border border-[#162033]/20 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-6 text-xs text-[#3B485C]">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(editingTestimonial.permissionVerified)}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            permissionVerified: e.target.checked,
                          })
                        }
                      />
                      <span>Written permission verified</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(editingTestimonial.isPublished)}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            isPublished: e.target.checked,
                          })
                        }
                      />
                      <span>Publish on website</span>
                    </label>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="rounded-md bg-[#C9A96E] px-5 py-2.5 text-xs font-semibold text-[#081020]"
                    >
                      {testimonialVideoBusy ? 'Uploading & saving…' : 'Save testimonial'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setEditingTestimonial(null); setTestimonialVideoFile(null); }}
                      className="text-xs text-[#526075]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {testimonials.length === 0 ? (
                <div className="rounded-xl border border-[#162033]/10 bg-white p-8 text-center text-xs text-[#526075]">
                  No testimonials added yet. Public site safely shows the verification notice until
                  genuine quotes are approved.
                </div>
              ) : (
                <div className="divide-y divide-[#162033]/10 rounded-xl border border-[#162033]/10 bg-white">
                  {testimonials.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                    >
                      <div>
                        <div className="text-sm font-medium text-[#162033]">
                          {t.clientName} · {t.serviceCategory}
                        </div>
                        <div className="text-xs text-[#526075]">
                          {t.permissionVerified ? 'Permission Verified' : 'Pending Permission'} ·{' '}
                          {t.isPublished ? 'Published' : 'Draft'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' });
                          flash('Removed.');
                          loadAll();
                          onSettingsChanged();
                        }}
                        className="text-[#526075] hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: COMPLIANCE & DPDP */}
          {tab === 'compliance' && (
            <div className="space-y-8">
              <div>
                <h2 className="font-display text-xl text-[#162033]">DPDP Data Rights Requests</h2>
                <div className="mt-3 overflow-x-auto rounded-xl border border-[#162033]/10 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#162033]/10 bg-[#FAF8F4] text-[#526075]">
                      <tr>
                        <th className="px-4 py-3">Ref</th>
                        <th className="px-4 py-3">Requester</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#162033]/8">
                      {dataRequests.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-[#526075]">
                            No privacy or withdrawal requests received.
                          </td>
                        </tr>
                      ) : (
                        dataRequests.map((r) => (
                          <tr key={r.id}>
                            <td className="px-4 py-3 font-mono">{r.referenceCode}</td>
                            <td className="px-4 py-3">
                              {r.requesterName} ({r.requesterContact})
                            </td>
                            <td className="px-4 py-3">{r.requestType}</td>
                            <td className="px-4 py-3 font-medium">{r.status}</td>
                            <td className="px-4 py-3 text-right">
                              <select
                                value={r.status}
                                onChange={(e) =>
                                  resolveRequest(
                                    r.id,
                                    e.target.value as DataRequestRecord['status'],
                                  )
                                }
                                className="rounded border border-[#162033]/20 bg-white px-2 py-1 text-xs"
                              >
                                <option value="Open">Open</option>
                                <option value="In Review">In Review</option>
                                <option value="Completed">Completed</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h2 className="font-display text-xl text-[#162033]">Immutable Consent Ledger</h2>
                <div className="mt-3 overflow-x-auto rounded-xl border border-[#162033]/10 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#162033]/10 bg-[#FAF8F4] text-[#526075]">
                      <tr>
                        <th className="px-4 py-3">Reference</th>
                        <th className="px-4 py-3">Channel</th>
                        <th className="px-4 py-3">Purposes Granted</th>
                        <th className="px-4 py-3">Notice Version</th>
                        <th className="px-4 py-3">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#162033]/8">
                      {consents.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-[#526075]">
                            Consent timestamps appear automatically with every lead or booking.
                          </td>
                        </tr>
                      ) : (
                        consents.map((c) => (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-mono">{c.referenceCode}</td>
                            <td className="px-4 py-3">{c.capturedVia}</td>
                            <td className="px-4 py-3">
                              {[
                                c.purposeConsultation ? 'Consultation' : '',
                                c.purposeWhatsapp ? 'WhatsApp' : '',
                                c.purposeFollowup ? 'Education' : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </td>
                            <td className="px-4 py-3 font-mono">{c.noticeVersion}</td>
                            <td className="px-4 py-3 tabular-nums">
                              {new Date(c.grantedAt).toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h2 className="font-display text-xl text-[#162033]">
                  Acknowledgement Outbox (Resend &amp; WhatsApp Hooks)
                </h2>
                <div className="mt-3 overflow-x-auto rounded-xl border border-[#162033]/10 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#162033]/10 bg-[#FAF8F4] text-[#526075]">
                      <tr>
                        <th className="px-4 py-3">Channel</th>
                        <th className="px-4 py-3">Template</th>
                        <th className="px-4 py-3">Recipient</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#162033]/8">
                      {outbox.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-center text-[#526075]">
                            No queued acknowledgements yet.
                          </td>
                        </tr>
                      ) : (
                        outbox.map((o) => (
                          <tr key={o.id}>
                            <td className="px-4 py-3">{o.channel}</td>
                            <td className="px-4 py-3 font-mono">{o.templateKey}</td>
                            <td className="px-4 py-3">{o.recipient}</td>
                            <td className="px-4 py-3">{o.status}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: PRACTICE SETTINGS */}
          {tab === 'settings' && (
            <form
              onSubmit={saveSettings}
              className="space-y-5 rounded-xl border border-[#162033]/10 bg-white p-6 sm:p-8"
            >
              <p className="text-xs leading-relaxed text-[#526075]">
                Verified details saved here update the Homepage, About page, Contact page, Footer,
                and IRDAI Disclosure page immediately. Leave unverified fields marked as Pending
                Verification until confirmed.
              </p>

              <div className="flex flex-wrap items-center gap-5 rounded-xl border border-[#C9A96E]/35 bg-[#FAF8F4] p-4">
                <div className="h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-[#162033]/12 bg-[#0E1A30]">
                  {settingsForm.portraitUrl ? (
                    <img
                      src={settingsForm.portraitUrl}
                      alt="Advisor portrait preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center px-2 text-center text-[10px] text-slate-300">
                      No photo yet
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-2 min-w-[200px]">
                  <div className="text-sm font-medium text-[#162033]">Advisor Portrait Photo</div>
                  <p className="text-xs text-[#526075]">
                    Upload a clear JPG, PNG, or WebP portrait (under 2 MB). It displays immediately
                    on the Homepage and About Sushil page.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#081020] px-4 py-2 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#13223D]">
                      <Upload className="h-3.5 w-3.5 text-[#DFC48C]" />
                      <span>{portraitBusy ? 'Uploading…' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={portraitBusy}
                        onChange={handlePortraitUpload}
                        className="sr-only"
                      />
                    </label>
                    {settingsForm.portraitUrl && (
                      <button
                        type="button"
                        disabled={portraitBusy}
                        onClick={handlePortraitRemove}
                        className="text-xs font-medium text-[#526075] underline underline-offset-4 hover:text-red-600"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ['advisorName', 'Registered Advisor Full Name'],
                  ['irdaiLicenseNo', 'IRDAI Licence / Registration No.'],
                  ['licenseCategory', 'Licence Category'],
                  ['principalInsurers', 'Principal Insurer(s)'],
                  ['city', 'City / Region'],
                  ['officeHours', 'Advisory Hours'],
                  ['phoneDisplay', 'Display Telephone'],
                  ['whatsappNumber', 'WhatsApp Number (digits, e.g. 919999208002)'],
                  ['instagramHandle', 'Instagram Handle (e.g. secure_with_sushil)'],
                  ['contactEmail', 'Contact Email'],
                  ['grievanceEmail', 'DPDP Grievance Officer Email'],
                  ['portraitUrl', 'Verified Portrait Image URL (optional)'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={settingsForm[key as keyof PracticeSettings] as string}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, [key]: e.target.value })
                      }
                      className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#162033]"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B485C]">
                  Office Address
                </label>
                <input
                  type="text"
                  value={settingsForm.officeAddress}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, officeAddress: e.target.value })
                  }
                  className="w-full rounded-md border border-[#162033]/20 bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#162033]"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-[#C9A96E] px-6 py-3 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C]"
              >
                Save Verified Practice Settings
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Lead Slide-Over Drawer */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#040812]/50">
          <div className="flex h-full w-full max-w-md flex-col bg-white p-6 shadow-2xl overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#162033]/12 pb-4">
              <div>
                <div className="font-mono text-xs text-[#526075]">{selectedLead.referenceCode}</div>
                <h2 className="font-display text-2xl text-[#162033]">{selectedLead.fullName}</h2>
                <div className="text-xs text-[#526075]">
                  {selectedLead.phone} {selectedLead.email ? `· ${selectedLead.email}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded border border-[#162033]/15 p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[#526075]">Stage</label>
                  <select
                    value={selectedLead.stage}
                    onChange={(e) =>
                      saveLeadPatch(selectedLead.id, { stage: e.target.value as LeadStage })
                    }
                    className="w-full rounded border border-[#162033]/20 px-2.5 py-2 text-xs"
                  >
                    {LEAD_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[#526075]">Priority</label>
                  <select
                    value={selectedLead.priority}
                    onChange={(e) =>
                      saveLeadPatch(selectedLead.id, {
                        priority: e.target.value as 'Normal' | 'High',
                      })
                    }
                    className="w-full rounded border border-[#162033]/20 px-2.5 py-2 text-xs"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[#526075]">Next Follow-Up Date</label>
                <input
                  type="date"
                  value={selectedLead.nextFollowupAt}
                  onChange={(e) =>
                    saveLeadPatch(selectedLead.id, { nextFollowupAt: e.target.value })
                  }
                  className="w-full rounded border border-[#162033]/20 px-2.5 py-2 text-xs"
                />
              </div>

              {selectedLead.message && (
                <div className="rounded-lg bg-[#FAF8F4] p-3 leading-relaxed text-[#3B485C]">
                  <strong className="text-[#162033]">Enquiry Note:</strong> {selectedLead.message}
                </div>
              )}

              {selectedLead.aiSummary && (
                <div className="rounded-lg border border-[#C9A96E]/35 bg-[#FAF8F4] p-3 leading-relaxed text-[#3B485C]">
                  <strong className="text-[#162033]">AI Summary:</strong> {selectedLead.aiSummary}
                </div>
              )}

              <div>
                <label className="mb-1 block text-[#526075]">Advisor Call Notes</label>
                <textarea
                  rows={4}
                  value={selectedLead.advisorNotes}
                  onChange={(e) =>
                    setSelectedLead({ ...selectedLead, advisorNotes: e.target.value })
                  }
                  className="w-full rounded border border-[#162033]/20 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    saveLeadPatch(selectedLead.id, { advisorNotes: selectedLead.advisorNotes })
                  }
                  className="mt-2 rounded bg-[#081020] px-4 py-2 text-xs font-medium text-white"
                >
                  Save Notes
                </button>
              </div>

              {buildWhatsAppUrl(
                selectedLead.phone,
                `Hello ${selectedLead.fullName}, this is Sushil from Secure with Sushil regarding your enquiry (${selectedLead.referenceCode}) about ${selectedLead.topic}.`,
              ) && (
                <a
                  href={
                    buildWhatsAppUrl(
                      selectedLead.phone,
                      `Hello ${selectedLead.fullName}, this is Sushil from Secure with Sushil regarding your enquiry (${selectedLead.referenceCode}) about ${selectedLead.topic}.`,
                    ) || '#'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-md border border-[#C9A96E] px-4 py-2.5 text-center font-semibold text-[#081020] hover:bg-[#FAF8F4]"
                >
                  Open WhatsApp Reply
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
