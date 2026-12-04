# TableTell — Frontend Architecture (`frontend/`)

TableTell's frontend is a decoupled **Next.js 16 (App Router, `output: "standalone"`)** application written in **React 19 + TypeScript + Tailwind CSS v4**, styled in the **Charcoal + Signal Amber** editorial analytics design system.

---

## 1. Technology Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | **Next.js 16 (App Router, standalone)** | SSR/RSC routing, `/api/*` server rewrites to FastAPI (`BACKEND_URL`), and minimal `node server.js` production container. |
| **UI & Language** | **React 19 + TypeScript 5** | Strictly typed views and client workspace providers. |
| **Styling** | **Tailwind CSS v4 (`@tailwindcss/turbopack`)** | CSS custom property tokens in `frontend/src/app/globals.css`. |
| **Authentication** | **Clerk (`@clerk/nextjs`)** | Optional production auth (`sign-in`, `sign-up`, `proxy.ts` route protection, `ClerkTokenBridge` Bearer token forwarding); cleanly bypassed in local dev when Clerk env vars are unset. |
| **Icons & Utilities** | **`lucide-react`, `clsx`, `tailwind-merge`** | Crisp geometric iconography and class composition. |
| **Streaming** | **Native Fetch + SSE parser (`lib/chatStream.ts`)** | Streams `/api/chat/stream` LangGraph events (`status`, `ping`, `sql`, `self_heal`, `complete`, `error`) with `AbortController` cancellation and BYOK header support. |

---

## 2. Design System (Charcoal + Signal Amber)

Defined in `frontend/src/app/globals.css`:
- **Ink / Primary Text**: `#141210` (`text-ink`)
- **Warm Canvas**: `#F8F7F4` (`bg-canvas`)
- **Charcoal CTA**: `#1C1917`
- **Signal Amber Accent**: `#D97706` (`text-signal` / `bg-signal`) & Strong Amber `#B45309` (`text-signal-strong`)
- **Verified Emerald**: `#059669` (`text-verified`)
- **Focus Accessibility**: `focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40` across interactive controls so keyboard navigation stays clear without sticky mouse-click boxes.
- **Tabular Numerals**: `tabular-nums` enforced on metrics, row counts, quality scores, and data tables.

---

## 3. Route & Component Structure

```text
frontend/src/
├── proxy.ts                             # Clerk clerkMiddleware protecting /datasets, /audit, /studio (bypassed when unset)
├── app/
│   ├── layout.tsx                       # Root layout + AuthProvider
│   ├── globals.css                      # Charcoal + Signal Amber Tailwind v4 tokens
│   ├── page.tsx                         # Public landing page
│   ├── sign-in/[[...sign-in]]/page.tsx  # Clerk SignIn (with local-dev fallback)
│   ├── sign-up/[[...sign-up]]/page.tsx  # Clerk SignUp (with local-dev fallback)
│   └── (workspace)/
│       ├── layout.tsx                   # WorkspaceProvider + WorkspaceShell
│       ├── datasets/page.tsx            # Data Lake Catalog & drag-and-drop ingestion
│       ├── audit/page.tsx               # 100-point Data Quality Audit & Auto-Clean
│       └── studio/page.tsx              # Analytical Studio (SSE SQL + Markdown + Table)
├── components/
│   ├── providers/
│   │   ├── AuthProvider.tsx             # Conditional ClerkProvider wrapper
│   │   ├── ClerkTokenBridge.tsx         # Registers Clerk getToken() with API/SSE clients
│   │   └── WorkspaceProvider.tsx        # Active dataset catalog state
│   ├── workspace/WorkspaceShell.tsx     # Sidebar navigation, dataset picker, Clerk UserButton
│   ├── catalog/CatalogView.tsx          # Drag-and-drop CSV/XLSX/Parquet upload, catalog table, versions
│   ├── audit/QualityView.tsx            # 2x2 quality dimensions, column profiling, cleaning plan
│   ├── studio/
│   │   ├── StudioView.tsx               # Prompt dock, live SSE status, SQL/table inspector, BYOK key
│   │   └── MarkdownBlock.tsx            # Safe zero-dependency React markdown renderer for summaries
│   └── home/                            # Public landing page sections
└── lib/
    ├── api.ts                           # Typed FastAPI client + Bearer auth token forwarding
    ├── chatStream.ts                    # SSE streaming client + BYOK localStorage store
    └── types.ts                         # Shared API/dataset/audit/chat TypeScript contracts
```

---

## 4. API Proxy & Environment Variables

Next.js proxies `/api/:path*`, `/docs`, and `/openapi.json` to `BACKEND_URL` (default `http://127.0.0.1:8000`) via `frontend/next.config.ts`.

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `BACKEND_URL` | `http://127.0.0.1:8000` | Target FastAPI server (`http://backend:8000` in Docker Compose). |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | *(empty)* | Enables Clerk UI and `ClerkTokenBridge` when set. |
| `CLERK_SECRET_KEY` | *(empty)* | Required alongside publishable key for Clerk middleware. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` | Clerk sign-in route. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` | Clerk sign-up route. |

---

## 5. Local Development & Verification

```powershell
# 1. Start FastAPI backend on :8000
Set-Location backend
.\.venv\Scripts\python.exe run.py

# 2. Start Next.js frontend on :3000 (in a second terminal)
npm --prefix frontend run dev

# 3. Typecheck & lint
npx --prefix frontend tsc --noEmit -p frontend\tsconfig.json
npm --prefix frontend run lint
```
