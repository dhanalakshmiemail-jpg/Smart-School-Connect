# Smart School Connect

**Connecting Every Classroom. Empowering Every Future.**

A role-based school communication and homework platform for **teachers, parents and students**, with optional AI writing help. Final-year project: React + TypeScript frontend, Express + TypeScript backend, MongoDB Atlas, deployable as two Vercel projects from one repository.

## 1. The idea in one minute

Teacher assigns homework -> Parent breaks it into small steps and releases them in batches -> Student completes the released steps -> Teacher and parent see real progress.

| Role | Can do | Cannot do |
|---|---|---|
| Teacher | Create/edit/delete homework for classes they teach, view progress, message linked parents, use AI to polish a draft (must press Send) | See other teachers' classes or unrelated families |
| Parent | See only their own children, plan homework into steps/batches, release batches, track progress, message the child's teachers, AI helper | Edit the teacher's task, complete steps for the student, see other families |
| Student | See only released steps, start/complete them (real timestamps), study helper (hints, not answers) | See unreleased steps, other students, teacher/parent tools |

All of this is enforced **on the backend** (see `backend/src/services/taskService.ts` and `messageService.ts`). Hiding a button is only cosmetic.

## 2. Features

- One login for every role (email + password) plus **student code + PIN** login
- HTTP-only cookie session (no tokens in localStorage), logout invalidates the session
- Teacher: homework CRUD, class/student targeting, per-student step progress, class list, parent messaging, class announcements
- Parent: assignments, **step planner with batches**, release to student, progress table with start/finish/duration, child selector (only when more than one child)
- Student: To-Do list, task details, Start / Mark complete, progress ring, updates feed
- Conversation-style messaging with real read tracking
- Notifications (bell + page)
- AI (Gemini and NVIDIA Nemotron, server-side keys): teacher message improve/summarize, parent summary/checklist, student explain/steps/hints. Always labelled "AI suggestion - please review", editable, copyable. Teachers cannot send while an AI suggestion is pending review.
- Honest AI-unavailable state: with no keys, AI screens say so; everything else still works. No fake AI answers.
- Light/dark theme, responsive layout, skeleton loaders, empty/error/validation states, confirm dialogs, toasts
- "How it works" guide on every overview

## 3. Tech stack

Frontend: React 18, Vite, TypeScript, MUI, React Router, Redux Toolkit, React Hook Form + Yup, native Fetch, lucide-react, CSS Modules with design tokens.
Backend: Node 20+, Express, TypeScript, Mongoose, JWT in HTTP-only cookie, bcryptjs, Zod, Helmet, CORS (exact origins), rate limiting.

## 4. Folder structure

```
smart-school-connect/
  README.md
  .gitignore
  backend/
    src/
      app.ts               <- exported Express app (Vercel entry, never calls listen)
      start-local.ts       <- local server start (listen lives only here)
      seed.ts              <- demo data
      config/              env.ts (validated), database.ts (cached connection)
      middleware/          auth, validate, security (CORS origin guard, rate limits), errors
      models/              User, Class, Task, SubTask, Message, Notification
      services/            business rules + access control (+ ai/ provider adapters)
      controllers/ routes/ validators/ utils/ types/
    tests/logic.test.ts
    .env.example  package.json  tsconfig.json
  frontend/
    src/
      app/                 store, router, typed hooks, ui slice
      features/            auth, dashboard, tasks, teacher, messages, ai, notifications, profile
      components/          common, layout, feedback, ai
      services/            api.ts (fetch client), endpoints.ts
      theme/               tokens.css, MUI theme
      types/ utils/ hooks/ pages/
    vercel.json  .env.example  package.json  vite.config.ts
```

## 5. Data model

- **User**: name, email, passwordHash, role, status, linkedParentIds, linkedStudentIds, classId, studentCode, studentPinHash, tokenVersion
- **Class**: name, grade, section, teacherIds
- **Task**: title, description, subject, instructions, createdBy, classId, assignedStudentIds, assignedParentIds, dueDate, priority
- **SubTask** (a step): taskId, studentId, createdByParentId, title, note, expectedDurationMins, batch, releaseStatus (draft/released), status (todo/in_progress/completed), releasedAt, startedAt, completedAt
- **Message**: senderId, recipientId, threadKey, subject, body, sentAt, readAt, aiAssisted (one message per recipient, so conversations stay private)
- **Notification**: recipientId, title, body, type, relatedId, readAt

Task progress is **derived** from steps, never stored twice: no steps = pending; some done/started = in progress; all done = completed; unfinished past due date = overdue. Duration is only calculated when both start and finish timestamps exist.

## 6. API overview (all under `/api`)

| Group | Endpoints |
|---|---|
| health | `GET /health` (API + database check) |
| auth | `POST /auth/login`, `POST /auth/student-login`, `POST /auth/logout`, `GET /auth/me` |
| profile | `GET /profile`, `PATCH /profile`, `POST /profile/password` |
| dashboard | `GET /dashboard` |
| classes | `GET /classes` (teacher) |
| tasks | `GET/POST /tasks`, `GET/PATCH/DELETE /tasks/:id` |
| subtasks | `PUT /subtasks/plan/:taskId` (parent), `POST /subtasks/release/:taskId` (parent), `PATCH /subtasks/:id/start`, `/complete` (student) |
| messages | `GET /messages/conversations`, `GET /messages/thread/:otherId`, `PATCH /messages/thread/:otherId/read`, `POST /messages` |
| notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| ai | `GET /ai/status`, `POST /ai/assist` |

Responses: `{ ok: true, data }` or `{ ok: false, error: { code, message, details? } }`.

## 7. Run it locally (Windows PowerShell)

Prerequisites: Node.js 20+, Git, a free MongoDB Atlas cluster (Database Access user + Network Access allowing your IP).

```powershell
# from the project root
cd backend
npm install
Copy-Item .env.example .env       # then edit .env: MONGODB_URI and JWT_SECRET
npm run typecheck                  # expect: no output
npm run seed                       # expect: "Seed complete. Demo accounts ..."
npm run dev                        # expect: "API ready on http://localhost:5000"
```
Check http://localhost:5000/api/health -> `{"ok":true,...,"database":"connected"}`.

Open a **second** terminal:
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev                        # open http://localhost:5173
```
Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Demo accounts (demo data only, never use in production)
Password for all: `Demo@1234`

| Role | Login |
|---|---|
| Teacher | `teacher@smartschool.demo` (Grade 8A) / `rao@smartschool.demo` (Grade 9A) |
| Parent | `parent@smartschool.demo` (two children, shows the child selector) / `meera@smartschool.demo` |
| Student | `student@smartschool.demo`, or student code `STU-1001` with PIN `1234` |

## 8. Enabling AI (optional)

Put keys only in `backend/.env` (or Vercel backend env vars): `GEMINI_API_KEY`, `NVIDIA_API_KEY`. Restart the backend. Without keys the AI pages show an honest "not set up" message.

## 9. Three-minute demo script

1. Sign in as **Teacher**. Overview shows real counts. **Create homework** for Grade 8A.
2. Sign in as **Parent** (second browser/incognito). The new task and notification are there. Open **Plan steps**, add 2-3 steps in batch 1 and 1 in batch 2, **Save plan**, **Release batch 1**.
3. Sign in as **Student**. Only batch 1 is visible. **Start**, then **Mark complete**.
4. Back as Parent: progress shows start, finish and time taken. Back as Teacher: the student row and recent activity update.
5. Teacher **Messages**: write a rough note, **Improve with AI** (if configured), review original vs suggestion, **Use this draft**, then **Send**. Parent sees it in the conversation.
6. Toggle dark mode. Resize to mobile width.

## 10. Upload to GitHub

```powershell
cd smart-school-connect
git init
git add .
git status          # make sure .env files and node_modules are NOT listed
git commit -m "Smart School Connect"
git branch -M main
git remote add origin https://github.com/<you>/smart-school-connect.git
git push -u origin main
```
Extract any ZIP first. Never commit a ZIP, `.env`, or `node_modules`.

## 11. Deploy on Vercel (two projects, one repository)

Backend routes follow Vercel's current Express guidance: the Express app is the default export of `src/app.ts`, and the local `listen()` lives in a differently named file.

### A. Backend project
1. Vercel > Add New > Project > import the repo. **Root Directory = `backend`**. Framework: Express (auto).
2. Environment variables (Production):

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Atlas connection string |
| `JWT_SECRET` | 32+ random characters |
| `FRONTEND_URL` | your frontend URL, e.g. `https://ssc-frontend.vercel.app` (no trailing slash) |
| `COOKIE_SAMESITE` | `lax` (recommended proxy mode) or `none` (direct mode) |
| `GEMINI_API_KEY`, `NVIDIA_API_KEY` | optional |

3. Atlas > Network Access: allow `0.0.0.0/0` (Vercel uses changing IPs) and use a strong database password.
4. Deploy, then open `https://<backend>.vercel.app/api/health`.
5. Seed the database from your own computer (not from Vercel): set `MONGODB_URI` to the Atlas string in `backend/.env`, then for a production database also set `ALLOW_SEED=true` and `NODE_ENV=production` temporarily, run `npm run seed`, then remove them. For a presentation you can simply seed the same Atlas database you use locally.

### B. Frontend project
1. Add New > Project > same repo. **Root Directory = `frontend`**. Framework Vite, build `npm run build`, output `dist`.
2. Edit `frontend/vercel.json`: replace `YOUR-BACKEND-PROJECT.vercel.app` with your backend domain. Commit and push.
3. Environment variable: `VITE_API_BASE_URL=/api` (recommended), optionally `VITE_SHOW_DEMO_ACCOUNTS=true` for the presentation.
4. Deploy. Nested routes such as `/todo/123` work on refresh because of the SPA rewrite in `vercel.json`.

### Why `/api` proxy mode (cookies)
`vercel.app` domains are treated as separate sites by browsers, so a cookie set by the backend domain is a **third-party cookie** for the frontend. Safari and private windows can block it, and Chrome is tightening this too. In proxy mode the browser only talks to the frontend domain and Vercel forwards `/api/*` to the backend, so the cookie is first-party and works everywhere. Direct mode (`VITE_API_BASE_URL=https://backend.../api`, `COOKIE_SAMESITE=none`) works in many browsers but is less reliable. If you later buy a custom domain, put both apps on subdomains of it.

### Verify production (tick each)
- [ ] `/api/health` shows `database: connected`
- [ ] Sign in as all three roles, each lands on its own overview
- [ ] Teacher creates homework; parent and linked student behave as in the demo script
- [ ] Student completion updates parent and teacher views
- [ ] Message is visible only to its recipient (try the other parent account)
- [ ] AI without keys shows the friendly unavailable message
- [ ] Refresh on `/todo`, `/planner/<id>` and `/messages` does not 404
- [ ] Vercel > backend project > Logs shows no runtime errors

## 12. Tests

```powershell
cd backend ; npm test
```
Covers progress rules, validators (task target, PIN, plan, message, AI modes) and thread keys. Manual acceptance checklist: see section 11 and the demo script.

## 13. Troubleshooting

| Symptom | Fix |
|---|---|
| Backend: `Invalid environment configuration` | Fill `MONGODB_URI` and `JWT_SECRET` in `.env` / Vercel env vars |
| `Could not connect to MongoDB` | Atlas Network Access list, password special characters (URL-encode them), correct cluster URL |
| Login works but next page says session expired | Using direct mode across sites: switch to proxy mode, or set `COOKIE_SAMESITE=none` and use HTTPS |
| `This request origin is not allowed` | `FRONTEND_URL` must exactly match the frontend origin (no trailing slash, https) |
| `/api` returns the frontend page on Vercel | You forgot to replace the backend domain in `frontend/vercel.json` |
| Vercel build fails with TypeScript errors | Run `npm run typecheck` locally in that folder and fix what it prints |
| AI says not configured | Add the key to backend env vars and redeploy |

## 14. Known limitations (be upfront in your viva)

- Administrators, class creation and parent-student linking are done by the seed script (no admin screens, by design to keep scope manageable)
- Student "Updates" shows notifications; teachers message parents, not students
- Logout and password change sign out the account on all devices
- AI quality depends on the provider; it only sees records the signed-in user may access
- Translation is not offered because provider support is not guaranteed
- Render-time charts are simple SVG/CSS built from real counts

## 15. Screenshots

Add screenshots here after running the app (login, teacher overview, planner, student to-do, messages, dark mode).
