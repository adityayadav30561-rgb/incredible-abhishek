/**
 * Everything editable on the landing site lives here: links, courses, the Arjuna batch,
 * and testimonials. Replace every value marked TODO before going live.
 */

export const site = {
  name: 'Incredible Abhishek',
  short: 'Abhishek',
  tagline: 'CAPF Assistant Commandant preparation',
  description:
    'Live classes, previous-year questions and full-length tests for the UPSC CAPF Assistant Commandant exam, taught by Abhishek.',
  // Practice platform, served from its own subdomain.
  practiceUrl: 'https://practice.incredibleabhishek.com', // TODO: final domain
  // Classplus storefront, used where no course-specific link applies.
  classplusStore: 'https://classplus.app', // TODO: your Classplus store URL
  social: {
    youtube: 'https://youtube.com/@incredibleabhishek', // TODO
    telegram: 'https://t.me/incredibleabhishek', // TODO
    instagram: 'https://instagram.com/incredibleabhishek', // TODO
  },
  email: 'hello@incredibleabhishek.com', // TODO
  // Optional real screen recording for the hero, e.g. '/video/hero.mp4' (put the file in public/video/).
  // Leave null to show the built-in animated notes screen.
  heroVideo: null as string | null,
};

export type Course = {
  slug: string;
  title: string;
  summary: string;
  /** One paragraph shown at the top of the course page. */
  intro: string;
  price: number;
  /** Original price, shown struck through when set. */
  mrp?: number;
  validity: string;
  language: string;
  classplusUrl: string;
  /** What the course covers, in teaching order. */
  modules: { name: string; detail: string }[];
  includes: string[];
  /** Which lecture shows on the course page mock screen. */
  lecture: { subject: string; topic: string; board: string[] };
};

export const courses: Course[] = [
  {
    slug: 'capf-ac-foundation',
    title: 'CAPF AC Complete Foundation',
    summary: 'Paper I and Paper II from the ground up, with weekly tests and PYQ discussion after every unit.',
    intro:
      'The full course for a first attempt. Every subject in the Paper I syllabus is taught live, followed by a unit test and a discussion of the previous-year questions from that unit. Paper II writing practice runs alongside from the second month, so answer writing is a habit by exam day.',
    price: 7999, // TODO
    mrp: 11999, // TODO
    validity: 'Till CAPF AC 2027 exam',
    language: 'Hinglish',
    classplusUrl: 'https://classplus.app', // TODO
    modules: [
      { name: 'Indian Polity', detail: 'Constitution, governance, internal security provisions' },
      { name: 'History & Culture', detail: 'Modern India and the freedom struggle in depth' },
      { name: 'Geography', detail: 'Physical, Indian and border-area geography' },
      { name: 'Economy', detail: 'Concepts, budget, schemes and current economic issues' },
      { name: 'General Science', detail: 'Physics, chemistry, biology at the level CAPF asks' },
      { name: 'General Mental Ability', detail: 'Reasoning, arithmetic and data interpretation' },
      { name: 'Paper II', detail: 'Essay, report writing, comprehension, précis, grammar' },
    ],
    includes: [
      'Live lectures with recordings',
      'Class notes as PDF',
      'Weekly unit tests',
      'Paper II answer evaluation',
      'Practice platform access',
    ],
    lecture: {
      subject: 'Indian Polity',
      topic: 'Fundamental Rights · Art. 14 to 18',
      board: ['Art. 14  Equality before law', 'Art. 15  No discrimination', 'Art. 16  Equal opportunity', 'Art. 17  Untouchability abolished'],
    },
  },
  {
    slug: 'paper-2-essay-comprehension',
    title: 'Paper II: Essay & Comprehension',
    summary: 'Structured writing practice for the descriptive paper, with every answer checked and returned.',
    intro:
      'Paper II decides more final ranks than most aspirants expect. This course teaches the structure examiners look for in essays, arguments, reports and précis, then makes you write every week. Each answer is evaluated with comments, and the best ones are discussed in class.',
    price: 2999, // TODO
    mrp: 4499, // TODO
    validity: '12 months',
    language: 'English & Hindi',
    classplusUrl: 'https://classplus.app', // TODO
    modules: [
      { name: 'Essay', detail: 'Topic analysis, structure, introductions that hold attention' },
      { name: 'Argument writing', detail: 'For and against, counter-arguments, conclusions' },
      { name: 'Report writing', detail: 'Format, tone and the facts that belong in a report' },
      { name: 'Comprehension & précis', detail: 'Reading speed, summary and word limits' },
      { name: 'Grammar & usage', detail: 'The error types that repeat every year' },
    ],
    includes: ['Live writing classes', 'Weekly answer evaluation', 'Model answers', 'PYQ essays discussed'],
    lecture: {
      subject: 'Paper II',
      topic: 'Essay structure · Introductions',
      board: ['Hook: fact, quote or question', 'Context in 2 lines', 'Thesis: your stand', 'Roadmap of the essay'],
    },
  },
  {
    slug: 'pyq-test-series',
    title: 'PYQ & Full-Length Test Series',
    summary: 'Every previous-year question solved, plus full-length mocks set to the latest CAPF AC pattern.',
    intro:
      'For aspirants who have studied the syllabus and now need exam practice. Every Paper I question since 2010 is solved with explanation, topic by topic. Full-length mocks follow the current pattern, with an all-India rank and a review class after each one.',
    price: 1499, // TODO
    mrp: 2499, // TODO
    validity: 'Till CAPF AC 2027 exam',
    language: 'Hinglish',
    classplusUrl: 'https://classplus.app', // TODO
    modules: [
      { name: 'PYQ by subject', detail: 'Each subject’s questions from 2010 onwards, solved' },
      { name: 'Sectional tests', detail: 'Short timed tests on one subject at a time' },
      { name: 'Full-length mocks', detail: '125 questions, 2 hours, the real pattern' },
      { name: 'Review classes', detail: 'Live discussion of every mock' },
    ],
    includes: ['PYQ solutions with explanation', 'Full-length mocks', 'All-India rank', 'Mock review classes'],
    lecture: {
      subject: 'PYQ discussion',
      topic: 'CAPF AC 2024 · Paper I · Q 31 to 40',
      board: ['Q 34  Answer: (c)', 'Eliminate (a): Art. 19', 'Eliminate (d): DPSP', 'Trend: 3 Qs from FRs'],
    },
  },
  {
    slug: 'current-affairs-capf',
    title: 'Current Affairs for CAPF',
    summary: 'A monthly compilation and live revision of the current affairs CAPF actually asks about.',
    intro:
      'CAPF AC current affairs lean towards defence, internal security, border areas and government schemes. This course filters the month’s news to what fits that pattern, teaches it live, and tests it with a short quiz every week.',
    price: 999, // TODO
    validity: '12 months',
    language: 'Hinglish',
    classplusUrl: 'https://classplus.app', // TODO
    modules: [
      { name: 'Monthly compilation', detail: 'One PDF, filtered for CAPF relevance' },
      { name: 'Defence & security', detail: 'Exercises, deployments, agencies, policy' },
      { name: 'Schemes & reports', detail: 'Government schemes and indices that get asked' },
      { name: 'Weekly quizzes', detail: 'Short tests on the week’s topics' },
    ],
    includes: ['Monthly PDF', 'Live revision class', 'Weekly quiz'],
    lecture: {
      subject: 'Current affairs',
      topic: 'Defence exercises · November',
      board: ['Ex. Mitra Shakti: India, Sri Lanka', 'Ex. Garuda: India, France', 'Ex. Yudh Abhyas: India, USA', 'Venue + year: likely Qs'],
    },
  },
];

export const arjuna = {
  name: 'Arjuna Batch',
  target: 'CAPF AC 2027',
  // ISO date the batch starts. The countdown on the page reads from this.
  startsOn: '2027-01-15', // TODO
  seats: 'Limited seats', // TODO, e.g. '300 seats'
  price: 9999, // TODO
  mrp: 14999, // TODO
  classplusUrl: 'https://classplus.app', // TODO
  pitch:
    'A full-year batch for CAPF AC 2027. Six days of live classes a week, a test every Sunday, Paper II writing from week three, and the complete practice platform for the whole year.',
  plan: [
    { phase: 'Months 1 to 5', text: 'Paper I syllabus, subject by subject, with unit tests.' },
    { phase: 'Months 3 to 9', text: 'Paper II writing every week, evaluated and returned.' },
    { phase: 'Months 6 to 9', text: 'PYQ revision and sectional tests on weak areas.' },
    { phase: 'Last 8 weeks', text: 'Full-length mocks with all-India rank and review classes.' },
  ],
};

export type Testimonial = { quote: string; name: string; detail: string };

// TODO: replace with real student testimonials before going live. These are sample copy only.
export const testimonials: Testimonial[] = [
  {
    quote:
      'I had read Laxmikanth twice and still got polity questions wrong. The way Abhishek sir connects articles to how questions are framed is what fixed it.',
    name: 'Student name',
    detail: 'CAPF AC, written qualified',
  },
  {
    quote:
      'Paper II was my weak side. Getting every essay back with comments, week after week, is the only reason my writing improved.',
    name: 'Student name',
    detail: 'CAPF AC aspirant',
  },
  {
    quote:
      'The PYQ classes showed me which topics repeat. I stopped reading everything and started reading what gets asked.',
    name: 'Student name',
    detail: 'CAPF AC aspirant',
  },
  {
    quote:
      'Classes are recorded, so I could keep my job and still finish the syllabus. Doubts were answered the same day on Telegram.',
    name: 'Student name',
    detail: 'Working professional',
  },
  {
    quote:
      'Mock review classes were the best part. Seeing why I chose the wrong option taught me more than the right answers.',
    name: 'Student name',
    detail: 'CAPF AC, interview call',
  },
];

export const faqs = [
  {
    q: 'Where are the classes held?',
    a: 'On the Classplus app, on Android, iOS and the web. Live classes are recorded and stay available for the course validity.',
  },
  {
    q: 'What is the practice platform?',
    a: 'A separate site with MCQs, PYQs, sectional and full-length tests, sorted by year, subject and chapter. Paid students get full access with their Classplus purchase. Anyone else can sign up and use it free for three days, and earn more free days by inviting friends.',
  },
  {
    q: 'Which language are classes in?',
    a: 'Mostly Hinglish. Paper II is taught in English and Hindi, since you can write it in either.',
  },
  {
    q: 'I have a job. Can I keep up?',
    a: 'Yes. Every class is recorded, notes are shared as PDF, and tests can be taken any time during their window.',
  },
];

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
