import type { Exam, Subject } from './types';

export const exams: Exam[] = [
  {
    id: 'capf-ac',
    name: 'CAPF AC',
    // Paper 1, General Ability and Intelligence: 125 questions, 250 marks, 2 hours,
    // one third of a question's marks deducted for a wrong answer.
    paper: { label: 'Paper 1', questions: 125, durationMin: 120, marking: { correct: 2, wrong: -2 / 3 } },
  },
];

/** The CAPF AC Paper 1 syllabus. Add chapters here before using them in the question bank. */
export const subjects: Subject[] = [
  {
    id: 'polity', name: 'Indian Polity', short: 'Polity',
    chapters: [
      { id: 'constitution', name: 'Making of the Constitution' },
      { id: 'rights-duties', name: 'Rights, Duties and Directive Principles' },
      { id: 'parliament', name: 'Parliament' },
      { id: 'executive', name: 'President and Executive' },
      { id: 'judiciary', name: 'Judiciary' },
    ],
  },
  {
    id: 'economy', name: 'Indian Economy', short: 'Economy',
    chapters: [
      { id: 'money-banking', name: 'Money and Banking' },
      { id: 'public-finance', name: 'Budget and Taxation' },
      { id: 'planning', name: 'Planning and Institutions' },
    ],
  },
  {
    id: 'history', name: 'History of India', short: 'History',
    chapters: [
      { id: 'ancient', name: 'Ancient India' },
      { id: 'medieval', name: 'Medieval India' },
      { id: 'modern', name: 'Modern India and the National Movement' },
    ],
  },
  {
    id: 'geography', name: 'Indian and World Geography', short: 'Geography',
    chapters: [
      { id: 'india-physical', name: 'Physical Geography of India' },
      { id: 'resources', name: 'Soils and Resources' },
      { id: 'world', name: 'World Geography' },
    ],
  },
  {
    id: 'science', name: 'General Science', short: 'Science',
    chapters: [
      { id: 'physics', name: 'Physics' },
      { id: 'chemistry', name: 'Chemistry' },
      { id: 'biology', name: 'Biology' },
    ],
  },
  {
    id: 'mental-ability', name: 'General Mental Ability', short: 'Mental Ability',
    chapters: [
      { id: 'series', name: 'Series and Patterns' },
      { id: 'arithmetic', name: 'Arithmetic' },
      { id: 'clocks', name: 'Clocks and Calendars' },
    ],
  },
  {
    id: 'current', name: 'Current Events', short: 'Current Events',
    chapters: [
      { id: 'national', name: 'National' },
      { id: 'international', name: 'International' },
    ],
  },
];
