// Works on HTTPS and local HTTP installations. Reports success only after a successful copy.
export async function copyText(text, { navigator: nav = globalThis.navigator, document: doc = globalThis.document } = {}) {
  if (nav?.clipboard?.writeText) {
    try { await nav.clipboard.writeText(text); return true; } catch { /* Fall back when permission is denied. */ }
  }
  const active = doc.activeElement;
  const selection = doc.getSelection?.();
  const ranges = selection ? Array.from({length: selection.rangeCount}, (_,index) => selection.getRangeAt(index).cloneRange()) : [];
  const input = doc.createElement('textarea'); input.value = text; input.readOnly = true;
  input.style.cssText = 'position:fixed;left:0;top:0;opacity:0;width:1px;height:1px;pointer-events:none';
  doc.body.append(input);
  try { input.focus({preventScroll:true}); input.select(); return doc.execCommand?.('copy') === true; }
  catch { return false; }
  finally {
    input.remove(); active?.focus?.({preventScroll:true});
    if (selection) { selection.removeAllRanges(); for (const range of ranges) selection.addRange(range); }
  }
}
