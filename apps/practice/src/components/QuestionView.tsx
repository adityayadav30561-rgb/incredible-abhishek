import type { Question } from '../content/types';
import { formatOf } from '../content/bank';
import { Icon } from './Icon';

export const KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** The question itself: stem, numbered statements, assertion and reason, or the two lists. */
export function Stem({ q }: { q: Question }) {
  const f = formatOf(q);
  return (
    <div>
      <p className="stem">{q.text}</p>
      {q.image && <img className="q-fig" src={`${import.meta.env.BASE_URL}${q.image}`} alt="Figure for this question" />}
      {f === 'assertion' && q.statements && (
        <ol className="stmts ar">
          <li><b>Assertion (A)</b><span>{q.statements[0]}</span></li>
          <li><b>Reason (R)</b><span>{q.statements[1]}</span></li>
        </ol>
      )}
      {f !== 'assertion' && q.statements && (
        <ol className="stmts">
          {q.statements.map((s, i) => <li key={i}><span>{s}</span></li>)}
        </ol>
      )}
      {q.lists && (
        <div className="lists">
          {(['left', 'right'] as const).map((side) => (
            <div key={side}>
              <h5>{q.lists![side].title}</h5>
              <ol>
                {q.lists![side].items.map((it, i) => (
                  <li key={i}><span>{side === 'left' ? KEYS[i] + '.' : `${i + 1}.`}</span>{it}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
      {q.ask && <p className="ask">{q.ask}</p>}
    </div>
  );
}

/**
 * The options. `reveal` shows right and wrong. Options can be struck out while thinking,
 * the way you'd cross them out on the question paper.
 */
export function Options({ q, picked, reveal, struck = [], onPick, onStrike, notes }: {
  q: Question;
  picked: number | null | undefined;
  reveal: boolean;
  struck?: number[];
  onPick?: (i: number) => void;
  onStrike?: (i: number) => void;
  notes?: Record<number, string>;
}) {
  return (
    <div className="opts" role="radiogroup">
      {q.options.map((o, i) => {
        let cls = 'opt';
        if (reveal && i === q.answer) cls += ' right';
        else if (reveal && i === picked) cls += ' wrong';
        else if (!reveal && i === picked) cls += ' picked';
        if (struck.includes(i) && !reveal) cls += ' struck';
        if (!onPick || reveal) cls += ' locked';
        // The strike-out button sits beside the option, not inside it: a radio cannot hold a button.
        return (
          <div key={i} className="opt-wrap">
            <div className={cls} role="radio" aria-checked={i === picked} aria-disabled={!onPick || reveal || undefined} tabIndex={onPick && !reveal ? 0 : -1}
              onClick={() => onPick && !reveal && onPick(i)}
              onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && onPick && !reveal) { e.preventDefault(); onPick(i); } }}>
              <span className="key">{KEYS[i]}</span>
              <span className="txt">{o}</span>
              {reveal
                ? <span className="end-note">{i === q.answer ? 'Answer' : i === picked ? 'Yours' : notes?.[i] ?? ''}</span>
                : <span className={onStrike ? 'strike-space' : undefined} />}
            </div>
            {!reveal && onStrike && (
              <button className="strike" title={struck.includes(i) ? 'Bring back' : 'Strike out'} aria-label={`${struck.includes(i) ? 'Restore' : 'Strike out'} option ${KEYS[i]}`}
                onClick={() => onStrike(i)}>
                <Icon name={struck.includes(i) ? 'repeat' : 'slash'} size={16} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function Explanation({ q }: { q: Question }) {
  if (!q.explanation && !q.key) return null;
  return (
    <div className="explain">
      <h4>Explanation</h4>
      {q.explanation && <p>{q.explanation}</p>}
      {q.key === 'unofficial' && (
        <p className={`key-note${q.disputed ? ' doubt' : ''}`}>
          <Icon name={q.disputed ? 'alert' : 'info'} size={15} />
          {q.disputed
            ? 'This answer is open to doubt. UPSC has not published the official key for this paper yet; check it once they do.'
            : 'UPSC has not published the official key for this paper yet. The answer shown is worked out by Ace Defence.'}
        </p>
      )}
    </div>
  );
}
