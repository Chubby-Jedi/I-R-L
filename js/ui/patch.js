// Draws a screen again by changing only what is different. Everything that stayed the same keeps its element: its picture is not loaded or painted
// twice, its animation goes on, and a button stays the button that is being pressed.
// Every element remembers the piece of the page it was made from (`made`), so what the game itself added later, a class or a finished picture, is never mistaken for a difference.
const made = new WeakMap(), WHOLE = new Set(['CANVAS', 'IMG', 'svg', 'SELECT', 'TEXTAREA']);
const nameOf = n => n.nodeType !== 1 ? '' : n.id || (n.dataset.row ?? '') + '|' + (n.dataset.act ?? '') + '|' + (n.dataset.id ?? '') + '|' + (n.dataset.key ?? '') + '|' + (n.getAttribute('href') ?? '');
const alike = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || !WHOLE.has(a.nodeName) && nameOf(a) === nameOf(b));
function remember(el, from) { made.set(el, from); for (let a = el.firstChild, b = from.firstChild; a && b; a = a.nextSibling, b = b.nextSibling) remember(a, b); }
const fresh = from => { const el = document.importNode(from, true); remember(el, from); return el; };
// A switch or a list shows what the save says, also when nothing around it changed.
function settle(el) { for (const x of el.matches('input,select,option') ? [el] : el.querySelectorAll('input,option')) if (x.nodeName === 'OPTION') { if (x.selected !== x.defaultSelected && x.closest('select')?.querySelector('option[selected]')) x.selected = x.defaultSelected; } else if (['checkbox', 'radio'].includes(x.type)) x.checked = x.defaultChecked; }
function attributes(el, was, now) {
  for (const { name } of [...was.attributes]) if (!now.hasAttribute(name)) el.removeAttribute(name);
  for (const { name, value } of now.attributes) if (was.getAttribute(name) !== value) { el.setAttribute(name, value); if (name === 'value' && el !== document.activeElement) el.value = value; }
}
function children(box, now) {
  const left = new Set(box.childNodes), want = [...now.childNodes], picks = new Array(want.length), list = [...box.childNodes];
  // First what stayed exactly the same, in place or a little further on, then what only changed.
  let at = 0; const same = (el, n) => !touched.has(el) && made.get(el)?.isEqualNode(n);
  want.forEach((n, i) => { while (at < list.length && !left.has(list[at])) at++; let k = at; if (!same(list[k], n)) { k = -1; if (n.nodeType === 1) for (let j = at + 1; j < list.length; j++) if (left.has(list[j]) && same(list[j], n)) { k = j; break; } } if (k >= 0) { picks[i] = [list[k], true]; left.delete(list[k]); } });
  const rest = [...left]; want.forEach((n, i) => { if (picks[i]) return; const k = rest.findIndex(el => made.has(el) && alike(made.get(el), n)); if (k >= 0) { picks[i] = [rest[k], false]; left.delete(rest[k]); rest.splice(k, 1); } });
  for (const el of left) el.remove();
  let next = box.firstChild;
  want.forEach((n, i) => {
    const [el, equal] = picks[i] ?? [fresh(n), true];
    if (el === next) next = next.nextSibling; else box.insertBefore(el, next);
    if (!picks[i]) return; if (equal) { if (el.nodeType === 1) settle(el); return; }
    if (el.nodeType !== 1) el.data = n.data; else { touched.delete(el); attributes(el, made.get(el), n); children(el, n); } made.set(el, n);
  });
}
// A list inside a screen can be drawn on its own, as while someone types in a search. What the screen remembers about that list is then out of date,
// so everything around it is looked at again the next time, and never taken for unchanged.
const touched = new WeakSet();
export function patch(box, html) { for (let a = box; a; a = a.parentElement) touched.add(a); const t = document.createElement('template'); t.innerHTML = html; children(box, t.content); }
