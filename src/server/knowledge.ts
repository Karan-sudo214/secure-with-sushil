import type { LicPolicyRecord } from '../shared/licPolicies.ts';
import type { PracticeSettings } from '../shared/types.ts';

const known = (value: string) => value && !/pending verification/i.test(value);

/** Words that identify a plan in a question, e.g. "jeevan utsav" or "883". */
function isAskedAbout(plan: LicPolicyRecord, question: string): boolean {
  if (new RegExp(`\\b${plan.planNumber}\\b`).test(question)) return true;
  const name = plan.name
    .toLowerCase()
    .replace(/lic['’]s|\blic\b|\bplan\b|\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Match the first two words so variants of a plan family are all included.
  const family = name.split(' ').slice(0, 2).join(' ');
  return family.length > 4 && question.includes(family);
}

/**
 * The website's own verified facts, so the assistant quotes them instead of guessing.
 * Every plan is listed briefly; full details are added only for plans named in the question.
 */
export function buildSiteFacts(
  settings: PracticeSettings,
  plans: LicPolicyRecord[],
  question: string,
): string {
  const practice = [
    ['Practice', settings.brandName],
    ['Advisor', `${settings.advisorName}, ${settings.licenseCategory}`],
    ['Phone', settings.phoneDisplay],
    ['WhatsApp', settings.whatsappNumber && `+${settings.whatsappNumber}`],
    ['Office hours', settings.officeHours],
    ['Office address', settings.officeAddress],
    ['Email', settings.contactEmail],
    ['IRDAI licence', settings.irdaiLicenseNo],
  ]
    .filter(([, value]) => known(value))
    .map(([label, value]) => `${label}: ${value}`);

  const index = plans.map(
    (p) =>
      `- ${p.name} | Plan ${p.planNumber} | UIN ${p.uin} | ${p.category} | ${p.availabilityStatus} | checked ${p.lastVerifiedDate}`,
  );

  const asked = question.toLowerCase();
  const details = plans
    .filter((p) => isAskedAbout(p, asked))
    .slice(0, 3)
    .map((p) =>
      [
        `### ${p.name} (Plan ${p.planNumber})`,
        p.shortSummary,
        `Entry age: ${p.minEntryAge} to ${p.maxEntryAge}`,
        `Policy term: ${p.policyTerm}`,
        `Premium paying term: ${p.premiumPaymentTerm}`,
        `Sum assured: ${p.minSumAssured} to ${p.maxSumAssured}`,
        `Maturity: ${p.maturityBenefits}`,
        `Death benefit: ${p.deathBenefits}`,
        `Loan: ${p.loanFacility}`,
        `Surrender: ${p.surrenderConditions}`,
        `Riders: ${p.riders}`,
        `Limitations: ${p.limitations}`,
        `Official page: ${p.officialPageUrl}`,
      ].join('\n'),
    );

  return [
    'VERIFIED WEBSITE FACTS. You may quote these exactly; they override the rules against stating plan names or UINs. For anything not listed here, say you do not have it verified.',
    ...practice,
    'LIC plans on this website (independent guide, not official LIC; visitors should confirm with LIC):',
    ...index,
    ...details,
  ].join('\n');
}
