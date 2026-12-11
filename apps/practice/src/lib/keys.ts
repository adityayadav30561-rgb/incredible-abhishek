/**
 * Whether a page-wide keyboard shortcut should leave this key press alone: the student is typing
 * in a field, holds a modifier (Ctrl+C is copy, not option C), or presses Enter or Space on a
 * focused control, which then acts by itself (an answer option takes Space; Enter goes on to
 * the shortcut, so click an option and press Enter checks it). Without the last check Enter on a focused "Next"
 * button would move two questions.
 */
export function ignoreShortcut(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return true;
  const el = e.target instanceof HTMLElement ? e.target : null;
  if (!el) return false;
  if (el.isContentEditable || el.closest('input, textarea, select, [contenteditable]')) return true;
  if (e.key === ' ' && el.closest('[role="radio"]')) return true;
  if ((e.key === 'Enter' || e.key === ' ') && el.closest('button, a, [role="checkbox"], [role="tab"], summary')) return true;
  return false;
}
