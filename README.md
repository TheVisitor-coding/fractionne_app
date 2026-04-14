# Fract

PWA d'entraînement fractionné pour la course à pied. 100% client-side, sans backend ni compte utilisateur. Conçue pour un seul contexte d'usage : téléphone en main, en course, à 170bpm.

## Stack

- **Next.js 14** (App Router) + `next-pwa` pour le service worker
- **TypeScript** strict (`noUncheckedIndexedAccess`, `noImplicitOverride`)
- **Tailwind CSS** pour le styling
- **Zustand** pour le state management
- `localStorage` pour persister la dernière config et les éditions du panneau custom
- Déployable sur **Vercel**

## Structure

```
app/              # pages Next.js (setup / session / recap) + layout + globals
components/       # composants UI (PresetCard, Stepper, TimerDisplay, ...)
hooks/            # useSessionController — orchestration du timer
lib/              # logique métier pure (presets, timer, feedback, wakeLock, phaseColors)
stores/           # Zustand store (config + runtime)
types/            # types partagés (Phase, SessionConfig)
public/           # manifest.json (icônes PWA à ajouter)
```

## Scripts

```bash
npm run dev         # dev server (http://localhost:3000)
npm run build       # build production (active le service worker)
npm run start       # serveur production local
npm run typecheck   # tsc --noEmit, sans émettre de fichiers
npm run lint        # next lint
```

## Règles métier invariantes

Voir `CLAUDE.md` pour la liste complète. Les non-négociables :

- **Le timer ne s'arrête jamais entre phases.** Les transitions sont automatiques, pilotées par `lib/timer.ts` (logique pure) et `hooks/useSessionController.ts` (tick 250ms avec recalcul via `Date.now()`).
- **Wake Lock réacquis sur `visibilitychange`.** L'OS Android révoque systématiquement le wake lock quand l'onglet passe en background. Voir `lib/wakeLock.ts`.
- **Theme-color synchronisée à chaque transition de phase.** La barre d'état Android prend la couleur de la phase courante. Voir `lib/phaseColors.ts:setThemeColor`.
- **Audio débloqué sur le premier user gesture.** Non applicable — l'audio a été retiré du MVP, seul le feedback vibration + visuel est actif.

## APIs mobiles utilisées

| API | Support | Comportement en cas d'échec |
|---|---|---|
| Wake Lock | Chrome Android 84+ | Fail silencieux — l'écran peut s'éteindre |
| Vibration | Android uniquement — iOS Safari ne l'implémente pas | Fail silencieux |
| localStorage | Universel | Fail silencieux (mode privé / quota plein) |
| `dvh` / `env(safe-area-inset-*)` | Safari 15.4+, Chrome 108+ | Fallback `vh` + `1rem` |

## Persistance

- `fract:last-config` — dernière configuration lancée (preset ou custom). Hydratée au montage de `/setup`, validée structurellement (rejet en cas de schéma corrompu).
- `fract:custom-config` — éditions WIP du panneau "Personnalisé", sauvegardées à chaque changement de stepper. Permet de bascule preset → custom sans perdre les valeurs.

Pas d'historique des séances au MVP (prévu V1.1).

## Limitations connues

- **Icônes PWA manquantes** — `public/manifest.json` a `"icons": []`. Pour installer l'app sur l'écran d'accueil Android, ajouter au minimum un `192×192` et un `512×512` dans `public/icons/` et référencer dans le manifest.
- **iOS Safari** ne supporte pas la Vibration API. Seul le retour visuel (fond coloré plein écran) fonctionne.
- **Portrait uniquement.** En paysage, un message invite à tourner l'appareil.
- **Pas de GPS / allure / historique / Strava / pyramides avancées.** Hors scope MVP — voir `CLAUDE.md`.

## Déploiement

```bash
# Vercel (recommandé)
vercel

# ou build + start sur n'importe quel hôte Node
npm run build && npm run start
```

Le service worker est désactivé en dev (`next.config.js`) et activé automatiquement en production. Une fois installée comme PWA, l'app fonctionne 100% offline.

## Tests manuels prioritaires

- Timer valeurs courtes (effort 5s / repos 3s / 2 reps) → vérifier transitions + bips 3-2-1
- Drift : laisser tourner plusieurs minutes → comparer au chrono système
- Vibration sur Android Chrome (fail silencieux attendu sur iOS)
- Wake Lock : écran ne s'éteint pas pendant la session
- Cycle complet : setup → session → recap → "Refaire la même"
- localStorage corrompu : `localStorage.setItem('fract:last-config', '"not-json"')` puis reload `/setup` → charge le default sans crash
