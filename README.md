# BrickJewels — AI-Powered Jewelry Discovery (Databricks App)

BrickJewels is a full-stack **Databricks App** demonstrating multimodal AI search,
LLM-powered visual attribute extraction, Vector Search similarity, dynamic
metal-based pricing, and an internal analytics console (embedded Lakeview + Genie).

- **Frontend:** React 18 + Vite + Tailwind (pre-built into `app/backend/static/`)
- **Backend:** FastAPI (serves the API and the static SPA)
- **Data/AI:** Unity Catalog, Vector Search, Foundation Model APIs, Lakebase (Postgres)

> This repo is **fully config-driven** — every workspace-specific value (catalog,
> schema, hosts, warehouse, job IDs, credentials) is read from environment
> variables. No infrastructure IDs are committed. Copy the `*.example` files and
> fill in your own.

## Repository layout

```
app/                 # the Databricks App (deploy target)
  backend/main.py    # FastAPI backend
  backend/static/    # pre-built frontend (committed so the app is deployable as-is)
  frontend/          # React source (rebuild with: npm install && npm run build)
  app.yaml.example   # → copy to app.yaml
  admin_config.example.json  # → copy to admin_config.json
generate_data.py           # enrich raw products + LLM vision attributes
setup_vector_search.py     # build embeddings + Vector Search index
scripts/generate_dummy_data.py  # seed Lakebase orders/users/nudges
notebooks/                 # metal-price refresh, nudge emails, CDC, continuous data
databricks.yml.example     # → copy to databricks.yml (DABs bundle)
```

## Setup

1. **Config files** (all gitignored):
   ```bash
   cp app/app.yaml.example app/app.yaml
   cp databricks.yml.example databricks.yml
   cp app/admin_config.example.json app/admin_config.json
   ```
   Then edit each and replace the `<placeholders>` with your workspace values.

2. **Generate data** (run on Databricks or locally via Databricks Connect):
   ```bash
   export BRICKJEWELS_CATALOG=<your_catalog> BRICKJEWELS_SCHEMA=<your_schema>
   export DATABRICKS_HOST=https://<your-workspace>.cloud.databricks.com
   export DATABRICKS_PROFILE=<your_cli_profile>
   python generate_data.py
   python setup_vector_search.py
   ```

3. **Build the frontend** (only if you changed `frontend/`):
   ```bash
   cd app/frontend && npm install && npm run build
   cp -r dist/* ../backend/static/
   ```

4. **Deploy** the app (Databricks Asset Bundle or `databricks apps deploy`).

## Configuration reference

App config lives in `app.yaml` (env vars injected into the App runtime). The
Databricks Apps runtime also injects `DATABRICKS_HOST`, `DATABRICKS_CLIENT_ID`,
and `DATABRICKS_CLIENT_SECRET` automatically for the App's service principal.

| Env var | Purpose |
|---|---|
| `BRICKJEWELS_CATALOG` | Unity Catalog catalog holding product data |
| `BRICKJEWELS_SCHEMA` | Schema for products / embeddings |
| `PRODUCTS_TABLE` | Override the enriched-products table name (derived by default) |
| `VS_ENDPOINT` / `VS_INDEX` | Vector Search endpoint + index |
| `EMBEDDING_MODEL` / `LLM_MODEL` | FM API model endpoints |
| `IMAGE_VOLUME_PATH` | UC Volume path for product images |
| `DATABRICKS_WAREHOUSE_ID` | SQL warehouse for UC queries |
| `LAKEBASE_HOST` / `LAKEBASE_DB` / `LAKEBASE_PORT` | Lakebase (Postgres) for orders/users/nudges |
| `LAKEVIEW_DASHBOARD_ID` / `GENIE_SPACE_ID` | Embedded analytics (Internal Analytics tab) |
| `PRICE_REFRESH_JOB_ID` / `NUDGE_EMAIL_JOB_ID` | Job IDs for admin-triggered workflows |

Notebooks/scripts additionally read `DATABRICKS_HOST`, `DATABRICKS_PROFILE`,
and `BRICKJEWELS_APP_URL`. SP credentials for the jobs come from a Databricks
secret scope (`dbutils.secrets`), never from source.

## Admin / analyst access

The Internal Analytics area authenticates against `app/admin_config.json`
(gitignored). Copy `admin_config.example.json` and set real credentials.
