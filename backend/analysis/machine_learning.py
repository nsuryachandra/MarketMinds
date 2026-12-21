"""Foundation of Data Science (FDS) analytics and ML engine for MarketMinds."""

from __future__ import annotations

# Imports and Configuration
import threading
from datetime import timedelta
from typing import Any

import numpy as np
import pandas as pd
import sklearn.metrics as skm
from scipy.cluster.hierarchy import fcluster, linkage
from scipy.stats import pearsonr, spearmanr
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from data.data_cleaning import percentage

MODEL_RANDOM_STATE, MIN_LOCALITY_SUPPORT = 42, 3
TREND_TEST_WEEKS, ACTIVITY_TEST_MONTHS = 52, 12

FEATURE_LABELS = {
    "mapped_places": "mapped places", "category_diversity": "category diversity",
    "category_concentration": "category concentration", "named_share_pct": "named-place share",
    "bus_stops": "mapped bus stops", "metro_stations": "mapped metro stations",
    "ward_schools": "schools in the assigned ward", "licence_applications": "recorded circle applications",
}
CLUSTER_FEATURES = tuple(FEATURE_LABELS)
DRIVER_FEATURES = ("bus_stops", "metro_stations", "ward_schools", "licence_applications")
TREND_FEATURES = ("lag1", "lag2", "lag4", "rolling_4", "rolling_12", "week_sin", "week_cos")

_CACHE: dict[tuple[Any, ...], Any] = {}
_CACHE_LOCK = threading.Lock()
_DATASET_STAMP: int | None = None


def _round(value: Any, digits: int = 2) -> float | None:
    return None if value is None or pd.isna(value) else round(float(value), digits)


def _cached(parts: tuple[Any, ...], builder: Any) -> Any:
    """Thread-safe cache invalidated automatically when SQLite file mtime changes."""
    from database import DB_PATH

    global _DATASET_STAMP
    stamp = DB_PATH.stat().st_mtime_ns if DB_PATH.exists() else 0
    with _CACHE_LOCK:
        if stamp != _DATASET_STAMP:
            _CACHE.clear()
            _DATASET_STAMP = stamp
        key = (stamp, *parts)
        if key in _CACHE:
            return _CACHE[key]
    value = builder()
    with _CACHE_LOCK:
        _CACHE[key] = value
    return value


def _haversine_km_vec(lat1: Any, lon1: Any, lat2: Any, lon2: Any) -> Any:
    """Vectorized Haversine distance (km) using NumPy."""
    phi1, phi2 = np.radians(lat1), np.radians(lat2)
    a = np.sin(np.radians(lat2 - lat1) / 2.0) ** 2 + np.cos(phi1) * np.cos(phi2) * np.sin(np.radians(lon2 - lon1) / 2.0) ** 2
    return 2.0 * 6371.0088 * np.arcsin(np.sqrt(np.clip(a, 0.0, 1.0)))


# Data Loading and Feature Engineering
def get_locality_features(connection: Any, category_id: str, radius_m: int) -> pd.DataFrame:
    """Acquire SQLite tables into Pandas DataFrames and engineer locality catchment features."""
    localities = pd.read_sql_query("SELECT id, name, zone, latitude, longitude, ward_no, circle_no, circle_name FROM localities ORDER BY name", connection)
    businesses = pd.read_sql_query("SELECT category_id, latitude, longitude, name_status, inside_ghmc FROM businesses WHERE latitude IS NOT NULL AND longitude IS NOT NULL", connection)
    bus_df = pd.read_sql_query("SELECT latitude, longitude FROM bus_stops", connection)
    metro_df = pd.read_sql_query("SELECT latitude, longitude FROM metro_stations", connection)
    school_counts = pd.read_sql_query("SELECT ward_no FROM schools WHERE ward_no IS NOT NULL", connection).groupby("ward_no").size()
    circle_totals = pd.read_sql_query("SELECT circle_no, applications FROM trade_license_monthly", connection).groupby("circle_no")["applications"].sum()

    b_lat, b_lon = businesses["latitude"].to_numpy(float), businesses["longitude"].to_numpy(float)
    b_cat, b_name, b_ghmc = businesses["category_id"].to_numpy(), businesses["name_status"].to_numpy(), businesses["inside_ghmc"].to_numpy(int)
    bus_lat, bus_lon = bus_df["latitude"].to_numpy(float), bus_df["longitude"].to_numpy(float)
    met_lat, met_lon = metro_df["latitude"].to_numpy(float), metro_df["longitude"].to_numpy(float)
    radius_km = radius_m / 1000.0

    rows = []
    for loc in localities.itertuples(index=False):
        in_r = _haversine_km_vec(loc.latitude, loc.longitude, b_lat, b_lon) <= radius_km
        cats = b_cat[in_r]
        mapped = pd.notna(cats)
        mapped_count = int(np.sum(mapped))
        conc, div = None, 0
        if mapped_count > 0:
            uniq, cnts = np.unique(cats[mapped], return_counts=True)
            div, conc = int(len(uniq)), float(np.sum((cnts / mapped_count) ** 2) * 10000.0)
        apps = circle_totals.get(loc.circle_no) if loc.circle_no is not None else None
        rows.append({
            "id": loc.id, "name": loc.name, "zone": loc.zone, "latitude": float(loc.latitude), "longitude": float(loc.longitude),
            "ward_no": loc.ward_no, "circle_no": loc.circle_no, "circle_name": loc.circle_name,
            "selected_category_count": int(np.sum(cats == category_id)), "mapped_places": mapped_count,
            "category_diversity": div, "category_concentration": conc,
            "named_share_pct": _round(percentage(int(np.sum(b_name[in_r][mapped] == "named")), mapped_count)),
            "ward_assigned_share_pct": _round(percentage(int(np.sum(b_ghmc[in_r][mapped])), mapped_count)),
            "bus_stops": int(np.sum(_haversine_km_vec(loc.latitude, loc.longitude, bus_lat, bus_lon) <= radius_km)),
            "metro_stations": int(np.sum(_haversine_km_vec(loc.latitude, loc.longitude, met_lat, met_lon) <= radius_km)),
            "ward_schools": int(school_counts.get(loc.ward_no, 0)) if loc.ward_no is not None else 0,
            "licence_applications": float(apps) if apps is not None and not pd.isna(apps) else None,
        })
    return pd.DataFrame(rows)


# Exploratory Data Analysis
def run_full_eda(connection: Any) -> dict[str, Any]:
    """Profile core SQLite tables: shape, missing values, duplicates, IQR outliers, and category mix."""
    tables = ("businesses", "localities", "trade_license_monthly", "ghmc_activity", "search_trends", "schools", "bus_stops", "metro_stations", "wards")
    eda_report: dict[str, Any] = {}
    for table in tables:
        data = pd.read_sql_query(f"SELECT * FROM {table}", connection)
        outliers_iqr = {}
        for col in data.select_dtypes(include=[np.number]).columns:
            s = data[col].dropna()
            if len(s) < 10:
                continue
            q25, q75 = s.quantile(0.25), s.quantile(0.75)
            iqr = q75 - q25
            if iqr > 0:
                cnt = int(((s < q25 - 1.5 * iqr) | (s > q75 + 1.5 * iqr)).sum())
                if cnt > 0:
                    outliers_iqr[col] = cnt
        eda_report[table] = {
            "shape": {"rows": int(data.shape[0]), "columns": int(data.shape[1])},
            "columns": list(data.columns),
            "missing_values": {col: int(cnt) for col, cnt in data.isnull().sum().items() if cnt > 0},
            "duplicate_rows": int(data.duplicated().sum()),
            "outliers_iqr": outliers_iqr,
        }

    b_df = pd.read_sql_query("SELECT category_id, name_status, inside_ghmc FROM businesses", connection)
    return {
        "dataset_audit": eda_report,
        "category_distribution": {str(k): int(v) for k, v in b_df["category_id"].value_counts(dropna=False).items()},
        "eda_summary": {
            "total_mapped_pois": int(b_df["category_id"].notna().sum()),
            "total_unmapped_pois": int(b_df["category_id"].isna().sum()),
            "named_poi_share_pct": _round(percentage(int((b_df["name_status"] == "named").sum()), len(b_df))),
            "inside_ghmc_share_pct": _round(percentage(int(b_df["inside_ghmc"].sum()), len(b_df))),
        },
    }


# Descriptive Analytics
def descriptive_summary(features: pd.DataFrame) -> dict[str, Any]:
    """Compute count, mean, std, median, min, max, quartiles, and IQR across locality metrics."""
    num_cols = ["mapped_places", "selected_category_count", "category_diversity", "category_concentration", "named_share_pct", *DRIVER_FEATURES]
    desc = features[num_cols].describe()
    return {
        col: {
            "count": int(desc.loc["count", col]), "mean": _round(desc.loc["mean", col]),
            "std": _round(desc.loc["std", col]), "median": _round(desc.loc["50%", col]),
            "min": _round(desc.loc["min", col]), "max": _round(desc.loc["max", col]),
            "q25": _round(desc.loc["25%", col]), "q75": _round(desc.loc["75%", col]),
            "iqr": _round(desc.loc["75%", col] - desc.loc["25%", col]),
        }
        for col in num_cols
    }


# Diagnostic Analytics
def diagnostic_correlations(features: pd.DataFrame) -> dict[str, Any]:
    """Compute Spearman rank and Pearson product-moment correlations against mapped business supply."""
    rows: list[dict[str, Any]] = []
    target = pd.to_numeric(features["mapped_places"], errors="coerce")
    for feature in DRIVER_FEATURES:
        values = pd.to_numeric(features[feature], errors="coerce")
        valid = values.notna() & target.notna()
        n = int(valid.sum())
        if n < 5 or values[valid].nunique() < 2:
            continue
        spear, pear = spearmanr(values[valid], target[valid]), pearsonr(values[valid], target[valid])
        rho, p_val = float(spear.statistic), float(spear.pvalue)
        direction = "positive" if rho >= 0 else "inverse"
        strength = "strong" if abs(rho) >= 0.6 else "moderate" if abs(rho) >= 0.35 else "weak"
        note = " (Not statistically significant at α=0.05 due to small locality sample)." if p_val >= 0.05 else ""
        rows.append({
            "feature": feature, "label": FEATURE_LABELS[feature],
            "spearman_rho": _round(rho, 3), "spearman_p": _round(p_val, 4),
            "pearson_r": _round(float(pear.statistic), 3), "pearson_p": _round(float(pear.pvalue), 4),
            "sample_size": n, "is_significant": bool(p_val < 0.05), "direction": direction, "strength": strength,
            "explanation": f"Observed {strength} {direction} correlation ({rho:+.2f}, p={p_val:.3f}) between {FEATURE_LABELS[feature]} and mapped commercial places.{note}",
        })
    rows.sort(key=lambda item: (-abs(item["spearman_rho"] or 0), item["feature"]))
    return {
        "method": "Spearman rank correlation and Pearson product-moment correlation",
        "sample_size": int(len(features)), "drivers": rows,
        "causality_disclaimer": "Correlation indicates co-occurrence in mapped OpenStreetMap data, not causation. Higher transport stops or schools do not automatically create customer footfall or profit.",
    }


# Predictive Analytics and Regression
def _prepare_lagged_series(frame: pd.DataFrame, date_col: str, val_col: str, weekly: bool) -> pd.DataFrame:
    """Parse dates/values and build shifted lag and rolling features without future leakage."""
    df = frame.copy()
    df[date_col] = pd.to_datetime(df[date_col], errors="coerce")
    df["_val"] = pd.to_numeric(df[val_col], errors="coerce")
    df = df.dropna(subset=[date_col, "_val"]).reset_index(drop=True)
    df["lag1"], df["lag2"] = df["_val"].shift(1), df["_val"].shift(2)
    if weekly:
        df["lag4"] = df["_val"].shift(4)
        df["rolling_4"] = df["_val"].shift(1).rolling(4, min_periods=4).mean()
        df["rolling_12"] = df["_val"].shift(1).rolling(12, min_periods=12).mean()
        wk = df[date_col].dt.isocalendar().week.astype(float)
        df["week_sin"], df["week_cos"] = np.sin(2.0 * np.pi * wk / 52.0), np.cos(2.0 * np.pi * wk / 52.0)
    else:
        df["rolling_3"] = df["_val"].shift(1).rolling(3, min_periods=3).mean()
    return df


def _evaluate_regression_suite(
    X_train: pd.DataFrame, y_train: np.ndarray, X_test: pd.DataFrame, y_test: np.ndarray,
    baseline_preds: np.ndarray, lasso_alpha: float,
) -> tuple[dict[str, float], list[dict[str, Any]], tuple[str, Any, np.ndarray]]:
    """Fit train-only StandardScaler, then evaluate OLS, Ridge, and Lasso vs Lag-1 persistence."""
    base_mae = float(skm.mean_absolute_error(y_test, baseline_preds))
    base_rmse = float(np.sqrt(skm.mean_squared_error(y_test, baseline_preds)))
    base_r2 = float(skm.r2_score(y_test, baseline_preds))

    scaler = StandardScaler()
    X_tr, X_te = scaler.fit_transform(X_train), scaler.transform(X_test)
    candidates = [
        ("Linear Regression", LinearRegression()),
        ("Ridge Regression (alpha=1.0)", Ridge(alpha=1.0, random_state=MODEL_RANDOM_STATE)),
        (f"Lasso Regression (alpha={lasso_alpha})", Lasso(alpha=lasso_alpha, random_state=MODEL_RANDOM_STATE)),
    ]

    results, best_candidate, best_rmse = [], None, float("inf")
    for name, model in candidates:
        model.fit(X_tr, y_train)
        predictions = model.predict(X_te)
        mae = float(skm.mean_absolute_error(y_test, predictions))
        rmse = float(np.sqrt(skm.mean_squared_error(y_test, predictions)))
        r2 = float(skm.r2_score(y_test, predictions))
        beats_rmse, beats_mae = bool(rmse < base_rmse and r2 > 0), bool(mae < base_mae)
        summary = "improves_both" if (beats_rmse and beats_mae) else "improves_rmse_worsens_mae" if beats_rmse else "inferior_to_baseline"
        results.append({
            "model_name": name, "mae": _round(mae, 2), "rmse": _round(rmse, 2), "r2": _round(r2, 3),
            "beats_baseline": beats_rmse, "beats_baseline_rmse": beats_rmse, "beats_baseline_mae": beats_mae,
            "performance_summary": summary,
            "rmse_improvement_pct": _round(percentage(base_rmse - rmse, base_rmse), 2),
            "mae_change_pct": _round(percentage(mae - base_mae, base_mae), 2),
        })
        if rmse < best_rmse:
            best_rmse, best_candidate = rmse, (name, model, y_test - predictions)
    return {"mae": base_mae, "rmse": base_rmse, "r2": base_r2}, results, best_candidate


def evaluate_search_interest_regression(connection: Any, category_id: str) -> dict[str, Any]:
    """Chronological 52-week holdout regression on Google Trends relative interest (0-100)."""
    raw = pd.read_sql_query("SELECT term, term_label, week_start, interest FROM search_trends WHERE mapped_category_id = ? ORDER BY week_start", connection, params=(category_id,))
    if raw.empty:
        return {"status": "not_available", "message": "No search-interest series is mapped to this category.", "available_categories": ["restaurants", "grocery", "fashion", "pharmacy", "fitness"], "model_comparison": [], "best_model": None}

    frame = _prepare_lagged_series(raw, "week_start", "interest", weekly=True)
    complete = frame.dropna(subset=list(TREND_FEATURES)).reset_index(drop=True)
    if len(complete) < TREND_TEST_WEEKS + 40:
        return {"status": "insufficient_history", "message": "The search-interest series is too short for a 52-week chronological holdout.", "model_comparison": [], "best_model": None}

    train, test = complete.iloc[:-TREND_TEST_WEEKS], complete.iloc[-TREND_TEST_WEEKS:]
    base, results, (best_name, best_model, holdout_residuals) = _evaluate_regression_suite(
        train.loc[:, TREND_FEATURES], train["_val"].to_numpy(float),
        test.loc[:, TREND_FEATURES], test["_val"].to_numpy(float), test["lag1"].to_numpy(float), lasso_alpha=0.1,
    )
    beats_rmse = any(r["beats_baseline_rmse"] for r in results)
    beats_both = any(r["beats_baseline_rmse"] and r["beats_baseline_mae"] for r in results)
    status = "validated" if beats_both else "mixed_performance" if beats_rmse else "baseline_not_beaten"

    forecast = None
    if beats_rmse:
        # Preserve genuine out-of-sample holdout residuals before refitting on full series with its own scaler
        res_std = float(np.std(holdout_residuals, ddof=1)) if len(holdout_residuals) > 1 else 1.0
        full_scaler = StandardScaler()
        best_model.fit(full_scaler.fit_transform(complete.loc[:, TREND_FEATURES]), complete["_val"])

        next_week = frame.iloc[-1]["week_start"] + timedelta(days=7)
        nw = float(next_week.isocalendar().week)
        next_df = pd.DataFrame([{
            "lag1": float(frame["_val"].iloc[-1]), "lag2": float(frame["_val"].iloc[-2]),
            "lag4": float(frame["_val"].iloc[-4]), "rolling_4": float(frame["_val"].iloc[-4:].mean()),
            "rolling_12": float(frame["_val"].iloc[-12:].mean()),
            "week_sin": float(np.sin(2.0 * np.pi * nw / 52.0)), "week_cos": float(np.cos(2.0 * np.pi * nw / 52.0)),
        }], columns=list(TREND_FEATURES))
        pred_val = float(best_model.predict(full_scaler.transform(next_df))[0])
        lower, upper = _round(max(0.0, pred_val - 1.96 * res_std), 1), _round(min(100.0, pred_val + 1.96 * res_std), 1)
        forecast = {
            "target_week": str(next_week.date()), "predicted_interest": _round(pred_val, 1),
            "confidence_interval_95": {"lower": lower, "upper": upper},
            "uncertainty_range": {
                "lower": lower, "upper": upper, "residual_std_error": _round(res_std, 2),
                "interval_type": "Experimental prediction band (±1.96 × holdout residual s_e)",
                "assumptions": "Assumes approximate error normality and temporal stationarity; bounds clipped to [0, 100].",
            },
            "scale": "0–100 relative search interest", "model_used": best_name,
        }

    return {
        "status": status,
        "selection_rule": {"primary_metric": "RMSE", "rationale": "Root Mean Squared Error is the primary metric to penalize large forecasting outliers; MAE is reported side-by-side to detect mixed trade-offs.", "status": status},
        "term": frame["term"].iloc[0], "term_label": frame["term_label"].iloc[0], "category_id": category_id,
        "sample_size": len(complete), "training_size": len(train), "test_size": len(test),
        "test_period": {"start": str(test["week_start"].iloc[0].date()), "end": str(test["week_start"].iloc[-1].date())},
        "baseline_persistence": {"name": "Naive Lag-1 Persistence (previous week value)", "mae": _round(base["mae"], 2), "rmse": _round(base["rmse"], 2), "r2": _round(base["r2"], 3)},
        "candidate_models": results, "best_model": best_name, "forecast": forecast,
        "notes": [
            "Evaluated Linear, Ridge, and Lasso regression models on chronological 52-week holdout.",
            "Features strictly utilize past observations to avoid data leakage.",
            "Target is relative search interest on a 0-100 scale; this is NOT business sales or customer demand.",
            "Prediction uncertainty intervals are derived from empirical holdout residuals (±1.96 s_e) with [0, 100] bounds clipping.",
        ],
    }


def evaluate_ghmc_activity_regression(connection: Any) -> dict[str, Any]:
    """Chronological 12-month holdout regression on GHMC monthly licence application counts."""
    raw = pd.read_sql_query("SELECT period_start, approval_count FROM ghmc_activity ORDER BY period_start", connection)
    features = ["lag1", "lag2", "rolling_3"]
    clean = _prepare_lagged_series(raw, "period_start", "approval_count", weekly=False).dropna(subset=features).reset_index(drop=True)
    if len(clean) < ACTIVITY_TEST_MONTHS + 12:
        return {"status": "insufficient_history", "message": "Too few monthly observations for a rigorous holdout evaluation.", "candidate_models": []}

    train, test = clean.iloc[:-ACTIVITY_TEST_MONTHS], clean.iloc[-ACTIVITY_TEST_MONTHS:]
    base, suite, _ = _evaluate_regression_suite(
        train[features], train["_val"].to_numpy(float),
        test[features], test["_val"].to_numpy(float), test["lag1"].to_numpy(float), lasso_alpha=10.0,
    )
    results = [
        {"model_name": r["model_name"], "mae": r["mae"], "rmse": r["rmse"], "r2": r["r2"], "beats_baseline": bool(r["beats_baseline_mae"] and (r["r2"] or 0) > 0)}
        for r in suite
    ]
    any_beat = any(r["beats_baseline"] for r in results)
    return {
        "status": "validated" if any_beat else "baseline_not_beaten",
        "message": (
            "Fitted regression model outperformed the persistence baseline." if any_beat
            else "Regression models did not outperform the simple previous-month baseline (Lag-1) on the holdout set; therefore, no forward extrapolation is recommended as a reliable forecast."
        ),
        "target": "GHMC Monthly Trade Licence Approvals", "sample_size": len(clean), "train_months": len(train), "test_months": len(test),
        "baseline_persistence": {"name": "Naive Lag-1 Persistence (previous month approvals)", "mae": _round(base["mae"], 2), "rmse": _round(base["rmse"], 2), "r2": _round(base["r2"], 3)},
        "candidate_models": results,
        "note": "Data honesty: When machine learning models fail to outperform simple baselines on real data, Data Science standards mandate reporting the result rather than publishing inaccurate forecasts.",
    }


# Classification
def evaluate_decision_tree_classification(connection: Any) -> dict[str, Any]:
    """Stratified DecisionTreeClassifier predicting genuine OSM name_status vs majority baseline."""
    data = pd.read_sql_query("SELECT name_status, category_id, latitude, longitude, inside_ghmc FROM businesses WHERE category_id IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL", connection)
    if data.empty or len(data) < 50:
        return {"status": "unsupported", "reason": "Insufficient business records for classification."}

    y = (data["name_status"] == "named").astype(int)
    X = pd.get_dummies(data[["category_id", "latitude", "longitude", "inside_ghmc"]], drop_first=True)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.20, random_state=MODEL_RANDOM_STATE, stratify=y)

    dummy_acc = float(skm.accuracy_score(y_test, DummyClassifier(strategy="most_frequent").fit(X_train, y_train).predict(X_test)))
    model = DecisionTreeClassifier(max_depth=4, random_state=MODEL_RANDOM_STATE).fit(X_train, y_train)
    preds = model.predict(X_test)
    tree_acc = float(skm.accuracy_score(y_test, preds))
    cm = skm.confusion_matrix(y_test, preds).tolist()
    tn, fp, fn = cm[0][0], cm[0][1], cm[1][0]
    min_rec = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0
    min_prec = float(tn / (tn + fn)) if (tn + fn) > 0 else 0.0
    named_pct = _round(percentage(int(y.sum()), len(y)))
    importances = sorted(
        [{"feature": col, "importance": _round(imp, 3)} for col, imp in zip(X.columns, model.feature_importances_) if imp > 0.01],
        key=lambda item: -item["importance"],
    )
    return {
        "status": "evaluated_on_real_field", "dataset": "OpenStreetMap Mapped Businesses (Hyderabad)",
        "target_field": "name_status ('named' vs 'unnamed' mapped outlet)",
        "target_distribution": {"named": int(y.sum()), "unnamed": int((1 - y).sum()), "named_pct": named_pct},
        "sample_size": len(data), "train_size": len(X_train), "test_size": len(X_test),
        "model": "DecisionTreeClassifier (max_depth=4)", "baseline_majority_accuracy": _round(dummy_acc, 4),
        "decision_tree_accuracy": _round(tree_acc, 4), "accuracy_improvement_pct": _round(percentage(tree_acc - dummy_acc, dummy_acc), 2),
        "metrics": {
            "precision": _round(skm.precision_score(y_test, preds, zero_division=0), 4),
            "recall": _round(skm.recall_score(y_test, preds, zero_division=0), 4),
            "f1_score": _round(skm.f1_score(y_test, preds, zero_division=0), 4),
            "minority_class_unnamed_recall": _round(min_rec, 4), "minority_class_unnamed_precision": _round(min_prec, 4),
            "confusion_matrix": cm, "confusion_matrix_labels": [["TN (unnamed)", "FP"], ["FN", "TP (named)"]],
        },
        "class_imbalance_analysis": {
            "majority_class": f"named ({named_pct:.2f}%)", "minority_class": f"unnamed ({100.0 - named_pct:.2f}%)",
            "minority_test_samples": int(tn + fp), "minority_correctly_detected": int(tn), "minority_recall_pct": _round(min_rec * 100.0, 2),
            "academic_evaluation_note": (
                f"The {tree_acc*100.0:.2f}% test accuracy is heavily anchored by the {named_pct:.2f}% majority class. "
                f"The classifier only detects {min_rec*100.0:.1f}% of unnamed POIs ({tn}/{tn + fp}). "
                "In Foundation of Data Science, accuracy on imbalanced targets must never be interpreted in isolation without minority recall."
            ),
        },
        "top_feature_importances": importances[:6],
        "production_business_outcome_feasibility": {
            "supported": False,
            "reason": (
                "The datasets contain no ground-truth business closure, bankruptcy, or revenue labels. "
                "OpenStreetMap records currently mapped points of interest; it does not track closed businesses. "
                "Inventing synthetic 'high-risk' or 'failed' labels violates Foundation of Data Science principles. "
                "Therefore, commercial outcome classification is properly documented as unsupported."
            ),
        },
    }


# Clustering and PCA
def cluster_and_pca_bundle(features: pd.DataFrame) -> dict[str, Any]:
    """Run StandardScaler, K-Means silhouette selection, Ward hierarchical ARI, and 2D PCA."""
    eligible = features[features["mapped_places"] >= MIN_LOCALITY_SUPPORT].copy()
    empty = {"status": "insufficient_data", "features": features, "eligible_ids": eligible["id"].tolist(), "model": None, "labels": {}, "coordinates": {}, "profiles": []}
    if len(eligible) < 6:
        return {**empty, "message": "Too few localities meet mapped data threshold for stable statistical clustering."}

    matrix = eligible.loc[:, CLUSTER_FEATURES].apply(pd.to_numeric, errors="coerce")
    matrix = matrix.fillna(matrix.median())
    scaled = StandardScaler().fit_transform(matrix)

    candidates, eval_records = [], []
    for k in range(2, min(5, len(eligible) - 1) + 1):
        labels_k = KMeans(n_clusters=k, n_init=30, random_state=MODEL_RANDOM_STATE).fit_predict(scaled)
        sizes = np.bincount(labels_k)
        if int(sizes.min()) < 2:
            continue
        score = float(skm.silhouette_score(scaled, labels_k))
        eval_records.append({"k": k, "silhouette_score": _round(score, 3), "cluster_sizes": sizes.tolist()})
        candidates.append((score, k, labels_k))
    if not candidates:
        return {**empty, "message": "No stable clustering solution was found."}

    best_score, cluster_count, labels = max(candidates, key=lambda x: (x[0], -x[1]))
    ward_labels = fcluster(linkage(scaled, method="ward", metric="euclidean"), t=cluster_count, criterion="maxclust") - 1
    try:
        ari = float(skm.adjusted_rand_score(labels, ward_labels))
    except ValueError:
        ari = None

    pca = PCA(n_components=2, random_state=MODEL_RANDOM_STATE)
    coords = pca.fit_transform(scaled)
    var_ratio = [float(v) for v in pca.explained_variance_ratio_]
    pc1_pct, pc2_pct = _round(var_ratio[0] * 100.0, 2), _round(var_ratio[1] * 100.0, 2)
    total_var_pct = _round(sum(var_ratio) * 100.0, 2)

    medians = eligible.loc[:, CLUSTER_FEATURES].median(numeric_only=True)
    profiles, profile_map = [], {}
    for cid in range(cluster_count):
        members = eligible.loc[labels == cid]
        means = members.loc[:, CLUSTER_FEATURES].mean(numeric_only=True)
        supply_band = "Higher" if means["mapped_places"] >= medians["mapped_places"] else "Lower"
        access_avg = ((eligible["bus_stops"] <= means["bus_stops"]).mean() + (eligible["metro_stations"] <= means["metro_stations"]).mean()) / 2.0
        prof = {
            "cluster_id": cid, "label": f"{supply_band}-supply, {'stronger' if access_avg >= 0.5 else 'lighter'}-transit market",
            "description": f"Similarity cluster averaging {means['mapped_places']:.0f} mapped places, {means['bus_stops']:.0f} bus stops, and {means['metro_stations']:.1f} metro stations.",
            "size": int(len(members)), "member_names": members["name"].tolist(),
            "mean_values": {k: _round(means[k], 2) for k in CLUSTER_FEATURES},
        }
        profiles.append(prof)
        profile_map[cid] = prof

    eligible_ids = eligible["id"].tolist()
    return {
        "status": "available", "message": None, "features": features, "eligible_ids": eligible_ids,
        "labels": {loc_id: int(labels[i]) for i, loc_id in enumerate(eligible_ids)},
        "coordinates": {loc_id: {"x": _round(coords[i, 0], 3), "y": _round(coords[i, 1], 3)} for i, loc_id in enumerate(eligible_ids)},
        "profiles": profiles, "profile_map": profile_map, "scaled": scaled, "eligible": eligible, "medians": medians,
        "model": {
            "algorithm": "K-Means with StandardScaler", "cluster_count": cluster_count, "silhouette_score": _round(best_score, 3),
            "hierarchical_method": "Ward linkage (Euclidean)", "adjusted_rand_index": _round(ari, 3),
            "cluster_candidate_evaluations": eval_records, "pca_variance_ratio": [_round(v, 4) for v in var_ratio],
            "pca_individual_variance_pct": [pc1_pct, pc2_pct], "pca_total_variance_explained_pct": total_var_pct,
            "pca_math_verification": f"PC1 ({pc1_pct}%) + PC2 ({pc2_pct}%) = {total_var_pct}% (exact unrounded sum {sum(var_ratio)*100.0:.3f}%)",
            "pca_loadings": {feat: {"label": FEATURE_LABELS[feat], "PC1": _round(pca.components_[0, i], 3), "PC2": _round(pca.components_[1, i], 3)} for i, feat in enumerate(CLUSTER_FEATURES)},
            "features_used": list(CLUSTER_FEATURES), "eligible_sample_size": len(eligible), "random_state": MODEL_RANDOM_STATE,
            "exploratory_warning": f"Clustering is an exploratory unsupervised grouping across {len(eligible)} localities with sufficient mapped data. Clusters group observed feature similarities; they do not represent investment grades or business success guarantees.",
        },
    }


# Prescriptive Analytics
def prescriptive_recommendations(locality_row: dict[str, Any] | pd.Series, medians: pd.Series | dict[str, Any], profile_label: str) -> list[dict[str, Any]]:
    """Generate rule-based business considerations grounded in mapped catchment signals."""
    mapped, cat_count, bus_stops = locality_row.get("mapped_places", 0), locality_row.get("selected_category_count", 0), locality_row.get("bus_stops", 0)
    hhi, med_mapped, med_bus = locality_row.get("category_concentration") or 0.0, medians.get("mapped_places", 50), medians.get("bus_stops", 20)
    rules = [
        (bus_stops >= med_bus and (cat_count <= 5 or mapped < med_mapped), "opportunity_consideration",
         "Transit accessibility is above locality median while category supply is low-to-moderate.",
         "Evaluate potential catchment site: lower existing mapped direct competition with solid transit links.",
         "Verify physical walkability, zoning restrictions, and real rental rates before committing capital."),
        (cat_count > 15 or mapped >= med_mapped * 1.5, "competition_caution",
         "Locality exhibits high mapped competitor density.",
         "Conduct on-ground differentiation analysis; standard mass offerings face direct mapped clustering.",
         "OpenStreetMap counts reflect mapped outlets, not total operating revenue or market saturation."),
        (hhi > 2500, "market_structure_note", f"Category concentration HHI ({hhi:.0f}) indicates a concentrated retail mix.",
         "Assess whether existing commercial dominance creates footfall spillover or locks out new entrants.",
         "HHI is computed over mapped category POIs, not revenue market share."),
        (mapped < MIN_LOCALITY_SUPPORT, "data_completeness_warning",
         f"Fewer than {MIN_LOCALITY_SUPPORT} mapped businesses exist in this catchment.",
         "Do not base major investment decisions on these preliminary indicators; perform direct site surveys.",
         "Community mapping in this specific area may be incomplete."),
    ]
    recommendations = [{"type": t, "condition": c, "action": a, "caveats": v} for triggered, t, c, a, v in rules if triggered]
    return recommendations or [{
        "type": "balanced_market_profile",
        "condition": "Locality metrics are aligned near the Hyderabad median across supply and access indicators.",
        "action": "Standard operating feasibility models apply; prioritize local unit economics and lease terms.",
        "caveats": "Macro indicators cannot replace business-level execution.",
    }]


# Main Analytics Functions
def get_cached_bundle(connection: Any, category_id: str, radius_m: int) -> dict[str, Any]:
    """Build and cache locality features, clustering/PCA, descriptive stats, and correlations."""
    def _build() -> dict[str, Any]:
        features = get_locality_features(connection, category_id, radius_m)
        return {"features": features, "clusters": cluster_and_pca_bundle(features), "descriptive": descriptive_summary(features), "diagnostics": diagnostic_correlations(features)}
    return _cached(("ml_bundle", category_id, radius_m), _build)


def market_insights(connection: Any, locality_id: str, category_id: str | None = None, radius_m: int | None = None) -> dict[str, Any]:
    """Return full FDS intelligence bundle for the selected locality, category, and radius."""
    from analysis import market

    radius, category, locality = market.validate_radius(radius_m), market.get_category_or_raise(category_id), market.get_locality_or_raise(connection, locality_id)
    bundle = get_cached_bundle(connection, category["id"], radius)
    features, clusters = bundle["features"], bundle["clusters"]
    selected = features.loc[features["id"] == locality_id]
    if selected.empty:
        raise ValueError(f"Locality not found: {locality_id}")
    selected_row = selected.iloc[0].to_dict()

    cluster_id = clusters["labels"].get(locality_id)
    profile = clusters["profile_map"].get(cluster_id) if cluster_id is not None else None
    similar = []
    if clusters["status"] == "available" and locality_id in clusters["labels"]:
        scaled, eligible_ids = clusters["scaled"], clusters["eligible_ids"]
        idx = eligible_ids.index(locality_id)
        dists = np.linalg.norm(scaled - scaled[idx], axis=1)
        for n_idx in [i for i in np.argsort(dists) if i != idx][:3]:
            peer_id = eligible_ids[n_idx]
            peer = features.loc[features["id"] == peer_id].iloc[0]
            similar.append({
                "id": peer_id, "name": peer["name"], "zone": peer["zone"], "cluster_id": clusters["labels"].get(peer_id),
                "is_same_cluster": bool(clusters["labels"].get(peer_id) == cluster_id), "feature_distance": _round(dists[n_idx], 2),
            })

    return {
        "locality": {k: locality[k] for k in ("id", "name", "zone", "latitude", "longitude", "ward_no", "circle_no", "circle_name")},
        "category": {"id": category["id"], "name": category["name"]}, "radius_m": radius, "descriptive_metrics": selected_row,
        "similarity_cluster": {
            "cluster_id": cluster_id, "label": profile["label"] if profile else None,
            "description": profile["description"] if profile else None, "cluster_size": profile["size"] if profile else None,
            "cluster_members": profile["member_names"] if profile else [],
            "pca_coordinates": clusters["coordinates"].get(locality_id),
            "similar_localities": similar, "model_metadata": clusters["model"],
        },
        "diagnostic_drivers": bundle["diagnostics"],
        "predictive_trends": _cached(("trend_regression", category["id"]), lambda: evaluate_search_interest_regression(connection, category["id"])),
        "predictive_activity": _cached(("activity_regression",), lambda: evaluate_ghmc_activity_regression(connection)),
        "prescriptive_recommendations": prescriptive_recommendations(selected_row, clusters.get("medians", {}), clusters["labels"].get(locality_id, 0)),
        "classification_status": _cached(("decision_tree_eval",), lambda: evaluate_decision_tree_classification(connection)),
        "notes": [
            "Clusters group localities with similar feature profiles; they are not investment rankings.",
            "PCA projects 8 standardized features onto 2 interpretable dimensions explaining significant variance.",
            "Regression uses chronological split holdout; persistence baselines prevent overconfident extrapolation.",
            "All recommendations are conditional hypotheses requiring field-level verification.",
        ],
    }
