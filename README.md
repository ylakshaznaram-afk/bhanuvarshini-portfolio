# Neural Portfolio

A production-ready AI/ML engineer portfolio platform: an interactive 3D public site
driven entirely by an integrated CMS admin dashboard. Nothing on the public page is
hard-coded — every section reads from the data store and updates the moment it is saved.

Seeded with the full profile for **Bhanu Varshini Penugonda** (AI/ML Engineer).

---

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

**Admin sign-in.** The owner account is created on first boot from the values in
your local `.env.local` (copy it from `.env.example`):

| Variable              | Used for                            |
| --------------------- | ----------------------------------- |
| `SEED_OWNER_EMAIL`    | The sign-in email                   |
| `SEED_OWNER_PASSWORD` | The sign-in password (8+ characters) |

Credentials are never committed — `.env.local` is gitignored, and there is no
default password baked into the source. In production the app refuses to boot
until `SEED_OWNER_PASSWORD` and `AUTH_SECRET` are set.

> These only apply to the *first* boot. Once the account exists, change the
> password from **Admin → Settings**; editing `.env.local` afterwards does
> nothing.

---

## Routes

| Route                    | What it is                                                        |
| ------------------------ | ----------------------------------------------------------------- |
| `/`                      | The default portfolio (whoever `settings.defaultUsername` points at) |
| `/portfolio/[username]`  | Any user's public portfolio                                        |
| `/login`, `/register`    | Auth. Registration gives each collaborator their own portfolio     |
| `/admin`                 | Overview + hero metrics editor                                     |
| `/admin/profile`         | Identity, summary, hero taglines, contact links                    |
| `/admin/experience`      | Work experience CRUD                                               |
| `/admin/projects`        | Projects CRUD                                                      |
| `/admin/skills`          | Skill categories + per-skill proficiency                           |
| `/admin/education`       | Education CRUD                                                     |
| `/admin/certifications`  | Certifications CRUD (courses appear when the row is expanded)       |
| `/admin/messages`        | Contact-form inbox                                                 |
| `/admin/settings`        | Public username, publish toggle, password                          |

### API

| Method                  | Endpoint                          | Notes                        |
| ----------------------- | --------------------------------- | ---------------------------- |
| `POST`                  | `/api/auth/login` \| `register` \| `logout` | Session cookie       |
| `GET`                   | `/api/auth/session`               | Current user                 |
| `GET`                   | `/api/portfolio/[username]`       | Public portfolio JSON        |
| `GET`/`POST`            | `/api/admin/[collection]`         | List / create                |
| `PUT`/`DELETE`          | `/api/admin/[collection]/[id]`    | Update / delete              |
| `PUT`                   | `/api/admin/profile` \| `settings` \| `password` | Singletons    |
| `POST`                  | `/api/contact`                    | Contact form                 |
| `GET`                   | `/api/resume?u=<username>`        | CV generated from live data  |

`[collection]` is one of `experiences`, `projects`, `skillCategories`, `education`,
`certifications`, `stats`.

---

## Design: two themes, one app

The **public portfolio** uses a light editorial theme — bone paper, near-black
ink, oversized display type, hairline indexed tables and a horizontal project
rail. The **admin dashboard** keeps the original dark glass UI.

Both live in `app/globals.css`. The dark tokens are the file's defaults, so the
dashboard picks them up untouched; every editorial style is scoped under a
`.editorial` class that only `PortfolioView` applies. Restyling the portfolio
therefore cannot reach the CMS, and the two can diverge freely.

Portfolio sections, all CMS-driven: hero (3D) → intro statement → metrics →
selected projects (rail) → experience (expandable index) → skills → credentials
→ contact → closing statement.

## Tech stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS** + Shadcn-style primitives on **Radix UI** + **Lucide** icons
- **Three.js** via **@react-three/fiber 9** and **@react-three/drei 10**
- **Framer Motion** for scroll, layout and gesture animation
- **React Hook Form** + **Zod** (one schema set shared by the forms and the API)
- **Zustand** for the toast store
- Zero-config **JSON document store** at `.data/portfolio-db.json`

`npm audit` reports zero vulnerabilities. Next 16 is required: every release in
the 9.5–15.5 range carries an unpatched critical advisory (including RCE on
Windows-hosted servers), and 16 is the first fixed line.

Two Next 16 conventions are worth knowing if you have used earlier versions:
route `params` is a `Promise` and must be awaited, and edge middleware lives in
`proxy.ts` rather than `middleware.ts`.

### 3D scenes

| Component                | Where          | What it does                                                     |
| ------------------------ | -------------- | ---------------------------------------------------------------- |
| `NeuralNetworkCanvas`    | Portfolio hero, auth pages | Instanced nodes, distance-based edges, cursor repulsion, parallax camera rig, floating wireframe core. `variant="light"` draws it as ink for the portfolio; the default glows for the dark auth pages |
| `SkillsGlobe`            | Skills section | Fibonacci-distributed skill tags orbiting in 3D, faded by depth, hover to inspect |
| `ParticleField`          | (available)    | Additive-blended drifting particle field with a generated glow sprite |

All three are dynamically imported (`ssr: false`), wrapped in an error boundary that
falls back to a CSS gradient, and disable themselves under `prefers-reduced-motion`.

Two details that are easy to lose in a refactor:

- The canvases sit under `pointer-events: none` so they never swallow clicks,
  which also means R3F's own `state.pointer` never updates. `components/three/pointer.ts`
  tracks the cursor once at the window level and shares it between scenes.
- Scene layout is seeded through `lib/random.ts` rather than `Math.random()`, so a
  re-render cannot reshuffle the nodes.

---

## Swapping the JSON store for a real database

Everything that touches persistence lives in `lib/db.ts` and `lib/portfolio-service.ts`.
To move to Postgres/Prisma or Supabase, reimplement the exported functions in those two
files against the new client — the routes, pages and components need no changes, because
they only ever see the domain types in `lib/types.ts`.

---

## Environment

Copy `.env.example` to `.env.local`:

| Variable               | Purpose                                                       |
| ---------------------- | ------------------------------------------------------------- |
| `AUTH_SECRET`          | HMAC key for session cookies. **Required in production.**      |
| `SEED_OWNER_EMAIL`     | Email for the seeded owner account                             |
| `SEED_OWNER_PASSWORD`  | Password for the seeded owner account                          |
| `ALLOW_REGISTRATION`   | Set to `false` to close self-service sign-up                   |

Passwords are stored as PBKDF2-SHA256 (120k iterations, per-user salt) and sessions are
HMAC-SHA256 signed cookies — both built on Web Crypto so the same code runs in the Node
runtime and in Edge middleware.

---

## Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # tsc --noEmit
npm run lint       # eslint (flat config)
```

To wipe all content and re-seed from `lib/seed.ts`, delete `.data/` and restart.
