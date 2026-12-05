const TV_KEY = 'ac_tv_mode';

const TV_UA = /(smart-?tv|smarttv|googletv|android tv|appletv|hbbtv|netcast|viera|bravia|aquos|webos|tizen|aft[bmst]|crkey|tv bro)/i;

export function isTvDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (TV_UA.test(ua)) return true;
  // Grand écran avec pointeur grossier = TV / box.
  if (window.matchMedia('(min-width: 1600px) and (pointer: coarse)').matches) return true;
  return false;
}

export function readTvPreference(): boolean {
  try {
    const stored = localStorage.getItem(TV_KEY);
    if (stored === '1') return true;
    if (stored === '0') return false;
  } catch {
    /* stockage indisponible */
  }
  return isTvDevice();
}

export function writeTvPreference(value: boolean) {
  try {
    localStorage.setItem(TV_KEY, value ? '1' : '0');
  } catch {
    /* ignore */
  }
}

/**
 * Navigation spatiale pour télécommandes : flèches pour changer de cible,
 * Entrée pour activer, Retour/Échap pour revenir en arrière.
 */
export function initSpatialNavigation() {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    'input[type="range"]',
  ].join(',');

  const isEditable = (element: Element | null) =>
    element instanceof HTMLElement &&
    (element.matches('input[type="search"], input[type="text"], input[type="password"], textarea, select') || element.isContentEditable);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!document.documentElement.classList.contains('tv-mode')) return;

    if (isEditable(document.activeElement)) return;

    if (event.key === 'Escape' || event.key === 'Backspace' || event.key === 'BrowserBack') {
      if (window.history.length > 1) {
        event.preventDefault();
        window.history.back();
      }
      return;
    }

    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;

    const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((element) => {
      if (element.offsetParent === null) return false;
      if (element.closest('[aria-hidden="true"]')) return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 2 && rect.height > 2;
    });
    if (!candidates.length) return;

    const active = document.activeElement as HTMLElement | null;
    if (!active || active === document.body || !candidates.includes(active)) {
      event.preventDefault();
      candidates[0].focus();
      candidates[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }

    const rect = active.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let best: HTMLElement | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const candidate of candidates) {
      if (candidate === active) continue;
      const box = candidate.getBoundingClientRect();
      const dx = box.left + box.width / 2 - cx;
      const dy = box.top + box.height / 2 - cy;

      let primary: number;
      let secondary: number;
      switch (event.key) {
        case 'ArrowRight':
          if (dx < 24) continue;
          primary = dx;
          secondary = Math.abs(dy) * 3;
          break;
        case 'ArrowLeft':
          if (dx > -24) continue;
          primary = -dx;
          secondary = Math.abs(dy) * 3;
          break;
        case 'ArrowDown':
          if (dy < 20) continue;
          primary = dy;
          secondary = Math.abs(dx) * 3;
          break;
        default:
          if (dy > -20) continue;
          primary = -dy;
          secondary = Math.abs(dx) * 3;
          break;
      }

      const score = primary + secondary;
      if (score < bestScore) {
        bestScore = score;
        best = candidate;
      }
    }

    if (best) {
      event.preventDefault();
      best.focus({ preventScroll: true });
      best.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    }
  };

  document.addEventListener('keydown', onKeyDown);
  return () => document.removeEventListener('keydown', onKeyDown);
}
