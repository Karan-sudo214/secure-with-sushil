export type RouteId =
  | 'home'
  | 'about'
  | 'life'
  | 'health'
  | 'succession'
  | 'planning'
  | 'knowledge'
  | 'contact'
  | 'book'
  | 'calculator'
  | 'lic-hub'
  | 'privacy'
  | 'terms'
  | 'disclosures'
  | 'data-rights'
  | 'admin';

export const ADVISORY_TOPICS = [
  'LIC & Life Insurance',
  'Health & Mediclaim',
  'Inheritance & Succession',
  'Financial Planning',
  'Existing Policy Review',
  'General Guidance',
] as const;

export type AdvisoryTopic = (typeof ADVISORY_TOPICS)[number];

export const LEAD_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Consultation Set',
  'Converted',
  'Closed',
] as const;

export type LeadStage = (typeof LEAD_STAGES)[number];

export const MEETING_MODES = [
  'Phone Call',
  'WhatsApp Call',
  'Video Call',
  'In-Person',
] as const;

export type MeetingMode = (typeof MEETING_MODES)[number];

export const TIME_SLOTS = [
  '10:00 AM IST',
  '11:30 AM IST',
  '02:00 PM IST',
  '03:30 PM IST',
  '05:00 PM IST',
  '06:30 PM IST',
] as const;

export const ARTICLE_CATEGORIES = [
  'Life & LIC',
  'Health & Mediclaim',
  'Succession',
  'Claims',
  'Glossary',
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export const MEDIA_ASSETS = {
  studioDesk: '/src/assets/images/advisory_studio_desk_1797955643943.jpg',
  advisorPortrait: '/assets/aistudio/WhatsApp_Image_2026-12-06_at_21.23.42_7ad5cc34.jpeg',
  vinayTestimonialVideo:
    '/assets/aistudio/Secure_With_Sushil___Client_Story_Reel__1__91ee6c5f.mp4',
  sanjayTestimonialVideo:
    '/assets/aistudio/Secure_With_Sushil_-_Hero_Testimonial_Reel_95da8d7a.mp4',
  lifeFamily: '/src/assets/images/pillar_life_family_1797955644396.jpg',
  healthCalm: '/src/assets/images/pillar_health_calm_1797955643340.jpg',
  legacyDesk: '/src/assets/images/pillar_legacy_desk_1797955644526.jpg',
  knowledgeLibrary: '/src/assets/images/knowledge_editorial_library_1797955644900.jpg',
} as const;

export const DPDP_NOTICE_VERSION = 'v1.0-dpdp-2025';
export const DPDP_CONSULTATION_CONSENT_TEXT =
  'I voluntarily consent to Secure with Sushil collecting and processing my name, contact details, and enquiry notes solely to respond to this advisory request and coordinate a consultation, in accordance with the Privacy Notice.';
export const DPDP_FOLLOWUP_CONSENT_TEXT =
  'Optional: I agree to receive occasional plain-English insurance education and renewal reminders by email. I can withdraw consent at any time.';
export const DPDP_WHATSAPP_CONSENT_TEXT =
  'Optional: I consent to receiving consultation confirmations and requested updates via WhatsApp on the number provided.';

export interface PracticeSettings {
  id: number;
  brandName: string;
  advisorName: string;
  irdaiLicenseNo: string;
  licenseCategory: string;
  principalInsurers: string;
  city: string;
  officeAddress: string;
  officeHours: string;
  phoneDisplay: string;
  whatsappNumber: string;
  contactEmail: string;
  grievanceEmail: string;
  instagramHandle: string;
  portraitUrl: string;
  privacyNoticeVersion: string;
  updatedAt: string;
}

export interface LeadRecord {
  id: number;
  referenceCode: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  topic: string;
  stage: LeadStage;
  priority: 'Normal' | 'High';
  sourceChannel: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  landingPage: string;
  message: string;
  advisorNotes: string;
  aiSummary: string;
  nextFollowupAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConsentRecord {
  id: number;
  leadId: number | null;
  referenceCode: string;
  purposeConsultation: boolean;
  purposeFollowup: boolean;
  purposeWhatsapp: boolean;
  noticeVersion: string;
  consentTextSnapshot: string;
  capturedVia: string;
  grantedAt: string;
  withdrawnAt: string | null;
}

export interface AppointmentRecord {
  id: number;
  referenceCode: string;
  leadId: number | null;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  topic: string;
  meetingMode: MeetingMode;
  scheduledDate: string;
  scheduledSlot: string;
  status: 'Requested' | 'Confirmed' | 'Completed' | 'Rescheduled' | 'Cancelled';
  notes: string;
  createdAt: string;
}

export interface AiSessionRecord {
  id: number;
  sessionId: string;
  leadId: number | null;
  detectedTopic: string;
  escalationNeeded: boolean;
  summaryText: string;
  summaryJson: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string; createdAt: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface ArticleRecord {
  id: number;
  slug: string;
  title: string;
  category: ArticleCategory;
  excerpt: string;
  contentMd: string;
  readMinutes: number;
  status: 'Draft' | 'Compliance Review' | 'Published';
  isProductSpecific: boolean;
  insurerApproved: boolean;
  uinReference: string;
  publishedAt: string;
  updatedAt: string;
}

export interface TestimonialRecord {
  id: number;
  clientName: string;
  clientContext: string;
  quoteText: string;
  serviceCategory: string;
  videoUrl?: string;
  permissionVerified: boolean;
  permissionDate: string;
  isPublished: boolean;
  createdAt: string;
}

export interface NotificationOutboxRecord {
  id: number;
  leadId: number | null;
  channel: 'Email' | 'WhatsApp';
  templateKey: string;
  recipient: string;
  status: 'Queued' | 'Sent' | 'Pending Config';
  createdAt: string;
}

export interface DataRequestRecord {
  id: number;
  referenceCode: string;
  requesterName: string;
  requesterContact: string;
  requestType: 'Access' | 'Correction' | 'Withdraw Consent' | 'Erasure' | 'Grievance';
  details: string;
  status: 'Open' | 'In Review' | 'Completed';
  resolutionNotes: string;
  createdAt: string;
  resolvedAt: string | null;
}

export interface UtmParams {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  landingPage: string;
}

export interface AnalyticsSummary {
  totalLeads: number;
  openLeads: number;
  qualifiedLeads: number;
  consultationSet: number;
  convertedLeads: number;
  upcomingAppointments: number;
  aiSessionsCount: number;
  aiEscalationsCount: number;
  openDataRequests: number;
  publishedArticles: number;
  verifiedTestimonials: number;
  byStage: Array<{ stage: string; count: number }>;
  byChannel: Array<{ channel: string; count: number }>;
  byTopic: Array<{ topic: string; count: number }>;
}

export const DEFAULT_PRACTICE_SETTINGS: PracticeSettings = {
  id: 1,
  brandName: 'Secure with Sushil',
  advisorName: 'Sushil Madan',
  irdaiLicenseNo: 'Pending Verification',
  licenseCategory: 'Senior Financial Advisor · LIC & Mediclaim',
  principalInsurers: 'Pending Verification',
  city: 'India',
  officeAddress: 'Office address pending verification',
  officeHours: 'Mon–Sat · 10:00 AM – 6:30 PM IST',
  phoneDisplay: '+91 99992 08002',
  whatsappNumber: '919999208002',
  contactEmail: 'Pending Verification',
  grievanceEmail: 'Pending Verification',
  instagramHandle: 'secure_with_sushil',
  portraitUrl: MEDIA_ASSETS.advisorPortrait,
  privacyNoticeVersion: DPDP_NOTICE_VERSION,
  updatedAt: new Date().toISOString(),
};

export const INITIAL_TESTIMONIALS: TestimonialRecord[] = [
  {
    id: 1,
    clientName: 'Vinay Arora',
    clientContext: 'Client since 2012',
    serviceCategory: 'Health & Mediclaim',
    quoteText:
      'I have been associated with Sushil ji since 2012 for mediclaim, and it has been truly beneficial for our family. When my son was injured in Haldwani and we left at 3–4 AM, Sushil ji took full initiative and handled the hospital paperwork smoothly over phone and WhatsApp. I never felt any tension or harassment—he answers promptly, always calls back if in a meeting, and truly provides the best service.',
    videoUrl: MEDIA_ASSETS.vinayTestimonialVideo,
    permissionVerified: true,
    permissionDate: '2026-12-22',
    isPublished: true,
    createdAt: '2026-12-22T08:57:00.000Z',
  },
  {
    id: 2,
    clientName: 'Sanjay Chauhan',
    clientContext: 'Delhi · Businessman · Client since 2011–12',
    serviceCategory: 'Health & Mediclaim',
    quoteText:
      'I have been associated with Sushil Madan since 2011–12 for my family’s health insurance and mediclaim. Once, when the hospital made a paperwork error writing positive as negative, Sushil ji came from Noida at 10–10:30 at night, spoke directly with the insurer and hospital, and ensured I received every rupee. With the add-on he recommended, we later paid zero hospital bill.',
    videoUrl: MEDIA_ASSETS.sanjayTestimonialVideo,
    permissionVerified: true,
    permissionDate: '2026-12-23',
    isPublished: true,
    createdAt: '2026-12-23T02:05:00.000Z',
  },
];

export const INITIAL_ARTICLES: ArticleRecord[] = [
  {
    id: 1,
    slug: 'term-vs-savings-life-insurance-explained',
    title: 'Pure Term Cover vs. Savings Policies: Reading the Difference Clearly',
    category: 'Life & LIC',
    excerpt:
      'A plain-English framework for understanding how income-replacement policies differ from long-term savings and endowment structures.',
    contentMd: `Many Indian households hold multiple life insurance policies purchased at different life stages—often without a single map showing whether the family's income is genuinely protected.

## 1. What Pure Term Insurance Is Built For
Pure term insurance focuses strictly on **financial protection**. You pay a regular premium for a chosen policy term; if an unfortunate event occurs during that term, the insurer pays the agreed sum assured to your nominee. There is typically no maturity payout if you outlive the term. Because there is no savings component, higher protection sums are generally more accessible.

## 2. What Endowment and Savings Plans Are Built For
Traditional savings, money-back, or participating endowment plans combine a life-cover component with structured long-term savings. Bonuses, when declared, depend on insurer performance and are not guaranteed unless explicitly stated in the policy schedule. Liquidity can also be constrained if exited early.

## 3. A Practical Way to Review Your Existing Portfolio
Before buying any new plan, list three facts for every existing policy:
- The **Sum Assured** (death benefit), not just the annual premium.
- The **policy term and premium-paying term**.
- The **named nominee** and whether the appointment is current.

*Educational note: This guide explains general insurance concepts only and does not recommend a specific policy or promise any return. Personalized evaluation requires reviewing your income, liabilities, dependents, and verified policy brochures.*`,
    readMinutes: 4,
    status: 'Published',
    isProductSpecific: false,
    insurerApproved: false,
    uinReference: '',
    publishedAt: '2026-10-12',
    updatedAt: '2026-10-12T10:00:00.000Z',
  },
  {
    id: 2,
    slug: 'reading-mediclaim-sub-limits-and-room-rent',
    title: 'Five Mediclaim Clauses to Check Before Hospitalisation',
    category: 'Health & Mediclaim',
    excerpt:
      'Why room-rent limits, co-payments, waiting periods, and consumables matter more at claim time than the headline sum insured.',
    contentMd: `A health insurance policy often feels identical on paper until a hospital billing desk calls for pre-authorisation. Reading five clauses early prevents unpleasant out-of-pocket surprises.

## 1. Room-Rent Capping & Proportionate Deductions
If a policy caps eligible room rent and the patient occupies a higher-category room, insurers may deduct not just the room-rent difference but a proportionate share of linked charges such as doctor visits and diagnostics.

## 2. Waiting Periods
Understand three distinct waiting timelines in your policy document:
- **Initial waiting period** (commonly 30 days for non-accidental illnesses).
- **Specific-illness waiting periods** (listed conditions with defined waiting durations).
- **Pre-existing disease (PED) waiting period** (conditions declared prior to policy inception).

## 3. Co-Payment Clauses
Some senior-citizen or city-tier policies include a mandatory co-payment—meaning the policyholder pays a fixed percentage of every admissible claim.

## 4. Non-Payable Items & Consumables
Gloves, syringes, administrative kits, and certain single-use medical items may be excluded unless explicitly covered via a rider or policy benefit.

## 5. Restoration / Recharge Benefit
Confirm whether the restoration applies to unrelated illnesses, the same illness, or only after complete exhaustion of the base sum insured.

*Educational note: Exact terms vary by insurer and policy wording (UIN). Always verify your policy schedule before hospitalisation or policy switching.*`,
    readMinutes: 5,
    status: 'Published',
    isProductSpecific: false,
    insurerApproved: false,
    uinReference: '',
    publishedAt: '2026-10-28',
    updatedAt: '2026-10-28T10:00:00.000Z',
  },
  {
    id: 3,
    slug: 'nomination-vs-legal-heirship-india',
    title: 'Why a Policy Nominee Is Not Always the Final Legal Owner',
    category: 'Succession',
    excerpt:
      'An educational overview of beneficial nominees, standard nominations, and keeping family policy records organised.',
    contentMd: `Families frequently assume that entering a name in the nominee field settles all inheritance questions automatically. Under Indian law, nomination and ultimate succession serve distinct purposes.

## 1. Standard Nomination vs. Beneficial Nomination
Under Section 39 of the Insurance Act (as amended), when immediate family members—spouse, parents, or children—are nominated on a life insurance policy, they are generally treated as **beneficial nominees** who may retain the proceeds. When a sibling, friend, or non-immediate relative is nominated, the nominee typically holds proceeds as a trustee for legal heirs.

## 2. What Families Often Overlook
- Unupdated nominations after marriage, divorce, or the passing of a parent.
- Missing policy numbers stored only inside personal email accounts.
- Mismatches between spellings on Aadhaar/PAN, bank accounts, and policy schedules.

## 3. Keeping a Simple Family Protection Register
Maintain one updated physical and encrypted digital sheet listing insurer name, policy number, policy type, nominee name, advisor contact, and key claim helpline. Share its location with at least one trusted family member.

*Important note: This article is general educational information, not legal advice. For wills, trusts, or complex estate succession, consult a qualified advocate or estate-planning professional.*`,
    readMinutes: 4,
    status: 'Published',
    isProductSpecific: false,
    insurerApproved: false,
    uinReference: '',
    publishedAt: '2026-11-08',
    updatedAt: '2026-11-08T10:00:00.000Z',
  },
  {
    id: 4,
    slug: 'claim-time-document-checklist-indian-families',
    title: 'A Calm Claim-Time Checklist for Life & Health Policies',
    category: 'Claims',
    excerpt:
      'The core paperwork every Indian household should keep reachable so claims are filed accurately and without delay.',
    contentMd: `During a medical emergency or family bereavement, searching through drawers for receipts and IDs adds needless stress. A prepared folder makes coordination dramatically smoother.

## For Planned or Emergency Health Claims
- Health card / policy schedule copy and insurer TPA helpline.
- Photo ID of the patient and primary proposer.
- Consultation notes, diagnostic reports, and prior treatment summary.
- Itemised hospital bill, payment receipts, and original discharge summary.

## For Life Insurance Claims
- Original policy bond (or duplicate bond procedure if misplaced).
- Death certificate issued by the municipal authority.
- Nominee's KYC documents and cancelled cheque / bank details.
- Medical records or police documentation only where specifically applicable.

*Tip: Never discard original discharge summaries or pharmacy bills with prescriptions until the final settlement statement is received and verified.*`,
    readMinutes: 3,
    status: 'Published',
    isProductSpecific: false,
    insurerApproved: false,
    uinReference: '',
    publishedAt: '2026-11-19',
    updatedAt: '2026-11-19T10:00:00.000Z',
  },
  {
    id: 5,
    slug: 'plain-english-indian-insurance-glossary',
    title: 'Plain-English Insurance Glossary for First-Time Buyers',
    category: 'Glossary',
    excerpt:
      'Clear definitions of Sum Assured, Rider, Grace Period, Free-Look Period, Deductible, TPA, and UIN without jargon.',
    contentMd: `## Sum Assured
The agreed financial payout defined in a life insurance policy contract (subject to policy terms and conditions).

## Free-Look Period
A statutory review window after receiving a new policy document during which a policyholder who disagrees with terms may request cancellation subject to standard deductions.

## Grace Period
Extra days granted after a premium due date to pay a renewal premium without immediate policy lapse (exact duration varies by payment mode and insurer).

## Rider
An optional add-on benefit—such as accidental protection or waiver of premium—attached to a base policy for an additional premium.

## Deductible vs. Co-Pay
A **deductible** is a fixed rupee amount paid before coverage starts (common in super top-up health plans). A **co-pay** is a fixed percentage shared on each admissible claim.

## UIN (Unique Identification Number)
The official identification code assigned by IRDAI to every approved insurance product in India. Always confirm the UIN printed on the brochure.

## TPA (Third-Party Administrator)
An IRDAI-licensed intermediary appointed by certain insurers to help process cashless and reimbursement health insurance claims.`,
    readMinutes: 4,
    status: 'Published',
    isProductSpecific: false,
    insurerApproved: false,
    uinReference: '',
    publishedAt: '2026-12-01',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 6,
    slug: 'preparing-for-your-first-family-protection-review',
    title: 'How to Prepare for a 20-Minute Family Protection Review',
    category: 'Life & LIC',
    excerpt:
      'Four simple notes to bring to your consultation so the conversation stays practical, unhurried, and completely tailored.',
    contentMd: `A good protection conversation does not start with a product brochure. It starts with understanding who depends on you and what existing safeguards are already in place.

## Four Helpful Notes to Keep Ready
1. **Your dependents and milestones**: spouse, children's education timelines, dependent parents, or family business obligations.
2. **Active loans**: home loan balance, business loans, or other commitments your family should not carry alone.
3. **Employer benefits**: group medical cover or term cover provided through work (noting that employer cover ends when you change jobs).
4. **Existing policy list**: just policy names, insurer, approximate sum insured, and renewal month—no sensitive ID scans needed for the first call.

*Privacy reminder: Never share Aadhaar, PAN, OTPs, or medical reports over unverified channels. Share documents only directly with an authorised insurer portal or verified advisor after formal onboarding.*`,
    readMinutes: 3,
    status: 'Published',
    isProductSpecific: false,
    insurerApproved: false,
    uinReference: '',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12T10:00:00.000Z',
  },
];

export function buildWhatsAppUrl(rawNumber: string, text: string): string | null {
  const digits = rawNumber.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function buildInstagramUrl(rawHandle: string): string | null {
  const cleaned = rawHandle.trim().replace(/^@+/, '').replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, '').replace(/\/+$/, '');
  if (!cleaned || !/^[A-Za-z0-9._]{1,60}$/.test(cleaned)) return null;
  return `https://www.instagram.com/${cleaned}/`;
}
