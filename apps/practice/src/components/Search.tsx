import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Empty } from './Empty';
import { chapterName, matchesSearch, qCode, questions, subjectById, pyqTag } from '../content/bank';
import { Icon } from './Icon';

/** Ctrl+K search across every question's text, statements, options and explanation. */
export function Search({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [sel, setSel] = useState(0);
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const results = useMemo(() => (text.trim().length < 2 ? [] : questions.filter((q) => matchesSearch(q, text)).slice(0, 30)), [text]);
  const open = (id: string) => {
    navigate(`/play?search=${encodeURIComponent(text.trim())}&q=${id}`);
    onClose();
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="card search-modal" onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
          if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
          if (e.key === 'Enter' && results[sel]) open(results[sel].id);
        }}>
        <div className="s-in">
          <Icon name="search" />
          <input ref={input} value={text} onChange={(e) => { setText(e.target.value); setSel(0); }} placeholder="Search questions, e.g. money bill, Plassey, monsoon" aria-label="Search questions" />
          <span className="kbd">Esc</span>
        </div>
        <div className="results">
          {text.trim().length >= 2 && results.length === 0 && <Empty compact art="search" title="No question mentions that">Try a shorter word, or the name of a chapter.</Empty>}
          {results.map((q, i) => (
            <button key={q.id} className={`res${i === sel ? ' sel' : ''}`} style={{ width: '100%', textAlign: 'left', background: 'none', border: 0 }} onMouseEnter={() => setSel(i)} onClick={() => open(q.id)}>
              <p>{q.text}{q.statements ? ` ${q.statements[0]}` : ''}</p>
              <span className="code">{qCode(q)}</span>
              <span className="chips" style={{ gridColumn: '1 / -1', marginTop: 2 }}>
                <span className="tag">{subjectById.get(q.subject)?.short} · {chapterName(q.subject, q.chapter)}</span>
                {q.source === 'pyq' && <span className="tag pyq">{pyqTag(q)}</span>}
              </span>
            </button>
          ))}
        </div>
        <div className="foot"><span><span className="kbd">↑</span> <span className="kbd">↓</span> to move</span><span><span className="kbd">Enter</span> to open</span></div>
      </div>
    </div>
  );
}
