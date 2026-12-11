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
    a: 'A separate site with MCQs, PYQs, sectional and full-length tests sorted by year, subject and chapter, plus spaced revision, a Paper 2 writing lab and duels. It is free for everyone while it is being built. When sign-in arrives, students of the paid batches get full access and everyone else gets a three-day trial, extended by inviting friends.',
  },
  {
    q: 'I have a question about a batch.',
    a: 'Message the team on Telegram at @AceDefenceHelp. You can also ask for a call there.',
  },
];

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

/** CAPF AC 2027 written exam, 10 am IST. Check against the UPSC calendar each year. */
export const EXAM_DATE = '2027-07-04T10:00:00+05:30';

/** The stages of the exam, from the UPSC CAPF (AC) notice. */
export const exam: { name: string; what: string; marks: number | 'qualifying'; time?: string; points: string[] }[] = [
  {
    name: 'Paper 1',
    what: 'General Ability and Intelligence',
    marks: 250,
    time: '2 hours',
    points: ['125 objective questions', 'A third of the marks cut for a wrong answer', 'Polity, economy, history, geography, science, current events and reasoning', 'In English and Hindi'],
  },
  {
    name: 'Paper 2',
    what: 'General Studies, Essay and Comprehension',
    marks: 200,
    time: '3 hours',
    points: ['Part A: essays, in English or Hindi', 'Part B: précis, comprehension, reports and arguments, in English', 'Checked only for those who clear the Paper 1 cut-off'],
  },
  {
    name: 'Physical tests',
    what: 'Physical Standards and Physical Efficiency Tests',
    marks: 'qualifying',
    points: ['Men: 100 m in 16 s, 800 m in 3 min 45 s, long jump 3.5 m, shot put (7.26 kg) 4.5 m', 'Women: 100 m in 18 s, 800 m in 4 min 45 s, long jump 3 m'],
  },
  {
    name: 'Medical',
    what: 'Medical Standards Test',
    marks: 'qualifying',
    points: ['Height, chest, eyesight and general fitness to CAPF standards', 'Review board if you are declared unfit'],
  },
  {
    name: 'Interview',
    what: 'Personality Test',
    marks: 150,
    points: ['Leadership, judgement and suitability for the forces', 'Interview marks are added to Papers 1 and 2 for the final list'],
  },
];

/** The five Central Armed Police Forces that recruit Assistant Commandants through this exam. */
export const forces: { id: 'bsf' | 'crpf' | 'cisf' | 'itbp' | 'ssb'; abbr: string; name: string; guards: string; raised: number }[] = [
  { id: 'bsf', abbr: 'BSF', name: 'Border Security Force', guards: 'India’s land borders with Pakistan and Bangladesh.', raised: 1965 },
  { id: 'crpf', abbr: 'CRPF', name: 'Central Reserve Police Force', guards: 'Internal security, counter-insurgency, and law and order during elections.', raised: 1939 },
  { id: 'cisf', abbr: 'CISF', name: 'Central Industrial Security Force', guards: 'Airports, metros, ports, power plants and government industry.', raised: 1969 },
  { id: 'itbp', abbr: 'ITBP', name: 'Indo-Tibetan Border Police', guards: 'The border with China, across the high Himalaya.', raised: 1962 },
  { id: 'ssb', abbr: 'SSB', name: 'Sashastra Seema Bal', guards: 'The open borders with Nepal and Bhutan.', raised: 1963 },
];
