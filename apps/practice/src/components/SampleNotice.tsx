import { isSampleBank, questions } from '../content/bank';
import { Icon } from './Icon';

const samples = questions.filter((q) => q.source === 'sample').length;

export function SampleNotice() {
  if (!samples) return null;
  return (
    <div className="notice">
      <Icon name="info" size={18} />
      {isSampleBank ? (
        <span><b>Sample bank.</b> {questions.length} placeholder questions to try the platform with. The real MCQs and PYQs replace them before launch.</span>
      ) : (
        <span><b>Partly sample.</b> The CAPF AC 2025 and 2026 papers are real, taken from UPSC. The other {samples} questions are placeholders until the full bank is added.</span>
      )}
    </div>
  );
}
