import { Link } from 'react-router';
import { Icon } from './Icon';

/** Switches one subject between its topic list and the full list of its questions. */
export function ViewSwitch({ subject, view }: { subject: string; view: 'topics' | 'questions' }) {
  return (
    <div className="seg view-switch" role="tablist" aria-label="View">
      <Link role="tab" aria-selected={view === 'topics'} className={view === 'topics' ? 'on' : ''} to={`/bank/s/${subject}`} replace>
        <Icon name="grid" size={15} />Topics
      </Link>
      <Link role="tab" aria-selected={view === 'questions'} className={view === 'questions' ? 'on' : ''} to={`/bank/list?subject=${subject}`} replace>
        <Icon name="list" size={15} />All questions
      </Link>
    </div>
  );
}
