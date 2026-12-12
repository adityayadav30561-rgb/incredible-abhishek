import type { Exam, NcertBook, Section, Subject } from './types';

export const exams: Exam[] = [
  {
    id: 'capf-ac',
    name: 'CAPF AC',
    long: 'Central Armed Police Forces (Assistant Commandants) Examination',
    main: true,
    archiveFrom: 2013,
    archiveTo: 2026,
    // Paper 1, General Ability and Intelligence: 125 questions, 250 marks, 2 hours,
    // one third of a question's marks deducted for a wrong answer.
    paper: { id: 'p1', label: 'Paper 1', questions: 125, durationMin: 120, marking: { correct: 2, wrong: -2 / 3 } },
  },
  // PYQs from these are added topic by topic, never as full papers.
  { id: 'cse', name: 'CSE Prelims', long: 'Civil Services (Preliminary) Examination' },
  { id: 'cds', name: 'CDS', long: 'Combined Defence Services Examination' },
  { id: 'nda', name: 'NDA', long: 'National Defence Academy and Naval Academy Examination' },
  { id: 'cisf-ac', name: 'CISF AC', long: 'CISF Assistant Commandant (Executive) LDCE' },
  { id: 'geo', name: 'Geo-Scientist', long: 'Combined Geo-Scientist Examination' },
  { id: 'uppcs', name: 'UPPCS', long: 'UPPSC Combined State / Upper Subordinate Services Examination' },
];


/** What we know about each year's paper: when it was held and where UPSC publishes it. */
export const paperInfo: Record<number, { date: string; pdf: string; series: string }> = {
  2025: { date: '3 August 2025', series: 'A', pdf: 'https://www.upsc.gov.in/uploads/2026/07/general-ability-and-intelligence-8.pdf' },
  2026: { date: '19 July 2026', series: 'A', pdf: 'https://www.upsc.gov.in/uploads/2026/07/QP-CAPF-Exam-2026-GENERAL-ABILITY-AND-INTELLIGENCE-200726.pdf' },
};

/**
 * The six sections of the CAPF AC Paper 1 syllabus. Subjects are grouped under them on the bank page.
 */
export const sections: Section[] = [
  { id: 'polity-economy', name: 'Indian Polity and Economy' },
  { id: 'history', name: 'History of India' },
  { id: 'geography', name: 'Indian and World Geography' },
  { id: 'science', name: 'General Science' },
  { id: 'mental-ability', name: 'General Mental Ability' },
  { id: 'current', name: 'Current Events' },
];

/**
 * The subjects of Paper 1, each split into topics (`chapters`). `code` is the short tag shown on
 * question cards. Add a topic here before using it in the question bank; never rename an id in use.
 */
export const subjects: Subject[] = [
  {
    id: 'polity', name: 'Indian Polity', short: 'Polity', code: 'POL', section: 'polity-economy',
    chapters: [
      { id: 'constitution', name: 'Making and Features of the Constitution' },
      { id: 'rights-duties', name: 'Rights, Duties and Directive Principles' },
      { id: 'parliament', name: 'Parliament' },
      { id: 'executive', name: 'President and the Executive' },
      { id: 'judiciary', name: 'Judiciary' },
      { id: 'federalism', name: 'Centre, States and Local Government' },
      { id: 'bodies', name: 'Constitutional and Statutory Bodies' },
      { id: 'governance', name: 'Governance and Public Administration' },
      { id: 'human-rights', name: 'Human Rights' },
      { id: 'security', name: 'Internal and International Security' },
    ],
  },
  {
    id: 'economy', name: 'Indian Economy', short: 'Economy', code: 'ECO', section: 'polity-economy',
    chapters: [
      { id: 'basics', name: 'National Income and Growth' },
      { id: 'money-banking', name: 'Money and Banking' },
      { id: 'public-finance', name: 'Budget and Taxation' },
      { id: 'planning', name: 'Planning and Institutions' },
      { id: 'agriculture', name: 'Agriculture' },
      { id: 'industry-trade', name: 'Industry, Trade and External Sector' },
      { id: 'schemes', name: 'Schemes and the Social Sector' },
      { id: 'world-bodies', name: 'International Economic Bodies' },
    ],
  },
  {
    id: 'ancient-history', name: 'Ancient History', short: 'Ancient', code: 'ANC', section: 'history',
    chapters: [
      { id: 'prehistory', name: 'Prehistory and the Harappan Civilisation' },
      { id: 'vedic', name: 'The Vedic Age' },
      { id: 'buddhism-jainism', name: 'Buddhism and Jainism' },
      { id: 'mauryas', name: 'Mahajanapadas and the Mauryas' },
      { id: 'guptas', name: 'Post-Mauryan and Gupta Age' },
      { id: 'south', name: 'South India and the Sangam Age' },
    ],
  },
  {
    id: 'medieval-history', name: 'Medieval History', short: 'Medieval', code: 'MED', section: 'history',
    chapters: [
      { id: 'regional', name: 'Rajputs and Regional Kingdoms' },
      { id: 'sultanate', name: 'The Delhi Sultanate' },
      { id: 'vijayanagara', name: 'Vijayanagara and the Bahmanis' },
      { id: 'mughals', name: 'The Mughals' },
      { id: 'bhakti-sufi', name: 'Bhakti and Sufi Movements' },
      { id: 'marathas', name: 'The Marathas' },
    ],
  },
  {
    id: 'modern-history', name: 'Modern History', short: 'Modern', code: 'MOD', section: 'history',
    chapters: [
      { id: 'europeans', name: 'Arrival of the Europeans' },
      { id: 'company', name: 'Expansion of Company Rule' },
      { id: 'revolt-1857', name: 'The Revolt of 1857' },
      { id: 'reform', name: 'Social and Religious Reform' },
      { id: 'early-nationalism', name: 'Rise of Nationalism, 1885 to 1919' },
      { id: 'gandhian', name: 'The Gandhian Era, 1919 to 1947' },
      { id: 'post-1947', name: 'India after Independence' },
    ],
  },
  {
    id: 'art-culture', name: 'Art and Culture', short: 'Art & Culture', code: 'ART', section: 'history',
    chapters: [
      { id: 'architecture', name: 'Architecture and Sculpture' },
      { id: 'painting', name: 'Painting' },
      { id: 'performing', name: 'Music, Dance and Theatre' },
      { id: 'literature', name: 'Literature and Languages' },
      { id: 'heritage', name: 'Fairs, Festivals and Heritage' },
    ],
  },
  {
    id: 'indian-geography', name: 'Indian Geography', short: 'Indian Geo', code: 'IGE', section: 'geography',
    chapters: [
      { id: 'physiography', name: 'Physiography' },
      { id: 'drainage', name: 'Rivers and Lakes' },
      { id: 'climate', name: 'Climate and the Monsoon' },
      { id: 'soils', name: 'Soils and Vegetation' },
      { id: 'resources', name: 'Minerals, Energy and Industry' },
      { id: 'population', name: 'Population and Settlement' },
      { id: 'maps', name: 'Places, Passes and Borders' },
    ],
  },
  {
    id: 'world-geography', name: 'World and Physical Geography', short: 'World Geo', code: 'WGE', section: 'geography',
    chapters: [
      { id: 'landforms', name: 'The Earth and its Landforms' },
      { id: 'atmosphere', name: 'Atmosphere and Climate' },
      { id: 'oceans', name: 'Oceans' },
      { id: 'regions', name: 'Continents and Regions' },
      { id: 'places', name: 'Straits, Ports and Places' },
    ],
  },
  {
    id: 'physics', name: 'Physics', short: 'Physics', code: 'PHY', section: 'science',
    chapters: [
      { id: 'units', name: 'Units and Measurement' },
      { id: 'mechanics', name: 'Motion, Force and Work' },
      { id: 'matter', name: 'Properties of Matter' },
      { id: 'heat', name: 'Heat and Thermodynamics' },
      { id: 'sound-light', name: 'Sound and Light' },
      { id: 'electricity', name: 'Electricity and Magnetism' },
      { id: 'modern-physics', name: 'Modern Physics' },
    ],
  },
  {
    id: 'chemistry', name: 'Chemistry', short: 'Chemistry', code: 'CHE', section: 'science',
    chapters: [
      { id: 'matter', name: 'Matter and its Nature' },
      { id: 'atoms', name: 'Atoms and the Periodic Table' },
      { id: 'reactions', name: 'Acids, Bases and Reactions' },
      { id: 'metals', name: 'Metals and Non-metals' },
      { id: 'carbon', name: 'Carbon and its Compounds' },
      { id: 'everyday', name: 'Chemistry in Everyday Life' },
    ],
  },
  {
    id: 'biology', name: 'Biology', short: 'Biology', code: 'BIO', section: 'science',
    chapters: [
      { id: 'cell', name: 'Cells and Genetics' },
      { id: 'plants', name: 'The Plant Kingdom' },
      { id: 'animals', name: 'The Animal Kingdom' },
      { id: 'human-body', name: 'The Human Body' },
      { id: 'nutrition', name: 'Nutrition and Diseases' },
      { id: 'biotech', name: 'Biotechnology' },
    ],
  },
  {
    id: 'environment', name: 'Environment and Ecology', short: 'Environment', code: 'ENV', section: 'science',
    chapters: [
      { id: 'ecology', name: 'Ecosystems and Biodiversity' },
      { id: 'climate-change', name: 'Climate Change and Pollution' },
      { id: 'conservation', name: 'Conservation and Protected Areas' },
      { id: 'agreements', name: 'Environmental Laws and Agreements' },
    ],
  },
  {
    id: 'sci-tech', name: 'Science and Technology', short: 'Sci & Tech', code: 'SNT', section: 'science',
    chapters: [
      { id: 'space', name: 'Space' },
      { id: 'defence-tech', name: 'Defence Technology' },
      { id: 'it', name: 'IT and Communication' },
      { id: 'energy', name: 'Nuclear and Energy' },
    ],
  },
  {
    id: 'reasoning', name: 'Reasoning', short: 'Reasoning', code: 'RSN', section: 'mental-ability',
    chapters: [
      { id: 'series', name: 'Series and Analogies' },
      { id: 'coding', name: 'Coding and Decoding' },
      { id: 'directions', name: 'Directions and Blood Relations' },
      { id: 'puzzles', name: 'Seating and Puzzles' },
      { id: 'syllogism', name: 'Statements and Syllogisms' },
      { id: 'clocks', name: 'Clocks and Calendars' },
    ],
  },
  {
    id: 'quant', name: 'Quantitative Aptitude', short: 'Quant', code: 'QNT', section: 'mental-ability',
    chapters: [
      { id: 'numbers', name: 'Numbers and Simplification' },
      { id: 'arithmetic', name: 'Percentages, Ratios and Averages' },
      { id: 'profit-interest', name: 'Profit, Loss and Interest' },
      { id: 'time-work', name: 'Time, Speed, Work and Distance' },
      { id: 'mensuration', name: 'Mensuration' },
      { id: 'data', name: 'Data Interpretation' },
    ],
  },
  {
    id: 'current', name: 'Current Events', short: 'Current Events', code: 'CUR', section: 'current',
    chapters: [
      { id: 'national', name: 'National' },
      { id: 'international', name: 'International' },
      { id: 'defence', name: 'Defence and Security' },
      { id: 'sports', name: 'Sports' },
      { id: 'awards', name: 'Awards and Honours' },
      { id: 'culture', name: 'Art, Culture and Books' },
    ],
  },
];

export const FORMAT_NAMES = {
  single: 'Single answer',
  statements: 'Statements',
  match: 'Match the lists',
  assertion: 'Assertion and reason',
} as const;

export const DIFFICULTY_NAMES = { 1: 'Easy', 2: 'Moderate', 3: 'Hard' } as const;

/**
 * NCERT books from Class 9 to 12 that CAPF AC draws on. Each question tagged to a book names its
 * chapter number and title, so a book's chapters appear as its questions are added.
 */
export const ncertBooks: NcertBook[] = [
  { id: '9-history', cls: 9, area: 'History', title: 'India and the Contemporary World I' },
  { id: '9-geography', cls: 9, area: 'Geography', title: 'Contemporary India I' },
  { id: '9-polity', cls: 9, area: 'Political Science', title: 'Democratic Politics I' },
  { id: '9-economics', cls: 9, area: 'Economics', title: 'Economics' },
  { id: '9-science', cls: 9, area: 'Science', title: 'Science' },
  { id: '10-history', cls: 10, area: 'History', title: 'India and the Contemporary World II' },
  { id: '10-geography', cls: 10, area: 'Geography', title: 'Contemporary India II' },
  { id: '10-polity', cls: 10, area: 'Political Science', title: 'Democratic Politics II' },
  { id: '10-economics', cls: 10, area: 'Economics', title: 'Understanding Economic Development' },
  { id: '10-science', cls: 10, area: 'Science', title: 'Science' },
  { id: '11-history', cls: 11, area: 'History', title: 'Themes in World History' },
  { id: '11-geography-physical', cls: 11, area: 'Geography', title: 'Fundamentals of Physical Geography' },
  { id: '11-geography-india', cls: 11, area: 'Geography', title: 'India: Physical Environment' },
  { id: '11-polity-constitution', cls: 11, area: 'Political Science', title: 'Indian Constitution at Work' },
  { id: '11-polity-theory', cls: 11, area: 'Political Science', title: 'Political Theory' },
  { id: '11-economics', cls: 11, area: 'Economics', title: 'Indian Economic Development' },
  { id: '11-art', cls: 11, area: 'Art and Culture', title: 'An Introduction to Indian Art, Part I' },
  { id: '11-physics-1', cls: 11, area: 'Science', title: 'Physics, Part I' },
  { id: '11-physics-2', cls: 11, area: 'Science', title: 'Physics, Part II' },
  { id: '11-chemistry-1', cls: 11, area: 'Science', title: 'Chemistry, Part I' },
  { id: '11-chemistry-2', cls: 11, area: 'Science', title: 'Chemistry, Part II' },
  { id: '11-biology', cls: 11, area: 'Science', title: 'Biology' },
  { id: '12-history-1', cls: 12, area: 'History', title: 'Themes in Indian History, Part I' },
  { id: '12-history-2', cls: 12, area: 'History', title: 'Themes in Indian History, Part II' },
  { id: '12-history-3', cls: 12, area: 'History', title: 'Themes in Indian History, Part III' },
  { id: '12-geography-human', cls: 12, area: 'Geography', title: 'Fundamentals of Human Geography' },
  { id: '12-geography-india', cls: 12, area: 'Geography', title: 'India: People and Economy' },
  { id: '12-polity-world', cls: 12, area: 'Political Science', title: 'Contemporary World Politics' },
  { id: '12-polity-india', cls: 12, area: 'Political Science', title: 'Politics in India since Independence' },
  { id: '12-economics-macro', cls: 12, area: 'Economics', title: 'Introductory Macroeconomics' },
  { id: '12-economics-micro', cls: 12, area: 'Economics', title: 'Introductory Microeconomics' },
  { id: '12-physics-1', cls: 12, area: 'Science', title: 'Physics, Part I' },
  { id: '12-physics-2', cls: 12, area: 'Science', title: 'Physics, Part II' },
  { id: '12-chemistry-1', cls: 12, area: 'Science', title: 'Chemistry, Part I' },
  { id: '12-chemistry-2', cls: 12, area: 'Science', title: 'Chemistry, Part II' },
  { id: '12-biology', cls: 12, area: 'Science', title: 'Biology' },
];
