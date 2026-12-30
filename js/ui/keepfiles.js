// Asks the browser to keep the game's own files, see sw.js. Purely a convenience: whatever goes wrong here, the game plays on without it.
import { ART_VERSION } from '../data/artversion.js';
const here = () => location.protocol === 'https:' && !globalThis.IRL_ART;
export function keepFiles() {
  let on = false; try { on = 'serviceWorker' in navigator && (here() || localStorage.getItem('irl.keep') === 'on'); } catch { /* storage or workers are blocked */ }
  if (!on) return;
  setTimeout(async () => {
    try {
      await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); const { active } = await navigator.serviceWorker.ready;
      const files = [...Object.values(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports), ...[...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.getAttribute('href'))];
      active?.postMessage({ files, artwork: ART_VERSION });
    } catch { /* the next visit loads the ordinary way */ }
  }, 4000);
}
