import type { Exam, Subject } from './types';

export const exams: Exam[] = [
  {
    id: 'capf-ac',
    name: 'CAPF AC',
    archiveFrom: 2013,
    archiveTo: 2026,
    // Paper 1, General Ability and Intelligence: 125 questions, 250 marks, 2 hours,
    // one third of a question's marks deducted for a wrong answer.
    paper: { id: 'p1', label: 'Paper 1', questions: 125, durationMin: 120, marking: { correct: 2, wrong: -2 / 3 } },
  },
];

/**
 * The CAPF AC Paper 1 syllabus, split into chapters. `code` is the short tag shown on question
 * cards. Add a chapter here before using it in the question bank; never rename an id that is in use.
 */
export const subjects: Subject[] = [
  {
    id: 'polity', name: 'Indian Polity', short: 'Polity', code: 'POL',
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
    id: 'economy', name: 'Indian Economy', short: 'Economy', code: 'ECO',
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
    id: 'history', name: 'History of India', short: 'History', code: 'HIS',
    chapters: [
      { id: 'ancient', name: 'Ancient India' },
      { id: 'art-culture', name: 'Art and Culture' },
      { id: 'medieval', name: 'Medieval India' },
      { id: 'colonial', name: 'Company and Crown Rule' },
      { id: 'reform', name: 'Social and Religious Reform' },
      { id: 'freedom', name: 'The National Movement' },
      { id: 'post-1947', name: 'India after Independence' },
    ],
  },
  {
    id: 'geography', name: 'Indian and World Geography', short: 'Geography', code: 'GEO',
    chapters: [
      { id: 'india-physical', name: 'Physical Geography of India' },
      { id: 'drainage', name: 'Rivers, Lakes and Drainage' },
      { id: 'climate', name: 'Climate and the Monsoon' },
      { id: 'resources', name: 'Soils, Minerals and Resources' },
      { id: 'human', name: 'Population and Human Geography' },
      { id: 'world', name: 'World Physical Geography' },
      { id: 'maps', name: 'Places, Passes and Borders' },
    ],
  },
  {
    id: 'science', name: 'General Science', short: 'Science', code: 'SCI',
    chapters: [
      { id: 'physics', name: 'Physics' },
      { id: 'chemistry', name: 'Chemistry' },
      { id: 'biology', name: 'Biology' },
      { id: 'health', name: 'Human Body and Health' },
      { id: 'environment', name: 'Environment and Ecology' },
      { id: 'space-defence', name: 'Space and Defence Technology' },
      { id: 'it-biotech', name: 'IT and Biotechnology' },
    ],
  },
  {
    id: 'mental-ability', name: 'General Mental Ability', short: 'Mental Ability', code: 'GMA',
    chapters: [
      { id: 'series', name: 'Series and Analogies' },
      { id: 'coding', name: 'Coding and Decoding' },
      { id: 'directions', name: 'Directions and Blood Relations' },
      { id: 'puzzles', name: 'Seating and Puzzles' },
      { id: 'arithmetic', name: 'Percentages, Ratios and Averages' },
      { id: 'time-work', name: 'Time, Speed and Work' },
      { id: 'clocks', name: 'Clocks and Calendars' },
      { id: 'data', name: 'Data Interpretation' },
    ],
  },
  {
    id: 'current', name: 'Current Events', short: 'Current Events', code: 'CUR',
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
