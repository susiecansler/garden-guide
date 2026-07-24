"""Zip code + today's date -> the garden clock.

The garden clock is the foundation of every recommendation: it answers "where am I
right now relative to my own frost dates, and how much growing time is left?"

NOTE: the zone and frost data here is approximate demo data. Production needs the USDA
2023 hardiness map (zip -> zone) and NOAA climate normals (station -> frost dates).
See docs/recommendation-logic.md section 8.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta

# A handful of real zips so the prototype can be exercised across the country.
DEMO_ZIPS = {
    "04101": ("Portland, ME", "5b"),
    "02108": ("Boston, MA", "7a"),
    "10001": ("New York, NY", "7b"),
    "20001": ("Washington, DC", "7b"),
    "30301": ("Atlanta, GA", "8a"),
    "33101": ("Miami, FL", "11a"),
    "37211": ("Nashville, TN", "7b"),
    "55401": ("Minneapolis, MN", "4b"),
    "60601": ("Chicago, IL", "6a"),
    "78701": ("Austin, TX", "8b"),
    "80202": ("Denver, CO", "6a"),
    "85001": ("Phoenix, AZ", "9b"),
    "94102": ("San Francisco, CA", "10a"),
    "97201": ("Portland, OR", "8b"),
    "98101": ("Seattle, WA", "8b"),
}

# Crude first-digit fallback so any zip produces *something*. Flagged as approximate
# in the output so nobody mistakes it for real data.
REGION_FALLBACK = {
    "0": ("New England", "6a"),
    "1": ("NY / PA", "6b"),
    "2": ("Mid-Atlantic", "7b"),
    "3": ("Southeast", "8a"),
    "4": ("Ohio Valley", "6a"),
    "5": ("Upper Midwest", "4b"),
    "6": ("Central Plains", "6a"),
    "7": ("South Central", "8a"),
    "8": ("Mountain West", "5b"),
    "9": ("West Coast", "9a"),
}

# Whole-zone midpoint frost dates: zone -> ((last frost m, d), (first frost m, d))
ZONE_FROST = {
    3: ((5, 15), (9, 15)),
    4: ((5, 8), (9, 27)),
    5: ((4, 30), (10, 8)),
    6: ((4, 20), (10, 20)),
    7: ((4, 5), (11, 1)),
    8: ((3, 20), (11, 15)),
    9: ((2, 20), (12, 5)),
    10: ((1, 15), (12, 20)),
    11: ((1, 1), (12, 31)),
}


def parse_zone(zone: str) -> tuple[int, str]:
    """'7b' -> (7, 'b')"""
    digits = "".join(c for c in zone if c.isdigit())
    half = zone[-1].lower() if zone[-1].isalpha() else ""
    return int(digits), half


def frost_dates_for_year(zone: str, year: int) -> tuple[date, date]:
    zone_num, half = parse_zone(zone)
    zone_num = max(3, min(11, zone_num))
    (lm, ld), (fm, fd) = ZONE_FROST[zone_num]

    # The 'a' half of a zone is the colder one: later spring frost, earlier fall frost.
    shift = 7 if half == "a" else (-7 if half == "b" else 0)
    last = date(year, lm, ld) + timedelta(days=shift)
    first = date(year, fm, fd) - timedelta(days=shift)
    return last, first


@dataclass
class GardenClock:
    zip_code: str
    place: str
    zone: str
    today: date
    last_frost: date
    first_frost: date
    approximate: bool

    @property
    def days_since_last_frost(self) -> int:
        return (self.today - self.last_frost).days

    @property
    def days_to_first_frost(self) -> int:
        return (self.first_frost - self.today).days

    @property
    def season(self) -> str:
        if self.today < self.last_frost:
            return "Before last frost"
        if self.today > self.first_frost:
            return "After first frost"
        span = (self.first_frost - self.last_frost).days or 1
        frac = (self.today - self.last_frost).days / span
        if frac < 0.25:
            return "Early season"
        if frac < 0.60:
            return "Mid season"
        if frac < 0.85:
            return "Late season"
        return "Season winding down"

    def summary(self) -> str:
        flag = "  [approximate - zip not in demo data]" if self.approximate else ""
        left = self.days_to_first_frost
        left_str = (
            f"{left} days left" if left >= 0 else f"first frost passed {abs(left)} days ago"
        )
        return (
            f"{self.place} ({self.zip_code}){flag}\n"
            f"  Hardiness zone      {self.zone}\n"
            f"  Last spring frost   {self.last_frost:%b %-d}\n"
            f"  First fall frost    {self.first_frost:%b %-d}\n"
            f"  Today               {self.today:%b %-d, %Y}  ({self.season})\n"
            f"  Frost-free time     {left_str}"
        )


def build_clock(zip_code: str, today: date | None = None) -> GardenClock:
    today = today or date.today()
    zip_code = zip_code.strip()[:5]

    if zip_code in DEMO_ZIPS:
        place, zone = DEMO_ZIPS[zip_code]
        approximate = False
    else:
        place, zone = REGION_FALLBACK.get(zip_code[:1], ("Unknown region", "7a"))
        approximate = True

    last, first = frost_dates_for_year(zone, today.year)
    return GardenClock(
        zip_code=zip_code,
        place=place,
        zone=zone,
        today=today,
        last_frost=last,
        first_frost=first,
        approximate=approximate,
    )
