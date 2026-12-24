import express from 'express';
import compression from 'compression';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  ADVISORY_TOPICS,
  ARTICLE_CATEGORIES,
  DPDP_CONSULTATION_CONSENT_TEXT,
  LEAD_STAGES,
  MEETING_MODES,
  TIME_SLOTS,
} from './src/shared/types.ts';
import {
  checkLoginLockout,
  clearFailedLogins,
  clearSessionCookie,
  getLockedAccountsCount,
  getSessionFromRequest,
  hashPassword,
  isSessionSecretConfigured,
  listActiveSessions,
  recordFailedLogin,
  requireAdmin,
  requireRole,
  revokeAllSessionsForUser,
  revokeSessionByJti,
  setSessionCookie,
  signSession,
  STAFF_ROLES,
  validatePasswordStrength,
  verifyPassword,
  type AuthedRequest,
  type StaffRole,
} from './src/server/auth.ts';
import {
  applySecurityHeaders,
  detectPromptInjection,
  escapeSafeCsvCell,
  getClientIp,
  isSafeHttpUrlOrRelative,
  redactSensitiveText,
  requireSameOrigin,
  strictCors,
} from './src/server/security.ts';
import {
  addLicPendingUpdate,
  appendAiTurn,
  createAppointment,
  createDataRequest,
  createInitialAdmin,
  createLeadWithConsent,
  createStaffUser,
  deleteArticle,
  deleteLicPolicy,
  deleteTestimonial,
  findUserByEmail,
  findUserById,
  getAnalyticsSummary,
  getBookedSlotsForDate,
  getCalculatorAnalytics,
  getCalculatorConfig,
  getLicPolicyById,
  getLicReviewState,
  getOrCreateAiSession,
  getPracticeSettings,
  getSanitizedBackupSnapshot,
  getStorageMode,
  initializeStoreDatabase,
  flushStoreDatabase,
  hasAnyAdminUser,
  incrementLicPolicyEnquiry,
  linkAiSessionToLead,
  listAiSessions,
  listAllArticles,
  listAllLicPolicies,
  listAllTestimonials,
  listAppointments,
  listConsentRecords,
  listDataRequests,
  listLeads,
  listLicPendingUpdates,
  listOutbox,
  listPublicArticles,
  listPublicLicPolicies,
  listPublicTestimonials,
  listSecurityEvents,
  listStaffUsers,
  recordCalculatorEvent,
  recordSecurityEvent,
  recordUserLogin,
  reviewLicPendingUpdate,
  setLicPolicyBrochure,
  updateAppointmentStatus,
  updateCalculatorConfig,
  updateDataRequest,
  updateLead,
  updateLicReviewState,
  updatePracticeSettings,
  subscribeStoreChanges,
  updateStaffUserAccess,
  updateUserPassword,
  upsertArticle,
  upsertLicPolicy,
  upsertTestimonial,
} from './src/server/store.ts';
import {
  calculatorConfigSchema,
  calculatorEventSchema,
} from './src/shared/calculators.ts';
import {
  LIC_OFFICIAL_SOURCES,
  licPendingUpdateSchema,
  licPolicySchema,
} from './src/shared/licPolicies.ts';
import { runConciergeTurn, summarizeEnquiry } from './src/server/ai.ts';
import { buildSiteFacts } from './src/server/knowledge.ts';

const PORT = Number(process.env['PORT'] || 3000);
const app = express();
let appReady = false;
app.disable('x-powered-by');
export { app };

// Vercel invokes the exported Express handler rather than starting a listening
// HTTP server. Restore the shared Neon snapshot once per warm function instance
// before any route is allowed to serve application data.
let vercelInitialization: Promise<void> | null = null;
if (process.env['VERCEL']) {
  app.use(async (_req, res, next) => {
    if (appReady) {
      next();
      return;
    }
    try {
      vercelInitialization ??= initializeStoreDatabase().then(() => {
        appReady = true;
      });
      await vercelInitialization;
      next();
    } catch (error) {
      vercelInitialization = null;
      console.error(
        'Vercel application initialization failed:',
        redactSensitiveText(error instanceof Error ? error.message : String(error)),
      );
      res.setHeader('Retry-After', '5');
      res.status(503).json({ error: 'Service is initializing. Please retry shortly.' });
    }
  });
}

// Lightweight health endpoints. Readiness only becomes true after Neon has
// restored the application snapshot, so Render never routes traffic to a
// process that is listening but cannot safely serve application requests.
app.get('/healthz', (_req, res) => {
  res.status(appReady ? 200 : 503).json({
    status: appReady ? 'ok' : 'starting',
    service: 'secure-with-sushil',
    timestamp: new Date().toISOString(),
  });
});
app.get('/readyz', (_req, res) => {
  res.status(appReady ? 200 : 503).json({ ready: appReady });
});

// Fail fast with a retryable response while the database is initializing.
app.use((req, res, next) => {
  if (appReady || req.path === '/healthz' || req.path === '/readyz') {
    next();
    return;
  }
  res.setHeader('Retry-After', '5');
  res.status(503).json({ error: 'The service is starting. Please retry shortly.' });
});
app.set('trust proxy', Number(process.env['TRUST_PROXY'] || 1));
// Gzip pages, scripts and API JSON. Streamed AI replies are sent with no-transform and skipped.
app.use(compression());
app.use(applySecurityHeaders);
app.use(strictCors);
app.use('/api/admin', requireSameOrigin);
app.use('/api/auth', requireSameOrigin);
const defaultJsonParser = express.json({ limit: '1mb' });
app.use((req, res, next) => {
  if (
    (req.path === '/api/admin/settings/portrait' && req.method === 'POST') ||
    (req.path === '/api/admin/testimonials/video' && req.method === 'POST') ||
    (/^\/api\/admin\/lic-policies\/\d+\/brochure$/.test(req.path) && req.method === 'POST')
  ) {
    next();
    return;
  }
  defaultJsonParser(req, res, next);
});

// Bounded per-client in-memory limiter for public write & AI endpoints.
// For multiple production replicas, replace this with a shared Redis limiter.
const rateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_MAP_MAX_KEYS = 20_000;
let rateLimitSweepCounter = 0;

function sweepExpiredRateLimits(now: number): void {
  for (const [key, entry] of rateMap) {
    if (entry.resetAt <= now) rateMap.delete(key);
  }
}

function rateLimit(max: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = req.path + ':' + getClientIp(req);
    const now = Date.now();

    // Sweep periodically so expired client keys cannot accumulate indefinitely.
    rateLimitSweepCounter++;
    if ((rateLimitSweepCounter & 0xff) === 0) sweepExpiredRateLimits(now);

    const entry = rateMap.get(key);
    if (!entry || entry.resetAt <= now) {
      if (rateMap.size >= RATE_MAP_MAX_KEYS) {
        sweepExpiredRateLimits(now);
        // Keep memory bounded during floods with many distinct client addresses.
        if (rateMap.size >= RATE_MAP_MAX_KEYS) {
          const oldestKey = rateMap.keys().next().value;
          if (oldestKey) rateMap.delete(oldestKey);
        }
      }
      rateMap.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (entry.count >= max) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))));
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    entry.count++;
    next();
  };
}

// Validation Schemas
const phoneSchema = z
  .string()
  .trim()
  .min(10, 'Enter a valid 10-digit mobile number.')
  .max(18, 'Phone number is too long.')
  .regex(/^[+\d\s-]+$/, 'Phone number may only contain digits, spaces, + or -.');

const leadSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  phone: phoneSchema,
  email: z.string().trim().max(160).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  topic: z.enum(ADVISORY_TOPICS).default('General Guidance'),
  sourceChannel: z.string().trim().max(60).optional().default('Website Form'),
  message: z.string().trim().max(1200).optional().default(''),
  utmSource: z.string().trim().max(80).optional().default(''),
  utmMedium: z.string().trim().max(80).optional().default(''),
  utmCampaign: z.string().trim().max(120).optional().default(''),
  landingPage: z.string().trim().max(120).optional().default('/'),
  purposeConsultation: z.boolean().refine((v) => v === true, {
    message: 'Please tick the consultation consent box to continue.',
  }),
  purposeFollowup: z.boolean().optional().default(false),
  purposeWhatsapp: z.boolean().optional().default(false),
  aiSessionId: z.string().trim().max(100).optional(),
  licPolicyId: z.number().int().positive().optional(),
});

const appointmentSchema = leadSchema.extend({
  meetingMode: z.enum(MEETING_MODES),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid consultation date.'),
  scheduledSlot: z.enum(TIME_SLOTS),
});

const dataRequestSchema = z.object({
  requesterName: z.string().trim().min(2).max(120),
  requesterContact: z.string().trim().min(5).max(160),
  requestType: z.enum(['Access', 'Correction', 'Withdraw Consent', 'Erasure', 'Grievance']),
  details: z.string().trim().max(1200).optional().default(''),
});

// ---------------- PUBLIC API ----------------

const DATA_DIR = path.resolve(process.env['DATA_DIR'] || path.join(process.cwd(), 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const TESTIMONIAL_UPLOAD_DIR = path.join(UPLOAD_DIR, 'testimonials');
const TESTIMONIAL_VIDEO_TYPES: Record<string, { ext: string; mime: string }> = {
  'video/mp4': { ext: 'mp4', mime: 'video/mp4' },
  'video/webm': { ext: 'webm', mime: 'video/webm' },
  'video/quicktime': { ext: 'mov', mime: 'video/quicktime' },
};
const PORTRAIT_MIME_EXT: Record<string, { ext: string; mime: string }> = {
  'image/jpeg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/png': { ext: 'png', mime: 'image/png' },
  'image/webp': { ext: 'webp', mime: 'image/webp' },
};

function hasValidImageSignature(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function findStoredPortrait(): { filePath: string; mime: string } | null {
  if (!fs.existsSync(UPLOAD_DIR)) return null;
  for (const { ext, mime } of Object.values(PORTRAIT_MIME_EXT)) {
    const candidate = path.resolve(UPLOAD_DIR, `advisor-portrait.${ext}`);
    if (candidate.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(candidate)) {
      return { filePath: candidate, mime };
    }
  }
  return null;
}

function clearStoredPortraits(): void {
  if (!fs.existsSync(UPLOAD_DIR)) return;
  for (const { ext } of Object.values(PORTRAIT_MIME_EXT)) {
    const candidate = path.resolve(UPLOAD_DIR, `advisor-portrait.${ext}`);
    if (candidate.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(candidate)) {
      fs.unlinkSync(candidate);
    }
  }
}

const isSafePortraitUrl = isSafeHttpUrlOrRelative;

app.get('/api/public/testimonial-video/:filename', (req, res) => {
  const filename = String(req.params.filename || '');
  if (!/^testimonial-[a-f0-9-]+\.(?:mp4|webm|mov)$/.test(filename)) {
    res.status(404).json({ error: 'Video not found.' });
    return;
  }
  const filePath = path.resolve(TESTIMONIAL_UPLOAD_DIR, filename);
  if (!filePath.startsWith(TESTIMONIAL_UPLOAD_DIR + path.sep) || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Video not found.' });
    return;
  }
  const ext = path.extname(filename).slice(1);
  const mime = ext === 'webm' ? 'video/webm' : ext === 'mov' ? 'video/quicktime' : 'video/mp4';
  res.setHeader('Content-Type', mime);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(filePath);
});

app.get('/api/public/bootstrap', (_req, res) => {
  res.json({
    settings: getPracticeSettings(),
    articles: listPublicArticles(),
    testimonials: listPublicTestimonials(),
    calculatorConfig: getCalculatorConfig(),
    licPolicies: listPublicLicPolicies(),
  });
});

app.get('/api/public/lic-policies', (_req, res) => {
  res.json({ policies: listPublicLicPolicies() });
});

app.get('/api/public/lic-brochure/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid policy ID.' });
    return;
  }
  const filePath = path.resolve(UPLOAD_DIR, `lic-brochure-${id}.pdf`);
  if (!filePath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Official brochure PDF has not been uploaded yet.' });
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `inline; filename="lic-plan-${id}-brochure.pdf"`);
  res.sendFile(filePath);
});

app.get('/api/public/calculator-config', (_req, res) => {
  res.json({ config: getCalculatorConfig() });
});

app.post('/api/calculator/event', rateLimit(60, 60_000), (req, res) => {
  const parsed = calculatorEventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid calculator event.' });
    return;
  }
  recordCalculatorEvent(parsed.data);
  res.status(201).json({ ok: true });
});

app.get('/api/public/portrait', (_req, res) => {
  const stored = findStoredPortrait();
  if (!stored) {
    res.status(404).json({ error: 'No portrait uploaded yet.' });
    return;
  }
  res.setHeader('Content-Type', stored.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(stored.filePath);
});

app.get('/api/public/slots', (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({ error: 'Provide a valid date (YYYY-MM-DD).' });
    return;
  }
  const booked = getBookedSlotsForDate(date);
  res.json({ date, bookedSlots: booked, allSlots: TIME_SLOTS });
});

app.post('/api/leads', rateLimit(20, 60_000), async (req, res) => {
  const parsed = leadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid form details.' });
    return;
  }
  const d = parsed.data;
  if (d.email && !z.string().email().safeParse(d.email).success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  let aiSummaryText = '';
  let priority: 'Normal' | 'High' = 'Normal';
  if (d.aiSessionId) {
    const session = getOrCreateAiSession(d.aiSessionId);
    if (session.messages.length > 0) {
      try {
        const summary = await summarizeEnquiry(
          session.messages.map((m) => ({ role: m.role, content: m.content })),
        );
        aiSummaryText = `${summary.summary} Next step: ${summary.suggestedNextStep}`;
        if (summary.urgency === 'High') priority = 'High';
        const { lead } = createLeadWithConsent({
          ...d,
          priority,
          aiSummary: aiSummaryText,
          consentTextSnapshot: DPDP_CONSULTATION_CONSENT_TEXT,
        });
        linkAiSessionToLead(d.aiSessionId, lead.id, aiSummaryText, JSON.stringify(summary));
        res.status(201).json({
          referenceCode: lead.referenceCode,
          message: 'Your enquiry has been recorded safely. Sushil will respond during advisory hours.',
        });
        return;
      } catch (err) {
        console.error('AI summary error during lead intake:', err);
      }
    }
  }

  const { lead } = createLeadWithConsent({
    ...d,
    priority,
    aiSummary: aiSummaryText,
    consentTextSnapshot: DPDP_CONSULTATION_CONSENT_TEXT,
  });
  if (d.licPolicyId) {
    incrementLicPolicyEnquiry(d.licPolicyId);
  }
  res.status(201).json({
    referenceCode: lead.referenceCode,
    message: 'Your enquiry has been recorded safely. Sushil will respond during advisory hours.',
  });
});

app.post('/api/appointments', rateLimit(15, 60_000), (req, res) => {
  const parsed = appointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking details.' });
    return;
  }
  const d = parsed.data;
  if (d.email && !z.string().email().safeParse(d.email).success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const booked = getBookedSlotsForDate(d.scheduledDate);
  if (booked.includes(d.scheduledSlot)) {
    res.status(409).json({
      error: 'This time slot has already been requested. Please select another slot.',
    });
    return;
  }

  try {
    const { lead } = createLeadWithConsent({
      fullName: d.fullName,
      phone: d.phone,
      email: d.email,
      city: d.city,
      topic: d.topic,
      sourceChannel: 'Book Consultation',
      priority: 'High',
      utmSource: d.utmSource,
      utmMedium: d.utmMedium,
      utmCampaign: d.utmCampaign,
      landingPage: d.landingPage,
      message: d.message,
      purposeConsultation: d.purposeConsultation,
      purposeFollowup: d.purposeFollowup,
      purposeWhatsapp: d.purposeWhatsapp,
      consentTextSnapshot: DPDP_CONSULTATION_CONSENT_TEXT,
    });

    const appointment = createAppointment({
      leadId: lead.id,
      clientName: d.fullName,
      clientPhone: d.phone,
      clientEmail: d.email,
      topic: d.topic,
      meetingMode: d.meetingMode,
      scheduledDate: d.scheduledDate,
      scheduledSlot: d.scheduledSlot,
      notes: d.message,
    });

    res.status(201).json({
      appointmentReference: appointment.referenceCode,
      leadReference: lead.referenceCode,
      scheduledDate: appointment.scheduledDate,
      scheduledSlot: appointment.scheduledSlot,
      meetingMode: appointment.meetingMode,
      message: 'Consultation requested. We will confirm your slot shortly.',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to book slot right now.';
    res.status(409).json({ error: msg });
  }
});

app.post('/api/data-requests', rateLimit(10, 60_000), (req, res) => {
  const parsed = dataRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request details.' });
    return;
  }
  const record = createDataRequest(parsed.data);
  res.status(201).json({
    referenceCode: record.referenceCode,
    message: 'Your privacy / data rights request has been logged for review.',
  });
});

// ---------------- AI BUSINESS CONCIERGE ----------------

app.post('/api/ai/chat', rateLimit(25, 60_000), async (req, res) => {
  const schema = z.object({
    sessionId: z.string().trim().min(6).max(100),
    message: z.string().trim().min(1).max(1200),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a short question to continue.' });
    return;
  }
  const ip = getClientIp(req);
  if (detectPromptInjection(parsed.data.message)) {
    recordSecurityEvent({
      type: 'security_alert',
      severity: 'warning',
      actorEmail: 'public-visitor',
      actorRole: 'visitor',
      ip,
      summary: 'Blocked suspicious prompt pattern in educational chat assistant.',
    });
    res.json({
      reply:
        'I can only share general educational guidance about insurance, health protection, and how to book a consultation with Sushil Madan. Please ask an insurance-related question or schedule a personal review.',
      detectedTopic: 'General Guidance',
      escalationNeeded: false,
    });
    return;
  }
  try {
    const session = getOrCreateAiSession(parsed.data.sessionId);
    if (session.messages.length >= 50) {
      res.status(429).json({
        error:
          'You have reached the question limit for this session. Please book a personal consultation with Sushil for further guidance.',
      });
      return;
    }
    const history = session.messages.map((m) => ({ role: m.role, content: m.content }));
    const wantsStream = Boolean(req.headers.accept?.includes('text/event-stream'));
    const send = (event: object) => {
      if (!res.headersSent) {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no',
        });
      }
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };
    const result = await runConciergeTurn(
      history,
      parsed.data.message,
      wantsStream ? (delta) => send({ delta }) : undefined,
      // Recent questions too, so "what is its entry age?" still finds the plan.
      buildSiteFacts(
        getPracticeSettings(),
        listPublicLicPolicies(),
        [...history.filter((m) => m.role === 'user').slice(-2).map((m) => m.content), parsed.data.message].join(' '),
      ),
    );
    appendAiTurn(
      parsed.data.sessionId,
      parsed.data.message,
      result.reply,
      result.detectedTopic,
      result.escalationNeeded,
    );
    if (wantsStream) {
      send({ done: result });
      res.end();
    } else {
      res.json(result);
    }
  } catch (err) {
    console.error('AI concierge error:', redactSensitiveText(err instanceof Error ? err.message : String(err)));
    if (res.headersSent) {
      res.end();
      return;
    }
    res.status(502).json({
      error: 'Unable to reach the assistant right now. Please try booking a consultation instead.',
    });
  }
});

// ---------------- AUTH ROUTES ----------------

app.get('/api/auth/session', (req, res) => {
  const session = getSessionFromRequest(req);
  const allowedAdminEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
  const authorisedSession = session && allowedAdminEmail && session.email.toLowerCase() === allowedAdminEmail ? session : null;
  res.json({
    authenticated: Boolean(authorisedSession),
    needsSetup: !hasAnyAdminUser(),
    storageMode: getStorageMode(),
    user: authorisedSession
      ? { id: authorisedSession.userId, email: authorisedSession.email, displayName: authorisedSession.displayName, role: authorisedSession.role }
      : null,
  });
});

app.post('/api/auth/setup', rateLimit(10, 60_000), (req, res) => {
  if (hasAnyAdminUser()) {
    res.status(403).json({ error: 'Initial admin setup is already complete. Please sign in.' });
    return;
  }
  const schema = z.object({
    displayName: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    password: z.string().min(10, 'Password must be at least 10 characters.').max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup fields.' });
    return;
  }
  const allowedAdminEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
  if (!allowedAdminEmail) {
    res.status(503).json({ error: 'Administrator email allowlist is not configured.' });
    return;
  }
  if (parsed.data.email.trim().toLowerCase() !== allowedAdminEmail) {
    res.status(403).json({ error: 'This email address is not authorised to set up the administrator account.' });
    return;
  }
  const pwIssue = validatePasswordStrength(parsed.data.password);
  if (pwIssue) {
    res.status(400).json({ error: pwIssue });
    return;
  }
  const ip = getClientIp(req);
  try {
    const user = createInitialAdmin({
      displayName: parsed.data.displayName,
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
    });
    recordUserLogin(user.id);
    const { token } = signSession(
      {
        userId: user.id,
        email: user.email,
        displayName: user.displayName,
        role: 'super_admin',
      },
      { userAgent: String(req.headers['user-agent'] || ''), ip },
    );
    setSessionCookie(res, token, req);
    recordSecurityEvent({
      type: 'admin_action',
      severity: 'info',
      actorEmail: user.email,
      actorRole: 'super_admin',
      ip,
      summary: 'Initial super_admin account configured.',
    });
    res.status(201).json({
      user: { id: user.id, email: user.email, displayName: user.displayName, role: 'super_admin' },
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Setup failed.' });
  }
});

app.post('/api/auth/login', rateLimit(15, 60_000), (req, res) => {
  const schema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email and password.' });
    return;
  }
  const allowedAdminEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
  if (!allowedAdminEmail || parsed.data.email.trim().toLowerCase() !== allowedAdminEmail) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const emailKey = `email:${parsed.data.email.toLowerCase()}`;
  const ip = getClientIp(req);
  const ipKey = `ip:${ip}`;

  const emailLock = checkLoginLockout(emailKey);
  const ipLock = checkLoginLockout(ipKey);
  if (emailLock.locked || ipLock.locked) {
    const retryAfter = Math.max(emailLock.retryAfterSec, ipLock.retryAfterSec);
    res.setHeader('Retry-After', String(retryAfter));
    res.status(429).json({
      error: 'Too many failed sign-in attempts. Please wait a few minutes and try again.',
    });
    return;
  }

  const user = findUserByEmail(parsed.data.email);
  const valid = Boolean(user && !user.suspended && verifyPassword(parsed.data.password, user.passwordHash));
  if (!valid || !user) {
    const eRes = recordFailedLogin(emailKey);
    const iRes = recordFailedLogin(ipKey);
    recordSecurityEvent({
      type: eRes.lockedNow || iRes.lockedNow ? 'account_locked' : 'login_failed',
      severity: eRes.lockedNow || iRes.lockedNow ? 'critical' : 'warning',
      actorEmail: parsed.data.email.toLowerCase(),
      actorRole: user ? String(user.role) : 'unknown',
      ip,
      summary:
        eRes.lockedNow || iRes.lockedNow
          ? 'Sign-in temporarily locked after repeated failed attempts.'
          : user?.suspended
            ? 'Blocked sign-in attempt for a suspended staff account.'
            : 'Failed sign-in attempt.',
    });
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  clearFailedLogins(emailKey);
  clearFailedLogins(ipKey);
  recordUserLogin(user.id);
  const { token, session } = signSession(
    {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role === 'super_admin' || user.role === 'admin' || user.role === 'advisor' || user.role === 'support' ? user.role : 'support',
    },
    { userAgent: String(req.headers['user-agent'] || ''), ip },
  );
  setSessionCookie(res, token, req);
  recordSecurityEvent({
    type: 'login_success',
    severity: 'info',
    actorEmail: session.email,
    actorRole: session.role,
    ip,
    summary: 'Staff user signed in.',
  });
  res.json({
    user: { id: user.id, email: session.email, displayName: session.displayName, role: session.role },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const session = getSessionFromRequest(req);
  if (session) {
    revokeSessionByJti(session.jti);
    recordSecurityEvent({
      type: 'logout',
      severity: 'info',
      actorEmail: session.email,
      actorRole: session.role,
      ip: getClientIp(req),
      summary: 'Staff user signed out and session was revoked.',
    });
  }
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

// ---------------- ADMIN CRM ROUTES (AUTH-PROTECTED) ----------------

// Authenticated Server-Sent Events: notify open admin dashboards after any
// successful store write. Event payloads contain no customer or staff data.
app.get('/api/admin/events', requireAdmin, (req, res) => {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  res.write('event: connected\ndata: {"connected":true}\n\n');

  const notify = () => {
    if (!res.writableEnded) {
      res.write(`event: store-change\ndata: {"updatedAt":"${new Date().toISOString()}"}\n\n`);
    }
  };
  const unsubscribe = subscribeStoreChanges(notify);
  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(': keep-alive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  res.json({
    analytics: getAnalyticsSummary(),
    storageMode: getStorageMode(),
    settings: getPracticeSettings(),
  });
});

app.get('/api/admin/leads', requireAdmin, (_req, res) => {
  res.json({ leads: listLeads() });
});

app.patch('/api/admin/leads/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    stage: z.enum(LEAD_STAGES).optional(),
    priority: z.enum(['Normal', 'High']).optional(),
    advisorNotes: z.string().max(4000).optional(),
    nextFollowupAt: z.string().max(40).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lead update.' });
    return;
  }
  const updated = updateLead(id, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }
  res.json({ lead: updated });
});

app.get('/api/admin/leads/export.csv', requireRole('super_admin', 'admin', 'advisor'), (req: AuthedRequest, res) => {
  const rows = listLeads();
  const header = [
    'Reference',
    'Name',
    'Phone',
    'Email',
    'City',
    'Topic',
    'Stage',
    'Priority',
    'Channel',
    'UTM Source',
    'UTM Campaign',
    'Created',
  ].join(',');
  const lines = rows.map((r) =>
    [
      r.referenceCode,
      r.fullName,
      r.phone,
      r.email,
      r.city,
      r.topic,
      r.stage,
      r.priority,
      r.sourceChannel,
      r.utmSource,
      r.utmCampaign,
      r.createdAt,
    ]
      .map(escapeSafeCsvCell)
      .join(','),
  );
  recordSecurityEvent({
    type: 'export',
    severity: 'info',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: `Exported ${rows.length} lead records as CSV.`,
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="secure-with-sushil-leads.csv"');
  res.send([header, ...lines].join('\n'));
});

app.get('/api/admin/appointments', requireAdmin, (_req, res) => {
  res.json({ appointments: listAppointments() });
});

app.patch('/api/admin/appointments/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['Requested', 'Confirmed', 'Completed', 'Rescheduled', 'Cancelled']),
    notes: z.string().max(1500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid appointment status update.' });
    return;
  }
  const updated = updateAppointmentStatus(id, parsed.data.status, parsed.data.notes);
  if (!updated) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  res.json({ appointment: updated });
});

app.get('/api/admin/ai-sessions', requireAdmin, (_req, res) => {
  res.json({ sessions: listAiSessions() });
});

app.get('/api/admin/articles', requireAdmin, (_req, res) => {
  res.json({ articles: listAllArticles() });
});

app.post('/api/admin/articles', requireAdmin, (req, res) => {
  const schema = z.object({
    id: z.number().optional(),
    slug: z.string().trim().min(3).max(140),
    title: z.string().trim().min(5).max(180),
    category: z.enum(ARTICLE_CATEGORIES),
    excerpt: z.string().trim().min(10).max(400),
    contentMd: z.string().trim().min(20).max(20000),
    readMinutes: z.number().int().min(1).max(30),
    status: z.enum(['Draft', 'Compliance Review', 'Published']),
    isProductSpecific: z.boolean(),
    insurerApproved: z.boolean(),
    uinReference: z.string().trim().max(80).optional().default(''),
    publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article fields.' });
    return;
  }
  try {
    const saved = upsertArticle(parsed.data);
    res.json({ article: saved });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save article.' });
  }
});

app.delete('/api/admin/articles/:id', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const ok = deleteArticle(Number(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Article not found.' });
    return;
  }
  recordSecurityEvent({
    type: 'delete',
    severity: 'warning',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: `Deleted knowledge guide #${Number(req.params.id)}.`,
  });
  res.json({ ok: true });
});

app.get('/api/admin/testimonials', requireAdmin, (_req, res) => {
  res.json({ testimonials: listAllTestimonials() });
});

app.post('/api/admin/testimonials', requireAdmin, (req, res) => {
  const schema = z.object({
    id: z.number().optional(),
    clientName: z.string().trim().min(2).max(120),
    clientContext: z.string().trim().max(120).optional().default(''),
    quoteText: z.string().trim().min(10).max(1000),
    serviceCategory: z.string().trim().max(80),
    videoUrl: z
      .string()
      .trim()
      .max(300)
      .optional()
      .refine((v) => !v || isSafePortraitUrl(v), 'Video URL must be a relative path or http(s).'),
    permissionVerified: z.boolean(),
    permissionDate: z.string().max(30).optional().default(''),
    isPublished: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial.' });
    return;
  }
  try {
    const saved = upsertTestimonial(parsed.data);
    res.json({ testimonial: saved });
  } catch (err) {
    res
      .status(400)
      .json({ error: err instanceof Error ? err.message : 'Unable to save testimonial.' });
  }
});

app.post(
  '/api/admin/testimonials/video',
  requireRole('super_admin', 'admin'),
  express.raw({ type: ['video/mp4', 'video/webm', 'video/quicktime'], limit: '100mb' }),
  (req: AuthedRequest, res) => {
    const mime = String(req.headers['content-type'] || '').split(';')[0]?.trim().toLowerCase();
    const info = TESTIMONIAL_VIDEO_TYPES[mime];
    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!info || buffer.length < 16 || buffer.length > 100 * 1024 * 1024) {
      res.status(400).json({ error: 'Choose an MP4, WebM, or MOV video smaller than 100 MB.' });
      return;
    }
    const validSignature = info.ext === 'webm'
      ? buffer.subarray(0, 4).toString('hex') === '1a45dfa3'
      : buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    if (!validSignature) {
      res.status(400).json({ error: 'The uploaded file does not match a supported video format.' });
      return;
    }
    fs.mkdirSync(TESTIMONIAL_UPLOAD_DIR, { recursive: true });
    const filename = `testimonial-${crypto.randomUUID()}.${info.ext}`;
    const targetPath = path.resolve(TESTIMONIAL_UPLOAD_DIR, filename);
    if (!targetPath.startsWith(TESTIMONIAL_UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer, { flag: 'wx' });
    const videoUrl = `/api/public/testimonial-video/${filename}`;
    recordSecurityEvent({
      type: 'admin_action',
      severity: 'info',
      actorEmail: req.adminSession?.email || 'unknown',
      actorRole: req.adminSession?.role || 'unknown',
      ip: getClientIp(req),
      summary: `Uploaded testimonial video ${filename}.`,
    });
    res.status(201).json({ videoUrl });
  },
);

app.delete('/api/admin/testimonials/:id', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const ok = deleteTestimonial(Number(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Testimonial not found.' });
    return;
  }
  recordSecurityEvent({
    type: 'delete',
    severity: 'warning',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: `Deleted testimonial #${Number(req.params.id)}.`,
  });
  res.json({ ok: true });
});

app.get('/api/admin/compliance', requireAdmin, (_req, res) => {
  res.json({
    consents: listConsentRecords(),
    dataRequests: listDataRequests(),
    outbox: listOutbox(),
  });
});

app.patch('/api/admin/data-requests/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['Open', 'In Review', 'Completed']),
    resolutionNotes: z.string().max(1500).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const updated = updateDataRequest(id, parsed.data.status, parsed.data.resolutionNotes);
  if (!updated) {
    res.status(404).json({ error: 'Request not found.' });
    return;
  }
  res.json({ request: updated });
});

app.post(
  '/api/admin/settings/portrait',
  requireRole('super_admin', 'admin'),
  express.json({ limit: '4mb' }),
  (req: AuthedRequest, res) => {
    const schema = z.object({
      dataUrl: z.string().min(32).max(3_800_000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please select a valid JPG, PNG, or WebP image under 2 MB.' });
      return;
    }
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
      parsed.data.dataUrl,
    );
    if (!match) {
      res.status(400).json({ error: 'Only JPG, PNG, and WebP images are supported.' });
      return;
    }
    const [, rawMime, base64Body] = match;
    const info = PORTRAIT_MIME_EXT[rawMime];
    if (!info) {
      res.status(400).json({ error: 'Unsupported image format.' });
      return;
    }
    const buf = Buffer.from(base64Body, 'base64');
    if (buf.length === 0 || buf.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 2 MB.' });
      return;
    }
    if (!hasValidImageSignature(buf, info.mime)) {
      res.status(400).json({ error: 'Uploaded file does not match a valid image signature.' });
      return;
    }

    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    clearStoredPortraits();
    const targetPath = path.resolve(UPLOAD_DIR, `advisor-portrait.${info.ext}`);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(targetPath, buf);
    const portraitUrl = `/api/public/portrait?v=${Date.now()}`;
    const current = getPracticeSettings();
    const updated = updatePracticeSettings({
      advisorName: current.advisorName,
      irdaiLicenseNo: current.irdaiLicenseNo,
      licenseCategory: current.licenseCategory,
      principalInsurers: current.principalInsurers,
      city: current.city,
      officeAddress: current.officeAddress,
      officeHours: current.officeHours,
      phoneDisplay: current.phoneDisplay,
      whatsappNumber: current.whatsappNumber,
      contactEmail: current.contactEmail,
      grievanceEmail: current.grievanceEmail,
      instagramHandle: current.instagramHandle,
      portraitUrl,
    });
    res.json({ portraitUrl, settings: updated });
  },
);

app.delete('/api/admin/settings/portrait', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  clearStoredPortraits();
  recordSecurityEvent({
    type: 'delete',
    severity: 'info',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: 'Removed advisor portrait photo.',
  });
  const current = getPracticeSettings();
  const updated = updatePracticeSettings({
    advisorName: current.advisorName,
    irdaiLicenseNo: current.irdaiLicenseNo,
    licenseCategory: current.licenseCategory,
    principalInsurers: current.principalInsurers,
    city: current.city,
    officeAddress: current.officeAddress,
    officeHours: current.officeHours,
    phoneDisplay: current.phoneDisplay,
    whatsappNumber: current.whatsappNumber,
    contactEmail: current.contactEmail,
    grievanceEmail: current.grievanceEmail,
    instagramHandle: current.instagramHandle,
    portraitUrl: '',
  });
  res.json({ settings: updated });
});

app.put('/api/admin/settings', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const schema = z.object({
    advisorName: z.string().trim().min(2).max(120),
    irdaiLicenseNo: z.string().trim().max(100),
    licenseCategory: z.string().trim().max(120),
    principalInsurers: z.string().trim().max(240),
    city: z.string().trim().max(120),
    officeAddress: z.string().trim().max(300),
    officeHours: z.string().trim().max(160),
    phoneDisplay: z.string().trim().max(60),
    whatsappNumber: z.string().trim().max(30),
    contactEmail: z.string().trim().max(160),
    grievanceEmail: z.string().trim().max(160),
    instagramHandle: z.string().trim().max(80).optional().default(''),
    portraitUrl: z
      .string()
      .trim()
      .max(300)
      .refine(isSafePortraitUrl, 'Portrait URL must be empty, a relative path, or http(s).'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please check your settings fields.' });
    return;
  }
  const updated = updatePracticeSettings(parsed.data);
  recordSecurityEvent({
    type: 'admin_action',
    severity: 'info',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: 'Updated practice settings.',
  });
  res.json({ settings: updated });
});

app.get('/api/admin/calculator-analytics', requireAdmin, (_req, res) => {
  res.json({
    analytics: getCalculatorAnalytics(),
    config: getCalculatorConfig(),
  });
});

app.put('/api/admin/calculator-config', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const parsed = calculatorConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid calculator configuration.' });
    return;
  }
  const updated = updateCalculatorConfig(parsed.data);
  recordSecurityEvent({
    type: 'admin_action',
    severity: 'info',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: 'Updated Smart Calculator configuration.',
  });
  res.json({ config: updated });
});

// ---------------- ADMIN LIC POLICY HUB ROUTES ----------------

app.get('/api/admin/lic-policies', requireAdmin, (_req, res) => {
  res.json({
    policies: listAllLicPolicies(),
    pendingUpdates: listLicPendingUpdates(),
    reviewState: getLicReviewState(),
  });
});

app.post('/api/admin/lic-policies', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const parsed = licPolicySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid policy details.' });
    return;
  }
  const data = parsed.data;
  if (data.brochureUrl && !isSafePortraitUrl(data.brochureUrl)) {
    res.status(400).json({ error: 'Brochure URL must be empty, relative, or http(s).' });
    return;
  }
  if (data.officialPageUrl && !isSafePortraitUrl(data.officialPageUrl)) {
    res.status(400).json({ error: 'Official page URL must be http(s).' });
    return;
  }
  const saved = upsertLicPolicy(data);
  res.json({ policy: saved });
});

app.delete('/api/admin/lic-policies/:id', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const ok = deleteLicPolicy(id);
  if (!ok) {
    res.status(404).json({ error: 'LIC policy not found.' });
    return;
  }
  const pdfPath = path.resolve(UPLOAD_DIR, `lic-brochure-${id}.pdf`);
  if (pdfPath.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(pdfPath)) {
    fs.unlinkSync(pdfPath);
  }
  recordSecurityEvent({
    type: 'delete',
    severity: 'warning',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: `Deleted LIC policy record #${id}.`,
  });
  res.json({ ok: true });
});

app.post(
  '/api/admin/lic-policies/:id/brochure',
  requireRole('super_admin', 'admin'),
  express.json({ limit: '6mb' }),
  (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0 || !getLicPolicyById(id)) {
      res.status(404).json({ error: 'LIC policy not found.' });
      return;
    }
    const schema = z.object({
      dataUrl: z.string().min(40).max(5_800_000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please select a valid PDF brochure under 4 MB.' });
      return;
    }
    const match = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(parsed.data.dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only official PDF brochures are accepted.' });
      return;
    }
    const buf = Buffer.from(match[1], 'base64');
    if (buf.length < 8 || buf.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'PDF brochure must be smaller than 4 MB.' });
      return;
    }
    // Strict %PDF- magic-byte check
    if (buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
      res.status(400).json({ error: 'Uploaded file does not match a valid PDF signature.' });
      return;
    }
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const targetPath = path.resolve(UPLOAD_DIR, `lic-brochure-${id}.pdf`);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(targetPath, buf);
    const brochureUrl = `/api/public/lic-brochure/${id}?v=${Date.now()}`;
    const updated = setLicPolicyBrochure(id, brochureUrl);
    res.json({ brochureUrl, policy: updated });
  },
);

app.post('/api/admin/lic-pending-updates', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const parsed = licPendingUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update notice.' });
    return;
  }
  if (parsed.data.sourceUrl && !isSafePortraitUrl(parsed.data.sourceUrl)) {
    res.status(400).json({ error: 'Source URL must be http(s).' });
    return;
  }
  const record = addLicPendingUpdate(parsed.data);
  res.status(201).json({ update: record });
});

app.patch('/api/admin/lic-pending-updates/:id', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    decision: z.enum(['Approved', 'Dismissed']),
    reviewerNote: z.string().trim().max(600).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid review decision.' });
    return;
  }
  const updated = reviewLicPendingUpdate(id, parsed.data.decision, parsed.data.reviewerNote);
  if (!updated) {
    res.status(404).json({ error: 'Pending update not found.' });
    return;
  }
  res.json({ update: updated });
});

app.post('/api/admin/lic-review/check-sources', requireRole('super_admin', 'admin'), async (_req: AuthedRequest, res) => {
  const checkedAt = new Date().toISOString();
  const statuses = await Promise.all(
    LIC_OFFICIAL_SOURCES.map(async (src) => {
      try {
        const parsed = new URL(src.url);
        const isOfficialLicHost =
          parsed.protocol === 'https:' &&
          (parsed.hostname === 'licindia.in' || parsed.hostname.endsWith('.licindia.in'));
        if (!isOfficialLicHost) {
          return {
            label: src.label,
            url: src.url,
            reachable: false,
            checkedAt,
            note: 'Skipped: source URL is outside the allowlisted official licindia.in domain.',
          };
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const resp = await fetch(parsed.toString(), {
          method: 'HEAD',
          signal: controller.signal,
          headers: { 'User-Agent': 'SecureWithSushil-ReviewCheck/1.0' },
        });
        clearTimeout(timer);
        return {
          label: src.label,
          url: src.url,
          reachable: resp.ok || resp.status === 403 || resp.status === 405,
          checkedAt,
          note:
            resp.ok
              ? `Reachable (HTTP ${resp.status}). Review press releases manually before approving updates.`
              : `HTTP ${resp.status} — official portal may restrict automated requests; open directly to verify.`,
        };
      } catch {
        return {
          label: src.label,
          url: src.url,
          reachable: false,
          checkedAt,
          note: 'Network timeout or blocked from server. Please open LIC’s official page directly to verify updates.',
        };
      }
    }),
  );

  const reachableCount = statuses.filter((s) => s.reachable).length;
  const reviewState = updateLicReviewState({
    lastOfficialCheckAt: checkedAt,
    lastCheckSummary: `Checked ${statuses.length} official LIC URLs (${reachableCount} responded). No automated edits were published — human verification is always required.`,
    sourceStatuses: statuses,
  });
  res.json({ reviewState });
});

// ---------------- ADMIN SECURITY, RBAC, AUDIT & BACKUP ----------------

app.get('/api/admin/security/overview', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const staff = listStaffUsers();
  const events = listSecurityEvents(80);
  const failedOrLockedCount = events.filter(
    (e) => e.type === 'login_failed' || e.type === 'account_locked' || e.type === 'security_alert',
  ).length;
  res.json({
    posture: {
      sessionSecretConfigured: isSessionSecretConfigured(),
      dataDirectoryConfigured: Boolean(process.env['DATA_DIR']),
      httpsProduction: process.env['NODE_ENV'] === 'production',
      headersActive: true,
      lockoutActive: true,
      auditLoggingActive: true,
      totalUsers: staff.length,
      lockedAccounts: getLockedAccountsCount(),
      recentAlertsCount: failedOrLockedCount,
      dependencyAuditNote:
        '1 moderate transitive dev-tooling advisory reported in drizzle-kit → esbuild@0.18.20 (local dev server only; not bundled into the production app).',
    },
    activeSessions: listActiveSessions(req.adminSession?.jti),
    events,
    staff,
  });
});

app.post(
  '/api/admin/security/sessions/:jti/revoke',
  requireRole('super_admin', 'admin'),
  (req: AuthedRequest, res) => {
    const jti = String(req.params.jti || '').trim();
    if (!jti || jti.length > 80) {
      res.status(400).json({ error: 'Invalid session identifier.' });
      return;
    }
    const revoked = revokeSessionByJti(jti);
    if (!revoked) {
      res.status(404).json({ error: 'Active session not found or already revoked.' });
      return;
    }
    if (req.adminSession?.jti === jti) {
      clearSessionCookie(res, req);
    }
    recordSecurityEvent({
      type: 'session_revoked',
      severity: 'warning',
      actorEmail: req.adminSession?.email || 'unknown',
      actorRole: req.adminSession?.role || 'unknown',
      ip: getClientIp(req),
      summary: 'Manually revoked an active staff session.',
    });
    res.json({ ok: true });
  },
);

app.post('/api/admin/security/change-password', requireAdmin, (req: AuthedRequest, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: z.string().min(10, 'New password must be at least 10 characters.').max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password input.' });
    return;
  }
  const session = req.adminSession!;
  const user = findUserById(session.userId);
  if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  const pwIssue = validatePasswordStrength(parsed.data.newPassword);
  if (pwIssue) {
    res.status(400).json({ error: pwIssue });
    return;
  }
  if (parsed.data.currentPassword === parsed.data.newPassword) {
    res.status(400).json({ error: 'Choose a new password different from your current password.' });
    return;
  }

  updateUserPassword(user.id, hashPassword(parsed.data.newPassword));
  // Revoke all previous sessions including current one, then issue a freshly rotated session cookie
  revokeAllSessionsForUser(user.id);
  const ip = getClientIp(req);
  const { token } = signSession(
    {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      role: session.role,
    },
    { userAgent: String(req.headers['user-agent'] || ''), ip },
  );
  setSessionCookie(res, token, req);
  recordSecurityEvent({
    type: 'password_changed',
    severity: 'warning',
    actorEmail: user.email,
    actorRole: session.role,
    ip,
    summary: 'Password updated; all prior sessions were revoked and current session rotated.',
  });
  res.json({ ok: true, message: 'Password updated and other active sessions signed out.' });
});

app.post('/api/admin/security/staff', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const schema = z.object({
    displayName: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    role: z.enum(STAFF_ROLES as [StaffRole, ...StaffRole[]]),
    password: z.string().min(10, 'Temporary password must be at least 10 characters.').max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid staff details.' });
    return;
  }
  const pwIssue = validatePasswordStrength(parsed.data.password);
  if (pwIssue) {
    res.status(400).json({ error: pwIssue });
    return;
  }
  try {
    const staffUser = createStaffUser({
      displayName: parsed.data.displayName,
      email: parsed.data.email,
      role: parsed.data.role,
      passwordHash: hashPassword(parsed.data.password),
    });
    recordSecurityEvent({
      type: 'staff_updated',
      severity: 'info',
      actorEmail: req.adminSession?.email || 'unknown',
      actorRole: req.adminSession?.role || 'unknown',
      ip: getClientIp(req),
      summary: `Created staff account ${staffUser.email} with role ${staffUser.role}.`,
    });
    res.status(201).json({ staff: staffUser });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not create staff user.' });
  }
});

app.patch('/api/admin/security/staff/:id', requireRole('super_admin'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid staff user ID.' });
    return;
  }
  const schema = z.object({
    role: z.enum(STAFF_ROLES as [StaffRole, ...StaffRole[]]).optional(),
    suspended: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid access update.' });
    return;
  }
  if (id === req.adminSession?.userId) {
    if (parsed.data.role && parsed.data.role !== req.adminSession.role) {
      res.status(400).json({ error: 'You cannot change your own role.' });
      return;
    }
    if (parsed.data.suspended === true) {
      res.status(400).json({ error: 'You cannot suspend your own account.' });
      return;
    }
  }
  const updated = updateStaffUserAccess(id, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Staff account not found.' });
    return;
  }
  if (parsed.data.suspended || parsed.data.role) {
    revokeAllSessionsForUser(id, id === req.adminSession?.userId ? req.adminSession.jti : undefined);
  }
  recordSecurityEvent({
    type: 'staff_updated',
    severity: 'warning',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: `Updated access for ${updated.email} (role: ${updated.role}, suspended: ${updated.suspended}).`,
  });
  res.json({ staff: updated });
});

app.get('/api/admin/security/backup', requireRole('super_admin', 'admin'), (req: AuthedRequest, res) => {
  const snapshot = getSanitizedBackupSnapshot();
  recordSecurityEvent({
    type: 'export',
    severity: 'warning',
    actorEmail: req.adminSession?.email || 'unknown',
    actorRole: req.adminSession?.role || 'unknown',
    ip: getClientIp(req),
    summary: 'Downloaded sanitized JSON backup snapshot.',
  });
  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="secure-with-sushil-backup-${stamp}.json"`);
  res.send(JSON.stringify(snapshot, null, 2));
});

// Explicit JSON 404 for unknown API endpoints (never return SPA HTML for /api/*)
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Generic Express error handler — never expose stack traces or raw internals
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const rawErr = err as { status?: number; statusCode?: number; type?: string; message?: string };
  if (rawErr?.type === 'entity.parse.failed' || rawErr?.status === 400) {
    res.status(400).json({ error: 'Invalid request payload.' });
    return;
  }
  if (rawErr?.type === 'entity.too.large' || rawErr?.status === 413) {
    res.status(413).json({ error: 'Uploaded payload exceeds the allowed size limit.' });
    return;
  }
  console.error('Unhandled server error:', redactSensitiveText(rawErr?.message || String(err)));
  res.status(500).json({ error: 'An unexpected error occurred. Please try again.' });
});

// Keep API failures machine-readable; unknown endpoints must not return SPA HTML.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Convert malformed JSON and unexpected API errors into safe JSON responses.
app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const error = err as { status?: number; statusCode?: number; type?: string };
  const isMalformedJson = error?.type === 'entity.parse.failed';
  const candidateStatus = Number(error?.status || error?.statusCode);
  const status =
    isMalformedJson ? 400 : candidateStatus >= 400 && candidateStatus < 500 ? candidateStatus : 500;
  if (req.path.startsWith('/api')) {
    res.status(status).json({
      error: isMalformedJson
        ? 'Invalid JSON request body.'
        : status === 413
          ? 'Request body is too large.'
          : 'The request could not be completed. Please try again.',
    });
    return;
  }
  res.status(status).send('The request could not be completed. Please try again.');
});

// ---------------- VITE / STATIC SERVING ----------------

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const hashedDir = path.join(distDir, 'assets');
    app.use(express.static(distDir, {
      etag: true,
      setHeaders: (res, filePath) => {
        // Vite's bundles have content hashes in their names, so they never change.
        // HTML must be revalidated so a new deploy shows up immediately.
        const cacheControl = filePath.endsWith('.html')
          ? 'no-cache'
          : path.dirname(filePath) === hashedDir
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=86400';
        res.setHeader('Cache-Control', cacheControl);
      },
    }));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  // Bind the HTTP port before opening Neon. This lets the platform probe the
  // process immediately; /healthz remains 503 until the database is ready.
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Secure with Sushil server listening on 0.0.0.0:${PORT}`);
  });

  const shutdown = async (signal: string) => {
    appReady = false;
    console.log(`Received ${signal}; flushing Neon persistence before shutdown.`);
    server.close(async () => {
      try {
        await flushStoreDatabase();
      } catch (error) {
        console.error('Failed to flush Neon persistence during shutdown:', error);
        process.exitCode = 1;
      }
      process.exit();
    });
  };
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));

  // Retry transient Neon connection failures with bounded exponential
  // backoff instead of exiting immediately on a brief database/network blip.
  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await initializeStoreDatabase();
      appReady = true;
      console.log('Secure with Sushil is ready; Neon PostgreSQL is connected.');
      return;
    } catch (error) {
      console.error(
        `Neon initialization attempt ${attempt}/${maxAttempts} failed:`,
        redactSensitiveText(error instanceof Error ? error.message : String(error)),
      );
      if (attempt === maxAttempts) {
        console.error('Database initialization failed; exiting so Render can restart the unhealthy instance.');
        process.exit(1);
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
    }
  }
}

// Railway and local Node deployments own their HTTP listener. Vercel imports
// the exported Express app as a serverless function and must not call listen().
if (!process.env['VERCEL']) {
  startServer().catch((err) => {
    console.error('Failed to start server:', redactSensitiveText(err instanceof Error ? err.message : String(err)));
    process.exit(1);
  });
}

export default app;
