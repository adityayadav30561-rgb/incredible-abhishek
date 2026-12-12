/** Placeholder shapes while a page chunk or data loads. Fades in after a short delay so fast loads never flash. */
export function PageSkeleton() {
  return (
    <div className="page page-loading skel-page" aria-busy="true" aria-label="Loading">
      <div className="skel skel-title" />
      <div className="skel skel-line" style={{ width: '42%' }} />
      <div className="skel-grid">
        {[0, 1, 2].map((i) => <div key={i} className="skel skel-card" />)}
      </div>
      <div className="skel skel-block" />
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="skel-chat" aria-busy="true" aria-label="Loading messages">
      {[62, 40, 75, 52].map((w, i) => (
        <div key={i} className="skel-msg">
          <div className="skel skel-avatar" />
          <div style={{ flex: 1 }}>
            <div className="skel skel-line" style={{ width: '22%' }} />
            <div className="skel skel-line" style={{ width: `${w}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
