# Democrazia 2.0

Piattaforma di partecipazione legislativa digitale con percorso informativo, chat AI, quiz e voto anonimo.

## Disclaimer

Questo progetto e' una bozza/prototipo nato da un uso massivo di vibe coding. Non e' ancora production-ready.
Siamo alla ricerca di partner per sviluppare una versione affidabile e scalabile per l'uso pubblico.

## Perche esiste

Democrazia 2.0 nasce per rendere accessibile il processo legislativo e ridurre la distanza tra cittadini e decisioni pubbliche.
L'obiettivo e' creare un contesto informativo chiaro, verificabile e partecipativo, dove l'opinione pubblica si forma su dati reali e testi ufficiali.

## Cosa fa

- Importa automaticamente decreti legge (DL) e disegni di legge (DDL) da Camera e Senato via SPARQL.
- Estrae e normalizza i testi completi (HTML/PDF) e tiene traccia degli aggiornamenti.
- Offre un percorso informativo con chat AI e quiz su richiesta.
- Consente il voto anonimo con hash e ricevuta verificabile.
- Filtri e paginazione per stato, fonte, data e ricerca testuale.

## Stack

- Frontend: React + Vite + Tailwind
- Backend: Node.js + Express + WebSocket (ws)
- Database: PostgreSQL + Drizzle ORM (driver pg)
- Auth: JWT in cookie HttpOnly + GitHub OAuth opzionale
- AI: OpenAI (opzionale)

## Avvio rapido (locale)

Prerequisiti:
- Node.js 20+
- PostgreSQL 16+ (locale o Docker)
- (Opzionale) GitHub OAuth App
- (Opzionale) OpenAI API key

1) Installa le dipendenze
```
npm install
```

2) Crea un file `.env` partendo da `.env.exemple`

3) (Opzionale) Avvia Postgres con Docker
```
docker compose up -d
```

4) Applica le migrazioni
```
npm run db:migrate
```

5) Avvia in sviluppo
```
npm run dev
```

L'app ascolta su `http://localhost:5000`.

## Credenziali admin (dev)

Al primo avvio viene creato un utente admin locale:
- Email: `admin@democrazia.it`
- Password: `Democrazia2.0`

## Variabili d'ambiente

Obbligatorie (sempre):
- `DATABASE_URL`
- `JWT_SECRET`

Obbligatorie (per il voto anonimo):
- `VOTE_HASH_SECRET` (in alternativa usa `JWT_SECRET`)

Obbligatorie solo se abiliti GitHub OAuth:
- `ENABLE_GITHUB_AUTH=true`
- `VITE_ENABLE_GITHUB_AUTH=true`
- `SESSION_SECRET`
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `GITHUB_CALLBACK_URL` (esempio: `http://localhost:5000/api/auth/github/callback`)

Opzionali:
- `OPENAI_API_KEY` (abilita chat AI e quiz)

## GitHub OAuth (opzionale)

1) Crea una OAuth App su GitHub
2) Imposta la callback su `http://localhost:5000/api/auth/github/callback`
3) Compila le variabili nel `.env` e imposta `ENABLE_GITHUB_AUTH=true`

## Script utili

- `npm run dev` Avvia server in sviluppo
- `npm run build` Build client e server
- `npm run start` Avvio produzione
- `npm run check` Type-check
- `npm run db:generate` Genera una nuova migrazione
- `npm run db:migrate` Applica le migrazioni
- `npm run db:push` Allinea DB allo schema (senza migrazioni)

## Struttura progetto

- `client/` UI React
- `server/` API, auth, sync dati, websocket
- `shared/` schema e tipi condivisi
- `migrations/` migrazioni Drizzle

## Proposte cittadine ("I cittadini vogliono")

- Le proposte in `/proposte-cittadine` sono contributi dei cittadini, non leggi
  approvate ne' iniziative parlamentari ufficiali e non producono effetti
  normativi (disclaimer mostrato anche dalle API).
- La scheda mostra sintesi e testo integrale (`body`) su cui si vota, con link
  diretto alla proposta (`#proposta-<id>`); il voto richiede autenticazione e
  l'autore non puo' votare la propria proposta.
- Soglia "popolare" configurabile: variabile
  `CITIZEN_PROPOSAL_POPULAR_THRESHOLD` (default `100`, come in
  `shared/citizen-proposals.ts` → `DEFAULT_CITIZEN_PROPOSAL_POPULAR_THRESHOLD`).
- Cache client: `staleTime: Infinity`; dopo creazione/voto tutte le varianti di
  lista (`/api/citizen-proposals?...`) sono invalidate via predicato prefisso.

## Fonti parlamentari, licenze e aggiornamento

- Camera dei deputati — anagrafica deputati e atti (primo firmatario / altri
  firmatari), endpoint `https://dati.camera.it/sparql`, XIX legislatura:
  licenza **CC BY-SA 4.0** (attribuzione + condividi allo stesso modo).
- Senato della Repubblica — anagrafica senatori e DDL/iniziative, endpoint
  `https://dati.senato.it/sparql`, legislatura 19: licenza **CC BY 3.0**.
- Fonte, licenza e data di aggiornamento sono mostrate nella scheda del
  parlamentare (biografia) e negli atti; record privi di biografia ufficiale
  restano senza contenuti inventati.
- Limiti di aggiornamento: anagrafiche sincronizzate al massimo una volta ogni
  24 ore; nessun archivio (parlamentari/bills) in caso di risposta vuota o
  malformata; dettaglio atti in cache 24 ore (`ACTS_CACHE_MS`) mai sostituita
  da risultati parziali/malformati (resta l'ultima cache valida + avviso).

## Note DB

Lo schema e' definito in `shared/schema.ts`. Le migrazioni sono in `migrations/`. Per aggiungere nuove migrazioni usa `npm run db:generate` e applicale con `npm run db:migrate`.

## Licenza

AGPLv3. Vedi `LICENSE` e `COPYING`.
