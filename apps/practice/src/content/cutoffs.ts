/**
 * CAPF AC cut-offs, as UPSC publishes them after each final result
 * (upsc.gov.in, Exam Documents, Cut-off Marks). Paper 1 is out of 250; the written stage
 * (Paper 1 + Paper 2) out of 450; the final stage (written + interview) out of 600.
 * A category UPSC did not list that year is left out. EWS starts in 2019.
 *
 * UPSC marks Paper 2 only for candidates who clear the Paper 1 cut-off, and the written
 * cut-off also needs a minimum in Paper 2 (25%, 50 marks, for most categories).
 */
export type Category = 'gen' | 'ews' | 'obc' | 'sc' | 'st' | 'exs';
export const CATEGORIES: { id: Category; name: string }[] = [
  { id: 'gen', name: 'General' },
  { id: 'ews', name: 'EWS' },
  { id: 'obc', name: 'OBC' },
  { id: 'sc', name: 'SC' },
  { id: 'st', name: 'ST' },
  { id: 'exs', name: 'Ex-servicemen' },
];

type Row = Partial<Record<Category, number>>;
export type Cutoff = { year: number; paper1: Row; written: Row; final: Row; pdf: string };

const U = 'https://www.upsc.gov.in/uploads/2026/';
export const cutoffs: Cutoff[] = [
  { year: 2025, pdf: `${U}08/CAPFACs-CutOff-2025-English-100826.pdf`,
    paper1: { gen: 90.06, ews: 88.71, obc: 90.06, sc: 82.0, st: 80.65, exs: 25.54 },
    written: { gen: 173, ews: 172, obc: 173, sc: 162, st: 156, exs: 60 },
    final: { gen: 285, ews: 282, obc: 292, sc: 265, st: 260, exs: 125 } },
  { year: 2024, pdf: `${U}07/central-armed-police-forces-acs-examination-2024-1.pdf`,
    paper1: { gen: 97.44, ews: 85.34, obc: 97.44, sc: 84.68, st: 86.03, exs: 25.54 },
    written: { gen: 182, ews: 167, obc: 182, sc: 164, st: 168, exs: 66 },
    final: { gen: 311, ews: 292, obc: 308, sc: 283, st: 286, exs: 155 } },
  { year: 2023, pdf: `${U}07/central-armed-police-forces-acs-examination-2023-1.pdf`,
    paper1: { gen: 118.85, ews: 109.28, obc: 118.85, sc: 109.28, st: 103.83, exs: 26.64 },
    written: { gen: 196, ews: 189, obc: 196, sc: 186, st: 176, exs: 64 },
    final: { gen: 325, ews: 311, obc: 321, sc: 307, st: 301, exs: 159 } },
  { year: 2022, pdf: `${U}07/central-armed-police-forces-acs-examination-2022-1.pdf`,
    paper1: { gen: 135.08, ews: 135.08, obc: 135.08, sc: 120.3, st: 112.9, exs: 25.54 },
    written: { gen: 221, ews: 221, obc: 221, sc: 203, st: 196, exs: 57 },
    final: { gen: 345, ews: 329, obc: 344, sc: 313, st: 314, exs: 139 } },
  { year: 2021, pdf: `${U}07/central-armed-police-forces-acs-examination-2021-1.pdf`,
    paper1: { gen: 138.0, ews: 138.0, obc: 138.0, sc: 124.0, st: 124.66, exs: 25.34 },
    written: { gen: 226, ews: 226, obc: 226, sc: 210, st: 210, exs: 60 },
    final: { gen: 345, ews: 326, obc: 339, sc: 313, st: 318, exs: 197 } },
  { year: 2020, pdf: `${U}07/central-armed-police-forces-acs-examination-2020-1.pdf`,
    paper1: { gen: 117.34, ews: 110.0, obc: 117.34, sc: 101.34, st: 99.34, exs: 25.34 },
    written: { gen: 205, ews: 197, obc: 205, sc: 186, st: 181, exs: 59 },
    final: { gen: 325, ews: 305, obc: 319, sc: 297, st: 293, exs: 159 } },
  { year: 2019, pdf: `${U}07/central-armed-police-forces-acs-examination-2019-1.pdf`,
    paper1: { gen: 117.6, ews: 108.21, obc: 116.94, sc: 108.87, st: 102.16, exs: 26.21 },
    written: { gen: 201, ews: 191, obc: 201, sc: 196, st: 189, exs: 59 },
    final: { gen: 318, ews: 286, obc: 318, sc: 303, st: 303, exs: 159 } },
  { year: 2018, pdf: `${U}07/central-armed-police-forces-acs-examination-2018-1.pdf`,
    paper1: { gen: 95.04, obc: 93.66, sc: 78.51, st: 76.45, exs: 25.48 },
    written: { gen: 166, obc: 163, sc: 142, st: 136, exs: 58 },
    final: { gen: 282, obc: 281, sc: 255, st: 251, exs: 169 } },
  { year: 2017, pdf: `${U}07/central-armed-police-forces-assistant-commandants-examination-2017-1.pdf`,
    paper1: { gen: 123.65, obc: 123.65, sc: 111.55, st: 109.54, exs: 38.31 },
    written: { gen: 206, obc: 206, sc: 189, st: 189, exs: 84 },
    final: { gen: 316, obc: 316, sc: 295, st: 299, exs: 183 } },
  { year: 2016, pdf: `${U}07/central-armed-police-forces-assistant-commandants-examination-2016-1.pdf`,
    paper1: { gen: 114, obc: 113, sc: 97, st: 97, exs: 38 },
    written: { gen: 188, obc: 187, sc: 167, st: 166, exs: 80 },
    final: { gen: 290, obc: 288, sc: 266, st: 261, exs: 163 } },
  { year: 2015, pdf: `${U}07/central-armed-police-forces-assistant-commandants-examination-2015-1.pdf`,
    paper1: { gen: 111, obc: 110, sc: 95, st: 95, exs: 38 },
    written: { gen: 172, obc: 170, sc: 153, st: 149, exs: 68 },
    final: { gen: 275, obc: 270, sc: 251, st: 245, exs: 204 } },
  { year: 2014, pdf: `${U}07/capf-acs-examination-2014-1.pdf`,
    paper1: { gen: 115, obc: 114, sc: 101, st: 101 },
    written: { gen: 190, obc: 190, sc: 180, st: 174 },
    final: { gen: 294, obc: 296, sc: 253, st: 262 } },
  { year: 2013, pdf: `${U}07/central-armed-police-forces-acs-examination-2013-1.pdf`,
    paper1: { gen: 107, obc: 106, sc: 90, st: 91 },
    written: { gen: 171, obc: 165, sc: 151, st: 143 },
    final: { gen: 279, obc: 283, sc: 253, st: 253 } },
];
