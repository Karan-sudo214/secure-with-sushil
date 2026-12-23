import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import crypto from 'node:crypto';
import { Pool } from 'pg';
import {
  DEFAULT_PRACTICE_SETTINGS,
  INITIAL_ARTICLES,
  INITIAL_TESTIMONIALS,
  type AiSessionRecord,
  type AnalyticsSummary,
  type AppointmentRecord,
  type ArticleRecord,
  type ConsentRecord,
  type DataRequestRecord,
  type LeadRecord,
  type NotificationOutboxRecord,
  type PracticeSettings,
  type TestimonialRecord,
} from '../shared/types.ts';
import {
  DEFAULT_CALCULATOR_CONFIG,
  CALCULATOR_LABELS,
  type CalculatorAnalyticsSummary,
  type CalculatorConfig,
  type CalculatorEventRecord,
  type CalculatorTabId,
} from '../shared/calculators.ts';
import {
  INITIAL_LIC_POLICIES,
  LIC_OFFICIAL_SOURCES,
  type LicPendingUpdateRecord,
  type LicPolicyRecord,
  type LicReviewState,
} from '../shared/licPolicies.ts';
import { hashPassword, normalizeRole, type StaffRole } from './auth.ts';

export interface SecurityAuditEvent {
  id: number;
  type:
    | 'login_success'
    | 'login_failed'
    | 'account_locked'
    | 'logout'
    | 'password_changed'
    | 'session_revoked'
    | 'staff_updated'
    | 'admin_action'
    | 'export'
    | 'delete'
    | 'security_alert';
  severity: 'info' | 'warning' | 'critical';
  actorEmail: string;
  actorRole: string;
  ip: string;
  summary: string;
  createdAt: string;
}

interface StoredUser {
  id: number;
  email: string;
  displayName: string;
  passwordHash: string;
  role: StaffRole | string;
  suspended?: boolean;
  lastLoginAt?: string | null;
  passwordChangedAt?: string;
  createdAt: string;
}

interface StoreData {
  nextIds: {
    users: number;
    leads: number;
    consentRecords: number;
    appointments: number;
    aiSessions: number;
    articles: number;
    testimonials: number;
    outbox: number;
    dataRequests: number;
    calculatorEvents: number;
    licPolicies: number;
    licPendingUpdates: number;
    securityEvents: number;
  };
  users: StoredUser[];
  practiceSettings: PracticeSettings;
  leads: LeadRecord[];
  consentRecords: ConsentRecord[];
  appointments: AppointmentRecord[];
  aiSessions: AiSessionRecord[];
  articles: ArticleRecord[];
  testimonials: TestimonialRecord[];
  outbox: NotificationOutboxRecord[];
  dataRequests: DataRequestRecord[];
  calculatorConfig: CalculatorConfig;
  calculatorEvents: CalculatorEventRecord[];
  licPolicies: LicPolicyRecord[];
  licPendingUpdates: LicPendingUpdateRecord[];
  licReviewState: LicReviewState;
  securityEvents: SecurityAuditEvent[];
}

// On Render, set DATA_DIR to the mounted persistent-disk path (for example /var/data).
const DATA_DIR = path.resolve(process.env['DATA_DIR'] || path.join(process.cwd(), 'data'));
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function createInitialData(): StoreData {
  const initialUsers: StoredUser[] = [];
  const envEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
  const envPassword = process.env['ADMIN_PASSWORD'];
  if (envEmail && envPassword && envPassword.length >= 8) {
    initialUsers.push({
      id: 1,
      email: envEmail,
      displayName: 'Advisor Admin',
      passwordHash: hashPassword(envPassword),
      role: 'super_admin',
      suspended: false,
      passwordChangedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
  }

  return {
    nextIds: {
      users: initialUsers.length + 1,
      leads: 1,
      consentRecords: 1,
      appointments: 1,
      aiSessions: 1,
      articles: INITIAL_ARTICLES.length + 1,
      testimonials: INITIAL_TESTIMONIALS.length + 1,
      outbox: 1,
      dataRequests: 1,
      calculatorEvents: 1,
      licPolicies: INITIAL_LIC_POLICIES.length + 1,
      licPendingUpdates: 1,
      securityEvents: 1,
    },
    users: initialUsers,
    practiceSettings: { ...DEFAULT_PRACTICE_SETTINGS, updatedAt: new Date().toISOString() },
    leads: [],
    consentRecords: [],
    appointments: [],
    aiSessions: [],
    articles: INITIAL_ARTICLES.map((a) => ({ ...a })),
    testimonials: INITIAL_TESTIMONIALS.map((t) => ({ ...t })),
    outbox: [],
    dataRequests: [],
    calculatorConfig: { ...DEFAULT_CALCULATOR_CONFIG, updatedAt: new Date().toISOString() },
    calculatorEvents: [],
    licPolicies: INITIAL_LIC_POLICIES.map((p) => ({ ...p, objectives: [...p.objectives] })),
    licPendingUpdates: [],
    licReviewState: {
      lastOfficialCheckAt: null,
      lastCheckSummary: 'Official LIC source check has not been triggered yet.',
      sourceStatuses: LIC_OFFICIAL_SOURCES.map((s) => ({
        label: s.label,
        url: s.url,
        reachable: false,
        checkedAt: '',
        note: 'Not checked yet',
      })),
    },
    securityEvents: [],
  };
}

const storeEvents = new EventEmitter();
storeEvents.setMaxListeners(0);

export function subscribeStoreChanges(listener: () => void): () => void {
  storeEvents.on('change', listener);
  return () => storeEvents.off('change', listener);
}

let cachedData: StoreData | null = null;
let databasePool: Pool | null = null;
let databaseReady = false;
let databaseWriteQueue: Promise<void> = Promise.resolve();

/**
 * Neon stores one versioned JSONB snapshot for the current synchronous store API.
 * The dedicated table is isolated from any pre-existing Neon application tables.
 * It is created only if absent and never drops or alters other tables.
 */
export async function initializeStoreDatabase(): Promise<void> {
  const connectionString = process.env['DATABASE_URL'];
  if (!connectionString) {
    if (process.env['NODE_ENV'] === 'production') {
      throw new Error('DATABASE_URL is required in production; refusing to start with ephemeral storage.');
    }
    return;
  }

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    application_name: 'secure-with-sushil',
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sws_app_state (
        id SMALLINT PRIMARY KEY CHECK (id = 1),
        data JSONB NOT NULL,
        revision BIGINT NOT NULL DEFAULT 1,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const result = await pool.query<{ data: StoreData }>(
      'SELECT data FROM sws_app_state WHERE id = 1',
    );

    if (result.rows[0]?.data) {
      const restored = result.rows[0].data;
      if (!restored.nextIds || !restored.practiceSettings || !Array.isArray(restored.users)) {
        throw new Error('Existing Secure with Sushil database snapshot is invalid; refusing to overwrite it.');
      }
      cachedData = restored;
      // Older Neon snapshots may contain only the first bundled client story.
      if (ensureBundledTestimonials(cachedData)) {
        console.log('Backfilled missing bundled client testimonial records.');
      }
      console.log('Secure with Sushil data restored from Neon PostgreSQL.');
    } else {
      // First connection only: seed the new isolated Neon row from the current
      // local store, preserving existing content/admin data if present.
      const current = ensureLoaded();
      await pool.query(
        'INSERT INTO sws_app_state (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING',
        [JSON.stringify(current)],
      );
      console.log('Secure with Sushil current store imported into Neon PostgreSQL.');
    }

    databasePool = pool;
    databaseReady = true;
    // Persist any one-time testimonial backfill to the active Neon store.
    if (cachedData) enqueueDatabaseSnapshot(cachedData);
  } catch (error) {
    await pool.end().catch(() => undefined);
    throw error;
  }
}

export async function flushStoreDatabase(): Promise<void> {
  await databaseWriteQueue;
  if (databasePool) await databasePool.query('SELECT 1');
}

function enqueueDatabaseSnapshot(data: StoreData): void {
  if (!databasePool || !databaseReady) return;
  const snapshot = JSON.stringify(data);
  databaseWriteQueue = databaseWriteQueue
    .then(async () => {
      if (!databasePool) return;
      await databasePool.query(
        `INSERT INTO sws_app_state (id, data, revision, updated_at)
         VALUES (1, $1::jsonb, 1, NOW())
         ON CONFLICT (id) DO UPDATE
         SET data = EXCLUDED.data,
             revision = sws_app_state.revision + 1,
             updated_at = NOW()`,
        [snapshot],
      );
    })
    .catch((error: unknown) => {
      console.error('Neon store persistence failed:', error instanceof Error ? error.message : String(error));
    });
}

function ensureBundledTestimonials(data: StoreData): boolean {
  if (!Array.isArray(data.testimonials)) data.testimonials = [];
  let changed = false;
  for (const bundled of INITIAL_TESTIMONIALS) {
    const alreadyPresent = data.testimonials.some(
      (item) => item.videoUrl === bundled.videoUrl || item.clientName === bundled.clientName,
    );
    if (alreadyPresent) continue;
    const nextId = Math.max(
      data.nextIds.testimonials || 1,
      ...data.testimonials.map((item) => item.id + 1),
    );
    data.testimonials.push({ ...bundled, id: nextId });
    data.nextIds.testimonials = nextId + 1;
    changed = true;
  }
  return changed;
}

function ensureLoaded(): StoreData {
  if (cachedData) return cachedData;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && parsed.nextIds && parsed.practiceSettings) {
        let dirty = false;
        // Hydrate env admin if no users exist yet and env vars were provided later
        const envEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
        const envPassword = process.env['ADMIN_PASSWORD'];
        if (parsed.users.length === 0 && envEmail && envPassword && envPassword.length >= 8) {
          parsed.users.push({
            id: parsed.nextIds.users++,
            email: envEmail,
            displayName: 'Advisor Admin',
            passwordHash: hashPassword(envPassword),
            role: 'super_admin',
            suspended: false,
            passwordChangedAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          });
          dirty = true;
        }
        // Safely upgrade placeholder profile details to the verified details provided by the owner
        const s = parsed.practiceSettings;
        if (!s.advisorName || s.advisorName.includes('Pending')) {
          s.advisorName = DEFAULT_PRACTICE_SETTINGS.advisorName;
          dirty = true;
        }
        if (!s.licenseCategory || s.licenseCategory === 'Pending Verification') {
          s.licenseCategory = DEFAULT_PRACTICE_SETTINGS.licenseCategory;
          dirty = true;
        }
        if (!s.phoneDisplay || s.phoneDisplay === 'Pending Verification') {
          s.phoneDisplay = DEFAULT_PRACTICE_SETTINGS.phoneDisplay;
          dirty = true;
        }
        if (!s.whatsappNumber) {
          s.whatsappNumber = DEFAULT_PRACTICE_SETTINGS.whatsappNumber;
          dirty = true;
        }
        if (!s.instagramHandle) {
          s.instagramHandle = DEFAULT_PRACTICE_SETTINGS.instagramHandle;
          dirty = true;
        }
        if (!s.portraitUrl) {
          s.portraitUrl = DEFAULT_PRACTICE_SETTINGS.portraitUrl;
          dirty = true;
        }
        // Backfill bundled client stories individually for stores created before each video was added.
        if (ensureBundledTestimonials(parsed)) dirty = true;
        if (!parsed.calculatorConfig) {
          parsed.calculatorConfig = {
            ...DEFAULT_CALCULATOR_CONFIG,
            updatedAt: new Date().toISOString(),
          };
          dirty = true;
        }
        if (!Array.isArray(parsed.calculatorEvents)) {
          parsed.calculatorEvents = [];
          dirty = true;
        }
        if (typeof parsed.nextIds.calculatorEvents !== 'number') {
          parsed.nextIds.calculatorEvents = parsed.calculatorEvents.length + 1;
          dirty = true;
        }
        if (!Array.isArray(parsed.licPolicies) || parsed.licPolicies.length === 0) {
          parsed.licPolicies = INITIAL_LIC_POLICIES.map((p) => ({
            ...p,
            objectives: [...p.objectives],
          }));
          parsed.nextIds.licPolicies = Math.max(
            parsed.nextIds.licPolicies || 1,
            INITIAL_LIC_POLICIES.length + 1,
          );
          dirty = true;
        }
        if (typeof parsed.nextIds.licPolicies !== 'number') {
          parsed.nextIds.licPolicies =
            Math.max(0, ...parsed.licPolicies.map((p) => p.id)) + 1;
          dirty = true;
        }
        if (!Array.isArray(parsed.licPendingUpdates)) {
          parsed.licPendingUpdates = [];
          dirty = true;
        }
        if (typeof parsed.nextIds.licPendingUpdates !== 'number') {
          parsed.nextIds.licPendingUpdates = parsed.licPendingUpdates.length + 1;
          dirty = true;
        }
        if (!parsed.licReviewState) {
          parsed.licReviewState = {
            lastOfficialCheckAt: null,
            lastCheckSummary: 'Official LIC source check has not been triggered yet.',
            sourceStatuses: LIC_OFFICIAL_SOURCES.map((src) => ({
              label: src.label,
              url: src.url,
              reachable: false,
              checkedAt: '',
              note: 'Not checked yet',
            })),
          };
          dirty = true;
        }
        if (!Array.isArray(parsed.securityEvents)) {
          parsed.securityEvents = [];
          dirty = true;
        }
        if (typeof parsed.nextIds.securityEvents !== 'number') {
          parsed.nextIds.securityEvents = parsed.securityEvents.length + 1;
          dirty = true;
        }
        if (dirty) {
          s.updatedAt = new Date().toISOString();
          persist(parsed);
        }
        cachedData = parsed;
        return cachedData;
      }
    }
  } catch (err) {
    console.error('Failed to load store file, initializing fresh store:', err);
  }
  cachedData = createInitialData();
  persist(cachedData);
  return cachedData;
}

function persist(data: StoreData): void {
  // Neon is the production source of truth. Keep a best-effort local snapshot
  // for local development and emergency recovery, but never block DB writes
  // because Render's ephemeral filesystem is unavailable.
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Local store snapshot unavailable:', err);
  }
  enqueueDatabaseSnapshot(data);
  storeEvents.emit('change');
}

export function generateRefCode(prefix: string): string {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  const yr = String(new Date().getFullYear()).slice(-2);
  return `${prefix}-${yr}-${token}`;
}

export function getStorageMode(): 'neon-postgres-store' | 'persistent-file-store' | 'local-preview-store' {
  if (databaseReady) return 'neon-postgres-store';
  return process.env['DATA_DIR'] ? 'persistent-file-store' : 'local-preview-store';
}

// Users & Admin Auth
export function hasAnyAdminUser(): boolean {
  return ensureLoaded().users.length > 0;
}

export function findUserByEmail(email: string): StoredUser | undefined {
  const target = email.trim().toLowerCase();
  return ensureLoaded().users.find((u) => u.email.toLowerCase() === target);
}

export function createInitialAdmin(input: {
  email: string;
  displayName: string;
  passwordHash: string;
}): StoredUser {
  const data = ensureLoaded();
  if (data.users.length > 0) {
    throw new Error('An administrator account is already configured.');
  }
  const user: StoredUser = {
    id: data.nextIds.users++,
    email: input.email.trim().toLowerCase(),
    displayName: input.displayName.trim(),
    passwordHash: input.passwordHash,
    role: 'super_admin',
    suspended: false,
    passwordChangedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  data.users.push(user);
  persist(data);
  return user;
}

// Practice Settings
export function getPracticeSettings(): PracticeSettings {
  return { ...ensureLoaded().practiceSettings };
}

export function updatePracticeSettings(patch: Partial<PracticeSettings>): PracticeSettings {
  const data = ensureLoaded();
  data.practiceSettings = {
    ...data.practiceSettings,
    ...patch,
    id: 1,
    updatedAt: new Date().toISOString(),
  };
  persist(data);
  return { ...data.practiceSettings };
}

// Leads + DPDP Consent + Outbox
export function listLeads(): LeadRecord[] {
  return [...ensureLoaded().leads].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function createLeadWithConsent(input: {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  topic: string;
  sourceChannel: string;
  priority?: 'Normal' | 'High';
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  landingPage?: string;
  message: string;
  aiSummary?: string;
  purposeConsultation: boolean;
  purposeFollowup: boolean;
  purposeWhatsapp: boolean;
  consentTextSnapshot: string;
}): { lead: LeadRecord; consent: ConsentRecord } {
  const data = ensureLoaded();
  const now = new Date().toISOString();
  const ref = generateRefCode('SWS');

  const lead: LeadRecord = {
    id: data.nextIds.leads++,
    referenceCode: ref,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    city: input.city.trim(),
    topic: input.topic,
    stage: 'New',
    priority: input.priority || 'Normal',
    sourceChannel: input.sourceChannel,
    utmSource: (input.utmSource || '').trim(),
    utmMedium: (input.utmMedium || '').trim(),
    utmCampaign: (input.utmCampaign || '').trim(),
    landingPage: (input.landingPage || '/').trim(),
    message: input.message.trim(),
    advisorNotes: '',
    aiSummary: (input.aiSummary || '').trim(),
    nextFollowupAt: '',
    createdAt: now,
    updatedAt: now,
  };
  data.leads.push(lead);

  const consent: ConsentRecord = {
    id: data.nextIds.consentRecords++,
    leadId: lead.id,
    referenceCode: ref,
    purposeConsultation: input.purposeConsultation,
    purposeFollowup: input.purposeFollowup,
    purposeWhatsapp: input.purposeWhatsapp,
    noticeVersion: data.practiceSettings.privacyNoticeVersion,
    consentTextSnapshot: input.consentTextSnapshot,
    capturedVia: input.sourceChannel,
    grantedAt: now,
    withdrawnAt: null,
  };
  data.consentRecords.push(consent);

  // Queue acknowledgement hooks (Resend / WhatsApp Cloud API ready)
  if (lead.email) {
    data.outbox.push({
      id: data.nextIds.outbox++,
      leadId: lead.id,
      channel: 'Email',
      templateKey: 'enquiry_acknowledgement',
      recipient: lead.email,
      status: process.env['RESEND_API_KEY'] ? 'Queued' : 'Pending Config',
      createdAt: now,
    });
  }
  if (input.purposeWhatsapp && lead.phone) {
    data.outbox.push({
      id: data.nextIds.outbox++,
      leadId: lead.id,
      channel: 'WhatsApp',
      templateKey: 'enquiry_optin_ack',
      recipient: lead.phone,
      status: process.env['WHATSAPP_API_TOKEN'] ? 'Queued' : 'Pending Config',
      createdAt: now,
    });
  }

  persist(data);
  return { lead, consent };
}

export function updateLead(
  id: number,
  patch: Partial<Pick<LeadRecord, 'stage' | 'priority' | 'advisorNotes' | 'nextFollowupAt'>>,
): LeadRecord | null {
  const data = ensureLoaded();
  const item = data.leads.find((l) => l.id === id);
  if (!item) return null;
  if (patch.stage !== undefined) item.stage = patch.stage;
  if (patch.priority !== undefined) item.priority = patch.priority;
  if (patch.advisorNotes !== undefined) item.advisorNotes = patch.advisorNotes;
  if (patch.nextFollowupAt !== undefined) item.nextFollowupAt = patch.nextFollowupAt;
  item.updatedAt = new Date().toISOString();
  persist(data);
  return { ...item };
}

// Consent Log
export function listConsentRecords(): ConsentRecord[] {
  return [...ensureLoaded().consentRecords].sort(
    (a, b) => new Date(b.grantedAt).getTime() - new Date(a.grantedAt).getTime(),
  );
}

// Appointments (with slot-conflict prevention)
export function getBookedSlotsForDate(date: string): string[] {
  return ensureLoaded()
    .appointments.filter((a) => a.scheduledDate === date && a.status !== 'Cancelled')
    .map((a) => a.scheduledSlot);
}

export function listAppointments(): AppointmentRecord[] {
  return [...ensureLoaded().appointments].sort((a, b) =>
    `${a.scheduledDate} ${a.scheduledSlot}`.localeCompare(`${b.scheduledDate} ${b.scheduledSlot}`),
  );
}

export function createAppointment(input: {
  leadId: number | null;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  topic: string;
  meetingMode: AppointmentRecord['meetingMode'];
  scheduledDate: string;
  scheduledSlot: string;
  notes: string;
}): AppointmentRecord {
  const data = ensureLoaded();
  const conflict = data.appointments.find(
    (a) =>
      a.scheduledDate === input.scheduledDate &&
      a.scheduledSlot === input.scheduledSlot &&
      a.status !== 'Cancelled',
  );
  if (conflict) {
    throw new Error('This consultation slot has just been booked. Please choose another time.');
  }

  const record: AppointmentRecord = {
    id: data.nextIds.appointments++,
    referenceCode: generateRefCode('APT'),
    leadId: input.leadId,
    clientName: input.clientName.trim(),
    clientPhone: input.clientPhone.trim(),
    clientEmail: input.clientEmail.trim(),
    topic: input.topic,
    meetingMode: input.meetingMode,
    scheduledDate: input.scheduledDate,
    scheduledSlot: input.scheduledSlot,
    status: 'Requested',
    notes: input.notes.trim(),
    createdAt: new Date().toISOString(),
  };
  data.appointments.push(record);
  if (input.leadId) {
    const lead = data.leads.find((l) => l.id === input.leadId);
    if (lead) {
      lead.stage = 'Consultation Set';
      lead.updatedAt = new Date().toISOString();
    }
  }
  persist(data);
  return { ...record };
}

export function updateAppointmentStatus(
  id: number,
  status: AppointmentRecord['status'],
  notes?: string,
): AppointmentRecord | null {
  const data = ensureLoaded();
  const apt = data.appointments.find((a) => a.id === id);
  if (!apt) return null;
  apt.status = status;
  if (notes !== undefined) apt.notes = notes;
  persist(data);
  return { ...apt };
}

// AI Sessions
export function getOrCreateAiSession(sessionId: string): AiSessionRecord {
  const data = ensureLoaded();
  let session = data.aiSessions.find((s) => s.sessionId === sessionId);
  if (!session) {
    const now = new Date().toISOString();
    session = {
      id: data.nextIds.aiSessions++,
      sessionId,
      leadId: null,
      detectedTopic: 'General Guidance',
      escalationNeeded: false,
      summaryText: '',
      summaryJson: '{}',
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    data.aiSessions.push(session);
    persist(data);
  }
  return session;
}

export function appendAiTurn(
  sessionId: string,
  userContent: string,
  assistantContent: string,
  detectedTopic: string,
  escalationNeeded: boolean,
): AiSessionRecord {
  const data = ensureLoaded();
  const session = getOrCreateAiSession(sessionId);
  const now = new Date().toISOString();
  session.messages.push({ role: 'user', content: userContent, createdAt: now });
  session.messages.push({ role: 'assistant', content: assistantContent, createdAt: now });
  session.detectedTopic = detectedTopic;
  session.escalationNeeded = session.escalationNeeded || escalationNeeded;
  session.updatedAt = now;
  persist(data);
  return session;
}

export function linkAiSessionToLead(
  sessionId: string,
  leadId: number,
  summaryText: string,
  summaryJson: string,
): void {
  const data = ensureLoaded();
  const session = data.aiSessions.find((s) => s.sessionId === sessionId);
  if (!session) return;
  session.leadId = leadId;
  session.summaryText = summaryText;
  session.summaryJson = summaryJson;
  session.updatedAt = new Date().toISOString();
  persist(data);
}

export function listAiSessions(): AiSessionRecord[] {
  return [...ensureLoaded().aiSessions].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

// Articles (Knowledge Centre CMS)
export function listPublicArticles(): ArticleRecord[] {
  return ensureLoaded()
    .articles.filter((a) => a.status === 'Published')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function listAllArticles(): ArticleRecord[] {
  return [...ensureLoaded().articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function upsertArticle(
  input: Omit<ArticleRecord, 'id' | 'updatedAt'> & { id?: number },
): ArticleRecord {
  const data = ensureLoaded();
  if (input.status === 'Published' && input.isProductSpecific && !input.insurerApproved) {
    throw new Error(
      'Product-specific content requires Insurer Approval verification before publishing (IRDAI compliance gate).',
    );
  }
  const now = new Date().toISOString();
  if (input.id) {
    const idx = data.articles.findIndex((a) => a.id === input.id);
    if (idx !== -1) {
      data.articles[idx] = { ...input, id: input.id, updatedAt: now };
      persist(data);
      return { ...data.articles[idx] };
    }
  }
  const created: ArticleRecord = {
    ...input,
    id: data.nextIds.articles++,
    updatedAt: now,
  };
  data.articles.push(created);
  persist(data);
  return { ...created };
}

export function deleteArticle(id: number): boolean {
  const data = ensureLoaded();
  const prev = data.articles.length;
  data.articles = data.articles.filter((a) => a.id !== id);
  if (data.articles.length !== prev) {
    persist(data);
    return true;
  }
  return false;
}

// Testimonials (Strictly Permission-Gated)
export function listPublicTestimonials(): TestimonialRecord[] {
  return ensureLoaded()
    .testimonials.filter((t) => t.isPublished && t.permissionVerified)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function listAllTestimonials(): TestimonialRecord[] {
  return [...ensureLoaded().testimonials].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function upsertTestimonial(
  input: Omit<TestimonialRecord, 'id' | 'createdAt'> & { id?: number },
): TestimonialRecord {
  const data = ensureLoaded();
  if (input.isPublished && !input.permissionVerified) {
    throw new Error('Written client permission must be verified before publishing a testimonial.');
  }
  if (input.id) {
    const existing = data.testimonials.find((t) => t.id === input.id);
    if (existing) {
      Object.assign(existing, {
        clientName: input.clientName.trim(),
        clientContext: input.clientContext.trim(),
        quoteText: input.quoteText.trim(),
        serviceCategory: input.serviceCategory,
        videoUrl: input.videoUrl || undefined,
        permissionVerified: input.permissionVerified,
        permissionDate: input.permissionDate,
        isPublished: input.isPublished,
      });
      persist(data);
      return { ...existing };
    }
  }
  const created: TestimonialRecord = {
    id: data.nextIds.testimonials++,
    clientName: input.clientName.trim(),
    clientContext: input.clientContext.trim(),
    quoteText: input.quoteText.trim(),
    serviceCategory: input.serviceCategory,
    videoUrl: input.videoUrl || undefined,
    permissionVerified: input.permissionVerified,
    permissionDate: input.permissionDate,
    isPublished: input.isPublished,
    createdAt: new Date().toISOString(),
  };
  data.testimonials.push(created);
  persist(data);
  return { ...created };
}

export function deleteTestimonial(id: number): boolean {
  const data = ensureLoaded();
  const prev = data.testimonials.length;
  data.testimonials = data.testimonials.filter((t) => t.id !== id);
  if (data.testimonials.length !== prev) {
    persist(data);
    return true;
  }
  return false;
}

// Data Rights / Consent Withdrawal Requests
export function createDataRequest(input: {
  requesterName: string;
  requesterContact: string;
  requestType: DataRequestRecord['requestType'];
  details: string;
}): DataRequestRecord {
  const data = ensureLoaded();
  const record: DataRequestRecord = {
    id: data.nextIds.dataRequests++,
    referenceCode: generateRefCode('DPDP'),
    requesterName: input.requesterName.trim(),
    requesterContact: input.requesterContact.trim(),
    requestType: input.requestType,
    details: input.details.trim(),
    status: 'Open',
    resolutionNotes: '',
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };
  data.dataRequests.push(record);
  persist(data);
  return { ...record };
}

export function listDataRequests(): DataRequestRecord[] {
  return [...ensureLoaded().dataRequests].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function updateDataRequest(
  id: number,
  status: DataRequestRecord['status'],
  resolutionNotes: string,
): DataRequestRecord | null {
  const data = ensureLoaded();
  const rec = data.dataRequests.find((r) => r.id === id);
  if (!rec) return null;
  rec.status = status;
  rec.resolutionNotes = resolutionNotes;
  if (status === 'Completed' && !rec.resolvedAt) {
    rec.resolvedAt = new Date().toISOString();
  }
  persist(data);
  return { ...rec };
}

// Notification Outbox
export function listOutbox(): NotificationOutboxRecord[] {
  return [...ensureLoaded().outbox].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

// Analytics Summary
export function getAnalyticsSummary(): AnalyticsSummary {
  const data = ensureLoaded();
  const stageCounts = new Map<string, number>();
  const channelCounts = new Map<string, number>();
  const topicCounts = new Map<string, number>();

  for (const l of data.leads) {
    stageCounts.set(l.stage, (stageCounts.get(l.stage) || 0) + 1);
    channelCounts.set(l.sourceChannel, (channelCounts.get(l.sourceChannel) || 0) + 1);
    topicCounts.set(l.topic, (topicCounts.get(l.topic) || 0) + 1);
  }

  return {
    totalLeads: data.leads.length,
    openLeads: data.leads.filter((l) => l.stage !== 'Converted' && l.stage !== 'Closed').length,
    qualifiedLeads: data.leads.filter((l) => l.stage === 'Qualified').length,
    consultationSet: data.leads.filter((l) => l.stage === 'Consultation Set').length,
    convertedLeads: data.leads.filter((l) => l.stage === 'Converted').length,
    upcomingAppointments: data.appointments.filter(
      (a) => a.status === 'Requested' || a.status === 'Confirmed' || a.status === 'Rescheduled',
    ).length,
    aiSessionsCount: data.aiSessions.length,
    aiEscalationsCount: data.aiSessions.filter((s) => s.escalationNeeded).length,
    openDataRequests: data.dataRequests.filter((r) => r.status !== 'Completed').length,
    publishedArticles: data.articles.filter((a) => a.status === 'Published').length,
    verifiedTestimonials: data.testimonials.filter((t) => t.isPublished && t.permissionVerified)
      .length,
    byStage: Array.from(stageCounts.entries()).map(([stage, count]) => ({ stage, count })),
    byChannel: Array.from(channelCounts.entries()).map(([channel, count]) => ({ channel, count })),
    byTopic: Array.from(topicCounts.entries()).map(([topic, count]) => ({ topic, count })),
  };
}

// Calculator Config & Anonymous Aggregated Analytics
export function getCalculatorConfig(): CalculatorConfig {
  return { ...ensureLoaded().calculatorConfig };
}

export function updateCalculatorConfig(
  patch: Omit<CalculatorConfig, 'updatedAt'>,
): CalculatorConfig {
  const data = ensureLoaded();
  data.calculatorConfig = {
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  persist(data);
  return { ...data.calculatorConfig };
}

export function recordCalculatorEvent(input: {
  calculatorType: CalculatorTabId;
  eventType: CalculatorEventRecord['eventType'];
  gapBand: string;
  source: string;
}): CalculatorEventRecord {
  const data = ensureLoaded();
  const ev: CalculatorEventRecord = {
    id: data.nextIds.calculatorEvents++,
    calculatorType: input.calculatorType,
    eventType: input.eventType,
    gapBand: input.gapBand.trim().slice(0, 40),
    source: input.source.trim().slice(0, 80) || 'Calculator Hub',
    createdAt: new Date().toISOString(),
  };
  data.calculatorEvents.push(ev);
  // Keep log bounded to most recent 5000 anonymous events
  if (data.calculatorEvents.length > 5000) {
    data.calculatorEvents = data.calculatorEvents.slice(-5000);
  }
  persist(data);
  return { ...ev };
}

export function getCalculatorAnalytics(): CalculatorAnalyticsSummary {
  const data = ensureLoaded();
  const events = data.calculatorEvents;
  const types: CalculatorTabId[] = ['mediclaim', 'health', 'life', 'compare', 'claim'];

  const byCalcMap = new Map<
    CalculatorTabId,
    { sessions: number; completed: number; leads: number }
  >();
  for (const t of types) {
    byCalcMap.set(t, { sessions: 0, completed: 0, leads: 0 });
  }

  let totalSessions = 0;
  let completedCalculations = 0;
  let pdfDownloads = 0;
  let consultationRequests = 0;

  const gapMap = new Map<string, number>();
  const sourceMap = new Map<string, number>();

  for (const ev of events) {
    const bucket = byCalcMap.get(ev.calculatorType);
    if (ev.eventType === 'session') {
      totalSessions++;
      if (bucket) bucket.sessions++;
      sourceMap.set(ev.source, (sourceMap.get(ev.source) || 0) + 1);
    } else if (ev.eventType === 'completed') {
      completedCalculations++;
      if (bucket) bucket.completed++;
      if (ev.gapBand) {
        gapMap.set(ev.gapBand, (gapMap.get(ev.gapBand) || 0) + 1);
      }
    } else if (ev.eventType === 'pdf_download') {
      pdfDownloads++;
    } else if (ev.eventType === 'lead_submitted') {
      consultationRequests++;
      if (bucket) bucket.leads++;
      sourceMap.set(ev.source, (sourceMap.get(ev.source) || 0) + 1);
    }
  }

  // Also count CRM leads tagged with calculator source channel if higher
  const crmCalcLeads = data.leads.filter((l) =>
    /calculator|mediclaim estimator|policy comparison|claim estimator/i.test(l.sourceChannel),
  ).length;
  const effectiveLeads = Math.max(consultationRequests, crmCalcLeads);

  const byCalculator = types.map((type) => {
    const b = byCalcMap.get(type)!;
    return {
      type,
      label: CALCULATOR_LABELS[type],
      sessions: b.sessions,
      completed: b.completed,
      leads: b.leads,
    };
  });

  const sortedByUsage = [...byCalculator].sort(
    (a, b) => b.sessions + b.completed - (a.sessions + a.completed),
  );
  const topUsage = sortedByUsage[0];
  const mostUsedCalculator =
    topUsage && topUsage.sessions + topUsage.completed > 0 ? topUsage.label : 'No activity yet';

  const conversionRatePct =
    totalSessions > 0 ? Math.min(100, Math.round((effectiveLeads / totalSessions) * 1000) / 10) : 0;

  return {
    totalSessions,
    completedCalculations,
    pdfDownloads,
    consultationRequests: effectiveLeads,
    conversionRatePct,
    mostUsedCalculator,
    byCalculator,
    popularGapBands: Array.from(gapMap.entries())
      .map(([band, count]) => ({ band, count }))
      .sort((a, b) => b.count - a.count),
    enquirySources: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
  };
}

// ---------------- LIC POLICY HUB STORE ----------------

export function listPublicLicPolicies(): LicPolicyRecord[] {
  const data = ensureLoaded();
  return data.licPolicies
    .filter((p) => !p.isArchived)
    .map((p) => ({ ...p, objectives: [...p.objectives] }));
}

export function listAllLicPolicies(): LicPolicyRecord[] {
  const data = ensureLoaded();
  return data.licPolicies.map((p) => ({ ...p, objectives: [...p.objectives] }));
}

export function getLicPolicyById(id: number): LicPolicyRecord | null {
  const data = ensureLoaded();
  const found = data.licPolicies.find((p) => p.id === id);
  return found ? { ...found, objectives: [...found.objectives] } : null;
}

export function upsertLicPolicy(
  input: Omit<LicPolicyRecord, 'id' | 'enquiryCount' | 'updatedAt'> & { id?: number },
): LicPolicyRecord {
  const data = ensureLoaded();
  const now = new Date().toISOString();
  if (input.id) {
    const idx = data.licPolicies.findIndex((p) => p.id === input.id);
    if (idx !== -1) {
      const existing = data.licPolicies[idx]!;
      const updated: LicPolicyRecord = {
        ...existing,
        ...input,
        id: existing.id,
        enquiryCount: existing.enquiryCount,
        objectives: [...input.objectives],
        updatedAt: now,
      };
      data.licPolicies[idx] = updated;
      persist(data);
      return { ...updated };
    }
  }

  const slugTaken = data.licPolicies.some((p) => p.slug === input.slug);
  const safeSlug = slugTaken ? `${input.slug}-${Date.now().toString(36)}` : input.slug;
  const created: LicPolicyRecord = {
    ...input,
    slug: safeSlug,
    id: data.nextIds.licPolicies++,
    objectives: [...input.objectives],
    enquiryCount: 0,
    updatedAt: now,
  };
  data.licPolicies.unshift(created);
  persist(data);
  return { ...created };
}

export function setLicPolicyBrochure(id: number, brochureUrl: string): LicPolicyRecord | null {
  const data = ensureLoaded();
  const found = data.licPolicies.find((p) => p.id === id);
  if (!found) return null;
  found.brochureUrl = brochureUrl;
  found.updatedAt = new Date().toISOString();
  persist(data);
  return { ...found };
}

export function deleteLicPolicy(id: number): boolean {
  const data = ensureLoaded();
  const before = data.licPolicies.length;
  data.licPolicies = data.licPolicies.filter((p) => p.id !== id);
  if (data.licPolicies.length === before) return false;
  persist(data);
  return true;
}

export function incrementLicPolicyEnquiry(policyId: number): void {
  const data = ensureLoaded();
  const found = data.licPolicies.find((p) => p.id === policyId);
  if (!found) return;
  found.enquiryCount = (found.enquiryCount || 0) + 1;
  persist(data);
}

export function listLicPendingUpdates(): LicPendingUpdateRecord[] {
  const data = ensureLoaded();
  return [...data.licPendingUpdates].sort((a, b) => b.detectedAt.localeCompare(a.detectedAt));
}

export function addLicPendingUpdate(input: {
  policyId: number | null;
  policyName: string;
  planNumber: string;
  summary: string;
  sourceUrl: string;
}): LicPendingUpdateRecord {
  const data = ensureLoaded();
  const record: LicPendingUpdateRecord = {
    id: data.nextIds.licPendingUpdates++,
    policyId: input.policyId,
    policyName: input.policyName,
    planNumber: input.planNumber,
    summary: input.summary,
    sourceUrl: input.sourceUrl,
    detectedAt: new Date().toISOString(),
    status: 'Pending Review',
    reviewedAt: null,
    reviewerNote: '',
  };
  data.licPendingUpdates.unshift(record);
  persist(data);
  return { ...record };
}

export function reviewLicPendingUpdate(
  id: number,
  decision: 'Approved' | 'Dismissed',
  reviewerNote: string,
): LicPendingUpdateRecord | null {
  const data = ensureLoaded();
  const found = data.licPendingUpdates.find((u) => u.id === id);
  if (!found) return null;
  found.status = decision;
  found.reviewerNote = reviewerNote;
  found.reviewedAt = new Date().toISOString();
  if (decision === 'Approved' && found.policyId) {
    const policy = data.licPolicies.find((p) => p.id === found.policyId);
    if (policy) {
      policy.lastVerifiedDate = new Date().toISOString().slice(0, 10);
      policy.updatedAt = new Date().toISOString();
    }
  }
  persist(data);
  return { ...found };
}

export function getLicReviewState(): LicReviewState {
  const data = ensureLoaded();
  return {
    ...data.licReviewState,
    sourceStatuses: data.licReviewState.sourceStatuses.map((s) => ({ ...s })),
  };
}

export function updateLicReviewState(next: LicReviewState): LicReviewState {
  const data = ensureLoaded();
  data.licReviewState = next;
  persist(data);
  return getLicReviewState();
}

// ---------------- SECURITY AUDIT, RBAC STAFF & BACKUP ----------------

export function recordSecurityEvent(input: Omit<SecurityAuditEvent, 'id' | 'createdAt'>): SecurityAuditEvent {
  const data = ensureLoaded();
  const ev: SecurityAuditEvent = {
    id: data.nextIds.securityEvents++,
    type: input.type,
    severity: input.severity,
    actorEmail: (input.actorEmail || '').slice(0, 160),
    actorRole: (input.actorRole || '').slice(0, 40),
    ip: (input.ip || '').slice(0, 64),
    summary: input.summary.slice(0, 400),
    createdAt: new Date().toISOString(),
  };
  data.securityEvents.unshift(ev);
  if (data.securityEvents.length > 1000) {
    data.securityEvents = data.securityEvents.slice(0, 1000);
  }
  persist(data);
  return ev;
}

export function listSecurityEvents(limit = 100): SecurityAuditEvent[] {
  const data = ensureLoaded();
  return data.securityEvents.slice(0, Math.min(250, Math.max(1, limit)));
}

export interface PublicStaffUser {
  id: number;
  email: string;
  displayName: string;
  role: StaffRole;
  suspended: boolean;
  lastLoginAt: string | null;
  passwordChangedAt: string;
  createdAt: string;
}

export function listStaffUsers(): PublicStaffUser[] {
  const data = ensureLoaded();
  return data.users.map((u) => ({
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    role: normalizeRole(u.role),
    suspended: Boolean(u.suspended),
    lastLoginAt: u.lastLoginAt || null,
    passwordChangedAt: u.passwordChangedAt || u.createdAt,
    createdAt: u.createdAt,
  }));
}

export function findUserById(id: number): StoredUser | undefined {
  const data = ensureLoaded();
  return data.users.find((u) => u.id === id);
}

export function createStaffUser(input: {
  displayName: string;
  email: string;
  passwordHash: string;
  role: StaffRole;
}): PublicStaffUser {
  const data = ensureLoaded();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (data.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with that email already exists.');
  }
  const now = new Date().toISOString();
  const created: StoredUser = {
    id: data.nextIds.users++,
    email: normalizedEmail,
    displayName: input.displayName.trim(),
    passwordHash: input.passwordHash,
    role: input.role,
    suspended: false,
    lastLoginAt: null,
    passwordChangedAt: now,
    createdAt: now,
  };
  data.users.push(created);
  persist(data);
  return {
    id: created.id,
    email: created.email,
    displayName: created.displayName,
    role: normalizeRole(created.role),
    suspended: false,
    lastLoginAt: null,
    passwordChangedAt: now,
    createdAt: now,
  };
}

export function updateStaffUserAccess(
  id: number,
  patch: { suspended?: boolean; role?: StaffRole },
): PublicStaffUser | null {
  const data = ensureLoaded();
  const target = data.users.find((u) => u.id === id);
  if (!target) return null;
  if (patch.role) target.role = patch.role;
  if (typeof patch.suspended === 'boolean') target.suspended = patch.suspended;
  persist(data);
  return {
    id: target.id,
    email: target.email,
    displayName: target.displayName,
    role: normalizeRole(target.role),
    suspended: Boolean(target.suspended),
    lastLoginAt: target.lastLoginAt || null,
    passwordChangedAt: target.passwordChangedAt || target.createdAt,
    createdAt: target.createdAt,
  };
}

export function updateUserPassword(id: number, newPasswordHash: string): boolean {
  const data = ensureLoaded();
  const target = data.users.find((u) => u.id === id);
  if (!target) return false;
  target.passwordHash = newPasswordHash;
  target.passwordChangedAt = new Date().toISOString();
  persist(data);
  return true;
}

export function recordUserLogin(id: number): void {
  const data = ensureLoaded();
  const target = data.users.find((u) => u.id === id);
  if (!target) return;
  target.lastLoginAt = new Date().toISOString();
  persist(data);
}

export function getSanitizedBackupSnapshot() {
  const data = ensureLoaded();
  return {
    exportedAt: new Date().toISOString(),
    note: 'Sanitized backup snapshot — password hashes, session tokens, and environment secrets are excluded.',
    practiceSettings: data.practiceSettings,
    staffUsers: listStaffUsers(),
    leads: data.leads,
    consentRecords: data.consentRecords,
    appointments: data.appointments,
    articles: data.articles,
    testimonials: data.testimonials,
    dataRequests: data.dataRequests,
    calculatorConfig: data.calculatorConfig,
    licPolicies: data.licPolicies,
    licPendingUpdates: data.licPendingUpdates,
    securityEventsCount: data.securityEvents.length,
  };
}


