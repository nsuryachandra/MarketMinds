"""Repeatable dataset import pipeline for MarketMinds (Read -> Clean -> Transform -> Validate -> Store)."""

from __future__ import annotations

# Imports and Configuration
import argparse
import io
import json
import xml.etree.ElementTree as ElementTree
import zipfile
from datetime import date, datetime
from pathlib import Path
from typing import Any, Callable

import pandas as pd

from data.data_cleaning import (
    CATEGORY_NAMES, category_for_tags, clean_text, geometry_bbox, geometry_centroid,
    geometry_to_json, haversine_km, name_status, parse_kml_coordinates,
    parse_prefixed_label, parse_school_ward, point_in_geometry, round_or_none,
    to_float, to_int, valid_lat_lon,
)
from database import (
    DB_PATH, get_connection, init_db, log_import, source_loaded,
    table_counts, update_source_loaded, utc_now,
)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = PROJECT_ROOT / "datasets" / "raw"
PROCESSED_DIR = PROJECT_ROOT / "datasets" / "processed"
KML_NAMESPACE = {"kml": "http://www.opengis.net/kml/2.2"}
DEFAULT_LICENSE = "License not stated in the supplied file"


def _source_def(
    source_id: str, name: str, source_type: str, file_path: str | None,
    attribution: str, reference_date: str, geography_level: str, notes: str,
    license: str = DEFAULT_LICENSE, is_estimated: int = 0,
) -> dict[str, Any]:
    return {
        "source_id": source_id, "name": name, "source_type": source_type, "file_path": file_path,
        "license": license, "attribution": attribution, "reference_date": reference_date,
        "geography_level": geography_level, "is_estimated": is_estimated, "is_synthetic": 0, "notes": notes,
    }


SOURCE_DEFINITIONS: list[dict[str, Any]] = [
    _source_def(
        "osm_business_pois", "OpenStreetMap business POIs - Hyderabad extract", "GeoJSON",
        "datasets/raw/business_pois/hyderabad_business_pois.geojson", "© OpenStreetMap contributors",
        "2026-11-15", "POI / point",
        "Community-maintained mapped POIs, not a verified business register. Counts understate real supply and do not include revenue, ratings, footfall, or closures.",
        license="OpenStreetMap data is available under the ODbL 1.0",
    ),
    _source_def(
        "ghmc_wards", "GHMC ward boundaries", "KML",
        "datasets/raw/geography/hyderabad_ghmc_wards.kml", "Greater Hyderabad Municipal Corporation (GHMC)",
        "2026-11-15", "ward polygon",
        "Ward, circle, zone, and polygon geometry supplied in the KML. The file date is a snapshot date, not a boundary notification date.",
    ),
    _source_def(
        "ghmc_trade_licences_2022", "GHMC trade licence applications 2022", "CSV",
        "datasets/raw/ghmc/ghmc_trade_licences_2022.csv", "Greater Hyderabad Municipal Corporation (GHMC)",
        "2022-12-31", "circle / month",
        "Reported trade-licence applications aggregated by GHMC circle and month. These are not business openings, closures, or locality counts.",
    ),
    _source_def(
        "ghmc_trade_licences_2023", "GHMC trade licence applications 2023", "CSV",
        "datasets/raw/ghmc/ghmc_trade_licences_2023.csv", "Greater Hyderabad Municipal Corporation (GHMC)",
        "2023-12-31", "circle / month",
        "Reported trade-licence applications aggregated by GHMC circle and month. These are not business openings, closures, or locality counts.",
    ),
    _source_def(
        "ghmc_activity", "GHMC trade licence approval activity", "XLSX",
        "datasets/raw/ghmc/ghmc_trade_licence_dashboard.xlsx", "Greater Hyderabad Municipal Corporation (GHMC)",
        "2026-11-15", "city / month",
        "Application-level export aggregated by approval month and fees. The workbook has no business names or categories, and monthly approval activity must not be described as business growth.",
    ),
    _source_def(
        "census_2011", "Census of India 2011 - Hyderabad wards", "CSV",
        "datasets/raw/demographics/hyderabad_census_2011.csv.csv", "Office of the Registrar General & Census Commissioner, India",
        "2011-03-01", "2011 census ward",
        "Historical 2011 context only. Census ward numbering does not match current GHMC ward numbers, so no locality population is assigned.",
    ),
    _source_def(
        "udise_schools_2024_25", "UDISE+ school profile 2024-25 - Hyderabad", "CSV",
        "datasets/raw/education/hyderabad_udise_2024_25/Hyderabad Profile Part 1.csv", "UDISE+, Ministry of Education, Government of India",
        "2024-25", "school / ward label",
        "School profile records contain no latitude or longitude. Ward labels are parsed where available. Enrolment files were inspected but not imported because their item-group rows cannot be summed safely without the official item code dictionary.",
    ),
    _source_def(
        "bus_stops", "Hyderabad bus stops", "CSV",
        "datasets/raw/transport/hyderabad_bus_stops.csv", "Supplied Hyderabad bus-stop dataset",
        "2026-11-15", "stop / point",
        "Mapped stop locations only. The file has no service frequency, ridership, or route reliability information.",
    ),
    _source_def(
        "metro_gtfs", "Hyderabad Metro GTFS feed 2026-07", "GTFS ZIP",
        "datasets/raw/transport/hyderabad_metro_gtfs_2026_07.zip", "Hyderabad Metro Rail GTFS feed supplied with the project",
        "2026-07-01", "station / point",
        "Only parent station records with location_type=1 are imported. Platform and entrance rows are excluded from station counts.",
    ),
    _source_def(
        "google_trends", "Google Trends - Hyderabad/Telangana", "CSV",
        "datasets/raw/demand/google_trends_hyderabad.csv", "Google Trends",
        "2026-11-15", "region / week",
        "Relative search interest on a 0-100 scale, not search volume, customers, revenue, or market demand. Five query terms map to supported categories.",
        license="Google Trends terms and attribution apply",
    ),
    _source_def(
        "locality_reference_points", "Approximate locality reference points", "manual reference",
        None, "Nominatim and © OpenStreetMap contributors",
        "2026-11-15", "locality centroid",
        "Approximate centre points used only for circular catchments. They are not official locality boundaries, and catchments overlap.",
        license="Coordinates looked up via Nominatim/OpenStreetMap", is_estimated=1,
    ),
]
SOURCE_BY_ID = {source["source_id"]: source for source in SOURCE_DEFINITIONS}

TREND_COLUMNS = {
    "Restaurant: (Telangana)": ("Restaurant", "restaurants"),
    "Supermarket: (Telangana)": ("Supermarket", "grocery"),
    "Clothing store: (Telangana)": ("Clothing store", "fashion"),
    "Pharmacy: (Telangana)": ("Pharmacy", "pharmacy"),
    "gym: (Telangana)": ("gym", "fitness"),
}


# Common Data Loading Functions
def relative_source_path(source: dict[str, Any]) -> str | None:
    return str(Path(source["file_path"])) if source.get("file_path") else None


def _source_path(source_id: str) -> Path:
    path = PROJECT_ROOT / str(SOURCE_BY_ID[source_id]["file_path"])
    if not path.exists():
        raise FileNotFoundError(f"Dataset file not found for {source_id}: {path}")
    return path


def _read_csv_df(path_or_buffer: Any, skiprows: int = 0) -> pd.DataFrame:
    df = pd.read_csv(path_or_buffer, dtype=str, keep_default_na=False, encoding="utf-8-sig", skiprows=skiprows)
    df.columns = [str(col).strip() for col in df.columns]
    for col in df.columns:
        df[col] = df[col].str.strip()
    return df


def _upsert_rows(
    connection: Any, table: str, columns: list[str], conflict_cols: list[str], rows: list[tuple[Any, ...]],
) -> None:
    if not rows:
        return
    col_sql = ", ".join(columns)
    placeholders = ", ".join(["?"] * len(columns))
    updates = ", ".join(f"{col} = excluded.{col}" for col in columns if col not in conflict_cols)
    sql = f"INSERT INTO {table} ({col_sql}) VALUES ({placeholders}) ON CONFLICT({', '.join(conflict_cols)}) DO UPDATE SET {updates}"
    connection.executemany(sql, rows)


def _write_csv(filename: str, columns: list[str], rows: list[dict[str, Any]]) -> None:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.DataFrame(rows, columns=columns) if rows else pd.DataFrame(columns=columns)
    df.to_csv(PROCESSED_DIR / filename, index=False, encoding="utf-8-sig")


def _write_json(filename: str, payload: dict[str, Any]) -> None:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    (PROCESSED_DIR / filename).write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


def _coerce_date(value: Any) -> date | None:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if value is None or pd.isna(value):
        return None
    text = str(value).strip()
    if not text:
        return None
    for candidate in (text[:10], text):
        try:
            return datetime.fromisoformat(candidate).date()
        except ValueError:
            pass
    for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            pass
    return None


def seed_data_sources(connection: Any) -> None:
    cols = ["source_id", "name", "source_type", "file_path", "license", "attribution", "reference_date", "geography_level", "is_estimated", "is_synthetic", "notes"]
    rows = [
        (s["source_id"], s["name"], s["source_type"], relative_source_path(s), s["license"], s["attribution"],
         s["reference_date"], s["geography_level"], s["is_estimated"], s["is_synthetic"], s["notes"])
        for s in SOURCE_DEFINITIONS
    ]
    _upsert_rows(connection, "data_sources", cols, ["source_id"], rows)
    connection.commit()


# Business and Geography Data
def _kml_polygons(placemark: ElementTree.Element) -> list[list[list[tuple[float, float]]]]:
    polygons = []
    for poly_el in placemark.findall(".//kml:Polygon", KML_NAMESPACE):
        outer = poly_el.find("./kml:outerBoundaryIs/kml:LinearRing/kml:coordinates", KML_NAMESPACE)
        outer_ring = parse_kml_coordinates(outer.text) if outer is not None else []
        if len(outer_ring) < 4:
            continue
        rings = [outer_ring]
        for inner in poly_el.findall("./kml:innerBoundaryIs/kml:LinearRing/kml:coordinates", KML_NAMESPACE):
            inner_ring = parse_kml_coordinates(inner.text)
            if len(inner_ring) >= 4:
                rings.append(inner_ring)
        polygons.append(rings)
    return polygons


def _load_ward_polygons(connection: Any) -> list[dict[str, Any]]:
    rows = connection.execute(
        "SELECT ward_id, ward_no, ward_name, circle_no, circle_name, zone, centroid_lat, centroid_lon, "
        "geometry_json, min_lon, min_lat, max_lon, max_lat FROM wards ORDER BY ward_no, ward_id"
    ).fetchall()
    return [{**dict(row), "geometry": json.loads(row["geometry_json"])} for row in rows]


def _find_containing_ward(wards: list[dict[str, Any]], lat: float, lon: float) -> dict[str, Any] | None:
    for ward in wards:
        if (ward["min_lon"] is not None and ward["min_lon"] <= lon <= ward["max_lon"]
                and ward["min_lat"] <= lat <= ward["max_lat"] and point_in_geometry(lat, lon, ward["geometry"])):
            return ward
    return None


def _nearest_ward(wards: list[dict[str, Any]], lat: float, lon: float) -> tuple[dict[str, Any] | None, float | None]:
    best, best_dist = None, None
    for ward in wards:
        w_lat, w_lon = ward.get("centroid_lat"), ward.get("centroid_lon")
        if not valid_lat_lon(w_lat, w_lon):
            continue
        dist = haversine_km(lat, lon, w_lat, w_lon)
        if best_dist is None or dist < best_dist:
            best, best_dist = ward, dist
    return best, best_dist


def _feature_point(feature: dict[str, Any]) -> tuple[float, float] | None:
    geom = feature.get("geometry") or {}
    gtype, coords = geom.get("type"), geom.get("coordinates")
    if gtype == "Point" and isinstance(coords, list) and len(coords) >= 2:
        lon, lat = to_float(coords[0]), to_float(coords[1])
        return (lat, lon) if valid_lat_lon(lat, lon) else None
    if gtype in {"Polygon", "MultiPolygon"}:
        lat, lon = geometry_centroid(geom)
        return (lat, lon) if valid_lat_lon(lat, lon) else None
    if gtype in {"LineString", "MultiLineString"}:
        points, stack = [], list(coords or [])
        while stack:
            item = stack.pop()
            if isinstance(item, list) and len(item) >= 2 and isinstance(item[0], (int, float)) and isinstance(item[1], (int, float)):
                lon, lat = to_float(item[0]), to_float(item[1])
                if valid_lat_lon(lat, lon):
                    points.append((lat, lon))
            elif isinstance(item, list):
                stack.extend(item)
        if points:
            return sum(p[0] for p in points) / len(points), sum(p[1] for p in points) / len(points)
    return None


def import_wards(connection: Any) -> dict[str, Any]:
    """Read GHMC KML polygons, validate centroids/bboxes, upsert wards, and save wards_clean.csv."""
    source_id, source = "ghmc_wards", SOURCE_BY_ID["ghmc_wards"]
    placemarks = ElementTree.parse(_source_path(source_id)).getroot().findall(".//kml:Placemark", KML_NAMESPACE)
    db_rows, clean_rows, rejected = [], [], 0

    for idx, pm in enumerate(placemarks, start=1):
        meta = {el.attrib.get("name"): clean_text(el.text) for el in pm.findall(".//kml:SimpleData", KML_NAMESPACE)}
        polygons = _kml_polygons(pm)
        geometry = {"type": "MultiPolygon", "coordinates": polygons}
        bbox = geometry_bbox(geometry) if polygons else None
        lat, lon = geometry_centroid(geometry) if bbox else (None, None)
        ward_no, ward_name = parse_prefixed_label(meta.get("ward"))
        circle_no, circle_name = parse_prefixed_label(meta.get("CIRCLE"))
        if not polygons or bbox is None or not valid_lat_lon(lat, lon) or not ward_name:
            rejected += 1
            continue
        ward_id = f"ghmc-ward-{meta.get('OBJECTID') or idx}"
        area_sqm, zone = to_float(meta.get("AREA_IN_SQ")), clean_text(meta.get("ZONE"))
        db_rows.append((
            ward_id, ward_no, ward_name, circle_no, circle_name, zone, area_sqm,
            lat, lon, geometry_to_json(geometry), *bbox, source_id, source["reference_date"],
        ))
        clean_rows.append({
            "ward_id": ward_id, "ward_no": ward_no, "ward_name": ward_name, "circle_no": circle_no,
            "circle_name": circle_name, "zone": zone, "area_sqm": round_or_none(area_sqm),
            "centroid_lat": round(lat, 7), "centroid_lon": round(lon, 7),
            "min_lon": bbox[0], "min_lat": bbox[1], "max_lon": bbox[2], "max_lat": bbox[3], "source_id": source_id,
        })

    cols = ["ward_id", "ward_no", "ward_name", "circle_no", "circle_name", "zone", "area_sqm", "centroid_lat", "centroid_lon", "geometry_json", "min_lon", "min_lat", "max_lon", "max_lat", "source_id", "as_of_date"]
    _upsert_rows(connection, "wards", cols, ["ward_id"], db_rows)
    csv_cols = ["ward_id", "ward_no", "ward_name", "circle_no", "circle_name", "zone", "area_sqm", "centroid_lat", "centroid_lon", "min_lon", "min_lat", "max_lon", "max_lat", "source_id"]
    _write_csv("wards_clean.csv", csv_cols, clean_rows)
    return {"records_read": len(placemarks), "records_imported": len(db_rows), "records_rejected": rejected,
            "notes": f"Parsed {len(db_rows)} GHMC ward polygons from the KML ExtendedData fields."}


def import_osm_businesses(connection: Any) -> dict[str, Any]:
    """Read OSM GeoJSON POIs, deduplicate, map categories & wards, upsert DB, and export CSV."""
    source_id, source = "osm_business_pois", SOURCE_BY_ID["osm_business_pois"]
    features = json.loads(_source_path(source_id).read_text(encoding="utf-8")).get("features", [])
    wards, seen_ids, db_rows, clean_rows = _load_ward_polygons(connection), set(), [], []
    dup_ids = bad_geom = mapped = inside = named = 0

    for idx, feat in enumerate(features, start=1):
        props = feat.get("properties") or {}
        osm_id = clean_text(props.get("@id")) or clean_text(feat.get("id")) or f"osm-feature-{idx}"
        if osm_id in seen_ids:
            dup_ids += 1
            continue
        seen_ids.add(osm_id)
        point = _feature_point(feat)
        if point is None:
            bad_geom += 1
            continue
        lat, lon = point
        ward = _find_containing_ward(wards, lat, lon)
        cat_id, subtype, osm_key, osm_value = category_for_tags(props)
        name = clean_text(props.get("name"))
        cat_name = CATEGORY_NAMES.get(cat_id) if cat_id else None
        tags_json = json.dumps(props, ensure_ascii=False, separators=(",", ":"))
        ward_id, in_ghmc = (ward["ward_id"], 1) if ward else (None, 0)
        n_stat = name_status(name)

        db_rows.append((
            osm_id, name, n_stat, cat_id, cat_name, subtype, osm_key, osm_value, lat, lon,
            ward_id, in_ghmc, tags_json, source_id, relative_source_path(source), source["reference_date"], 0, 0,
        ))
        clean_rows.append({
            "osm_id": osm_id, "name": name or "", "name_status": n_stat, "category_id": cat_id or "",
            "category_name": cat_name or "", "subtype": subtype or "", "osm_key": osm_key or "",
            "osm_value": osm_value or "", "latitude": lat, "longitude": lon, "ward_id": ward_id or "", "inside_ghmc": in_ghmc,
        })
        mapped += 1 if cat_id else 0
        inside += in_ghmc
        named += 1 if name else 0

    cols = ["osm_id", "name", "name_status", "category_id", "category_name", "subtype", "osm_key", "osm_value",
            "latitude", "longitude", "ward_id", "inside_ghmc", "tags_json", "source_id", "source_file", "as_of_date", "is_estimated", "is_synthetic"]
    _upsert_rows(connection, "businesses", cols, ["osm_id"], db_rows)
    csv_cols = ["osm_id", "name", "name_status", "category_id", "category_name", "subtype", "osm_key", "osm_value", "latitude", "longitude", "ward_id", "inside_ghmc"]
    _write_csv("osm_business_pois_clean.csv", csv_cols, clean_rows)
    return {
        "records_read": len(features), "records_imported": len(db_rows), "records_rejected": dup_ids + bad_geom,
        "notes": f"Imported {len(db_rows)} valid POIs; {mapped} mapped to a supported category, {inside} inside a GHMC ward polygon, and {named} named. Rejected {dup_ids} duplicate IDs and {bad_geom} invalid geometries.",
    }


# GHMC Trade Licence Data
def _import_trade_licences(connection: Any, source_id: str) -> dict[str, Any]:
    """Read GHMC circle-by-month CSV, melt month columns with Pandas, validate, and upsert."""
    source = SOURCE_BY_ID[source_id]
    raw_df = _read_csv_df(_source_path(source_id))
    month_cols = list(raw_df.columns[2:])
    db_rows, clean_rows, rejected, total_apps = [], [], 0, 0

    raw_df["circle_no"] = raw_df["CirclenNo"].map(to_int)
    raw_df["circle_name"] = raw_df["Circlename"].map(clean_text)
    invalid_circles = raw_df["circle_no"].isna() | raw_df["circle_name"].isna() | (raw_df["circle_name"] == "")
    rejected += int(invalid_circles.sum())

    valid_df = raw_df.loc[~invalid_circles]
    melted = valid_df.melt(id_vars=["circle_no", "circle_name"], value_vars=month_cols, var_name="month_label", value_name="apps_raw")
    for row in melted.itertuples(index=False):
        try:
            m_date = datetime.strptime(row.month_label, "%b-%y")
        except ValueError:
            rejected += 1
            continue
        apps = to_int(row.apps_raw)
        if apps is None or apps < 0:
            rejected += 1
            continue
        circle_no = int(row.circle_no)
        db_rows.append((source_id, circle_no, row.circle_name, m_date.year, m_date.month, apps, source["reference_date"]))
        clean_rows.append({"source_id": source_id, "circle_no": circle_no, "circle_name": row.circle_name, "year": m_date.year, "month": m_date.month, "applications": apps})
        total_apps += apps

    cols = ["source_id", "circle_no", "circle_name", "year", "month", "applications", "as_of_date"]
    _upsert_rows(connection, "trade_license_monthly", cols, ["source_id", "circle_no", "year", "month"], db_rows)
    _write_csv(f"{source_id}_clean.csv", ["source_id", "circle_no", "circle_name", "year", "month", "applications"], clean_rows)
    return {
        "records_read": len(raw_df) * len(month_cols), "records_imported": len(db_rows), "records_rejected": rejected,
        "notes": f"Imported {len(db_rows)} circle-month application aggregates totalling {total_apps:,} reported applications. These are not business openings or locality-level counts.",
    }


def import_trade_licences_2022(connection: Any) -> dict[str, Any]:
    return _import_trade_licences(connection, "ghmc_trade_licences_2022")


def import_trade_licences_2023(connection: Any) -> dict[str, Any]:
    return _import_trade_licences(connection, "ghmc_trade_licences_2023")


def import_ghmc_activity(connection: Any) -> dict[str, Any]:
    """Read GHMC trade licence Excel export, aggregate by month using Pandas, and store city totals."""
    source_id, source = "ghmc_activity", SOURCE_BY_ID["ghmc_activity"]
    raw = pd.read_excel(_source_path(source_id), sheet_name="Projects 3 ", skiprows=3, header=None, usecols=[3, 4, 5, 6], engine="openpyxl")
    raw.columns = ["approval_date", "green_fund", "annual_fees", "total_fees"]
    records_read = len(raw)

    raw["parsed_date"] = raw["approval_date"].map(_coerce_date)
    valid = raw.dropna(subset=["parsed_date"]).copy()
    rejected = records_read - len(valid)
    valid["period_start"] = valid["parsed_date"].map(lambda d: d.replace(day=1).isoformat())
    valid["green_fund"] = pd.to_numeric(valid["green_fund"], errors="coerce").fillna(0.0)
    valid["annual_fees"] = pd.to_numeric(valid["annual_fees"], errors="coerce").fillna(0.0)
    total_num = pd.to_numeric(valid["total_fees"], errors="coerce")
    valid["total_fees"] = total_num.fillna(valid["green_fund"] + valid["annual_fees"])

    grouped = valid.groupby("period_start", as_index=False).agg(
        approval_count=("period_start", "size"),
        green_fund=("green_fund", "sum"),
        annual_license_fees=("annual_fees", "sum"),
        total_fees=("total_fees", "sum"),
    ).sort_values("period_start")

    db_rows, clean_rows = [], []
    for row in grouped.itertuples(index=False):
        db_rows.append((source_id, row.period_start, int(row.approval_count), float(row.green_fund), float(row.annual_license_fees), float(row.total_fees), "city", source["reference_date"]))
        clean_rows.append({
            "source_id": source_id, "period_start": row.period_start, "approval_count": int(row.approval_count),
            "green_fund": round(float(row.green_fund), 2), "annual_license_fees": round(float(row.annual_license_fees), 2), "total_fees": round(float(row.total_fees), 2),
        })

    cols = ["source_id", "period_start", "approval_count", "green_fund", "annual_license_fees", "total_fees", "geography_level", "as_of_date"]
    _upsert_rows(connection, "ghmc_activity", cols, ["source_id", "period_start"], db_rows)
    _write_csv("ghmc_activity_monthly_clean.csv", ["source_id", "period_start", "approval_count", "green_fund", "annual_license_fees", "total_fees"], clean_rows)
    return {
        "records_read": records_read, "records_imported": len(valid), "records_rejected": rejected,
        "notes": f"Aggregated {len(valid):,} approval records into {len(clean_rows)} monthly city-level rows. Monthly approvals are recorded activity, not business growth.",
    }


# Census and Education Data
def import_census(connection: Any) -> dict[str, Any]:
    """Read Census 2011 ward CSV, clean numeric columns, upsert DB, and write census_2011_clean.csv."""
    source_id, source = "census_2011", SOURCE_BY_ID["census_2011"]
    df = _read_csv_df(_source_path(source_id))
    db_rows, clean_rows, rejected = [], [], 0

    for idx, row in enumerate(df.to_dict("records"), start=1):
        d_code, m_code = to_int(row.get("DISTRICT_CODE")), to_int(row.get("Mandal_Code"))
        v_code, ward_no = to_int(row.get("Village_Code")), to_int(row.get("Ward"))
        if d_code is None or m_code is None:
            rejected += 1
            continue
        tru, mandal_name, vname = clean_text(row.get("TRU")), clean_text(row.get("Name_Mandal")), clean_text(row.get("VName"))
        hh, pop, male, female, lit, wrk = to_int(row.get("No_HH")), to_int(row.get("TOT_P")), to_int(row.get("TOT_M")), to_int(row.get("TOT_F")), to_int(row.get("P_LIT")), to_int(row.get("TOT_WORK_P"))
        r_key = f"census-2011-{d_code}-{m_code}-{v_code or idx}-{ward_no or idx}-{tru or 'unknown'}"
        db_rows.append((
            r_key, source_id, d_code, clean_text(row.get("DIVISION_NAME")), clean_text(row.get("Name_District")),
            m_code, mandal_name, v_code, ward_no, clean_text(row.get("Level1")), vname, tru,
            hh, pop, male, female, lit, wrk, 2011, "ward", 0, 0, source["reference_date"],
        ))
        clean_rows.append({
            "record_key": r_key, "mandal_name": mandal_name or "", "vname": vname or "", "ward_no": ward_no or "",
            "tru": tru or "", "households": hh or "", "population": pop or "", "male": male or "",
            "female": female or "", "literate": lit or "", "workers": wrk or "", "reference_year": 2011,
        })

    cols = ["record_key", "source_id", "district_code", "division_name", "district_name", "mandal_code", "mandal_name", "village_code",
            "ward_no", "level1", "vname", "tru", "households", "population", "male", "female", "literate", "workers",
            "reference_year", "geography_level", "is_estimated", "is_synthetic", "as_of_date"]
    _upsert_rows(connection, "census_records", cols, ["record_key"], db_rows)
    csv_cols = ["record_key", "mandal_name", "vname", "ward_no", "tru", "households", "population", "male", "female", "literate", "workers", "reference_year"]
    _write_csv("census_2011_clean.csv", csv_cols, clean_rows)
    return {
        "records_read": len(df), "records_imported": len(db_rows), "records_rejected": rejected,
        "notes": "Imported 2011 census ward records as historical context only. No locality population was assigned because ward boundaries differ.",
    }


def import_schools(connection: Any) -> dict[str, Any]:
    """Read UDISE+ school CSV, parse ward numbers from labels, upsert DB, and export clean CSV."""
    source_id, source = "udise_schools_2024_25", SOURCE_BY_ID["udise_schools_2024_25"]
    df = _read_csv_df(_source_path(source_id))
    db_rows, clean_rows, rejected = [], [], 0

    for row in df.to_dict("records"):
        code = clean_text(row.get("pseudocode"))
        if not code:
            rejected += 1
            continue
        ward_label = clean_text(row.get("lgd_ward_name"))
        ward_no = parse_school_ward(ward_label)
        state, district, block = clean_text(row.get("state")), clean_text(row.get("district")), clean_text(row.get("block"))
        local_body = clean_text(row.get("lgd_urban_local_body_name"))
        ru, cat, stype, mgmt = to_int(row.get("rural_urban")), to_int(row.get("school_category")), to_int(row.get("school_type")), to_int(row.get("managment"))
        ref = source["reference_date"]

        db_rows.append((
            code, source_id, state, district, block, ru, local_body, ward_label, ward_no, cat, stype, mgmt,
            to_int(row.get("pincode")), to_int(row.get("lowclass")), to_int(row.get("highclass")), ref, "school", ref, 0, 0,
        ))
        clean_rows.append({
            "pseudocode": code, "state": state or "", "district": district or "", "block": block or "",
            "rural_urban": ru or "", "local_body_name": local_body or "", "ward_name": ward_label or "",
            "ward_no": ward_no or "", "school_category": cat or "", "school_type": stype or "",
            "management": mgmt or "", "reference_year": ref,
        })

    cols = ["pseudocode", "source_id", "state", "district", "block", "rural_urban", "local_body_name", "ward_name", "ward_no",
            "school_category", "school_type", "management", "pincode", "low_class", "high_class", "reference_year", "geography_level", "as_of_date", "is_estimated", "is_synthetic"]
    _upsert_rows(connection, "schools", cols, ["pseudocode"], db_rows)
    csv_cols = ["pseudocode", "state", "district", "block", "rural_urban", "local_body_name", "ward_name", "ward_no", "school_category", "school_type", "management", "reference_year"]
    _write_csv("udise_schools_clean.csv", csv_cols, clean_rows)
    ward_matches = sum(1 for r in clean_rows if r["ward_no"])
    return {
        "records_read": len(df), "records_imported": len(db_rows), "records_rejected": rejected,
        "notes": f"Imported {len(db_rows)} school profile records; {ward_matches} have a parsed ward number. School locations are unavailable, so ward access is approximate and not a radius count.",
    }


# Transport Data
def _import_stop_points(connection: Any, source_id: str, df: pd.DataFrame, is_metro: bool) -> dict[str, Any]:
    """Validate coordinate stop rows (bus stops or parent metro stations), upsert, and save clean CSV."""
    source = SOURCE_BY_ID[source_id]
    db_rows, clean_rows, rejected = [], [], 0

    for row in df.to_dict("records"):
        stop_id, stop_name = clean_text(row.get("stop_id")), clean_text(row.get("stop_name"))
        lat, lon = to_float(row.get("stop_lat")), to_float(row.get("stop_lon"))
        if not stop_id or not stop_name or not valid_lat_lon(lat, lon):
            rejected += 1
            continue
        if is_metro:
            parent = clean_text(row.get("parent_station"))
            db_rows.append((stop_id, stop_name, lat, lon, 1, parent, source_id, source["reference_date"]))
            clean_rows.append({"stop_id": stop_id, "stop_name": stop_name, "latitude": lat, "longitude": lon, "parent_station": parent or ""})
        else:
            zone_id, desc = clean_text(row.get("zone_id")), clean_text(row.get("stop_desc"))
            db_rows.append((stop_id, stop_name, zone_id, lat, lon, desc, source_id, source["reference_date"]))
            clean_rows.append({"stop_id": stop_id, "stop_name": stop_name, "zone_id": zone_id or "", "latitude": lat, "longitude": lon, "description": desc or ""})

    if is_metro:
        _upsert_rows(connection, "metro_stations", ["stop_id", "stop_name", "latitude", "longitude", "location_type", "parent_station", "source_id", "as_of_date"], ["stop_id"], db_rows)
        _write_csv("metro_stations_clean.csv", ["stop_id", "stop_name", "latitude", "longitude", "parent_station"], clean_rows)
        note = "Imported parent metro station records only; platform and entrance rows were excluded."
    else:
        _upsert_rows(connection, "bus_stops", ["stop_id", "stop_name", "zone_id", "latitude", "longitude", "description", "source_id", "as_of_date"], ["stop_id"], db_rows)
        _write_csv("bus_stops_clean.csv", ["stop_id", "stop_name", "zone_id", "latitude", "longitude", "description"], clean_rows)
        note = "Imported mapped bus-stop points; no service frequency or ridership is available."

    return {"records_read": len(df), "records_imported": len(db_rows), "records_rejected": rejected, "notes": note}


def import_bus_stops(connection: Any) -> dict[str, Any]:
    return _import_stop_points(connection, "bus_stops", _read_csv_df(_source_path("bus_stops")), is_metro=False)


def import_metro_stations(connection: Any) -> dict[str, Any]:
    with zipfile.ZipFile(_source_path("metro_gtfs")) as archive, archive.open("stops.txt") as handle:
        df = _read_csv_df(io.TextIOWrapper(handle, encoding="utf-8-sig"))
    parent_df = df[df["location_type"] == "1"].copy()
    return _import_stop_points(connection, "metro_gtfs", parent_df, is_metro=True)


# Google Trends Data
def import_google_trends(connection: Any) -> dict[str, Any]:
    """Parse Google Trends multi-category CSV using Pandas melt(), validate 0-100 scale, and store."""
    source_id, source = "google_trends", SOURCE_BY_ID["google_trends"]
    path = _source_path(source_id)
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    header_idx = next((i for i, line in enumerate(lines) if line.strip().startswith("Week")), None)
    if header_idx is None:
        raise ValueError("Google Trends header row was not found")

    df = _read_csv_df(path, skiprows=header_idx)
    df = df[df["Week"].map(lambda x: bool(clean_text(x)))].copy()
    week_count, latest_week, rejected = len(df), None, 0
    df["week_date"] = df["Week"].map(_coerce_date)
    invalid_dates = df["week_date"].isna()
    rejected += int(invalid_dates.sum()) * len(TREND_COLUMNS)

    valid_df = df.loc[~invalid_dates]
    if not valid_df.empty:
        latest_week = max(valid_df["week_date"])
    melted = valid_df.melt(id_vars=["week_date"], value_vars=list(TREND_COLUMNS), var_name="column", value_name="raw_val")

    db_rows, clean_rows = [], []
    for row in melted.itertuples(index=False):
        interest = to_int(row.raw_val)
        if interest is None or not 0 <= interest <= 100:
            rejected += 1
            continue
        term, cat_id = TREND_COLUMNS[row.column]
        wk_iso = row.week_date.isoformat()
        db_rows.append((source_id, term, row.column, cat_id, wk_iso, interest, "Telangana", source["reference_date"]))
        clean_rows.append({"source_id": source_id, "term": term, "term_label": row.column, "mapped_category_id": cat_id, "week_start": wk_iso, "interest": interest})

    cols = ["source_id", "term", "term_label", "mapped_category_id", "week_start", "interest", "geography_scope", "as_of_date"]
    _upsert_rows(connection, "search_trends", cols, ["source_id", "term", "week_start"], db_rows)
    _write_csv("google_trends_hyderabad_clean.csv", ["source_id", "term", "term_label", "mapped_category_id", "week_start", "interest"], clean_rows)
    return {
        "records_read": week_count * len(TREND_COLUMNS), "records_imported": len(db_rows), "records_rejected": rejected,
        "notes": f"Imported {len(db_rows)} weekly relative-interest values across {week_count} weeks through {latest_week.isoformat() if latest_week else 'unknown'}. Values are relative search interest, not demand volume.",
    }


# Locality Reference Data
LOCALITY_REFERENCE_POINTS: list[dict[str, Any]] = [
    {"id": "banjara-hills", "name": "Banjara Hills", "zone": "Central", "latitude": 17.4177464, "longitude": 78.4399014},
    {"id": "jubilee-hills", "name": "Jubilee Hills", "zone": "Central", "latitude": 17.4308362, "longitude": 78.4102882},
    {"id": "gachibowli", "name": "Gachibowli", "zone": "West", "latitude": 17.4436222, "longitude": 78.3519638},
    {"id": "hitec-city", "name": "HITEC City", "zone": "West", "latitude": 17.4490055, "longitude": 78.3831376},
    {"id": "kondapur", "name": "Kondapur", "zone": "West", "latitude": 17.4587912, "longitude": 78.3730556},
    {"id": "madhapur", "name": "Madhapur", "zone": "West", "latitude": 17.4483, "longitude": 78.3915},
    {"id": "kukatpally", "name": "Kukatpally", "zone": "North-West", "latitude": 17.4930841, "longitude": 78.4054408},
    {"id": "kphb-colony", "name": "KPHB Colony", "zone": "North-West", "latitude": 17.4935, "longitude": 78.3970},
    {"id": "miyapur", "name": "Miyapur", "zone": "North-West", "latitude": 17.4981608, "longitude": 78.3567628},
    {"id": "chandanagar", "name": "Chandanagar", "zone": "North-West", "latitude": 17.4930, "longitude": 78.3280},
    {"id": "nizampet", "name": "Nizampet", "zone": "North-West", "latitude": 17.5140, "longitude": 78.3795},
    {"id": "ameerpet", "name": "Ameerpet", "zone": "Central", "latitude": 17.4375012, "longitude": 78.4482505},
    {"id": "sr-nagar", "name": "SR Nagar", "zone": "Central", "latitude": 17.4430, "longitude": 78.4445},
    {"id": "srinagar-colony", "name": "Srinagar Colony", "zone": "Central", "latitude": 17.4285, "longitude": 78.4355},
    {"id": "moti-nagar", "name": "Moti Nagar", "zone": "Central-West", "latitude": 17.4525, "longitude": 78.4215},
    {"id": "erragadda", "name": "Erragadda", "zone": "Central-West", "latitude": 17.4550, "longitude": 78.4330},
    {"id": "sanath-nagar", "name": "Sanath Nagar", "zone": "North-West", "latitude": 17.4580, "longitude": 78.4410},
    {"id": "begumpet", "name": "Begumpet", "zone": "Central", "latitude": 17.4461950, "longitude": 78.4630160},
    {"id": "panjagutta", "name": "Panjagutta", "zone": "Central", "latitude": 17.4290, "longitude": 78.4505},
    {"id": "somajiguda", "name": "Somajiguda", "zone": "Central", "latitude": 17.4265, "longitude": 78.4570},
    {"id": "khairatabad", "name": "Khairatabad", "zone": "Central", "latitude": 17.4130, "longitude": 78.4580},
    {"id": "masab-tank", "name": "Masab Tank", "zone": "Central", "latitude": 17.4050, "longitude": 78.4510},
    {"id": "financial-district", "name": "Financial District", "zone": "West", "latitude": 17.4150, "longitude": 78.3490},
    {"id": "kokapet", "name": "Kokapet", "zone": "West", "latitude": 17.3948624, "longitude": 78.3365214},
    {"id": "manikonda", "name": "Manikonda", "zone": "West", "latitude": 17.3999951, "longitude": 78.3861689},
    {"id": "nallagandla", "name": "Nallagandla", "zone": "West", "latitude": 17.4720, "longitude": 78.3120},
    {"id": "lingampally", "name": "Lingampally", "zone": "West", "latitude": 17.4890, "longitude": 78.3180},
    {"id": "film-nagar", "name": "Film Nagar", "zone": "Central-West", "latitude": 17.4160, "longitude": 78.4060},
    {"id": "tolichowki", "name": "Tolichowki", "zone": "West", "latitude": 17.4020, "longitude": 78.4110},
    {"id": "mehdipatnam", "name": "Mehdipatnam", "zone": "South-West", "latitude": 17.3940, "longitude": 78.4380},
    {"id": "attapur", "name": "Attapur", "zone": "South-West", "latitude": 17.3680, "longitude": 78.4340},
    {"id": "secunderabad", "name": "Secunderabad", "zone": "North", "latitude": 17.4337246, "longitude": 78.5006827},
    {"id": "bowenpally", "name": "Bowenpally", "zone": "North", "latitude": 17.4730, "longitude": 78.4870},
    {"id": "alwal", "name": "Alwal", "zone": "North", "latitude": 17.5020, "longitude": 78.5080},
    {"id": "malkajgiri", "name": "Malkajgiri", "zone": "North", "latitude": 17.4510, "longitude": 78.5305},
    {"id": "balanagar", "name": "Balanagar", "zone": "North", "latitude": 17.4680, "longitude": 78.4520},
    {"id": "jeedimetla", "name": "Jeedimetla", "zone": "North", "latitude": 17.5180, "longitude": 78.4550},
    {"id": "tarnaka", "name": "Tarnaka", "zone": "North-East", "latitude": 17.4280, "longitude": 78.5340},
    {"id": "habsiguda", "name": "Habsiguda", "zone": "East", "latitude": 17.4170, "longitude": 78.5440},
    {"id": "uppal", "name": "Uppal", "zone": "East", "latitude": 17.4025091, "longitude": 78.5612562},
    {"id": "amberpet", "name": "Amberpet", "zone": "East", "latitude": 17.3970, "longitude": 78.5140},
    {"id": "lb-nagar", "name": "LB Nagar", "zone": "East", "latitude": 17.3501617, "longitude": 78.5510938},
    {"id": "dilsukhnagar", "name": "Dilsukhnagar", "zone": "South-East", "latitude": 17.3684433, "longitude": 78.5228597},
    {"id": "himayatnagar", "name": "Himayatnagar", "zone": "Central", "latitude": 17.4045, "longitude": 78.4870},
    {"id": "abids", "name": "Abids", "zone": "Central", "latitude": 17.3910, "longitude": 78.4740},
    {"id": "koti", "name": "Koti", "zone": "Central", "latitude": 17.3850, "longitude": 78.4865},
    {"id": "nampally", "name": "Nampally", "zone": "Central", "latitude": 17.3930, "longitude": 78.4680},
    {"id": "kachiguda", "name": "Kachiguda", "zone": "Central", "latitude": 17.3920, "longitude": 78.4980},
    {"id": "narayanaguda", "name": "Narayanaguda", "zone": "Central", "latitude": 17.3965, "longitude": 78.4915},
    {"id": "chikkadpally", "name": "Chikkadpally", "zone": "Central", "latitude": 17.4040, "longitude": 78.4990},
    {"id": "musheerabad", "name": "Musheerabad", "zone": "Central-North", "latitude": 17.4210, "longitude": 78.4970},
    {"id": "charminar", "name": "Charminar", "zone": "Old City", "latitude": 17.3616024, "longitude": 78.4746421},
    {"id": "malakpet", "name": "Malakpet", "zone": "South-East", "latitude": 17.3750, "longitude": 78.4980},
    {"id": "santoshnagar", "name": "Santoshnagar", "zone": "South", "latitude": 17.3480, "longitude": 78.5080},
]


def seed_localities(connection: Any) -> dict[str, Any]:
    """Assign each Hyderabad locality to its GHMC ward (polygon or nearest centroid) and store."""
    source_id, source = "locality_reference_points", SOURCE_BY_ID["locality_reference_points"]
    wards = _load_ward_polygons(connection)
    pop_note = "No locality population assigned: 2011 census ward numbering does not align with current GHMC wards or locality boundaries."
    db_rows, clean_rows = [], []

    for loc in LOCALITY_REFERENCE_POINTS:
        lat, lon = loc["latitude"], loc["longitude"]
        ward = _find_containing_ward(wards, lat, lon)
        method = "polygon_containment"
        if ward is None:
            ward, _ = _nearest_ward(wards, lat, lon)
            method = "nearest_ward_centroid" if ward else "unassigned"
        w_id, w_no, c_no, c_name = (ward["ward_id"], ward["ward_no"], ward["circle_no"], ward["circle_name"]) if ward else (None, None, None, None)

        db_rows.append((
            loc["id"], loc["name"], loc["zone"], lat, lon, "Nominatim/OpenStreetMap lookup; approximate centre point",
            1, w_id, w_no, c_no, c_name, method, None, None, pop_note, source_id, source["reference_date"], 1, 0,
        ))
        clean_rows.append({
            "id": loc["id"], "name": loc["name"], "zone": loc["zone"], "latitude": lat, "longitude": lon,
            "ward_id": w_id or "", "ward_no": w_no or "", "circle_no": c_no or "", "circle_name": c_name or "", "ward_assignment_method": method,
        })

    cols = ["id", "name", "zone", "latitude", "longitude", "coordinate_source", "is_approximate", "ward_id", "ward_no", "circle_no",
            "circle_name", "ward_assignment_method", "population_2011", "population_reference_year", "population_note", "source_id", "as_of_date", "is_estimated", "is_synthetic"]
    _upsert_rows(connection, "localities", cols, ["id"], db_rows)
    _write_csv("localities_clean.csv", ["id", "name", "zone", "latitude", "longitude", "ward_id", "ward_no", "circle_no", "circle_name", "ward_assignment_method"], clean_rows)
    return {
        "records_read": len(LOCALITY_REFERENCE_POINTS), "records_imported": len(clean_rows), "records_rejected": 0,
        "notes": "Seeded approximate locality centre points. These are not official boundaries; circular catchments overlap and must not be summed.",
    }


# Database Import Pipeline
IMPORT_SEQUENCE: list[tuple[str, Callable[[Any], dict[str, Any]]]] = [
    ("ghmc_wards", import_wards),
    ("osm_business_pois", import_osm_businesses),
    ("ghmc_trade_licences_2022", import_trade_licences_2022),
    ("ghmc_trade_licences_2023", import_trade_licences_2023),
    ("ghmc_activity", import_ghmc_activity),
    ("census_2011", import_census),
    ("udise_schools_2024_25", import_schools),
    ("bus_stops", import_bus_stops),
    ("metro_gtfs", import_metro_stations),
    ("google_trends", import_google_trends),
]


def _write_import_summary(connection: Any, results: list[dict[str, Any]]) -> None:
    sources = [
        dict(row) for row in connection.execute(
            "SELECT source_id, name, source_type, file_path, reference_date, geography_level, last_loaded_at, record_count, notes FROM data_sources ORDER BY source_id"
        ).fetchall()
    ]
    _write_json("import_summary.json", {
        "generated_at": utc_now(), "database_path": str(DB_PATH),
        "table_counts": table_counts(connection), "sources": sources, "last_import_results": results,
    })


def _execute_import_step(connection: Any, source_id: str, importer: Callable[[Any], dict[str, Any]]) -> dict[str, Any]:
    started_at = utc_now()
    try:
        with connection:
            res = importer(connection)
        log_import(connection, source_id, "success", res["records_read"], res["records_imported"], res["records_rejected"], res["notes"], started_at)
        update_source_loaded(connection, source_id, res["records_imported"])
        return {"source_id": source_id, "status": "success", **res}
    except Exception as error:
        connection.rollback()
        log_import(connection, source_id, "failed", 0, 0, 0, str(error), started_at)
        return {"source_id": source_id, "status": "failed", "records_read": 0, "records_imported": 0, "records_rejected": 0, "notes": str(error)}


def run_imports(force: bool = False) -> list[dict[str, Any]]:
    """Run all dataset importers idempotently, skipping loaded sources unless force=True."""
    init_db()
    connection = get_connection()
    results: list[dict[str, Any]] = []
    try:
        seed_data_sources(connection)
        for source_id, importer in IMPORT_SEQUENCE:
            if not force and source_loaded(connection, source_id):
                results.append({"source_id": source_id, "status": "skipped", "records_read": 0, "records_imported": 0, "records_rejected": 0, "notes": "Existing successful import found."})
            else:
                results.append(_execute_import_step(connection, source_id, importer))

        loc_id = "locality_reference_points"
        if force or not source_loaded(connection, loc_id):
            results.append(_execute_import_step(connection, loc_id, seed_localities))
        else:
            with connection:
                seed_localities(connection)
            update_source_loaded(connection, loc_id, len(LOCALITY_REFERENCE_POINTS))
            results.append({"source_id": loc_id, "status": "refreshed", "records_read": len(LOCALITY_REFERENCE_POINTS), "records_imported": len(LOCALITY_REFERENCE_POINTS), "records_rejected": 0, "notes": "Locality reference points refreshed without a new import log."})

        _write_import_summary(connection, results)
    finally:
        connection.close()
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description="Import MarketMinds datasets into SQLite")
    parser.add_argument("--force", action="store_true", help="Re-run imports even if a successful import is recorded")
    results = run_imports(force=parser.parse_args().force)
    connection = get_connection()
    try:
        print(json.dumps({"database_path": str(DB_PATH), "table_counts": table_counts(connection), "results": results}, indent=2))
    finally:
        connection.close()


if __name__ == "__main__":
    main()