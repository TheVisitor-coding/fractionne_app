# Fract — Plan V1.2 : GPS + Strava

## Changement d'architecture

La V1.2 introduit un changement fondamental : Fract n'est plus 100% client-side.
L'intégration Strava impose un backend minimal pour gérer OAuth en toute sécurité.

```
V1.0-V1.1 (client only)          V1.2 (hybrid)

┌──────────┐                     ┌──────────┐
│  Browser  │                     │  Browser  │
│  (PWA)    │                     │  (PWA)    │
│           │                     │           │
│ - Timer   │                     │ - Timer   │
│ - Config  │                     │ - Config  │
│ - Storage │                     │ - GPS     │
└──────────┘                     │ - TCX gen │
                                  └────┬─────┘
                                       │
                                  ┌────▼─────┐
                                  │ Next.js  │
                                  │ API Route│
                                  │          │
                                  │ - OAuth  │
                                  │   token  │
                                  │   exchange│
                                  │ - Upload │
                                  │   proxy  │
                                  └──────────┘
                                       │
                                  ┌────▼─────┐
                                  │  Strava  │
                                  │   API    │
                                  └──────────┘
```

### Pourquoi le backend est nécessaire
- OAuth 2.0 de Strava requiert un `client_secret` pour échanger le code d'autorisation contre un token
- Ce secret NE DOIT PAS être exposé côté client (n'importe qui pourrait usurper l'app)
- La solution : 2 API Routes Next.js sur Vercel (serverless, gratuit sur le free tier)

### Ce que le backend gère (et rien de plus)
1. `POST /api/strava/token` — échange le code OAuth contre access_token + refresh_token
2. `POST /api/strava/refresh` — rafraîchit un access_token expiré
3. `POST /api/strava/upload` — proxifie l'upload TCX vers Strava (pour contourner les CORS)

Les tokens sont stockés côté client dans localStorage (chiffrés ou non — c'est ton téléphone perso, pas un SaaS multi-utilisateurs).

---

## Prérequis : créer une app Strava

Avant de coder quoi que ce soit :

1. Aller sur https://www.strava.com/settings/api
2. Créer une application :
   - Nom : "Fract"
   - Site web : URL de ton déploiement Vercel
   - Authorization Callback Domain : ton domaine Vercel (ex: fract.vercel.app)
3. Noter le `Client ID` et `Client Secret`
4. Stocker le secret dans les variables d'environnement Vercel :
   ```
   STRAVA_CLIENT_ID=xxxxx
   STRAVA_CLIENT_SECRET=xxxxx
   ```

---

## Feature F7 — GPS / Allure par intervalle

### Objectif
Tracker la position GPS pendant la session et calculer l'allure moyenne de chaque intervalle d'effort.
Affichage de l'allure pendant la phase de repos (pas pendant l'effort — on court, on ne lit pas).

### Implémentation GPS

```typescript
// lib/gps.ts

interface GpsPoint {
  lat: number;
  lng: number;
  altitude: number | null;
  timestamp: number;          // Date.now()
  accuracy: number;           // mètres
}

interface IntervalGpsData {
  phase: Phase;
  repIndex: number;
  points: GpsPoint[];
  distanceMeters: number;     // calculé via Haversine
  durationSeconds: number;
  paceMinPerKm: number | null; // null si distance trop courte
}

class GpsTracker {
  private watchId: number | null = null;
  private points: GpsPoint[] = [];
  private intervals: IntervalGpsData[] = [];
  private currentIntervalStart: number = 0;
  private currentIntervalPoints: GpsPoint[] = [];

  start() {
    if (!('geolocation' in navigator)) return;
    
    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const point: GpsPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          altitude: position.coords.altitude,
          timestamp: position.timestamp,
          accuracy: position.coords.accuracy,
        };
        
        // Filtrer les points trop imprécis (> 30m)
        if (point.accuracy > 30) return;
        
        this.points.push(point);
        this.currentIntervalPoints.push(point);
      },
      (error) => {
        console.warn('GPS error:', error.message);
      },
      {
        enableHighAccuracy: true,   // GPS réel, pas WiFi
        maximumAge: 2000,           // Cache de 2s max
        timeout: 5000,              // Timeout 5s
      }
    );
  }

  // Appeler à chaque transition de phase
  markInterval(phase: Phase, repIndex: number) {
    if (this.currentIntervalPoints.length > 1) {
      const distance = this.calculateDistance(this.currentIntervalPoints);
      const duration = (Date.now() - this.currentIntervalStart) / 1000;
      const pace = distance > 10 // seuil minimum 10m pour un pace fiable
        ? (duration / 60) / (distance / 1000)
        : null;

      this.intervals.push({
        phase,
        repIndex,
        points: [...this.currentIntervalPoints],
        distanceMeters: distance,
        durationSeconds: duration,
        paceMinPerKm: pace,
      });
    }

    this.currentIntervalPoints = [];
    this.currentIntervalStart = Date.now();
  }

  stop(): { allPoints: GpsPoint[]; intervals: IntervalGpsData[] } {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    return {
      allPoints: this.points,
      intervals: this.intervals,
    };
  }

  private calculateDistance(points: GpsPoint[]): number {
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += haversineDistance(
        points[i - 1].lat, points[i - 1].lng,
        points[i].lat, points[i].lng
      );
    }
    return total;
  }
}

// Distance Haversine en mètres
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // rayon Terre en mètres
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}
```

### Affichage de l'allure

**Pendant l'effort** : rien de plus qu'actuellement. Pas d'allure en live.
Le GPS tourne en arrière-plan silencieusement.

**Pendant le repos** : sous le chrono de repos, afficher :
```
Dernier intervalle
4'32 /km  •  187m
```
- Allure en min:sec/km
- Distance de l'intervalle en mètres
- Font plus petite que le chrono (16-18px), couleur secondaire
- Si la précision GPS est insuffisante (< 10m de distance), afficher "—" plutôt qu'une allure aberrante

**Écran récap enrichi** : tableau des intervalles
```
 #   Allure    Distance   Durée
 1   4'32/km     187m      30s
 2   4'28/km     191m      30s
 3   4'41/km     182m      30s
 ...
 Moy 4'34/km    1870m    5:00
```

### Permission GPS
- Demander `navigator.geolocation` au tap sur "Partir" (avec le countdown 3-2-1)
- Si refusé → la session tourne normalement sans GPS, message discret "GPS désactivé"
- Pas de blocage — le GPS est un bonus, pas un prérequis

### Points d'attention GPS
- Le GPS en PWA consomme de la batterie — mais l'utilisateur a dit que ce n'est pas un souci
- La fréquence de watchPosition dépend de l'OS (~1 point/sec sur Android Chrome)
- Filtrer les points avec accuracy > 30m (imprécision WiFi, indoor)
- En début de session le GPS peut mettre 5-15s à se caler — les premiers points sont souvent imprécis
- Ne PAS afficher d'allure si distance < 10m sur l'intervalle (résultat non fiable)

---

## Feature F8 — Upload Strava

### Flow utilisateur

```
Écran récap (/recap)
  │
  ├── [Si non connecté Strava]
  │     Bouton "Connecter Strava" (logo Strava + texte)
  │     → Redirect vers Strava OAuth
  │     → Callback vers /api/strava/token
  │     → Stockage tokens dans localStorage
  │     → Retour sur /recap
  │
  ├── [Si connecté Strava]
  │     Bouton "Envoyer vers Strava"
  │     → Génération du fichier TCX côté client
  │     → POST /api/strava/upload (proxy)
  │     → Polling du statut (8s en moyenne)
  │     → Succès : lien vers l'activité Strava
  │     → Erreur : message + retry
  │
  └── [Option dans /setup ou /settings]
        Toggle "Upload automatique vers Strava"
        → Si activé, upload auto à la fin de chaque session
```

### OAuth — API Routes

```typescript
// app/api/strava/token/route.ts

import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const { code } = await request.json();

  const response = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
    }),
  });

  const data = await response.json();
  
  if (!response.ok) {
    return NextResponse.json({ error: data.message }, { status: 400 });
  }

  // Renvoyer les tokens au client (stockés dans localStorage)
  return NextResponse.json({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
    athlete: {
      id: data.athlete.id,
      firstname: data.athlete.firstname,
    },
  });
}
```

```typescript
// app/api/strava/refresh/route.ts

export async function POST(request: Request) {
  const { refresh_token } = await request.json();

  const response = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      refresh_token,
      grant_type: 'refresh_token',
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    return NextResponse.json({ error: data.message }, { status: 400 });
  }

  return NextResponse.json({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
  });
}
```

```typescript
// app/api/strava/upload/route.ts

export async function POST(request: Request) {
  const formData = await request.formData();
  const accessToken = request.headers.get('Authorization')?.replace('Bearer ', '');

  if (!accessToken) {
    return NextResponse.json({ error: 'No token' }, { status: 401 });
  }

  // Proxifier vers Strava (contourne CORS)
  const response = await fetch('https://www.strava.com/api/v3/uploads', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
    body: formData,
  });

  const data = await response.json();
  return NextResponse.json(data, { status: response.status });
}
```

### Génération TCX côté client

```typescript
// lib/tcx.ts

interface TcxLap {
  startTime: string;          // ISO 8601
  totalTimeSeconds: number;
  distanceMeters: number;
  trackpoints: GpsPoint[];
  intensity: 'Active' | 'Resting';  // Effort = Active, Repos = Resting
}

function generateTcx(
  sessionDate: Date,
  laps: TcxLap[],
  config: SessionConfig
): string {
  const startTimeISO = sessionDate.toISOString();

  const lapsXml = laps.map(lap => `
      <Lap StartTime="${lap.startTime}">
        <TotalTimeSeconds>${lap.totalTimeSeconds}</TotalTimeSeconds>
        <DistanceMeters>${lap.distanceMeters.toFixed(1)}</DistanceMeters>
        <Intensity>${lap.intensity}</Intensity>
        <TriggerMethod>Manual</TriggerMethod>
        <Track>
          ${lap.trackpoints.map(tp => `
          <Trackpoint>
            <Time>${new Date(tp.timestamp).toISOString()}</Time>
            <Position>
              <LatitudeDegrees>${tp.lat}</LatitudeDegrees>
              <LongitudeDegrees>${tp.lng}</LongitudeDegrees>
            </Position>
            ${tp.altitude !== null ? `<AltitudeMeters>${tp.altitude}</AltitudeMeters>` : ''}
          </Trackpoint>`).join('')}
        </Track>
      </Lap>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase
  xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2
    http://www.garmin.com/xmlschemas/TrainingCenterDatabasev2.xsd">
  <Activities>
    <Activity Sport="Running">
      <Id>${startTimeISO}</Id>
      ${lapsXml}
      <Creator xsi:type="Device_t">
        <Name>Fract Interval Timer</Name>
      </Creator>
    </Activity>
  </Activities>
</TrainingCenterDatabase>`;
}
```

### Ce que Strava affichera

Quand le TCX est uploadé avec des laps correctement structurés :
- L'activité apparaît comme "Run" dans le feed
- Chaque intervalle d'effort est un lap "Active" avec distance, durée, allure
- Chaque repos est un lap "Resting"
- La carte montre la trace GPS complète
- Les splits Strava correspondent exactement aux intervalles de la séance
- Le titre sera "Fract — 30/30 classique" (personnalisable)

### Gestion des tokens côté client

```typescript
// lib/strava.ts

interface StravaTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;         // Unix timestamp
  athlete_id: number;
  athlete_name: string;
}

const STORAGE_KEY = 'fract:strava';

export function getStravaTokens(): StravaTokens | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); }
  catch { return null; }
}

export function saveStravaTokens(tokens: StravaTokens) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
}

export function clearStravaTokens() {
  localStorage.removeItem(STORAGE_KEY);
}

export function isTokenExpired(tokens: StravaTokens): boolean {
  return Date.now() / 1000 >= tokens.expires_at - 300; // 5 min de marge
}

export async function getValidAccessToken(): Promise<string | null> {
  const tokens = getStravaTokens();
  if (!tokens) return null;

  if (!isTokenExpired(tokens)) {
    return tokens.access_token;
  }

  // Refresh via notre API Route (qui a le client_secret)
  try {
    const res = await fetch('/api/strava/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
    });

    if (!res.ok) {
      clearStravaTokens();
      return null;
    }

    const data = await res.json();
    saveStravaTokens({
      ...tokens,
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
    });

    return data.access_token;
  } catch {
    return null;
  }
}
```

---

## Gestion des doublons Strava

Si l'utilisateur a gardé l'habitude de lancer Strava en parallèle,
il risque d'avoir deux activités identiques.

Strava a une détection de doublons basique (même timestamp de départ),
mais ce n'est pas fiable à 100%.

**Solution UX** :
- Message clair dans l'app : "Fract enregistre ta séance. Pas besoin de lancer Strava en parallèle."
- Sur le récap, si l'upload réussit : "Activité envoyée vers Strava ✓"
- Pas de détection de doublon côté Fract — c'est la responsabilité de l'utilisateur

---

## Nouvelle structure de fichiers

```
src/
├── app/
│   ├── api/
│   │   └── strava/
│   │       ├── token/route.ts       # OAuth code → tokens
│   │       ├── refresh/route.ts     # Refresh token
│   │       └── upload/route.ts      # Proxy upload TCX
│   ├── setup/page.tsx
│   ├── session/page.tsx             # + GpsTracker intégré
│   ├── recap/page.tsx               # + tableau allures + bouton Strava
│   └── strava/callback/page.tsx     # Page de retour OAuth
├── components/
│   ├── ... (existants)
│   ├── PaceDisplay.tsx              # Affichage allure pendant repos
│   ├── IntervalTable.tsx            # Tableau récap avec allures
│   └── StravaConnectButton.tsx      # Bouton connexion/upload
├── lib/
│   ├── ... (existants)
│   ├── gps.ts                       # GpsTracker class
│   ├── tcx.ts                       # Génération TCX
│   ├── strava.ts                    # Gestion tokens + upload
│   └── haversine.ts                 # Calcul distance
└── types/
    └── session.ts                   # + GpsPoint, IntervalGpsData
```

---

## Ordre d'implémentation

```
Phase 1 — GPS standalone (pas de Strava, pas de backend)
  1. lib/gps.ts + lib/haversine.ts           (tracker GPS pur)
  2. Intégration dans useSessionController    (start/markInterval/stop)
  3. PaceDisplay.tsx                          (allure pendant repos)
  4. IntervalTable.tsx sur /recap             (tableau des intervalles)
  5. Test en conditions réelles               (courir avec l'app)

Phase 2 — Backend minimal
  6. API Routes (/api/strava/token, refresh, upload)
  7. Variables d'environnement Vercel
  8. Page /strava/callback

Phase 3 — Intégration Strava
  9. lib/strava.ts                            (gestion tokens)
  10. lib/tcx.ts                              (génération fichier)
  11. StravaConnectButton.tsx
  12. Flow complet : session → recap → upload
  13. Toggle "upload auto" dans localStorage

Phase 4 — Polish
  14. Gestion des erreurs réseau (offline, token expiré, upload échoué)
  15. Retry automatique sur échec upload
  16. Message UX "plus besoin de lancer Strava"
  17. Test du cycle complet
```

---

## Variables d'environnement

```env
# .env.local (dev) et Vercel Dashboard (prod)
STRAVA_CLIENT_ID=xxxxx
STRAVA_CLIENT_SECRET=xxxxx
NEXT_PUBLIC_STRAVA_CLIENT_ID=xxxxx    # Exposé au client pour l'URL OAuth
NEXT_PUBLIC_APP_URL=https://fract.vercel.app  # Pour le redirect_uri
```

---

## Ce qui reste hors scope V1.2

- Carte / tracé GPS visuel (V2 — nécessite Leaflet/Mapbox)
- Fréquence cardiaque (nécessite Web Bluetooth API — complexe)
- Segments Strava (API read complexe)
- Multi-sport (vélo, natation)
- Mode offline pour l'upload Strava (queue + retry quand réseau disponible)