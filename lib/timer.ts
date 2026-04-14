// Logique pure de transitions de phase. Pas de setInterval, pas d'effets
// de bord — toutes les fonctions sont testables directement.

import type { Phase, SessionConfig } from '@/types/session';

export interface PhaseState {
  phase: Phase;
  rep: number; // 1-indexed, pertinent uniquement en phase effort/rest
  set: number; // 1-indexed, supporte multi-sets (optionnel)
}

export interface PhaseTransition {
  next: PhaseState;
  durationSeconds: number; // 0 => phase à sauter
}

/**
 * Retourne la durée d'une phase donnée pour la config courante.
 * Retourne 0 si la phase doit être sautée (ex: warmup = 0).
 */
export function phaseDuration(phase: Phase, config: SessionConfig): number {
  switch (phase) {
    case 'warmup':
      return config.warmupSeconds;
    case 'effort':
      return config.effortSeconds;
    case 'rest':
      return config.restSeconds;
    case 'cooldown':
      return config.cooldownSeconds;
    case 'done':
      return 0;
  }
}

/**
 * Calcule la phase suivante à partir de l'état courant. Ignore automatiquement
 * les phases de durée 0 (warmup/cooldown optionnels) pour atterrir directement
 * sur la prochaine phase utile.
 */
export function computeNextPhase(current: PhaseState, config: SessionConfig): PhaseState {
  let candidate = rawNext(current, config);
  // Sauter les phases nulles en chaîne (warmup 0 → effort, cooldown 0 → done).
  while (candidate.phase !== 'done' && phaseDuration(candidate.phase, config) === 0) {
    candidate = rawNext(candidate, config);
  }
  return candidate;
}

function rawNext(current: PhaseState, config: SessionConfig): PhaseState {
  const sets = config.sets ?? 1;

  switch (current.phase) {
    case 'warmup':
      return { phase: 'effort', rep: 1, set: 1 };

    case 'effort': {
      // Effort terminé → repos, sauf si c'est la dernière rep de la dernière série.
      const isLastRep = current.rep >= config.repetitions;
      const isLastSet = current.set >= sets;
      if (isLastRep && isLastSet) {
        return { phase: 'cooldown', rep: current.rep, set: current.set };
      }
      return { phase: 'rest', rep: current.rep, set: current.set };
    }

    case 'rest': {
      const isLastRep = current.rep >= config.repetitions;
      if (!isLastRep) {
        return { phase: 'effort', rep: current.rep + 1, set: current.set };
      }
      // Fin de série : nouvelle série ou cooldown.
      const isLastSet = current.set >= sets;
      if (!isLastSet) {
        // Repos entre séries non modélisé comme phase distincte au MVP
        // (geré via restBetweenSetsSeconds ajouté au rest normal si besoin).
        return { phase: 'effort', rep: 1, set: current.set + 1 };
      }
      return { phase: 'cooldown', rep: current.rep, set: current.set };
    }

    case 'cooldown':
      return { phase: 'done', rep: current.rep, set: current.set };

    case 'done':
      return current;
  }
}

/**
 * État initial au démarrage d'une session. Saute le warmup s'il est à 0.
 */
export function initialPhaseState(config: SessionConfig): PhaseState {
  const start: PhaseState = { phase: 'warmup', rep: 1, set: 1 };
  if (phaseDuration('warmup', config) === 0) {
    return computeNextPhase(start, config);
  }
  return start;
}
