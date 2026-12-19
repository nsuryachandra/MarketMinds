# MarketMinds — Smart Market Intelligence & Business Risk Analysis

> **A Foundation of Data Science (FDS) Full-Stack Application for Urban Commercial Intelligence in Hyderabad**

MarketMinds is an evidence-first market intelligence and commercial risk evaluation platform focused on Hyderabad. Built as a comprehensive academic project for the **Foundation of Data Science (FDS)** curriculum (2nd-Year B.Tech Computer Science & Engineering), MarketMinds transforms real-world spatial, municipal, transit, educational, and search-interest datasets into actionable decision support for retail entrepreneurs and commercial planners.

---

## 1. Key Features

- **Natural-Language Market Search**: Deterministic search parsing for natural-language queries (e.g. *"Bakery in Ameerpet"*, *"Pharmacy in Kukatpally"*), exact business name matching, and alias normalization.
- **Ten Connected Application Views**:
  1. **Landing**: Overview of Hyderabad retail coverage, dataset provenance, and data limitations.
  2. **Overview (`/dashboard`)**: Market summary metrics, category distribution, top localities, and directional business risk score.
  3. **Market Explorer (`/market-explorer`)**: Interactive locality map (500 m, 1,000 m, 2,000 m radii), competition and accessibility scores, locality rankings, and similarity profiles.
  4. **Competitor Intelligence (`/competitor-intelligence`)**: Distance-sorted nearby competitor table using vectorized NumPy Haversine calculation, category mix (HHI), and CSV export.
  5. **Market Trends (`/market-trends`)**: Historical GHMC trade licence application aggregates, Google Trends relative search interest, and chronological holdout regression evaluations.
  6. **Risk Analysis (`/risk-analysis`)**: Category-weighted directional business risk estimate, optional cost sensitivity inputs, and recommended next steps.
  7. **Location Comparison (`/location-comparison`)**: Side-by-side comparison of 2–4 localities across supply, competition, accessibility, and profile charts.
  8. **Financial Feasibility (`/financial-feasibility`)**: Revenue-based or customer-based 12-month cash flow simulator across Conservative (-15%), Base, and Optimistic (+15%) revenue scenarios.
  9. **Market Assistant (`/market-assistant`)**: Context-grounded conversational assistant powered by NVIDIA NIM API (`qwen/qwen4-35b-a3b`, online-only; no offline deterministic fallback).
  10. **Market FAQs (`/faqs`)**: Searchable FAQ reference covering supported localities, scoring boundaries, financials, and data limitations.
- **Genuine Foundation of Data Science Pipeline**:
  - **Exploratory Data Analysis (EDA)** across all 12 SQLite tables.
  - **Vectorized Spatial Computing** in NumPy.
  - **Diagnostic Correlation Analysis** ($\rho, r, p$-values) in SciPy.
  - **Chronological Time-Series Holdout Regression** (OLS, Ridge, Lasso vs Persistence Baseline) in Scikit-Learn on Google Trends (predicting relative search interest, not revenue) and GHMC applications (where candidate models fail to beat persistence).
  - **K-Means Clustering** (`k=2`, Silhouette `0.237` at 2 km) with singleton cluster rejection and **Ward Hierarchical Clustering** agreement (`ARI = 0.591` at 2 km). Clustering groups localities with similar market profiles and does not directly compute opportunity or risk scores.
  - **Principal Component Analysis (PCA)** 2D projection of 8 locality features explaining `57.84%` of variance at 2,000 m (`50.98%` at 1,000 m). PCA does not compute opportunity or risk scores.
  - **Decision Tree Classification** on real OpenStreetMap POI `name_status` (`88.63%` test accuracy vs `87.15%` majority baseline; `27.34%` unnamed-record minority recall) with explicit class-imbalance analysis.

---

## 2. Technology Stack

- **Frontend**:
  - React 19 / Vite 8 / Tailwind CSS
  - Recharts for data visualization
  - Lucide React for UI iconography
  - Framer Motion for UI transitions
- **Backend**:
  - Python 3.11+ / FastAPI / Uvicorn (20 `/api/v1` endpoints across 15 Python files)
  - SQLite 3 (`backend/marketminds.db`, 12 tables)
  - Pandas & NumPy (data transformation and vectorization)
  - SciPy (statistical hypothesis testing and hierarchical clustering)
  - Scikit-Learn (regression, clustering, PCA, decision trees)
- **AI Integration**:
  - NVIDIA NIM API (`qwen/qwen4-35b-a3b`, online-only; requires valid `NVIDIA_API_KEY`; no offline deterministic chat fallback exists)

---

## 3. Project Directory Layout

```
MarketMinds/
│
├── frontend/                     # React 19 / Vite application
│   ├── public/                   # Static assets and favicons
│   ├── src/                      # Source components, pages, context, and lib
│   │   ├── components/           # UI cards, charts, layout, search console
│   │   ├── context/              # MarketContext shared state provider
│   │   ├── hooks/                # useApiResource custom hook
│   │   ├── lib/                  # api.js client, formatting utilities
│   │   ├── pages/                # All 10 application view pages
│   │   ├── App.jsx               # React Router configuration
│   │   └── main.jsx              # Entry point
│   ├── index.html                # HTML template
│   ├── package.json              # Frontend dependencies and npm scripts
│   ├── vite.config.js            # Vite build configuration
│   ├── tailwind.config.js        # Design tokens and theme styling
│   └── .env.example              # Frontend environment configuration template
│
├── backend/                      # FastAPI Python application
│   ├── analysis/                 # Analytical & machine learning engines
│   │   ├── machine_learning.py   # Core FDS engine (Regression, Clustering, PCA, Tree, EDA)
│   │   ├── market.py             # Catchment metrics, vectorized Haversine distance
│   │   ├── competitors.py        # Nearest competitor discovery and distance sorting
│   │   ├── trends.py             # Historical GHMC & Google Trends aggregations
│   │   ├── risk.py               # Directional risk estimation
│   │   ├── financial.py          # 12-month financial feasibility simulation
│   │   ├── location.py           # Multi-locality side-by-side comparison
│   │   └── search.py             # Deterministic natural-language search parser
│   ├── data/                     # Data cleaning and ingestion pipelines
│   │   ├── data_cleaning.py      # Schema normalizers, category mapping dictionaries
│   │   └── data_loader.py        # Repeatable SQLite ETL importer
│   ├── assistant.py              # NVIDIA NIM conversational assistant integration
│   ├── database.py               # SQLite connection management and table schema
│   ├── main.py                   # FastAPI route dispatching and dependency injection
│   ├── marketminds.db            # Active SQLite database (10,193 businesses, 5,409 mapped, 54 localities, 155 wards)
│   ├── requirements.txt          # Python dependencies (FastAPI, Scikit-learn, SciPy, Pandas)
│   ├── test_fds_backend.py       # Automated backend test suite (7 suites)
│   └── test_browser_all_pages.py # Automated Selenium verification script
│
├── datasets/                     # Real Hyderabad datasets
│   ├── raw/                      # Original OpenStreetMap, GHMC, UDISE, TSRTC, Metro files
│   └── processed/                # Normalized clean CSV files and import summaries
│
├── docs/                         # Academic and technical documentation
│   ├── FDS_CONCEPTS.md           # Syllabus mapping for 2nd-Year B.Tech CSE
│   └── TECHNICAL_REFERENCE.md    # API specification, dataset provenance, mathematical formulas
│
├── README.md                     # Root project guide (this document)
└── .gitignore                    # Git exclusions (caches, node_modules, secrets)
```

---

## 4. Getting Started & Installation

### Prerequisites
- **Node.js** (v18 or higher) and `npm`
- **Python** (v3.10 to v3.14) and `pip`

### Step 1: Clone the Repository
```powershell
git clone <repository-url>
cd MarketMinds
```

### Step 2: Setup and Run the Backend
```powershell
# Navigate to backend
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Start the FastAPI server
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```
- Backend API will be available at: `http://127.0.0.1:8000`
- Interactive Swagger documentation: `http://127.0.0.1:8000/docs`

### Step 3: Setup and Run the Frontend
```powershell
# Open a new terminal and navigate to frontend
cd frontend

# Install npm dependencies
npm install

# Start Vite development server
npm run dev

# Or compile and preview production bundle
npm run build
npm run preview -- --port 5173 --host 127.0.0.1
```
- Frontend application will be available at: `http://127.0.0.1:5173`

---

## 5. Deploying on Render (Unified Full-Stack Web Service)

MarketMinds is configured for **unified single-service deployment** on [Render](https://render.com). The FastAPI backend serves both the compiled React SPA frontend (HTML, static assets, and client-side routes) and the complete `/api/v1` data suite on the exact same port and domain.

### Deployment via Render Blueprint (Recommended)
1. Push your repository to GitHub.
2. In the Render Dashboard, click **New +** $\to$ **Blueprint**.
3. Connect your repository. Render automatically reads `render.yaml` and executes:
   - **Build Command**: `./build.sh` (builds frontend to `frontend/dist`, installs Python dependencies, and initializes SQLite)
   - **Start Command**: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
4. Click **Apply**. Your full-stack application is live at `https://<service-name>.onrender.com` with zero extra configuration!

### Manual Web Service Setup (Alternative)
- **Service Type**: Web Service
- **Environment**: Python
- **Build Command**: `./build.sh`
- **Start Command**: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables**:
  - `PYTHON_VERSION`: `3.11.9`
  - `NODE_VERSION`: `20.18.0`

---

## 6. Automated Verification & Testing

MarketMinds includes comprehensive automated test suites verifying database integrity, API contracts, machine learning models, and frontend responsiveness:

```powershell
# 1. Run Backend & FDS Algorithms Test Suite:
python backend/test_fds_backend.py

# 2. Run Headless Browser Audit across application pages:
python backend/test_browser_all_pages.py

# 3. Verify Frontend Code Style and Production Build:
cd frontend
npm run lint
npm run build
```

---

## 6. Public Datasets & Data Boundaries

MarketMinds integrates **10 external datasets** (plus 1 internal `locality_reference_points` table of **54 Hyderabad localities**, forming **11 source metadata records** across **5 public source families**) inside **12 SQLite tables**:
- **OpenStreetMap (OSM)**: 10,193 valid points of interest across Hyderabad (`5,409` mapped to 13 business categories).
- **GHMC Wards & Trade Licences**: 155 administrative wards, 720 circle-level monthly trade licence records (2022–2023), and 52 monthly citywide approval records (`237,279` underlying records).
- **Hyderabad Transit (TSRTC & HMRL GTFS)**: 5,028 mapped bus stops and 57 rapid-transit parent stations.
- **UDISE+ 2024–2025**: 3,181 school profile records aggregated at ward level.
- **Google Trends**: 1,310 weekly search-interest observations across 5 supported categories (`restaurants`, `grocery`, `fashion`, `pharmacy`, `fitness`).
- **Census 2011 (Archived Context)**: 108 historical ward rows stored for administrative reference; not joined into locality population metrics because ward numbering changed.

### Scientific Honesty Disclosures
1. **OpenStreetMap Incompleteness**: Mapped POIs represent community contributions; low counts do not guarantee low commercial activity.
2. **Circular Catchment Overlap**: Locality catchments overlap; counts cannot be summed to unique municipal totals.
3. **Weighted Scoring vs. Machine Learning**: Opportunity and risk indices use deterministic weighted formulas; risk scores indicate directional pressure and are NOT probabilities of business failure. Prescriptive advice is rule-based, and financial estimates reflect user-entered assumptions only.
4. **No Ground-Truth Commercial Failure Records**: OpenStreetMap tracks active POIs, not closures or bankruptcies. Predicting business failure is unsupported.
5. **Administrative & Search Signals**: GHMC licence applications represent administrative volume rather than confirmed openings (`baseline_not_beaten` in regression, $R^2 < 0$), and Google Trends measures relative search interest (0–100) rather than customer demand.

---

## 7. Additional Documentation

- [FDS_CONCEPTS.md](file:///c:/Users/nsury/Downloads/Aurora/2nd%20Year/TERM-2/FDS/Project-ui/docs/FDS_CONCEPTS.md) — Comprehensive Foundation of Data Science curriculum mapping (Modules 1–8).
- [TECHNICAL_REFERENCE.md](file:///c:/Users/nsury/Downloads/Aurora/2nd%20Year/TERM-2/FDS/Project-ui/docs/TECHNICAL_REFERENCE.md) — Complete `/api/v1` specification, dataset schema inventory, and mathematical formulations.

---

## 8. License

Academic project developed for educational demonstration in the Foundation of Data Science course. Dataset attribution remains with OpenStreetMap contributors, GHMC, UDISE+, and Google Trends.
