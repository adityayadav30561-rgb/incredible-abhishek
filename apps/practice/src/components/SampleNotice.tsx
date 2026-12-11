import { isSampleBank, questions } from '../content/bank';
import { Icon } from './Icon';

export function SampleNotice() {
  if (!isSampleBank) return null;
  return (
    <div className="notice">
      <Icon name="info" size={18} />
      <span><b>Sample bank.</b> {questions.length} placeholder questions to try the platform with. The real MCQs and PYQs replace them before launch.</span>
    </div>
  );
}
