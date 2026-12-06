# TableTell — Quality-First Data Preparation & DuckDB Analytics Studio

<p align="center">
  <img src="frontend/src/app/icon.svg" alt="TableTell Mark" width="72" />
</p>

<p align="center">
  <strong>Audit messy datasets, publish clean Parquet snapshots, and query your tables in plain English with verified DuckDB SQL.</strong><br>
  <em>Built for students, researchers, analysts, and engineering teams who want zero-hallucination math and reproducible Python cleaning code.</em>
</p>

<p align="center">
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS v4" /></a>
  <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.13" /></a>
  <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" /></a>
  <a href="https://duckdb.org/"><img src="https://img.shields.io/badge/DuckDB-1.1+-FFF000?style=for-the-badge&logo=duckdb&logoColor=black" alt="DuckDB" /></a>
  <a href="https://langchain-ai.github.io/langgraph/"><img src="https://img.shields.io/badge/LangGraph-0.2+-FF6F00?style=for-the-badge" alt="LangGraph" /></a>
  <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Compose" /></a>
</p>

---

## Why TableTell?

Generic "chat-with-CSV" tools suffer from two critical flaws for academic, research, and analytical work: **silent data corruption** (running aggregations directly over duplicate rows, sentinel `"N/A"` strings, and mixed timestamps) and **LLM math hallucination**.

TableTell enforces a **quality-first lakehouse workflow**:

1. **Verify the Table Before Querying**: Every dataset is scored (`0–100`) across five quality dimensions—**Completeness, Validity, Consistency, Uniqueness, and Anomalies**—before a single analytical query runs.
2. **Zero LLM Math Hallucination**: The AI agent only sees lightweight schema metadata and writes **read-only DuckDB SQL**. 100% of sums, averages, cohorts, and quantiles execute deterministically inside DuckDB's C++ vectorized engine.
3. **Immutable Versioned Lineage (`v1 → v2`)**: Uploaded raw files are preserved untouched. Cleaning plans write new, compressed Apache Parquet snapshots (`v1`, `v2`, `v3`) so you can compare before-and-after distributions at any time.
4. **Reproducible Code for Coursework & Capstones**: Export your cleaned dataset alongside a **standalone runnable Python cleaning script (`.py`)** ready for **Jupyter Notebook or Google Colab**, plus a formatted **Markdown Data Health Report (`.md`)**.

---

## Key Capabilities for Students, Researchers & Analysts

- **Universal 10-Format Ingestion**: Upload `.csv`, `.tsv`, `.xlsx`, `.xls`, `.parquet`, `.json`, `.jsonl`, `.ndjson`, `.xml`, and `.log` files (up to `100 MB`). Nested JSON objects are safely serialized/flattened and malformed JSONL lines are quarantined instead of crashing your import.
- **Open Data Hubs (Hugging Face, Kaggle & URLs)**:
  - Search public **Hugging Face** datasets directly in the catalog and run a **2-second Quick Health Peek** (100 sample rows) before downloading.
  - Connect **Kaggle** via your own Kaggle credentials (BYOK headers) or paste a direct raw CSV/Parquet/JSONL URL (e.g., GitHub raw files), streaming up to `100,000` rows with live progress.
- **Statistical Variable Taxonomy & Text/PII Checks**:
  - Automatically classifies columns by statistical measurement scale (**Nominal, Ordinal, Discrete, Continuous**) with plain-English explanations.
  - Flags text hygiene issues (HTML markup, encoding mojibake, whitespace variants, normalized near-duplicate texts) and scans for common **PII patterns** (emails, phone numbers, IPv4 addresses, ID numbers) so survey data can be redacted safely.
- **Self-Healing DuckDB SQL Studio**: Ask questions in plain English, inspect the exact `SELECT` query and execution latency, view interactive charts, and rely on a **LangGraph** state graph that automatically repairs SQL binder or syntax errors.
- **Fair Usage & Bring Your Own Key (BYOK)**: Hosted instances include **20 free queries per day**. For unlimited analysis, paste a free personal **Google Gemini API key** (from [Google AI Studio](https://aistudio.google.com/apikey)) in the workspace—stored locally in your browser session.

---

## Pre-Seeded Case Studies

TableTell ships with 3 enterprise benchmark datasets ready for 1-click exploration (full SQL queries and methodology in [`docs/CASE_STUDIES.md`](./docs/CASE_STUDIES.md)):

| Dataset | Scope | What TableTell Uncovers |
| :--- | :--- | :--- |
| **1. Retail Superstore Sales** | 10,000 orders · $2.4M sales | Isolates a **-$76,219 margin leak (-50.3% margin)** on `Tables` discounted at `≥ 30%`. |
| **2. E-Commerce Customer Churn** | 5,000 customers · 18 columns | Imputes `312` null tenures and proves new users (`≤ 6 mo`) with unresolved tickets churn at **70.8%** vs. **11.2%** baseline. |
| **3. B2B SaaS Financials** | 1,200 accounts · $33.2M ARR | Reveals **61.7% ARR concentration ($20.5M)** in `11.3%` Enterprise accounts with **34.6× LTV:CAC**. |

---

## System Architecture

```text
           File Upload (.csv/.xlsx/.jsonl/...)  or  Open Data Hub (Hugging Face / Kaggle / URL)
                                                    │
                                                    ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                   Next.js 16 App Router Frontend (:3000) + Clerk Auth                     │
│        Data Catalog (/datasets)   •   Data Quality (/audit)   •   SQL Studio (/studio)    │
└───────────────────────────────────────────────────┬───────────────────────────────────────┘
                                                    │  /api/* rewrite & SSE stream
                                                    ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                                FastAPI Backend Layer (:8000)                              │
│          DatasetService   •   HubsService   •   QualityService   •   CleaningService      │
└──────────────────────────┬────────────────────────────────────────┬───────────────────────┘
                           │                                        │
                           ▼                                        ▼
         ┌──────────────────────────────────┐     ┌─────────────────────────────────────────┐
         │    5-D Quality & Export Engine   │     │         LangGraph SQL Agent DAG         │
         │  - Completeness / Validity       │     │  1. Schema Digest (0 raw rows to LLM)   │
         │  - Consistency / Uniqueness      │     │  2. Generate Read-Only DuckDB SQL       │
         │  - Outliers, Text & Regex PII    │     │  3. Self-Healing Binder Error Loop      │
         │  - Export .py Script & .md Audit │     │  4. Chart Spec & Narrative Synthesis    │
         └─────────────────┬────────────────┘     └────────────────────┬────────────────────┘
                           │                                           │
                           └─────────────────────┬─────────────────────┘
                                                 ▼
                           ┌───────────────────────────────────────────┐
                           │   DuckDB In-Process Columnar Engine       │
                           │   data_lake/raw/  •  processed/*.parquet  │
                           │   metadata/tabletell_metadata.db (SQLite) │
                           └───────────────────────────────────────────┘
```

---

## Quickstart (Run Locally on Your Laptop)

### Prerequisites
- **Python 3.13+** (3.11+ supported)
- **Node.js 20+** and `npm`
- **Free Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey)
- *(Optional)* **Clerk Keys** if testing multi-user login—leave blank for zero-setup **Local Analyst Mode**.

### 1. Start the Backend (`http://localhost:8000`)

```bash
cd backend
python -m venv .venv

# Activate virtual environment (Windows PowerShell)
.\.venv\Scripts\Activate.ps1
# Or on macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt

# Create local environment file and add GEMINI_API_KEY
cp .env.example .env
python run.py
```

*Interactive FastAPI docs are available at `http://localhost:8000/docs`.*

### 2. Start the Frontend (`http://localhost:3000`)

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open **`http://localhost:3000`** in your browser. When Clerk keys are left empty in `.env`, authentication is automatically bypassed for local offline study and development.

---

## Self-Hosting with Docker Compose

Run the complete 2-service stack (`frontend` on `:3000` + `backend` on `:8000`) with persistent Parquet storage:

```bash
cp deploy/.env.production.example .env
# Edit .env and set GEMINI_API_KEY (plus optional Clerk keys for multi-user hosting)

docker compose up -d --build
```

- **Web Workspace**: `http://localhost:3000`
- **Health Check**: `http://localhost:8000/api/health`
- Full VPS + SSL deployment instructions (Caddy / Nginx): see [`DEPLOYMENT.md`](./DEPLOYMENT.md).

---

## Project Structure

```text
TableTell/
├── backend/
│   ├── app/
│   │   ├── agent/                 # LangGraph state graph, self-healing SQL nodes & prompts
│   │   ├── analytics/             # Read-only SQL generator, validator, DuckDB executor & charts
│   │   ├── api/                   # FastAPI routers (datasets, upload, cleaning, chat, hubs, audit)
│   │   ├── cleaning/              # Non-destructive transformers, planner & .py/.md recipe exporter
│   │   ├── core/                  # Config, optional Clerk JWT verification & DuckDB engine
│   │   ├── ingestion/             # Universal 10-format reader & schema inference
│   │   ├── profiling/             # Column stats, variable taxonomy, correlations & text/PII checks
│   │   ├── quality/               # 5-dimension scoring engine & cleaning recommendations
│   │   ├── schemas/               # Pydantic v2 request/response contracts
│   │   ├── services/              # Domain orchestration services
│   │   └── storage/               # Versioned Parquet store & SQLite metadata repository
│   ├── tests/                     # Unit & integration test suites
│   ├── requirements.txt
│   └── run.py
│
├── frontend/
│   ├── src/
│   │   ├── app/                   # Next.js 16 App Router (/datasets, /audit, /studio, /privacy)
│   │   ├── components/
│   │   │   ├── audit/             # 5-D Quality scorecards, column profiler & cleaning plan UI
│   │   │   ├── catalog/           # Dataset catalog & Hugging Face / Kaggle Hub browser
│   │   │   ├── home/              # Landing page sections
│   │   │   ├── studio/            # Conversational SQL Studio, SSE stream & chart renderer
│   │   │   └── workspace/         # Shared workspace shell & state provider
│   │   ├── lib/                   # Typed API client & SSE chat stream client
│   │   └── types/                 # Shared TypeScript interfaces
│   ├── next.config.ts
│   └── package.json
│
├── docs/
│   ├── CASE_STUDIES.md            # Quantitative case studies & DuckDB SQL walkthroughs
│   └── FRONTEND.md                # Frontend architecture notes
├── deploy/                        # Caddy, Nginx & production .env template
├── Dockerfile                     # Backend container image
├── Dockerfile.frontend            # Next.js standalone container image
├── docker-compose.yml             # 2-service production stack
└── DEPLOYMENT.md                  # Self-hosting & VPS setup guide
```

---

## Running Tests & Type Checks

```bash
# Backend unit & milestone suites
cd backend
python -m unittest discover tests/unit

# Frontend TypeScript check & production build
cd frontend
npx tsc --noEmit
npm run build
```

---

## Data Privacy Summary

- **Zero Raw Row Egress**: Only column names, inferred types, and summary metadata are included in LLM SQL-generation prompts—raw rows remain inside your DuckDB/Parquet workspace.
- **Read-Only SQL Guardrails**: Analytical queries are validated and executed in read-only mode (`DROP`, `DELETE`, `UPDATE`, `ALTER`, and `COPY` statements are blocked).
- **BYOK Isolation**: Personal Gemini or Kaggle keys entered in the UI are passed per-request over HTTPS headers and are never written to the server database.

---

## Copyright

Copyright © 2026 Sreylenn Seat. All rights reserved. TableTell is built for students, researchers, and non-profit teams to use; the source code is proprietary and not licensed for public redistribution or resale.

