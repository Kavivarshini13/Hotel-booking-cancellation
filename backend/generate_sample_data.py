"""Generate a realistic Hotel Booking Demand sample CSV dataset."""
from pathlib import Path
import numpy as np
import pandas as pd

MONTHS = [
    ("January", 1, 0.055),
    ("February", 2, 0.060),
    ("March", 3, 0.072),
    ("April", 4, 0.085),
    ("May", 5, 0.098),
    ("June", 6, 0.112),
    ("July", 7, 0.122),
    ("August", 8, 0.110),
    ("September", 9, 0.085),
    ("October", 10, 0.078),
    ("November", 11, 0.063),
    ("December", 12, 0.060),
]


def generate_dataset(n_rows: int = 12000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    hotel = rng.choice(["City Hotel", "Resort Hotel"], size=n_rows, p=[0.66, 0.34])
    years = rng.choice([2015, 2016, 2017], size=n_rows, p=[0.19, 0.48, 0.33])

    month_names = [m[0] for m in MONTHS]
    month_nums = {m[0]: m[1] for m in MONTHS}
    month_probs = np.array([m[2] for m in MONTHS])
    month_probs = month_probs / month_probs.sum()

    arrival_date_month = rng.choice(month_names, size=n_rows, p=month_probs)
    month_idx = np.array([month_nums[m] for m in arrival_date_month])
    arrival_date_day_of_month = rng.integers(1, 29, size=n_rows)
    arrival_date_week_number = np.clip(
        ((month_idx - 1) * 4.33 + arrival_date_day_of_month / 7.0).astype(int) + 1,
        1,
        52,
    )

    market_segments = [
        "Online TA",
        "Offline TA/TO",
        "Groups",
        "Direct",
        "Corporate",
        "Complementary",
        "Aviation",
    ]
    segment_probs = [0.47, 0.20, 0.16, 0.10, 0.045, 0.012, 0.013]
    market_segment = rng.choice(market_segments, size=n_rows, p=segment_probs)

    distribution_channel = np.where(
        market_segment == "Direct",
        "Direct",
        np.where(
            market_segment == "Corporate",
            "Corporate",
            rng.choice(["TA/TO", "Direct", "Corporate", "GDS"], size=n_rows, p=[0.88, 0.06, 0.04, 0.02]),
        ),
    )

    base_lead = np.where(
        np.isin(market_segment, ["Groups", "Online TA", "Offline TA/TO"]),
        rng.gamma(shape=1.7, scale=68, size=n_rows),
        rng.gamma(shape=1.1, scale=26, size=n_rows),
    )
    lead_time = np.clip(np.round(base_lead), 0, 520).astype(int)

    stays_in_weekend_nights = rng.choice([0, 1, 2, 3, 4], size=n_rows, p=[0.42, 0.26, 0.24, 0.05, 0.03])
    stays_in_week_nights = rng.choice([0, 1, 2, 3, 4, 5, 6], size=n_rows, p=[0.06, 0.25, 0.29, 0.21, 0.10, 0.06, 0.03])
    zero_nights = (stays_in_weekend_nights + stays_in_week_nights) == 0
    stays_in_week_nights = np.where(zero_nights, 1, stays_in_week_nights)

    adults = rng.choice([1, 2, 3, 4], size=n_rows, p=[0.20, 0.72, 0.06, 0.02])
    children_vals = rng.choice([0.0, 1.0, 2.0, 3.0], size=n_rows, p=[0.90, 0.06, 0.035, 0.005])
    children_missing = rng.random(n_rows) < 0.004
    children = np.where(children_missing, np.nan, children_vals)
    babies = rng.choice([0, 1, 2], size=n_rows, p=[0.985, 0.013, 0.002])

    meal = rng.choice(["BB", "HB", "SC", "FB", "Undefined"], size=n_rows, p=[0.77, 0.12, 0.09, 0.015, 0.005])
    countries = ["PRT", "GBR", "FRA", "ESP", "DEU", "ITA", "IRL", "BEL", "BRA", "NLD", "USA", "IND", "CHE"]
    country_probs = [0.38, 0.11, 0.09, 0.08, 0.07, 0.05, 0.04, 0.03, 0.03, 0.03, 0.04, 0.03, 0.02]
    country = rng.choice(countries, size=n_rows, p=country_probs).astype(object)
    country[rng.random(n_rows) < 0.005] = np.nan

    is_repeated_guest = (rng.random(n_rows) < 0.035).astype(int)
    previous_cancellations = np.where(
        rng.random(n_rows) < 0.07,
        rng.choice([1, 2, 3, 5], size=n_rows, p=[0.72, 0.18, 0.07, 0.03]),
        0,
    )
    previous_bookings_not_canceled = np.where(
        is_repeated_guest == 1,
        rng.integers(1, 8, size=n_rows),
        np.where(rng.random(n_rows) < 0.02, rng.integers(1, 3, size=n_rows), 0),
    )

    room_types = ["A", "D", "E", "F", "G", "B", "C", "H"]
    room_probs = [0.71, 0.16, 0.05, 0.025, 0.02, 0.015, 0.01, 0.01]
    reserved_room_type = rng.choice(room_types, size=n_rows, p=room_probs)
    upgrade_mask = rng.random(n_rows) < 0.12
    assigned_room_type = np.where(
        upgrade_mask,
        rng.choice(["D", "E", "F", "G", "C", "B"], size=n_rows),
        reserved_room_type,
    )

    booking_changes = rng.choice([0, 1, 2, 3], size=n_rows, p=[0.84, 0.11, 0.035, 0.015])
    deposit_type = np.where(
        (market_segment == "Groups") & (rng.random(n_rows) < 0.35),
        "Non Refund",
        rng.choice(["No Deposit", "Non Refund", "Refundable"], size=n_rows, p=[0.88, 0.11, 0.01]),
    )

    agent = np.where(
        np.isin(market_segment, ["Direct", "Corporate", "Complementary"]),
        np.nan,
        rng.choice([9.0, 240.0, 14.0, 1.0, 6.0, 7.0, 242.0, 8.0], size=n_rows),
    )
    company = np.where(
        market_segment == "Corporate",
        rng.choice([40.0, 153.0, 219.0, 174.0, 67.0], size=n_rows),
        np.nan,
    )

    days_in_waiting_list = np.where(rng.random(n_rows) < 0.03, rng.integers(5, 90, size=n_rows), 0)
    customer_type = rng.choice(
        ["Transient", "Transient-Party", "Contract", "Group"],
        size=n_rows,
        p=[0.75, 0.21, 0.03, 0.01],
    )

    # Realistic INR room rate per night (ADR) for crisp Revenue Analysis display
    season_mult = 1.0 + 0.32 * np.isin(arrival_date_month, ["June", "July", "August"]) + 0.12 * np.isin(
        arrival_date_month, ["May", "September", "December"]
    )
    room_mult = np.where(
        reserved_room_type == "A",
        1.0,
        np.where(np.isin(reserved_room_type, ["D", "E"]), 1.25, 1.55),
    )
    hotel_base = np.where(hotel == "Resort Hotel", 5400, 4800)
    adr = np.round(
        np.clip(hotel_base * season_mult * room_mult + rng.normal(0, 950, size=n_rows), 1800, 15000),
        2,
    )
    adr = np.where(market_segment == "Complementary", 0.0, adr)

    required_car_parking_spaces = np.where(
        (hotel == "Resort Hotel") & (rng.random(n_rows) < 0.10),
        1,
        np.where(rng.random(n_rows) < 0.03, 1, 0),
    )
    total_of_special_requests = rng.choice([0, 1, 2, 3, 4], size=n_rows, p=[0.59, 0.27, 0.11, 0.025, 0.005])

    # Non-linear + linear log-odds for realistic ML signal (DT & LR)
    logit = (
        -2.05
        + 0.0085 * np.minimum(lead_time, 360)
        + 0.35 * (hotel == "City Hotel").astype(float)
        + 0.65 * (market_segment == "Online TA").astype(float)
        + 0.75 * (market_segment == "Groups").astype(float)
        - 0.85 * (market_segment == "Direct").astype(float)
        - 0.75 * (market_segment == "Corporate").astype(float)
        + 1.65 * (previous_cancellations > 0).astype(float)
        - 0.90 * (total_of_special_requests >= 1).astype(float)
        - 0.55 * (total_of_special_requests >= 2).astype(float)
        - 0.85 * (assigned_room_type != reserved_room_type).astype(float)
        - 1.40 * (required_car_parking_spaces > 0).astype(float)
        - 0.75 * is_repeated_guest.astype(float)
        - 0.45 * (previous_bookings_not_canceled > 0).astype(float)
        + 0.45 * (customer_type == "Transient").astype(float)
        + 0.55 * ((lead_time > 75) & (total_of_special_requests == 0) & (market_segment == "Online TA")).astype(float)
        + rng.normal(0, 0.35, size=n_rows)
    )
    prob = 1.0 / (1.0 + np.exp(-logit))
    is_canceled = (rng.random(n_rows) < prob).astype(int)

    reservation_status = np.where(is_canceled == 1, "Canceled", "Check-Out")
    status_dates = [
        f"{y}-{month_nums[m]:02d}-{d:02d}"
        for y, m, d in zip(years, arrival_date_month, arrival_date_day_of_month)
    ]

    df = pd.DataFrame(
        {
            "hotel": hotel,
            "is_canceled": is_canceled,
            "lead_time": lead_time,
            "arrival_date_year": years,
            "arrival_date_month": arrival_date_month,
            "arrival_date_week_number": arrival_date_week_number,
            "arrival_date_day_of_month": arrival_date_day_of_month,
            "stays_in_weekend_nights": stays_in_weekend_nights,
            "stays_in_week_nights": stays_in_week_nights,
            "adults": adults,
            "children": children,
            "babies": babies,
            "meal": meal,
            "country": country,
            "market_segment": market_segment,
            "distribution_channel": distribution_channel,
            "is_repeated_guest": is_repeated_guest,
            "previous_cancellations": previous_cancellations,
            "previous_bookings_not_canceled": previous_bookings_not_canceled,
            "reserved_room_type": reserved_room_type,
            "assigned_room_type": assigned_room_type,
            "booking_changes": booking_changes,
            "deposit_type": deposit_type,
            "agent": agent,
            "company": company,
            "days_in_waiting_list": days_in_waiting_list,
            "customer_type": customer_type,
            "adr": adr,
            "required_car_parking_spaces": required_car_parking_spaces,
            "total_of_special_requests": total_of_special_requests,
            "reservation_status": reservation_status,
            "reservation_status_date": status_dates,
        }
    )
    return df


if __name__ == "__main__":
    out_path = Path(__file__).resolve().parent / "data" / "hotel_bookings.csv"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    df = generate_dataset(n_rows=12000, seed=42)
    df.to_csv(out_path, index=False)
    print(f"Generated {out_path} with shape {df.shape}, cancel rate = {df['is_canceled'].mean():.2%}")
