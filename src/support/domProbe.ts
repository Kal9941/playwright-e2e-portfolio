/**
 * In-page DOM probe shared by the failure trace (`failureTrace.ts`) and the
 * inspection helpers (`inspector.ts`). Port of `describe`/`recortadoPor` from
 * cypress-enterprise-suite `traceFalha.js`, plus the reason an element is hidden.
 *
 * `probeElement` runs inside the browser through `locator.evaluate`, so it must be
 * self-contained: no imports, no closures over module scope.
 */
export interface ElementProbe {
  tag: string;
  testId?: string;
  role?: string;
  ariaLabel?: string;
  ariaHidden?: string;
  text: string;
  rect: { x: number; y: number; w: number; h: number };
  inViewport: boolean;
  display: string;
  visibility: string;
  opacity: string;
  pointerEvents: string;
  position: string;
  transform: string;
  disabled: boolean;
  isFocused: boolean;
  /** Why a human would not see/reach the element, from the element up to the document root. */
  hiddenReasons: string[];
  coveredBy: string | null;
  clippedBy: { ancestor: string; overflow: string }[];
  attributes: Record<string, string>;
  html: string;
}

export function probeElement(el: Element, testIdAttribute: string): ElementProbe {
  const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);
  const brief = (node: Element | null) => {
    if (!node) return '';
    const testId = node.getAttribute(testIdAttribute);
    const classes = (node.getAttribute('class') ?? '').trim().split(/\s+/).filter(Boolean).join('.');
    return `${node.tagName.toLowerCase()}${testId ? `[${testIdAttribute}=${testId}]` : ''}${classes ? `.${cut(classes, 80)}` : ''}`;
  };

  const win = el.ownerDocument.defaultView as Window;
  const css = win.getComputedStyle(el);
  const r = el.getBoundingClientRect();

  const hiddenReasons: string[] = [];
  if (r.width === 0 || r.height === 0) hiddenReasons.push(`zero size (${Math.round(r.width)}x${Math.round(r.height)})`);
  for (let node: Element | null = el; node && node !== el.ownerDocument.documentElement; node = node.parentElement) {
    const c = win.getComputedStyle(node);
    const who = node === el ? 'self' : brief(node);
    if (c.display === 'none') hiddenReasons.push(`display:none on ${who}`);
    if (c.visibility === 'hidden' || c.visibility === 'collapse') hiddenReasons.push(`visibility:${c.visibility} on ${who}`);
    if (c.opacity === '0') hiddenReasons.push(`opacity:0 on ${who}`);
    if (node.hasAttribute('hidden')) hiddenReasons.push(`hidden attribute on ${who}`);
    if (node.getAttribute('aria-hidden') === 'true') hiddenReasons.push(`aria-hidden=true on ${who}`);
    // Contradictory state: assistive tech is told the node is shown while it is not rendered.
    if (node.getAttribute('aria-hidden') === 'false' && c.display === 'none') {
      hiddenReasons.push(`aria-hidden=false but display:none on ${who} (state/render mismatch)`);
    }
    if (node.hasAttribute('inert')) hiddenReasons.push(`inert on ${who}`);
  }
  const inViewport = r.bottom > 0 && r.right > 0 && r.top < win.innerHeight && r.left < win.innerWidth;
  if (r.width > 0 && r.height > 0 && !inViewport) hiddenReasons.push(`outside the viewport (x=${Math.round(r.x)}, y=${Math.round(r.y)})`);

  const cx = Math.round(r.x + r.width / 2);
  const cy = Math.round(r.y + r.height / 2);
  const top = r.width > 0 && r.height > 0 ? el.ownerDocument.elementFromPoint(cx, cy) : null;
  const coveredBy = top && top !== el && !el.contains(top) ? brief(top) : null;

  const clippedBy: { ancestor: string; overflow: string }[] = [];
  for (let p = el.parentElement; p && p !== el.ownerDocument.documentElement && clippedBy.length < 3; p = p.parentElement) {
    const c = win.getComputedStyle(p);
    if (c.overflowX === 'visible' && c.overflowY === 'visible') continue;
    const pr = p.getBoundingClientRect();
    if (r.left < pr.left || r.right > pr.right || r.top < pr.top || r.bottom > pr.bottom) {
      clippedBy.push({ ancestor: brief(p), overflow: `${c.overflowX}/${c.overflowY}` });
    }
  }

  const attributes: Record<string, string> = {};
  for (const attr of Array.from(el.attributes)) attributes[attr.name] = cut(attr.value, 200);

  return {
    tag: el.tagName.toLowerCase(),
    testId: el.getAttribute(testIdAttribute) ?? undefined,
    role: el.getAttribute('role') ?? undefined,
    ariaLabel: el.getAttribute('aria-label') ?? undefined,
    ariaHidden: el.getAttribute('aria-hidden') ?? undefined,
    text: cut((el.textContent ?? '').trim(), 100),
    rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    inViewport,
    display: css.display,
    visibility: css.visibility,
    opacity: css.opacity,
    pointerEvents: css.pointerEvents,
    position: css.position,
    transform: css.transform,
    disabled: (el as HTMLButtonElement).disabled === true || el.getAttribute('aria-disabled') === 'true',
    isFocused: el.ownerDocument.activeElement === el,
    hiddenReasons,
    coveredBy,
    clippedBy,
    attributes,
    html: cut(el.outerHTML, 320),
  };
}
