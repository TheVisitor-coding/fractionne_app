# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projet
PWA d'entraînement fractionné pour la course à pied ("Fract"). 100% client-side, pas de backend.

## État actuel du repo
Le code applicatif n'est pas encore scaffoldé — le repo ne contient pour l'instant que des documents de cadrage (`CLAUDE.md`, `DESIGN-DIRECTION.md`, `TECH-NOTES.md`). Avant de créer des fichiers, lire ces deux documents : ils définissent la direction visuelle et les patterns techniques obligatoires.

- `DESIGN-DIRECTION.md` — palette, typographie, wireframes des 3 écrans (setup / session / recap), règles d'animation
- `TECH-NOTES.md` — implémentations de référence pour Wake Lock, Vibration, Audio unlock, timer anti-drift, theme-color dynamique, config next-pwa

## Stack
- Next.js 14+ (App Router) + next-pwa
- Zustand (state management)
- Tailwind CSS
- TypeScript strict
- localStorage pour persistence
- Vercel pour le déploiement

## Conventions de code
- Functional components uniquement, pas de classes
- Hooks customs dans `/hooks` si nécessaire
- Pas de `any` — typer tout explicitement
- Nommage fichiers : PascalCase pour composants, camelCase pour utils/lib
- Un composant par fichier
- Pas de barrel exports (`index.ts`) — imports directs

## Architecture cible
- `/app` : pages Next.js (`setup`, `session`, `recap`)
- `/components` : composants UI réutilisables
- `/stores` : Zustand stores
- `/lib` : logique métier pure (`timer.ts`, `feedback.ts`, `wakeLock.ts`, `presets.ts`)
- `/types` : types TypeScript partagés

## Règles métier critiques (non négociables)
- Le timer ne s'arrête **jamais** entre phases — transitions automatiques
- Timer implémenté avec recalcul via `Date.now()` à chaque tick (250ms), jamais par décrémentation de `setInterval(1000)` — voir `TECH-NOTES.md` §Timer
- Vibration + son à chaque transition de phase ; vibration courte à 3, 2, 1 secondes avant la transition
- Wake Lock actif pendant toute la session, **réacquis sur `visibilitychange`** (Android le révoque en background)
- Audio débloqué sur le premier tap utilisateur (bouton "Lancer") — autoplay bloqué sinon sur mobile
- L'écran `/session` ne doit **jamais** scroller ; portrait uniquement ; `min-height: 100dvh`
- Fond coloré plein écran = indicateur de phase. Meta `theme-color` synchronisé à chaque transition

### Couleurs de phase (source de vérité)
| Phase | Hex |
|-------|-----|
| warmup (échauffement) | `#F59E0B` |
| effort | `#22C55E` |
| rest (repos) | `#3B82F6` |
| cooldown | `#64748B` |
| done (récap) | `#8B5CF6` |
| surface setup | `#0F172A` |

Le chrono principal est en monospace (`JetBrains Mono` ou `Space Mono`, 700, 80–96px) pour éviter le saut de largeur entre chiffres.

## Hors scope MVP
GPS / allure, API Strava, auth / comptes, base de données, séances pyramidales (simplifiées en preset linéaire), historique des sessions (prévu V1.1). Ne pas proposer ces features sauf demande explicite.

## Tests manuels prioritaires
- Timer avec valeurs courtes (5s effort, 3s repos, 2 reps) — vérifier les transitions
- Drift compensé : laisser tourner plusieurs minutes, comparer au chrono système
- Vibration sur Android Chrome (iOS Safari ne supporte pas — fail silencieux attendu)
- Wake Lock : l'écran ne doit pas s'éteindre pendant une session
- Cycle complet : setup → session → recap → refaire la même
