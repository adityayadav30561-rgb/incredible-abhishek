/**
 * Everything on the site comes from here. Course details, prices and links are taken from the
 * Incredible Abhishek Classplus store (fvbkdj.courses.store) and the Ace Defence Telegram channel,
 * as of December 2026. Update this file when a course, price or link changes.
 */

export const site = {
  name: 'Incredible Abhishek',
  tagline: 'CAPF AC preparation',
  description:
    'CAPF AC preparation with Abhishek Kumar: GS Genesis for Paper 1 and Articul8 for Paper 2, on the Incredible Abhishek app.',
  // Served inside this site while in development. At launch: 'https://practice.incredibleabhishek.com'.
  practiceUrl: '/practice/',
  store: 'https://fvbkdj.courses.store',
  webLogin: 'https://web.classplusapp.com/login?orgCode=fvbkdj',
  androidApp: 'https://play.google.com/store/apps/details?id=co.arya.amitm',
  orgCode: 'FVBKDJ',
  telegram: 'https://t.me/acedefence',
  help: 'https://t.me/AceDefenceHelp',
  youtube: 'https://www.youtube.com/@IncredibleAbhishek10',
  instagram: 'https://www.instagram.com/incredibleabhishek10/',
  students: '5,000+',
};

export type Course = {
  slug: string;
  /** Name as listed on Classplus. */
  title: string;
  short: string;
  paper: string;
  exam: string;
  summary: string;
  price: number;
  mrp: number;
  validity: string;
  lectures: number;
  files: number;
  enrolled: number;
  storeUrl: string;
  /** Free preview lectures on the store page. */
  previews: { name: string; length: string }[];
  /** Course page sections, in the order the course description gives them. */
  sections: { title: string; items: string[] }[];
  notes: string[];
  mentors?: { name: string; lines: string[] }[];
};

export const courses: Course[] = [
  {
    slug: 'gs-genesis-2027',
    title: 'GS Genesis 2027 Foundation Batch',
    short: 'GS Genesis 2027',
    paper: 'Paper 1',
    exam: 'CAPF AC 2027, also useful for CDS',
    summary:
      'The Paper 1 foundation batch: newly recorded GS lectures, live active-recall sessions and research notes with current issues built in.',
    price: 3990,
    mrp: 7990,
    validity: '1 year',
    lectures: 99,
    files: 27,
    enrolled: 124,
    storeUrl: 'https://fvbkdj.courses.store/887516',
    previews: [
      { name: 'Lecture 1', length: '1:05:45' },
      { name: 'Lecture 2', length: '51:26' },
    ],
    sections: [
      {
        title: 'What you get',
        items: [
          'GS video lectures, newly and specially recorded',
          'Live active-recall sessions',
          'Class PPTs and PDFs',
          'Foundation notes (research notes), current issues included',
          'Quick revision sheets (synopsis)',
          'PYQMania booklet',
          'MCQMania booklet',
          'The Hidden Marks booklet',
          'Performance sheets',
          'One-to-one mentorship',
        ],
      },
      {
        title: 'Exclusive access',
        items: [
          'Current affairs course, PIB included',
          'Lectures on miscellaneous topics',
          'MCQ aptitude building course',
        ],
      },
    ],
    notes: [
      'All booklets and sheets are provided as PDFs. Notes are shared in the paid Telegram channel.',
      'Maths is not included yet. If it is added, batch students get it free.',
    ],
  },
  {
    slug: 'paper-2-articul8',
    title: 'Capf AC Paper 2 Articulate Batch',
    short: 'Paper 2 Articul8',
    paper: 'Paper 2',
    exam: 'CAPF AC 2027',
    summary:
      'The batch that hit 10 out of 10 questions in CAPF AC 2026. Recorded content classes plus 60+ live answer-writing lectures, from content to articulation.',
    price: 3980,
    mrp: 4980,
    validity: '1 year',
    lectures: 36,
    files: 6,
    enrolled: 125,
    storeUrl: 'https://fvbkdj.courses.store/909556',
    previews: [
      { name: 'Paper 2 overview', length: '38:33' },
      { name: 'Essay writing basics', length: '1:04:53' },
      { name: 'Strategy video', length: '37:54' },
    ],
    sections: [
      { title: 'Learning the format', items: ['Approach classes for essays, arguments, reports, comprehension and précis', 'Paper 2 Guidebook'] },
      { title: 'Content', items: ['Theme-wise, workbook-based content classes (recorded)', 'Theme-wise notes: Ranker’s Script (PDF)'] },
      { title: 'Current issues', items: ['Weekly current issues classes (recorded)', 'P2 Compass, the Paper 2 current affairs magazine (PDF)'] },
      {
        title: 'Answer writing',
        items: [
          'Answer Writing Kit',
          'Live answer writing classes',
          'Step-by-step practice: introduction, body and conclusion first, then full answers',
          'Level-wise practice questions with model answers',
        ],
      },
      { title: 'Other components', items: ['Separate argument and report writing classes', 'Précis and comprehension classes', 'Complete Paper 2 grammar classes'] },
      { title: 'Revision', items: ['Revision classes, masterclasses included', 'Paper 2 Powerhouse Book (PDF)'] },
      {
        title: 'Only here',
        items: [
          'Marks Multiplier classes (answer enrichment)',
          'Ethics and philosophical essay classes',
          'Write Anything classes',
          'Reading skills, with reading articles provided',
          'Beginner’s Kit (pre-recorded) for complete beginners',
        ],
      },
    ],
    notes: [
      'Content classes are newly recorded lectures; answer writing classes are live. 60+ live lectures in all.',
      'Test series questions and model answers are included. Mentor evaluation is part of Articul8 Plus, not this batch.',
    ],
    mentors: [
      { name: 'Abhishek Kumar', lines: ['Cleared CAPF AC three times'] },
      { name: 'Mohit Sir', lines: ['IIT Kharagpur', 'UPSC CSE Mains 2026', 'UPSC CAPF AC interview'] },
      { name: 'Pearl Khare', lines: ['IIT Gandhinagar', 'CAPF AC 2026: 162 marks in Paper 1', 'Cleared CDS multiple times (172 marks)'] },
    ],
  },
];

/** The upcoming batch. Fill in the details when it is announced; until then the site says it is coming. */
export const arjuna = {
  name: 'Arjuna Batch',
  announced: false,
  storeUrl: '' as string,
};

/** Published student reviews from the Classplus store. */
export const reviews = [
  {
    quote: 'This platform is excellent, genuinely think about students. Notes are comprehensive, classes are good. Overall, best platform for UPSC exams.',
    name: 'Rishi Kumar',
    detail: 'GS Genesis',
  },
  {
    quote: 'I watched many videos in this channel. The way sir connects the PYQs and further MCQs is very helpful to our preparation.',
    name: 'Chandu',
    detail: 'CDS and CAPF AC',
  },
  {
    quote: 'This platform is very good for new aspirants. Teaching ideas and logic are very good.',
    name: 'Abhishek Kumar Srivastav',
    detail: 'CAPF / CDS',
  },
  {
    quote: 'I’m following this channel on YouTube and it provides great content.',
    name: 'Muskan Bhamboo',
    detail: 'CAPF AC 2025',
  },
];

/** Free classes on YouTube. */
export const videos = [
  { id: 'YCGrEeFOt9c', title: 'We hit 10/10 direct questions in CAPF AC 2026' },
  { id: 'adPMFGoMj2M', title: 'Constitutional Amendments made easy · Article 368' },
  { id: 'zXGMsNpycTU', title: 'GS Genesis Geography Lecture 01 · Latitudes & Longitudes' },
  { id: 'wiZ0lzQ0Mi4', title: 'CAPF AC 2027 booklist · Paper 1 + Paper 2' },
];

export const faqs = [
  {
    q: 'Where do the classes happen?',
    a: `On the Incredible Abhishek app on Android, and on the web. On iPhone, install the Classplus app and enter the organisation code ${site.orgCode}.`,
  },
  {
    q: 'Can I see the teaching before I buy?',
    a: 'Yes. Each course has free preview lectures on its store page, and full free classes are on the YouTube channel. Please watch them and check the sample notes first: fees are non-refundable and non-transferable under Classplus policy.',
  },
  {
    q: 'Can I pay in instalments?',
    a: 'Yes, instalments are available at checkout on Classplus.',
  },
  {
    q: 'What is the practice platform?',
    a: 'A separate site with MCQs, PYQs, sectional and full-length tests, sorted by year, subject and chapter. Students of the paid batches get full access. Anyone else can sign up and use it free for three days, and earn more free days by inviting friends.',
  },
  {
    q: 'I have a question about a batch.',
    a: 'Message the team on Telegram at @AceDefenceHelp. You can also ask for a call there.',
  },
];

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
