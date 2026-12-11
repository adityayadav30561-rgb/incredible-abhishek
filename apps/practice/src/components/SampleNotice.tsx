import { isSampleBank, questions } from '../content/bank';

export function SampleNotice() {
  if (!isSampleBank) return null;
  return (
    <div className="notice">
      <b>Sample questions.</b> The bank holds {questions.length} placeholder questions to try the platform with.
      The real MCQs and PYQs replace them before launch.
    </div>
  );
}
