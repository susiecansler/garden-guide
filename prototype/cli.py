#!/usr/bin/env python3
"""Run the recommendation engine from the command line.

  python3 cli.py --zip 37211 --goal food
  python3 cli.py --zip 55401 --goal pollinators
  python3 cli.py --zip 37211 --goal food --have tomato,basil
  python3 cli.py --zip 37211 --goal weeds --weeds crabgrass,dandelion
  python3 cli.py --zip 37211 --goal food --date 2026-03-15   # pretend it's spring

--date is the useful one for evaluating the logic: same zip, different answers.
"""

from __future__ import annotations

import argparse
from datetime import date, datetime

from engine import GOALS, recommend_plants, recommend_weed_actions
from garden_clock import DEMO_ZIPS, build_clock

WIDTH = 74


def rule(char: str = "-") -> str:
    return char * WIDTH


def print_rec(n: int, rec) -> None:
    flag = "" if rec.status == "open" else "   (coming up)"
    print(f"\n{n}. {rec.what}{flag}")
    print(f"   When   {rec.when}")
    print(f"   Why    {rec.why}")
    for note in rec.notes:
        print(f"   Note   {note}")
    print("   How    " + f"\n{' ' * 10}".join(rec.how))
    print(f"   Effort {rec.difficulty}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Garden Guide recommendation prototype")
    parser.add_argument("--zip", required=True, help="5-digit zip code")
    parser.add_argument(
        "--goal", required=True, choices=list(GOALS), help="what the gardener wants to do"
    )
    parser.add_argument("--have", default="", help="comma-separated plant ids already growing")
    parser.add_argument("--weeds", default="", help="comma-separated weed ids to target")
    parser.add_argument("--date", default="", help="override today's date (YYYY-MM-DD)")
    parser.add_argument("--limit", type=int, default=5, help="how many recommendations")
    args = parser.parse_args()

    today = datetime.strptime(args.date, "%Y-%m-%d").date() if args.date else date.today()
    clock = build_clock(args.zip, today)
    existing = [p.strip() for p in args.have.split(",") if p.strip()]
    targets = [w.strip() for w in args.weeds.split(",") if w.strip()]

    print(rule("="))
    print("YOUR GARDEN")
    print(rule("="))
    print(clock.summary())
    if clock.approximate:
        print(f"\n  (demo zips with real zone data: {', '.join(sorted(DEMO_ZIPS))})")

    goal = GOALS[args.goal]
    print()
    print(rule("="))
    print(f"GOAL: {goal['label'].upper()}")
    print(rule("="))

    if goal["engine"] == "intervention":
        recs, waiting = recommend_weed_actions(clock, targets or None, args.limit)
        if recs:
            print("\nWorth doing now:")
            for i, rec in enumerate(recs, 1):
                print_rec(i, rec)
        else:
            print("\nNothing urgent to do about weeds right now.")
        if waiting:
            print(f"\n{rule()}")
            print("Not yet - wait for the right window:\n")
            for line in waiting:
                print(f"  * {line}")
    else:
        recs = recommend_plants(clock, args.goal, existing, args.limit)
        if not recs:
            print("\nNothing fits this goal right now. Check back in a few weeks.")
        for i, rec in enumerate(recs, 1):
            print_rec(i, rec)

    if existing:
        print(f"\n{rule()}")
        print(f"Excluded what you already grow: {', '.join(existing)}")
    print()


if __name__ == "__main__":
    main()
