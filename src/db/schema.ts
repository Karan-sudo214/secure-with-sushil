import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// Portable PostgreSQL schema designed for Neon Postgres (via DATABASE_URL)
// and compatible with any standard PostgreSQL 15+ instance.

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('admin'), // 'admin' | 'reviewer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const practiceSettings = pgTable('practice_settings', {
  id: integer('id').primaryKey(), // single-row id = 1
  brandName: text('brand_name').notNull().default('Secure with Sushil'),
  advisorName: text('advisor_name').notNull().default('Sushil [Full Registered Name Pending]'),
  irdaiLicenseNo: text('irdai_license_no').notNull().default('Pending Verification'),
  licenseCategory: text('license_category').notNull().default('Pending Verification'),
  principalInsurers: text('principal_insurers').notNull().default('Pending Verification'),
  city: text('city').notNull().default('India (City Pending Verification)'),
  officeAddress: text('office_address').notNull().default('Office address pending verification'),
  officeHours: text('office_hours').notNull().default('Mon–Sat · 10:00 AM – 6:30 PM IST (Pending Verification)'),
  phoneDisplay: text('phone_display').notNull().default('Pending Verification'),
  whatsappNumber: text('whatsapp_number').notNull().default(''),
  contactEmail: text('contact_email').notNull().default('Pending Verification'),
  grievanceEmail: text('grievance_email').notNull().default('Pending Verification'),
  portraitUrl: text('portrait_url').notNull().default(''),
  privacyNoticeVersion: text('privacy_notice_version').notNull().default('v1.0-dpdp-2025'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const leads = pgTable('leads', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull().default(''),
  city: text('city').notNull().default(''),
  topic: text('topic').notNull(), // 'LIC & Life Insurance' | 'Health & Mediclaim' | 'Inheritance & Succession' | 'Financial Planning' | 'Existing Policy Review' | 'General Guidance'
  stage: text('stage').notNull().default('New'), // 'New' | 'Contacted' | 'Qualified' | 'Consultation Set' | 'Converted' | 'Closed'
  priority: text('priority').notNull().default('Normal'), // 'Normal' | 'High'
  sourceChannel: text('source_channel').notNull().default('Website Form'), // 'Website Form' | 'Book Consultation' | 'AI Concierge' | 'WhatsApp' | 'Contact Page'
  utmSource: text('utm_source').notNull().default(''),
  utmMedium: text('utm_medium').notNull().default(''),
  utmCampaign: text('utm_campaign').notNull().default(''),
  landingPage: text('landing_page').notNull().default('/'),
  message: text('message').notNull().default(''),
  advisorNotes: text('advisor_notes').notNull().default(''),
  aiSummary: text('ai_summary').notNull().default(''),
  nextFollowupAt: text('next_followup_at').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const consentRecords = pgTable('consent_records', {
  id: serial('id').primaryKey(),
  leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
  referenceCode: text('reference_code').notNull(),
  purposeConsultation: boolean('purpose_consultation').notNull().default(false),
  purposeFollowup: boolean('purpose_followup').notNull().default(false),
  purposeWhatsapp: boolean('purpose_whatsapp').notNull().default(false),
  noticeVersion: text('notice_version').notNull(),
  consentTextSnapshot: text('consent_text_snapshot').notNull(),
  capturedVia: text('captured_via').notNull(),
  grantedAt: timestamp('granted_at').defaultNow().notNull(),
  withdrawnAt: timestamp('withdrawn_at'),
});

export const appointments = pgTable(
  'appointments',
  {
    id: serial('id').primaryKey(),
    referenceCode: text('reference_code').notNull().unique(),
    leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
    clientName: text('client_name').notNull(),
    clientPhone: text('client_phone').notNull(),
    clientEmail: text('client_email').notNull().default(''),
    topic: text('topic').notNull(),
    meetingMode: text('meeting_mode').notNull(), // 'Phone Call' | 'WhatsApp Call' | 'Video Call' | 'In-Person'
    scheduledDate: text('scheduled_date').notNull(), // YYYY-MM-DD
    scheduledSlot: text('scheduled_slot').notNull(), // e.g. '11:00 AM IST'
    status: text('status').notNull().default('Requested'), // 'Requested' | 'Confirmed' | 'Completed' | 'Rescheduled' | 'Cancelled'
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('idx_active_slot').on(table.scheduledDate, table.scheduledSlot),
  ],
);

export const aiSessions = pgTable('ai_sessions', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull().unique(),
  leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
  detectedTopic: text('detected_topic').notNull().default('General Guidance'),
  escalationNeeded: boolean('escalation_needed').notNull().default(false),
  summaryText: text('summary_text').notNull().default(''),
  summaryJson: text('summary_json').notNull().default('{}'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const aiMessages = pgTable('ai_messages', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  role: text('role').notNull(), // 'user' | 'assistant'
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(), // 'Life & LIC' | 'Health & Mediclaim' | 'Succession' | 'Claims' | 'Glossary'
  excerpt: text('excerpt').notNull(),
  contentMd: text('content_md').notNull(),
  readMinutes: integer('read_minutes').notNull().default(4),
  status: text('status').notNull().default('Published'), // 'Draft' | 'Compliance Review' | 'Published'
  isProductSpecific: boolean('is_product_specific').notNull().default(false),
  insurerApproved: boolean('insurer_approved').notNull().default(false),
  uinReference: text('uin_reference').notNull().default(''),
  publishedAt: text('published_at').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  clientName: text('client_name').notNull(),
  clientContext: text('client_context').notNull().default(''),
  quoteText: text('quote_text').notNull(),
  serviceCategory: text('service_category').notNull(),
  permissionVerified: boolean('permission_verified').notNull().default(false),
  permissionDate: text('permission_date').notNull().default(''),
  isPublished: boolean('is_published').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notificationOutbox = pgTable('notification_outbox', {
  id: serial('id').primaryKey(),
  leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
  channel: text('channel').notNull(), // 'Email' | 'WhatsApp'
  templateKey: text('template_key').notNull(),
  recipient: text('recipient').notNull(),
  status: text('status').notNull().default('Queued'), // 'Queued' | 'Sent' | 'Pending Config'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const dataRequests = pgTable('data_requests', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  requesterName: text('requester_name').notNull(),
  requesterContact: text('requester_contact').notNull(),
  requestType: text('request_type').notNull(), // 'Access' | 'Correction' | 'Withdraw Consent' | 'Erasure' | 'Grievance'
  details: text('details').notNull().default(''),
  status: text('status').notNull().default('Open'), // 'Open' | 'In Review' | 'Completed'
  resolutionNotes: text('resolution_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  resolvedAt: timestamp('resolved_at'),
});
