# Neural Portfolio

A production-ready AI/ML engineer portfolio platform: an interactive 3D public site
driven by an integrated CMS admin dashboard. Every section reads the owner's profile,
projects and history from the data store and updates the moment it is saved.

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
| `/control-center`        | Bhanu's 3D control center, full screen (her deployment only)       |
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

## Designs: one app, two layouts

Each portfolio renders with one of two layouts, chosen per portfolio so one
client's redesign never changes another client's site:

| Layout     | Who uses it            | What it is                                                        |
| ---------- | ---------------------- | ----------------------------------------------------------------- |
| `exploded` | Bhanu Varshini         | The portfolio drawn as a set of engineering sheets (below)         |
| `classic`  | Chetan Anand, and any newly registered collaborator | The original sections: 3D hero, project rail, globe |

A portfolio's record can name its layout (Admin › Settings › *Page design*).
Records saved before layouts existed fall back to the seed profile with the
same username (`lib/layout.ts`), so each live deployment keeps the design its
profile declares in `lib/content/*.ts` without a data migration.

The admin dashboard keeps its own dark glass UI in either case. All three
looks live in separate scopes - the dashboard in the defaults of
`app/globals.css`, the classic portfolio under `.folio`, the exploded one
under `.drafting` in `app/drafting.css` - so none can restyle another.

### The exploded layout

Her projects are drawn as exploded axonometric views that assemble as you
scroll, each part numbered and tied to a line in a legend:

- **Hero** - name, title, up to four taglines as specialisms, summary,
  *View the work / Download CV / Contact*, and a title block with location,
  current role, email and LinkedIn. Beside it, a drawing of where each project
  sits in an LLM stack: one numbered slab per project, ordered by type from
  data and delivery at the bottom to evaluation at the top. Each slab is a
  separate project, and the drawing does not claim they were ever one system. It shows at most eight:
  the first eight that have a drawing, in her order.
- **Selected work** - one sheet per project: the drawing pinned beside a
  legend ("How it fits together", with *Play the flow* to step through the
  parts in data-flow order), highlights with their figures set in the drawing
  face, a bill of materials, and the optional case-study fields. The retrieval
  and inference sheets carry interactive demos.
- **Experience** - a revision history: roles lettered oldest first on a time
  axis drawn to scale, as keyboard-operable tabs.
- **Capabilities** - a schedule marking each listed skill against the
  projects and roles whose own text names it (`lib/capabilities.ts`). No
  self-ratings are shown; the skill levels stay in the CMS.
- **Credentials** and **Contact** - verification links, education, the same
  contact form and endpoint as before, email with a copy button, a `tel:` link.

The whole layout is printed in the control center's look, so the 3D first
screen and the sheets below read as one control room: light lines and
hologram cyan on a near-black ground, amber for the part under discussion,
glass panels with cyan edges and HUD corner brackets, mono pill buttons. The
drawings render the same way, in cyan line on tinted glass. There is one
print, so the layout has no day/night switch (the classic layout keeps its
own). Tokens, contrast figures and the shared pieces (`.d-panel`, `.d-kicker`,
`.d-rule`, `.d-glow`, `.d-ticks`) are in `app/drafting.css`.

**Where the words and figures come from.**

- Every figure about her work comes from a CMS field: the headline results,
  a project's highlights or description, or an experience entry.
- The two demos run on simulated data, and say so on the page: the retrieval
  demo searches a synthetic index, and the inference race plays back a simple
  latency model. Neither is a measurement of her systems.
- The drawings are schematics of each system *type*, defined in
  `components/drawing/specs.ts`. Their legends describe the mechanism only,
  with no product names and no scale. A tool (Playwright, FAISS, MLflow and
  so on) is added to a legend line only when that project's own stack,
  description or highlights name it.
- A project gets a drawing when its category, title or stack names a type
  (`matchVisualKind` in `lib/project-visual.ts`); words as common as
  "pipeline" or "scoring" do not count. If nothing matches, its sheet is text
  only, with no drawing, legend or demo, and it is left out of the hero
  drawing and the link-preview card.

**Case-study fields.** Projects have optional *Where it was built*, *Your
role*, *The problem*, *Approach* and *Why it mattered* fields in the admin
form. Each appears on the sheet only once it is filled in, and *Where it was
built* links the sheet to the matching role in the experience section.

### How the drawings render

Every drawing is first rendered on the server as SVG (`Poster.tsx`), so the
page is complete before any 3D code arrives and stays complete without
WebGL. Once the browser is idle after load, one WebGL canvas fixed behind the
page (`DrawingCanvas.tsx`) takes over every drawing through drei `View`s -
scissored viewports tracking each drawing's DOM slot. The orthographic camera
looks down the same isometric diagonal the SVG is projected along
(`iso.ts`), so the swap is invisible.

- One WebGL context for the whole page, and frames are drawn only on scroll,
  resize, pointer movement or while something animates: nothing at rest.
- Each view's scene is built when its slot first nears the viewport.
- Pointer hits are tested by each scene against its own parts; the canvas
  never receives pointer events, so it cannot swallow a click.
- The canvas is skipped on devices that ask to save data or report 2 GB of
  memory or less, and if it fails to start the SVG drawings remain.
- Reduced motion: drawings appear fully exploded, nothing moves, and every
  interaction still works.

Sections below the fold use `content-visibility: auto`, and in-page jumps are
instant and re-aligned while sections settle (`AnchorAlign.tsx`); a smooth
scroll past sections that render on arrival could stop on the wrong one.

The link-preview card (`app/opengraph-image.tsx`) follows the portfolio's
layout and is regenerated at most an hour after a change, so a layout switch
or a new project reaches it without a redeploy.

### Performance

Lab figures, not real devices: the median of five runs in Playwright's
Chromium with CDP CPU and network throttling, and WebGL in SwiftShader.
*Before* is `main` at `4e6baa9`; *after* is this branch.

| Measure          | Before  | After               |
| ---------------- | ------- | ------------------- |
| Phone FCP        | 1.25 s  | 1.13 s              |
| Phone LCP        | 4.32 s  | 1.13 s              |
| Phone TBT        | 4.14 s  | 0.84 s              |
| Phone CLS        | 0.001   | 0.017               |
| Desktop FCP      | 0.46 s  | 0.76 s (slower)     |
| Desktop LCP      | 1.10 s  | 0.76 s              |
| Desktop TBT      | 2.18 s  | 0.31 s              |
| WebGL contexts   | 7       | 1                   |

### The 3D control center

An interactive three.js scene of Bhanu's six projects: FIG. 0 stacks them by
where each sits in an LLM stack, and each floats above it as an animated
module. Visitors orbit, tap a module to fly in, and drag the query node
through the vector space in module 02.

Her portfolio opens on it: the first screen of the page is the scene, framed
full screen with *View the work*, *Download CV*, *Contact* and *Full screen*
on it, and the sheets follow below in the same look. Framed, the wheel and vertical swipes scroll the page (a drag or a
sideways swipe orbits), the scene starts once the page around it has painted,
and it stops drawing once scrolled out of view. `/control-center` is the same
scene on its own, full screen. The frame passes her name, current role,
location and CV link in its URL, so they follow the record.

- It is a static page in `public/control-center` (three.js r186 vendored
  there, so it never touches the portfolio's bundle), served at a clean
  address by a rewrite in `next.config.mjs`.
- It is personal, so only a deployment whose `SEED_PROFILE` is listed in
  `CONTROL_CENTER_PROFILES` (and whose profile sets `controlCenter`) serves it.
  Every other deployment redirects the path home, and the page opens on the
  scene only for that client's own record.
- The three headline figures are her CV's; the motion inside the modules
  illustrates each kind of system and is labelled as such on the page.
- On phones and tablets it runs a lighter pipeline: glass that reflects
  without refracting, half the RAG documents, a steady 30 frames a second,
  and a lower resolution if the device still can't keep up. Framed, a vertical
  swipe never tilts the camera. On a portrait screen the view drifts slowly
  from side to side when left alone, so the modules at the edges come into
  sight, and its still (`poster-portrait.jpg`) is framed for that screen.
- Without WebGL it shows a still of the scene, with a line saying why; with
  data saver on or 2 GB of memory or less, the framed version keeps the
  still, and if the GPU drops the context the still comes back. With reduced
  motion it draws only when the view changes.
- `?render` makes time stop for repeatable stills and video frames
  (`window.renderFrame(t)`), and `?tile=x,y,w,h,fullW,fullH` renders one
  window of a larger frame, for stills beyond the software rasteriser's size.
  `?fit` frames a still as the live view frames that screen, and
  `?quality=lite` draws it with the phone pipeline. The stills are drawn at
  t = 4 s, where the live view starts.

## Tech stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS** + Shadcn-style primitives on **Radix UI** + **Lucide** icons
- **Three.js** via **@react-three/fiber 9** and **@react-three/drei 10**
- **Framer Motion** for scroll, layout and gesture animation
- **React Hook Form** + **Zod** (one schema set shared by the forms and the API)
- **Zustand** for the toast store
- Zero-config **JSON document store** at `.data/portfolio-db.json`, or Postgres via `DATABASE_URL`
- **Playwright** and **axe-core** for the end-to-end and accessibility tests

Run `npm audit` after installing: advisories land over time. In October 2026 it
reported advisories against Next 16.3.5 (fixed in 16.3.8) and the
Tailwind 3 toolchain. Next 16 is required: every release in
the 9.5–15.5 range carries an unpatched critical advisory (including RCE on
Windows-hosted servers), and 16 is the first fixed line.

Two Next 16 conventions are worth knowing if you have used earlier versions:
route `params` is a `Promise` and must be awaited, and edge middleware lives in
`proxy.ts` rather than `middleware.ts`.

### 3D scenes (classic layout)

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
| `SEED_PROFILE`         | Which profile in `lib/content/` seeds a new database (default `bhanuvarshini`) |
| `PORTFOLIO_DATA_DIR`   | Moves the JSON store from `.data/`; the end-to-end tests use it |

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
npm run test:e2e   # end-to-end tests (run `npm run build` first)
```

### End-to-end tests

`tests/e2e/` covers the exploded portfolio at phone and desktop sizes with
Playwright: every section link, the CV download, the contact form, credential
links, the single print, the 3D first screen, each drawing and demo by
pointer, touch and keyboard, reduced motion, WebGL use (one context, no draws
at rest), the admin layout switch, and CMS edits reaching the page.
`a11y.spec.ts` runs axe-core's WCAG 2.2 A/AA rules.

The tests start their own server on port 3210 with a throwaway store in
`.data-e2e/`, wiped on every run. They submit the contact form and change
settings, so `playwright.config.ts` refuses to run while `DATABASE_URL` is set.
In an environment without a GPU, WebGL runs in SwiftShader, which the config
enables.

To wipe all content and re-seed from `lib/seed.ts`, delete `.data/` and restart.
