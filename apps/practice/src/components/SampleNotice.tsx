import { useState } from 'react';
import { isSampleBank, questions } from '../content/bank';
import { Icon } from './Icon';

const samples = questions.filter((q) => q.source === 'sample').length;
// Keyed to the count, so the notice comes back if the share of placeholders changes.
const KEY = 'ia-sample-seen';
const seen = () => { try { return localStorage.getItem(KEY) === String(samples); } catch { return false; } };

export function SampleNotice() {
  const [hidden, setHidden] = useState(seen);
  if (!samples || hidden) return null;
  const close = () => { try { localStorage.setItem(KEY, String(samples)); } catch { /* private mode */ } setHidden(true); };
  return (
    <div className="notice">
      <Icon name="info" size={18} />
      {isSampleBank ? (
        <span><b>Sample bank.</b> {questions.length} placeholder questions to try the platform with. The real MCQs and PYQs replace them before launch.</span>
      ) : (
        <span><b>Partly sample.</b> The CAPF AC 2025 and 2026 papers are real, taken from UPSC. The other {samples} questions are placeholders until the full bank is added.</span>
      )}
      <button className="notice-x" onClick={close} aria-label="Got it, hide this notice"><Icon name="x" size={16} /></button>
    </div>
  );
}
