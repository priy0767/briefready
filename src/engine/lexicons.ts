import type { QuestionPriority, SlotKey } from '../types/brief';

export interface VagueTermRule {
  pattern: RegExp;
  slot: SlotKey;
  category: string;
  shortTag: string;
  reason: string;
  risk: string;
  questionPrompt: string;
  priority: QuestionPriority;
}

export interface DeliverableRule {
  pattern: RegExp;
  slot: SlotKey;
  category: string;
  normalize?: (matchText: string) => string;
}

export interface CompletenessSlotSpec {
  slot: SlotKey;
  label: string;
  description: string;
  questionPrompt: string;
  priority: QuestionPriority;
  requiredForReadiness: boolean;
}

/**
 * Core 7+ decision slots checked for every pasted project request.
 * Any slot without a verified Confirmed span defaults strictly to "To be confirmed".
 */
export const COMPLETENESS_SLOTS: CompletenessSlotSpec[] = [
  {
    slot: 'deliverables',
    label: 'Core Deliverables & Pages',
    description: 'Exact pages, screens, or outputs to be delivered',
    questionPrompt: 'Which exact pages, screens, or deliverables should be included in scope?',
    priority: 'P0',
    requiredForReadiness: true,
  },
  {
    slot: 'timeline',
    label: 'Target Deadline / Launch Date',
    description: 'Concrete launch date or milestone schedule',
    questionPrompt: 'What exact target date do you need the project live or handed over?',
    priority: 'P0',
    requiredForReadiness: true,
  },
  {
    slot: 'contentOwner',
    label: 'Content & Photo Assets',
    description: 'Who provides text copy, product photos, and branding files',
    questionPrompt: 'Will you provide all text copy, photos, and logo assets, or should we create them?',
    priority: 'P0',
    requiredForReadiness: true,
  },
  {
    slot: 'pageCount',
    label: 'Total Page / Screen Count',
    description: 'Confirmed count or boundary of pages/screens',
    questionPrompt: 'Do you need any other pages or screens beyond what was mentioned (e.g., About, Contact, Policy)?',
    priority: 'P1',
    requiredForReadiness: true,
  },
  {
    slot: 'hostingDomain',
    label: 'Domain & Hosting Setup',
    description: 'Where the project will be deployed and who owns the domain',
    questionPrompt: 'Do you already have a domain and hosting account, or should we include deployment setup?',
    priority: 'P1',
    requiredForReadiness: true,
  },
  {
    slot: 'budget',
    label: 'Budget & Commercial Terms',
    description: 'Approved budget range or payment structure',
    questionPrompt: 'What budget range have you allocated for this project?',
    priority: 'P1',
    requiredForReadiness: true,
  },
  {
    slot: 'definitionOfDone',
    label: 'Definition of Done',
    description: 'Final acceptance criteria, testing sign-off, and handover format',
    questionPrompt: 'What counts as final sign-off (e.g., live deployment, mobile testing, source code handover, revision limit)?',
    priority: 'P2',
    requiredForReadiness: true,
  },
];

/**
 * Curated lexicon of subjective, unquantified, or scope-trap words.
 */
export const VAGUE_TERM_RULES: VagueTermRule[] = [
  // Timeline vagueness
  {
    pattern: /\bASAP\b/gi,
    slot: 'timeline',
    category: 'Undefined deadline',
    shortTag: 'vague timeline',
    reason: 'Undefined deadline (needs exact date)',
    risk: 'Client may expect delivery in 48 hours while builder assumes 2 weeks',
    questionPrompt: 'What exact date do you need the project live ("ASAP" is open-ended)?',
    priority: 'P0',
  },
  {
    pattern: /\b(quickly|fast|urgently|urgent|soon|right away|immediately|at the earliest|shortly|quick turnaround)\b/gi,
    slot: 'timeline',
    category: 'Vague timeline',
    shortTag: 'vague timeline',
    reason: 'Subjective speed without a calendar deadline',
    risk: 'Mismatch on delivery expectations and rush-fee boundaries',
    questionPrompt: 'Could you share a specific target launch date instead of a general timeframe?',
    priority: 'P0',
  },
  {
    pattern: /\b(in a few days|next week sometime|whenever possible|as soon as possible)\b/gi,
    slot: 'timeline',
    category: 'Vague timeline',
    shortTag: 'vague timeline',
    reason: 'Non-specific delivery window',
    risk: 'Cannot lock sprint milestones without an agreed date',
    questionPrompt: 'Which exact date works best as our target delivery milestone?',
    priority: 'P0',
  },
  // Style & aesthetic subjectivity
  {
    pattern: /\b(modern|sleek|clean|minimalist|minimal|aesthetic|premium|stunning|polished|fresh|eye-catching|attractive|nice|cool|catchy|good-looking|professional)\b/gi,
    slot: 'style',
    category: 'Subjective style',
    shortTag: 'subjective style',
    reason: 'Subjective style (needs reference links)',
    risk: 'Endless visual revision loops when taste is undefined',
    questionPrompt: 'Could you share 2–3 reference sites or examples showing the exact visual style you have in mind?',
    priority: 'P1',
  },
  // Scope / complexity ambiguity
  {
    pattern: /\b(simple|basic|easy to use|user-friendly|intuitive|lightweight|standard|normal)\b/gi,
    slot: 'features',
    category: 'Unquantified complexity',
    shortTag: 'unclear scope',
    reason: 'Unquantified complexity or usability goal',
    risk: 'Client and builder often disagree on what counts as "simple" or "standard"',
    questionPrompt: 'Which exact user actions must be supported so we agree on what "simple" includes?',
    priority: 'P1',
  },
  {
    pattern: /\b(etc\.?|and more|stuff like that|all the usual|similar features|and so on)\b/gi,
    slot: 'deliverables',
    category: 'Open-ended scope',
    shortTag: 'open-ended scope',
    reason: 'Open-ended placeholder hiding unlisted features',
    risk: 'Direct source of mid-project scope creep',
    questionPrompt: 'Could you list every remaining feature explicitly so nothing gets left out of the estimate?',
    priority: 'P0',
  },
  {
    pattern: /\b(like uber|like amazon|like airbnb|like zomato|like swiggy|like instagram|like shopify)\b/gi,
    slot: 'features',
    category: 'Broad comparison',
    shortTag: 'broad benchmark',
    reason: 'Enterprise product benchmark without feature boundaries',
    risk: 'Massive scope mismatch between MVP expectations and enterprise parity',
    questionPrompt: 'Which 2–3 specific workflows from that reference app are essential for version 1?',
    priority: 'P0',
  },
  // Budget ambiguity
  {
    pattern: /\b(cheap|affordable|budget-friendly|reasonable price|low cost|best price|flexible budget|not too expensive)\b/gi,
    slot: 'budget',
    category: 'Unquantified budget',
    shortTag: 'unclear budget',
    reason: 'Relative pricing term without a numeric range',
    risk: 'Wasted quoting effort if expectations differ by 3x–5x',
    questionPrompt: 'What numeric budget range are you targeting so we can scope options accordingly?',
    priority: 'P1',
  },
  // Non-functional buzzwords
  {
    pattern: /\b(seo[- ]?friendly|scalable|fast[- ]?loading|high[- ]?converting|robust|world[- ]?class)\b/gi,
    slot: 'definitionOfDone',
    category: 'Unmeasured quality metric',
    shortTag: 'unmeasured metric',
    reason: 'Unmeasured non-functional requirement',
    risk: 'No objective test to prove completion at handover',
    questionPrompt: 'How should we measure or verify that requirement at handover (e.g., meta tags, Lighthouse score)?',
    priority: 'P2',
  },
];

/**
 * Curated explicit deliverable & feature patterns.
 * Every match uses its exact substring from rawText via RegExp.exec.
 */
export const DELIVERABLE_PATTERNS: DeliverableRule[] = [
  // Multi-word concrete deliverables (ordered longest/most specific first)
  {
    pattern: /\bwhatsapp\s+order\s+button\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\bwhatsapp\s+(chat|order|inquiry|contact)?\s*(button|widget|integration)\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\b(menu|about|contact|home|pricing|faq|services|doctors|gallery|portfolio|checkout|blog|testimonials|reviews|privacy|terms)\s+page\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\b(photo|image|product)\s+gallery\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\b(appointment|table|slot|room|event)\s+booking\s*(form|system|page|widget)?\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\b(contact|inquiry|lead|signup|registration|feedback)\s+form\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\b(product|service|course)\s+(catalog|catalogue|listing|pages?)\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\b(shopping\s+cart|add\s+to\s+cart|checkout\s+flow|order\s+tracking|order\s+management)\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\b(razorpay\s+upi|razorpay|stripe|paypal|upi\s+payments?|payment\s+gateway|online\s+payments?)\b/gi,
    slot: 'features',
    category: 'Confirmed Feature',
  },
  {
    pattern: /\b(user\s+login|login\s+and\s+signup|authentication|role-based\s+access|admin\s+dashboard|admin\s+panel|analytics\s+dashboard|customer\s+portal)\b/gi,
    slot: 'features',
    category: 'Confirmed Feature',
  },
  {
    pattern: /\b(landing\s+page|online\s+store|e-commerce\s+store|web\s+app|mobile\s+app|ios\s+app|android\s+app|rest\s+api|cms|crm)\b/gi,
    slot: 'deliverables',
    category: 'Confirmed Deliverable',
  },
  {
    pattern: /\b(search\s+bar|product\s+filters?|pdf\s+export|csv\s+export|email\s+notifications?|push\s+notifications?|dark\s+mode|google\s+maps\s+embed|instagram\s+feed|newsletter\s+signup|live\s+chat)\b/gi,
    slot: 'features',
    category: 'Confirmed Feature',
  },
];

/**
 * Explicit structured-fact extractors for non-deliverable slots.
 */
export const STRUCTURED_SLOT_PATTERNS: Array<{
  slot: SlotKey;
  category: string;
  pattern: RegExp;
}> = [
  // Page / screen count
  {
    slot: 'pageCount',
    category: 'Confirmed Scope Size',
    pattern: /\b(\d{1,2}[- ]?pages?|single[- ]?page|one[- ]?page|multi[- ]?page|\d{1,2}[- ]?screens?)\b/gi,
  },
  // Concrete calendar dates or quantified durations
  {
    slot: 'timeline',
    category: 'Confirmed Timeline',
    pattern: /\b(?:by|before|on|deadline(?:\s+is)?:?|launch(?:\s+date|\s+deadline)?(?:\s+is)?:?)\s+(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/gi,
  },
  {
    slot: 'timeline',
    category: 'Confirmed Timeline',
    pattern: /\b(?:within|in)\s+\d{1,2}\s+(?:days?|weeks?|months?)\b/gi,
  },
  // Concrete budget amounts
  {
    slot: 'budget',
    category: 'Confirmed Budget',
    pattern: /(?:budget(?:\s+is|\s+of)?\s+(?:around\s+|about\s+)?|around\s+)?(?:₹|Rs\.?\s*|INR\s*|\$|USD\s*|€|£)\s?\d[\d,]*(?:\s*[-–to]+\s*(?:₹|Rs\.?\s*|INR\s*|\$|USD\s*|€|£)?\s?\d[\d,]*)?(?:\s*(?:k|K|USD|INR|EUR|GBP))?/gi,
  },
  // Content / photo / copy ownership
  {
    slot: 'contentOwner',
    category: 'Confirmed Content Owner',
    pattern: /\b(?:we|i|client|our\s+team)\s+(?:will|can|already)\s+(?:provide|supply|send|share|have)\s+(?:all\s+)?[^.;\n]{4,75}(?:photos?|images?|copy|text|content|bios?|logo|assets?|google\s+drive)[^.;\n]{0,30}/gi,
  },
  // Hosting & domain setup
  {
    slot: 'hostingDomain',
    category: 'Confirmed Hosting & Domain',
    pattern: /\b(?:deploy(?:ed)?\s+on|host(?:ed)?\s+on|using\s+our\s+(?:existing\s+)?)[^.;\n]{3,60}(?:vercel|netlify|aws|godaddy|namecheap|cloudflare|domain|server|shopify|wordpress|hostinger)[^.;\n]{0,30}/gi,
  },
  // Technical, platform & scope constraints (e.g. "no WordPress", "mobile-only", "must use React")
  {
    slot: 'constraints',
    category: 'Confirmed Constraint',
    pattern: /\b(?:no|without|avoid|do\s+not\s+use|don't\s+use|cannot\s+use|must\s+not\s+use)\s+(?:wordpress|wix|squarespace|shopify|webflow|joomla|php|jquery|backend|database|login|sign[- ]?up|third[- ]?party\s+plugins?|external\s+apis?|paid\s+plugins?|cookies|tracking|animations)\b/gi,
  },
  {
    slot: 'constraints',
    category: 'Confirmed Constraint',
    pattern: /\b(?:mobile[- ]?only|desktop[- ]?only|mobile[- ]?first|static\s+site\s+only|offline[- ]?first|zero\s+backend|no\s+integrations?\s+required|client[- ]?side\s+only|single[- ]?language|bilingual(?:\s+[a-z]+\s+and\s+[a-z]+)?|wcag\s+(?:a|aa|aaa)|gdpr\s+compliant)\b/gi,
  },
  {
    slot: 'constraints',
    category: 'Confirmed Constraint',
    pattern: /\b(?:must\s+(?:use|be\s+built\s+(?:with|in)|support)|built\s+(?:with|in|using)|only\s+(?:use|in))\s+(?:react|next\.?js|vue|angular|svelte|typescript|tailwind(?:\s+css)?|python|fastapi|node\.?js|postgres(?:ql)?|sqlite|static\s+html|chrome|safari|ios|android|english\s+and\s+[a-z]+)(?:\s*(?:,|and|\+)\s*(?:react|next\.?js|typescript|tailwind(?:\s+css)?|fastapi|node\.?js|postgres(?:ql)?|sqlite|ios|android|hindi|spanish|french|russian))?/gi,
  },
  // Explicit role splits & responsibilities (e.g. "developer handles SEO", "client manages hosting")
  {
    slot: 'responsibilities',
    category: 'Confirmed Responsibility',
    pattern: /\b(?:developer|dev\s+team|freelancer|builder|agency|designer|client|our\s+team|your\s+team|you|we|i)\s+(?:will\s+)?(?:handles?|manages?|owns?|takes?\s+care\s+of|is\s+responsible\s+for|are\s+responsible\s+for|will\s+be\s+responsible\s+for|sets?\s+up|configures?)\s+[a-z0-9][a-z0-9\s\-\/+&]{2,55}?(?=[.,;\n]|\s+(?:and\s+(?:the\s+)?(?:developer|dev\s+team|freelancer|builder|agency|designer|client|our\s+team|your\s+team|you|we|i)\b)|$)/gi,
  },
  {
    slot: 'responsibilities',
    category: 'Confirmed Responsibility',
    pattern: /\b(?:designer|client|developer|freelancer|agency)\s+(?:will\s+)?(?:provides?|supplies?|delivers?|hands?\s+over)\s+(?:the\s+|all\s+)?(?:figma(?:\s+(?:files?|designs?|mockups?))?|wireframes?|mockups?|brand\s+guidelines?|api\s+(?:keys?|docs?)|source\s+code|documentation)\b/gi,
  },
  // Definition of done / acceptance criteria
  {
    slot: 'definitionOfDone',
    category: 'Confirmed Definition of Done',
    pattern: /\b(?:done\s+means|acceptance\s+criteria:?|sign[- ]?off\s+(?:requires|means)|handover\s+includes)[^.\n]{6,120}/gi,
  },
  {
    slot: 'definitionOfDone',
    category: 'Confirmed Definition of Done',
    pattern: /\b(?:responsive\s+on\s+mobile\s+and\s+desktop|github\s+source\s+code\s+handed\s+over|\d+\s+rounds?\s+of\s+revisions?)\b/gi,
  },
];
