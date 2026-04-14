import type { Phase } from '@/types/session';

export const PHASE_COLORS: Record<Phase, string> = {
  warmup: '#F59E0B',
  effort: '#22C55E',
  rest: '#3B82F6',
  cooldown: '#64748B',
  done: '#8B5CF6',
};

export const PHASE_LABELS: Record<Phase, string> = {
  warmup: 'ÉCHAUFFEMENT',
  effort: 'EFFORT',
  rest: 'REPOS',
  cooldown: 'RETOUR AU CALME',
  done: 'TERMINÉ',
};

export function setThemeColor(color: string): void {
  if (typeof document === 'undefined') return;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', color);
}
