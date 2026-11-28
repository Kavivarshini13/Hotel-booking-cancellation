"""Machine Learning & Analytics Engine for Hotel Booking Cancellation Prediction."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any
import io

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

MONTH_ORDER = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]

MONTH_SHORT = {
    "January": "Jan",
    "February": "Feb",
    "March": "Mar",
    "April": "Apr",
    "May": "May",
    "June": "Jun",
    "July": "Jul",
    "August": "Aug",
    "September": "Sep",
    "October": "Oct",
    "November": "Nov",
    "December": "Dec",
}

MONTH_NUM_TO_NAME = {i + 1: m for i, m in enumerate(MONTH_ORDER)}

FORM_NUMERIC_FEATURES = [
    "lead_time",
    "arrival_date_year",
    "arrival_date_week_number",
    "adults",
    "children",
    "babies",
    "previous_cancellations",
    "previous_bookings_not_canceled",
    "total_of_special_requests",
]

FORM_CATEGORICAL_FEATURES = [
    "hotel",
    "arrival_date_month",
    "meal",
    "country",
    "market_segment",
    "distribution_channel",
    "reserved_room_type",
    "assigned_room_type",
    "customer_type",
]

EXTRA_NUMERIC_FEATURES = [
    "total_nights",
    "adr",
]

TARGET_CANDIDATES = [
    "is_canceled",
    "booking_status",
    "is_cancelled",
    "canceled",
    "cancelled",
    "target",
]

COLUMN_ALIASES = {
    "no_of_adults": "adults",
    "no_of_children": "children",
    "no_of_weekend_nights": "stays_in_weekend_nights",
    "no_of_week_nights": "stays_in_week_nights",
    "type_of_meal_plan": "meal",
    "room_type_reserved": "reserved_room_type",
    "arrival_year": "arrival_date_year",
    "arrival_month": "arrival_date_month",
    "market_segment_type": "market_segment",
    "no_of_previous_cancellations": "previous_cancellations",
    "no_of_previous_bookings_not_canceled": "previous_bookings_not_canceled",
    "avg_price_per_room": "adr",
    "avg_room_price": "adr",
    "no_of_special_requests": "total_of_special_requests",
}

FEATURE_DISPLAY_NAMES = {
    "lead_time": "lead_time",
    "total_nights": "total_nights",
    "adr": "avg_room_price",
    "previous_cancellations": "previous_cancellations",
    "market_segment": "market_segment",
    "distribution_channel": "distribution_channel",
    "reserved_room_type": "reserved_room_type",
    "assigned_room_type": "assigned_room_type",
    "customer_type": "customer_type",
    "total_of_special_requests": "special_requests",
    "adults": "adults",
    "children": "children",
    "babies": "babies",
    "hotel": "hotel",
    "meal": "meal",
    "country": "country",
    "arrival_date_month": "arrival_date_month",
    "arrival_date_year": "arrival_date_year",
    "arrival_date_week_number": "arrival_date_week_number",
    "previous_bookings_not_canceled": "prev_not_canceled",
}


def _parse_target_series(series: pd.Series) -> pd.Series:
    if pd.api.types.is_numeric_dtype(series):
        numeric = pd.to_numeric(series, errors="coerce")
        valid = numeric.where(numeric.isin([0, 1]))
        return valid

    if pd.api.types.is_bool_dtype(series):
        return series.astype(int)

    normalized = series.astype(str).str.strip().str.lower()
    mapping = {
        "1": 1,
        "0": 0,
        "canceled": 1,
        "cancelled": 1,
        "yes": 1,
        "true": 1,
        "not canceled": 0,
        "not_canceled": 0,
        "not cancelled": 0,
        "not_cancelled": 0,
        "check-out": 0,
        "checkout": 0,
        "no": 0,
        "false": 0,
    }
    return normalized.map(mapping)


def _detect_target_column(df: pd.DataFrame) -> tuple[str, pd.Series]:
    lower_map = {col.lower().strip(): col for col in df.columns}
    for candidate in TARGET_CANDIDATES:
        if candidate in lower_map:
            col_name = lower_map[candidate]
            parsed = _parse_target_series(df[col_name])
            if parsed.notna().sum() >= 20 and parsed.dropna().nunique() == 2:
                return col_name, parsed

    # Fallback: check any binary column whose values look like cancellation labels
    for col in df.columns:
        parsed = _parse_target_series(df[col])
        if parsed.notna().sum() >= max(20, int(0.8 * len(df))) and parsed.dropna().nunique() == 2:
            if any(k in col.lower() for k in ("cancel", "status", "target", "label")):
                return col, parsed

    raise ValueError(
        "Could not identify a valid binary target column (expected 'is_canceled' or 'booking_status' with 0/1 or Canceled/Not Canceled values)."
    )


def _normalize_working_df(raw_df: pd.DataFrame) -> pd.DataFrame:
    df = raw_df.copy()
    rename_map = {}
    existing_lower = {c.lower().strip(): c for c in df.columns}
    for alias, canonical in COLUMN_ALIASES.items():
        if alias in existing_lower and canonical not in df.columns:
            rename_map[existing_lower[alias]] = canonical
    if rename_map:
        df = df.rename(columns=rename_map)

    if "arrival_date_month" in df.columns and pd.api.types.is_numeric_dtype(df["arrival_date_month"]):
        df["arrival_date_month"] = (
            pd.to_numeric(df["arrival_date_month"], errors="coerce")
            .round()
            .map(MONTH_NUM_TO_NAME)
            .fillna("July")
        )

    if "total_nights" not in df.columns:
        wknd = (
            pd.to_numeric(df["stays_in_weekend_nights"], errors="coerce").fillna(0)
            if "stays_in_weekend_nights" in df.columns
            else 0
        )
        wk = (
            pd.to_numeric(df["stays_in_week_nights"], errors="coerce").fillna(0)
            if "stays_in_week_nights" in df.columns
            else 2
        )
        df["total_nights"] = np.clip(wknd + wk, 1, None)
    else:
        df["total_nights"] = np.clip(pd.to_numeric(df["total_nights"], errors="coerce").fillna(2), 1, None)

    if "adr" in df.columns:
        adr_num = pd.to_numeric(df["adr"], errors="coerce")
        med_adr = float(adr_num[adr_num > 0].median()) if (adr_num > 0).any() else 5000.0
        df["adr"] = adr_num.fillna(med_adr).clip(lower=0)
    else:
        df["adr"] = 5000.0

    # Ensure core display defaults if custom CSV omits optional columns
    if "hotel" not in df.columns:
        df["hotel"] = "City Hotel"
    if "market_segment" not in df.columns:
        df["market_segment"] = "Online TA"
    if "lead_time" not in df.columns:
        df["lead_time"] = 45
    if "arrival_date_month" not in df.columns:
        df["arrival_date_month"] = "July"

    return df


@dataclass
class DatasetSession:
    raw_df: pd.DataFrame
    work_df: pd.DataFrame
    target_column: str
    target_series: pd.Series
    filename: str
    file_size_bytes: int
    numeric_features: list[str]
    categorical_features: list[str]
    feature_medians: dict[str, float]
    feature_modes: dict[str, str]
    pipelines: dict[str, Pipeline]
    dashboard_payload: dict[str, Any]
    dataset_schema: list[dict[str, Any]]


class HotelMLEngine:
    def __init__(self, default_csv_path: Path):
        self.default_csv_path = default_csv_path
        self.session: DatasetSession | None = None
        self.load_default()

    def load_default(self) -> dict[str, Any]:
        if not self.default_csv_path.exists():
            raise FileNotFoundError(f"Default dataset missing at {self.default_csv_path}")
        raw_bytes = self.default_csv_path.read_bytes()
        return self.load_from_bytes(raw_bytes, filename="hotel_bookings.csv")

    def load_from_bytes(self, content: bytes, filename: str) -> dict[str, Any]:
        if not content:
            raise ValueError("Uploaded file is empty.")

        raw_df = None
        for encoding in ("utf-8", "utf-8-sig", "latin-1"):
            try:
                raw_df = pd.read_csv(io.BytesIO(content), encoding=encoding)
                break
            except Exception:
                continue

        if raw_df is None or raw_df.empty:
            raise ValueError("Unable to parse CSV file or dataset contains zero rows.")

        raw_df.columns = [str(c).strip() for c in raw_df.columns]
        if len(raw_df.columns) < 3:
            raise ValueError("CSV must contain at least 3 columns including features and a target column.")

        target_col, parsed_target = _detect_target_column(raw_df)
        valid_mask = parsed_target.notna()
        raw_valid = raw_df.loc[valid_mask].reset_index(drop=True)
        target_valid = parsed_target.loc[valid_mask].astype(int).reset_index(drop=True)

        if len(raw_valid) < 30:
            raise ValueError("Dataset needs at least 30 valid rows with known cancellation status.")

        work_df = _normalize_working_df(raw_valid)

        # Build feature list from available columns
        candidate_num = FORM_NUMERIC_FEATURES + EXTRA_NUMERIC_FEATURES
        candidate_cat = FORM_CATEGORICAL_FEATURES

        numeric_features = [c for c in candidate_num if c in work_df.columns]
        categorical_features = [c for c in candidate_cat if c in work_df.columns]

        # Ensure numeric features are cleanly typed
        for col in numeric_features:
            work_df[col] = pd.to_numeric(work_df[col], errors="coerce")

        for col in categorical_features:
            work_df[col] = work_df[col].fillna("Unknown").astype(str).str.strip()

        if not numeric_features and not categorical_features:
            raise ValueError("No recognized booking feature columns found in uploaded dataset.")

        feature_medians = {}
        for col in numeric_features:
            med = work_df[col].median()
            feature_medians[col] = float(0.0 if pd.isna(med) else med)

        feature_modes = {}
        for col in categorical_features:
            mode_s = work_df[col].mode()
            feature_modes[col] = str(mode_s.iloc[0]) if len(mode_s) > 0 else "Unknown"

        all_features = numeric_features + categorical_features
        X = work_df[all_features]
        y = target_valid

        # Cap ML training rows at 45,000 for rapid response on huge CSVs while keeping 100% rows for analytics
        if len(X) > 45000:
            X_ml, _, y_ml, _ = train_test_split(X, y, train_size=45000, stratify=y, random_state=42)
        else:
            X_ml, y_ml = X, y

        X_train, X_test, y_train, y_test = train_test_split(
            X_ml, y_ml, test_size=0.2, stratify=y_ml, random_state=42
        )

        # High-cardinality categorical protection (keep top 25 countries etc.)
        preprocessor_lr = self._build_preprocessor(numeric_features, categorical_features)
        preprocessor_dt = self._build_preprocessor(numeric_features, categorical_features)

        lr_pipe = Pipeline(
            steps=[
                ("preprocessor", preprocessor_lr),
                (
                    "classifier",
                    LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42),
                ),
            ]
        )
        dt_pipe = Pipeline(
            steps=[
                ("preprocessor", preprocessor_dt),
                (
                    "classifier",
                    DecisionTreeClassifier(max_depth=10, min_samples_leaf=20, random_state=42),
                ),
            ]
        )

        lr_pipe.fit(X_train, y_train)
        dt_pipe.fit(X_train, y_train)

        pipelines = {
            "logistic_regression": lr_pipe,
            "decision_tree": dt_pipe,
        }

        model_perf = self._evaluate_models(
            pipelines, X_test, y_test, numeric_features, categorical_features
        )
        overview = self._compute_overview(raw_df, raw_valid, target_valid, target_col)
        revenue = self._compute_revenue(work_df, target_valid, pipelines[model_perf["bestModel"]])
        form_options = self._compute_form_options(work_df)
        dataset_schema = self._compute_schema(raw_df)

        dataset_info = {
            "filename": filename,
            "fileSizeBytes": len(content),
            "rows": int(len(raw_df)),
            "columns": int(len(raw_df.columns)),
            "targetColumn": target_col,
            "validTargetRows": int(len(raw_valid)),
            "columnNames": list(raw_df.columns),
        }

        dashboard_payload = {
            "datasetInfo": dataset_info,
            "overview": overview,
            "revenue": revenue,
            "modelPerformance": model_perf,
            "formOptions": form_options,
        }

        self.session = DatasetSession(
            raw_df=raw_df,
            work_df=work_df,
            target_column=target_col,
            target_series=target_valid,
            filename=filename,
            file_size_bytes=len(content),
            numeric_features=numeric_features,
            categorical_features=categorical_features,
            feature_medians=feature_medians,
            feature_modes=feature_modes,
            pipelines=pipelines,
            dashboard_payload=dashboard_payload,
            dataset_schema=dataset_schema,
        )
        return dashboard_payload

    @staticmethod
    def _build_preprocessor(numeric_features: list[str], categorical_features: list[str]) -> ColumnTransformer:
        transformers = []
        if numeric_features:
            transformers.append(
                (
                    "num",
                    Pipeline(
                        steps=[
                            ("imputer", SimpleImputer(strategy="median")),
                            ("scaler", StandardScaler()),
                        ]
                    ),
                    numeric_features,
                )
            )
        if categorical_features:
            transformers.append(
                (
                    "cat",
                    Pipeline(
                        steps=[
                            ("imputer", SimpleImputer(strategy="most_frequent")),
                            ("ohe", OneHotEncoder(handle_unknown="ignore", max_categories=30)),
                        ]
                    ),
                    categorical_features,
                )
            )
        return ColumnTransformer(transformers=transformers, remainder="drop")

    @staticmethod
    def _evaluate_models(
        pipelines: dict[str, Pipeline],
        X_test: pd.DataFrame,
        y_test: pd.Series,
        numeric_features: list[str],
        categorical_features: list[str],
    ) -> dict[str, Any]:
        models_out: dict[str, Any] = {}
        roc_data: dict[str, tuple[np.ndarray, np.ndarray]] = {}

        for key, pipe in pipelines.items():
            y_pred = pipe.predict(X_test)
            y_proba = pipe.predict_proba(X_test)[:, 1]
            tn, fp, fn, tp = confusion_matrix(y_test, y_pred, labels=[0, 1]).ravel()
            fpr, tpr, _ = roc_curve(y_test, y_proba)
            roc_data[key] = (fpr, tpr)

            models_out[key] = {
                "key": key,
                "name": "Logistic Regression" if key == "logistic_regression" else "Decision Tree",
                "algorithm": "Logistic Regression Classifier" if key == "logistic_regression" else "Decision Tree Classifier",
                "accuracy": round(float(accuracy_score(y_test, y_pred)) * 100, 2),
                "precision": round(float(precision_score(y_test, y_pred, zero_division=0)) * 100, 2),
                "recall": round(float(recall_score(y_test, y_pred, zero_division=0)) * 100, 2),
                "f1Score": round(float(f1_score(y_test, y_pred, zero_division=0)) * 100, 2),
                "rocAuc": round(float(roc_auc_score(y_test, y_proba)), 4),
                "confusionMatrix": {
                    "tn": int(tn),
                    "fp": int(fp),
                    "fn": int(fn),
                    "tp": int(tp),
                },
            }

        # Build unified FPR grid for clean ROC comparison chart
        fpr_grid = np.linspace(0.0, 1.0, 51)
        lr_tpr = np.interp(fpr_grid, roc_data["logistic_regression"][0], roc_data["logistic_regression"][1])
        dt_tpr = np.interp(fpr_grid, roc_data["decision_tree"][0], roc_data["decision_tree"][1])
        roc_curve_points = [
            {
                "fpr": round(float(f), 3),
                "logisticRegression": round(float(lt), 4),
                "decisionTree": round(float(dt), 4),
                "random": round(float(f), 3),
            }
            for f, lt, dt in zip(fpr_grid, lr_tpr, dt_tpr)
        ]

        # Feature importances aggregated back to original feature names
        feature_importance = HotelMLEngine._compute_feature_importance(
            pipelines["decision_tree"], numeric_features, categorical_features
        )

        lr_acc = models_out["logistic_regression"]["accuracy"]
        dt_acc = models_out["decision_tree"]["accuracy"]
        best_model = "decision_tree" if dt_acc >= lr_acc else "logistic_regression"

        return {
            "models": models_out,
            "rocCurve": roc_curve_points,
            "featureImportance": feature_importance,
            "bestModel": best_model,
            "testSampleCount": int(len(y_test)),
        }

    @staticmethod
    def _compute_feature_importance(
        dt_pipe: Pipeline,
        numeric_features: list[str],
        categorical_features: list[str],
    ) -> list[dict[str, Any]]:
        pre: ColumnTransformer = dt_pipe.named_steps["preprocessor"]
        clf: DecisionTreeClassifier = dt_pipe.named_steps["classifier"]
        importances = clf.feature_importances_

        grouped: dict[str, float] = {}
        idx = 0
        if numeric_features:
            for col in numeric_features:
                if idx < len(importances):
                    grouped[col] = grouped.get(col, 0.0) + float(importances[idx])
                    idx += 1

        if categorical_features:
            cat_pipe = pre.named_transformers_["cat"]
            ohe: OneHotEncoder = cat_pipe.named_steps["ohe"]
            for col, cats in zip(categorical_features, ohe.categories_):
                n_cats = len(cats)
                col_imp = float(np.sum(importances[idx : idx + n_cats]))
                grouped[col] = grouped.get(col, 0.0) + col_imp
                idx += n_cats

        ranked = sorted(grouped.items(), key=lambda x: x[1], reverse=True)[:10]
        return [
            {
                "feature": FEATURE_DISPLAY_NAMES.get(col, col),
                "rawFeature": col,
                "importance": round(val, 4),
            }
            for col, val in ranked
        ]

    @staticmethod
    def _compute_overview(
        raw_df: pd.DataFrame,
        raw_valid: pd.DataFrame,
        target_valid: pd.Series,
        target_col: str,
    ) -> dict[str, Any]:
        total = int(len(target_valid))
        cancelled = int((target_valid == 1).sum())
        not_cancelled = int((target_valid == 0).sum())
        cancelled_pct = round((cancelled / total) * 100, 2) if total else 0.0
        not_cancelled_pct = round((not_cancelled / total) * 100, 2) if total else 0.0

        preview_cols = list(raw_df.columns[:12])
        preview_df = raw_valid[preview_cols].head(10).copy()
        preview_rows = preview_df.fillna("—").to_dict(orient="records")

        return {
            "totalBookings": total,
            "cancelledBookings": cancelled,
            "cancelledPct": cancelled_pct,
            "notCancelledBookings": not_cancelled,
            "notCancelledPct": not_cancelled_pct,
            "totalFeatures": int(len(raw_df.columns)),
            "validTargetRows": total,
            "targetColumn": target_col,
            "previewColumns": preview_cols,
            "previewRows": preview_rows,
        }

    def _compute_revenue(
        self,
        work_df: pd.DataFrame,
        target_valid: pd.Series,
        best_pipe: Pipeline,
    ) -> dict[str, Any]:
        total_nights = work_df["total_nights"].astype(float)
        adr = work_df["adr"].astype(float)
        booking_value = adr * total_nights

        total_rev = float(booking_value.sum())
        at_risk_rev = float(booking_value[target_valid == 1].sum())
        secured_rev = float(booking_value[target_valid == 0].sum())

        at_risk_pct = round((at_risk_rev / total_rev) * 100, 2) if total_rev > 0 else 0.0
        secured_pct = round((secured_rev / total_rev) * 100, 2) if total_rev > 0 else 0.0
        avg_per_night = round(float(adr.mean()), 2) if len(adr) > 0 else 0.0

        # Revenue at risk by market segment
        rev_df = pd.DataFrame(
            {
                "segment": work_df["market_segment"].astype(str),
                "month": work_df["arrival_date_month"].astype(str),
                "is_canceled": target_valid,
                "revenue": booking_value,
            }
        )

        seg_series = (
            rev_df[rev_df["is_canceled"] == 1]
            .groupby("segment")["revenue"]
            .sum()
            .sort_values(ascending=False)
            .head(8)
        )
        revenue_at_risk_by_segment = [
            {"segment": seg, "revenueAtRisk": round(float(val), 2)}
            for seg, val in seg_series.items()
        ]

        # Monthly revenue trend (Jan..Dec)
        monthly = rev_df.groupby(["month", "is_canceled"])["revenue"].sum().unstack(fill_value=0)
        revenue_trend_by_month = []
        for m in MONTH_ORDER:
            cancelled_m = float(monthly.loc[m, 1]) if m in monthly.index and 1 in monthly.columns else 0.0
            secured_m = float(monthly.loc[m, 0]) if m in monthly.index and 0 in monthly.columns else 0.0
            revenue_trend_by_month.append(
                {
                    "month": MONTH_SHORT[m],
                    "fullMonth": m,
                    "cancelledRevenue": round(cancelled_m, 2),
                    "notCancelledRevenue": round(secured_m, 2),
                }
            )

        # Top 10 high-risk bookings by model probability * booking value
        feature_cols = [c for c in (FORM_NUMERIC_FEATURES + EXTRA_NUMERIC_FEATURES + FORM_CATEGORICAL_FEATURES) if c in work_df.columns]
        # Score up to 8000 highest-value rows to stay snappy even on 120k-row uploads
        if len(work_df) > 8000:
            candidate_idx = booking_value.nlargest(8000).index
        else:
            candidate_idx = work_df.index

        probs = best_pipe.predict_proba(work_df.loc[candidate_idx, feature_cols])[:, 1]
        exposure = probs * booking_value.loc[candidate_idx].values

        risk_frame = pd.DataFrame(
            {
                "row_idx": candidate_idx,
                "hotel": work_df.loc[candidate_idx, "hotel"].values,
                "lead_time": work_df.loc[candidate_idx, "lead_time"].values,
                "total_nights": total_nights.loc[candidate_idx].values,
                "adr": adr.loc[candidate_idx].values,
                "prob": probs,
                "exposure": exposure,
            }
        )
        high_risk = risk_frame[risk_frame["prob"] >= 0.50]
        if len(high_risk) < 10:
            high_risk = risk_frame
        top10 = high_risk.sort_values(by=["exposure", "prob"], ascending=False).head(10)

        top_high_risk_bookings = []
        for _, row in top10.iterrows():
            booking_id = int(10000 + int(row["row_idx"]) * 7 % 89999)
            top_high_risk_bookings.append(
                {
                    "bookingId": str(booking_id),
                    "rowIndex": int(row["row_idx"]),
                    "hotelType": str(row["hotel"]),
                    "leadTime": int(round(float(row["lead_time"]))),
                    "totalNights": int(round(float(row["total_nights"]))),
                    "avgRoomPrice": round(float(row["adr"]), 2),
                    "cancellationProbability": round(float(row["prob"]), 2),
                    "estimatedRevenueAtRisk": round(float(row["exposure"]), 2),
                }
            )

        return {
            "totalEstimatedRevenue": round(total_rev, 2),
            "estimatedRevenueAtRisk": round(at_risk_rev, 2),
            "revenueAtRiskPct": at_risk_pct,
            "estimatedSecuredRevenue": round(secured_rev, 2),
            "securedRevenuePct": secured_pct,
            "avgBookingValuePerNight": avg_per_night,
            "revenueByStatus": [
                {
                    "status": "Cancelled",
                    "revenue": round(at_risk_rev, 2),
                    "pct": at_risk_pct,
                },
                {
                    "status": "Not Cancelled",
                    "revenue": round(secured_rev, 2),
                    "pct": secured_pct,
                },
            ],
            "revenueAtRiskBySegment": revenue_at_risk_by_segment,
            "revenueTrendByMonth": revenue_trend_by_month,
            "topHighRiskBookings": top_high_risk_bookings,
        }

    @staticmethod
    def _compute_form_options(work_df: pd.DataFrame) -> dict[str, list[Any]]:
        def unique_vals(col: str, fallback: list[Any]) -> list[Any]:
            if col not in work_df.columns:
                return fallback
            vals = [v for v in work_df[col].dropna().unique().tolist() if str(v).strip() != ""]
            if not vals:
                return fallback
            return sorted(vals, key=lambda x: str(x))

        months_present = unique_vals("arrival_date_month", MONTH_ORDER)
        months_sorted = [m for m in MONTH_ORDER if m in months_present] or months_present

        years = sorted([int(y) for y in pd.to_numeric(work_df.get("arrival_date_year", pd.Series([2015, 2016, 2017])), errors="coerce").dropna().unique()])
        if not years:
            years = [2015, 2016, 2017]

        return {
            "hotels": unique_vals("hotel", ["Resort Hotel", "City Hotel"]),
            "years": years,
            "months": months_sorted,
            "meals": unique_vals("meal", ["BB", "FB", "HB", "SC", "Undefined"]),
            "countries": unique_vals("country", ["PRT", "GBR", "FRA", "ESP", "DEU", "USA", "IND", "ITA"]),
            "marketSegments": unique_vals(
                "market_segment",
                ["Online TA", "Offline TA/TO", "Groups", "Direct", "Corporate", "Complementary", "Aviation"],
            ),
            "distributionChannels": unique_vals(
                "distribution_channel", ["TA/TO", "Direct", "Corporate", "GDS"]
            ),
            "roomTypes": unique_vals("reserved_room_type", ["A", "B", "C", "D", "E", "F", "G", "H"]),
            "assignedRoomTypes": unique_vals("assigned_room_type", ["A", "B", "C", "D", "E", "F", "G", "H"]),
            "customerTypes": unique_vals(
                "customer_type", ["Transient", "Transient-Party", "Contract", "Group"]
            ),
        }

    @staticmethod
    def _compute_schema(raw_df: pd.DataFrame) -> list[dict[str, Any]]:
        total = len(raw_df)
        schema = []
        for col in raw_df.columns:
            missing = int(raw_df[col].isna().sum())
            non_null = raw_df[col].dropna()
            sample = str(non_null.iloc[0]) if len(non_null) > 0 else "—"
            schema.append(
                {
                    "name": col,
                    "dtype": str(raw_df[col].dtype),
                    "missingCount": missing,
                    "missingPct": round((missing / total) * 100, 2) if total else 0.0,
                    "uniqueCount": int(raw_df[col].nunique(dropna=True)),
                    "sampleValue": sample,
                }
            )
        return schema

    def predict(self, payload: dict[str, Any]) -> dict[str, Any]:
        if self.session is None:
            raise RuntimeError("No dataset is currently loaded.")

        model_key = str(payload.get("model") or self.session.dashboard_payload["modelPerformance"]["bestModel"])
        if model_key not in self.session.pipelines:
            raise ValueError(f"Unsupported model '{model_key}'. Choose 'decision_tree' or 'logistic_regression'.")

        pipe = self.session.pipelines[model_key]
        row_data: dict[str, Any] = {}

        for col in self.session.numeric_features:
            val = payload.get(col)
            if val is None or val == "":
                row_data[col] = self.session.feature_medians[col]
            else:
                try:
                    row_data[col] = float(val)
                except (TypeError, ValueError):
                    row_data[col] = self.session.feature_medians[col]

        for col in self.session.categorical_features:
            val = payload.get(col)
            if val is None or str(val).strip() == "":
                row_data[col] = self.session.feature_modes[col]
            else:
                row_data[col] = str(val).strip()

        input_df = pd.DataFrame([row_data])
        prob = float(pipe.predict_proba(input_df)[0][1])
        prob_pct = round(prob * 100, 1)

        if prob >= 0.65:
            risk_level = "High"
        elif prob >= 0.35:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        likely_to_cancel = prob >= 0.50
        prediction_label = "Likely to Cancel" if likely_to_cancel else "Not Likely to Cancel"

        actions = self._build_recommendations(row_data, prob_pct, risk_level)
        model_stats = self.session.dashboard_payload["modelPerformance"]["models"][model_key]

        return {
            "prediction": prediction_label,
            "likelyToCancel": likely_to_cancel,
            "probability": prob_pct,
            "riskLevel": risk_level,
            "selectedModel": model_key,
            "modelInfo": {
                "name": model_stats["name"],
                "algorithm": model_stats["algorithm"],
                "trainingData": self.session.filename,
                "accuracy": model_stats["accuracy"],
                "precision": model_stats["precision"],
                "recall": model_stats["recall"],
                "f1Score": model_stats["f1Score"],
                "rocAuc": model_stats["rocAuc"],
            },
            "inputSummary": {
                "Hotel Type": row_data.get("hotel", "—"),
                "Lead Time": f"{int(round(float(row_data.get('lead_time', 0))))} days",
                "Arrival Date": f"{row_data.get('arrival_date_month', '—')} {int(round(float(row_data.get('arrival_date_year', 2016))))} (Week {int(round(float(row_data.get('arrival_date_week_number', 1))))})",
                "Guests": f"{int(round(float(row_data.get('adults', 2))))} Adults, {int(round(float(row_data.get('children', 0))))} Children, {int(round(float(row_data.get('babies', 0))))} Babies",
                "Meal Type": row_data.get("meal", "—"),
                "Country": row_data.get("country", "—"),
                "Market Segment": row_data.get("market_segment", "—"),
                "Distribution Channel": row_data.get("distribution_channel", "—"),
                "Reserved / Assigned Room": f"{row_data.get('reserved_room_type', '—')} / {row_data.get('assigned_room_type', '—')}",
                "Previous Cancellations": int(round(float(row_data.get("previous_cancellations", 0)))),
                "Prev. Bookings Not Cancelled": int(round(float(row_data.get("previous_bookings_not_canceled", 0)))),
                "Customer Type": row_data.get("customer_type", "—"),
                "Total Special Requests": int(round(float(row_data.get("total_of_special_requests", 0)))),
            },
            "recommendedActions": actions,
        }

    @staticmethod
    def _build_recommendations(row: dict[str, Any], prob_pct: float, risk_level: str) -> list[str]:
        actions: list[str] = []
        lead_time = float(row.get("lead_time", 0))
        special_req = float(row.get("total_of_special_requests", 0))
        prev_cancel = float(row.get("previous_cancellations", 0))
        segment = str(row.get("market_segment", ""))

        if risk_level == "High":
            actions.append("Send a personalized booking confirmation email immediately with key stay highlights.")
            actions.append("Offer flexible cancellation or free date-modification options to retain the reservation.")
            if lead_time >= 60:
                actions.append(f"Schedule automated check-in reminders 14 days and 3 days prior to arrival (lead time: {int(lead_time)} days).")
            if special_req == 0:
                actions.append("Reach out proactively to confirm room preferences or offer a complimentary upgrade / welcome perk.")
            if prev_cancel > 0:
                actions.append("Request a partial deposit or card pre-authorization due to prior cancellation history.")
            if segment in ("Online TA", "Groups"):
                actions.append(f"Provide an exclusive direct-booking incentive or value-add package for this {segment} reservation.")
        elif risk_level == "Medium":
            actions.append("Send a friendly booking confirmation and pre-arrival itinerary email.")
            actions.append("Follow up with an automated reminder 7 days before check-in.")
            actions.append("Invite the guest to add special requests or optional breakfast/upgrade packages.")
            actions.append("Offer a flexible rescheduling window if travel plans change.")
        else:
            actions.append("Send standard booking confirmation email and digital check-in link.")
            actions.append("Suggest targeted upsell perks (late check-out, airport transfer, or spa credit).")
            actions.append("Maintain normal inventory allocation—low overbooking buffer needed.")
        return actions[:5]

    def query_dataset(
        self,
        page: int = 1,
        page_size: int = 25,
        search: str = "",
        hotel: str = "all",
        status: str = "all",
        sort_by: str = "",
        sort_dir: str = "asc",
    ) -> dict[str, Any]:
        if self.session is None:
            raise RuntimeError("No dataset loaded.")

        df = self.session.raw_df.copy()
        df["_target"] = self.session.target_series.reindex(df.index)

        if hotel and hotel != "all" and "hotel" in df.columns:
            df = df[df["hotel"].astype(str) == hotel]

        if status == "cancelled":
            df = df[df["_target"] == 1]
        elif status == "not_cancelled":
            df = df[df["_target"] == 0]

        if search.strip():
            q = search.strip().lower()
            mask = df.drop(columns=["_target"]).astype(str).apply(
                lambda col: col.str.lower().str.contains(q, regex=False)
            ).any(axis=1)
            df = df[mask]

        if sort_by and sort_by in df.columns:
            ascending = sort_dir.lower() != "desc"
            df = df.sort_values(by=sort_by, ascending=ascending, kind="mergesort", na_position="last")

        total_filtered = int(len(df))
        page_size = max(1, min(page_size, 100))
        total_pages = max(1, int(np.ceil(total_filtered / page_size)))
        page = max(1, min(page, total_pages))

        start = (page - 1) * page_size
        end = start + page_size
        page_df = df.drop(columns=["_target"]).iloc[start:end].fillna("—")

        return {
            "columns": list(self.session.raw_df.columns),
            "rows": page_df.to_dict(orient="records"),
            "page": page,
            "pageSize": page_size,
            "totalFiltered": total_filtered,
            "totalPages": total_pages,
            "totalRows": int(len(self.session.raw_df)),
            "totalColumns": int(len(self.session.raw_df.columns)),
            "targetColumn": self.session.target_column,
            "schema": self.session.dataset_schema,
        }
