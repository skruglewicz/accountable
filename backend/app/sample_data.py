"""The records the app starts with. A handful of placeholders for now; phase 2 brings the full set."""

from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import Table

from app.db import activities, contacts, deals, organizations, stage_changes


def rows(today: date) -> dict[Table, list[dict]]:
    """Every sample record, with its dates worked out from today. The same on every load, apart from the dates."""

    def day(offset: int) -> date:
        return today + timedelta(days=offset)

    def moment(offset: int) -> datetime:
        return datetime.combine(day(offset), time(10), UTC)

    return {
        organizations: [
            {"id": 1, "name": "Tarn Logistics", "website": "https://tarn.example.com", "industry": "Logistics"},
            {"id": 2, "name": "Kestrel Hotels", "website": "https://kestrel.example.com", "industry": "Hospitality"},
        ],
        contacts: [
            {"id": 1, "name": "Priya Shah", "email": "priya@tarn.example.com", "phone": "555-0101",
             "job_title": "Operations director", "status": "qualified", "organization_id": 1},
            {"id": 2, "name": "Omar Bell", "email": "omar@kestrel.example.com", "phone": "555-0102",
             "job_title": "IT manager", "status": "customer", "organization_id": 2},
        ],
        deals: [
            {"id": 1, "name": "Warehouse network upgrade", "organization_id": 1, "contact_id": 1, "stage": "Qualified",
             "value": 42000, "probability": 25, "close_date": day(45), "position": 0, "furthest_stage": "Qualified"},
            {"id": 2, "name": "Guest Wi-Fi", "organization_id": 2, "contact_id": 2, "stage": "Won",
             "value": 24500, "probability": 100, "close_date": day(-4), "position": 0, "furthest_stage": "New"},
        ],
        activities: [
            {"id": 1, "type": "call", "contact_id": 1, "deal_id": None, "description": "Talked through the rollout plan",
             "occurred_at": moment(-2), "follow_up_date": day(3)},
            {"id": 2, "type": "note", "contact_id": None, "deal_id": 2, "description": "Budget is approved",
             "occurred_at": moment(-6), "follow_up_date": None},
        ],
        stage_changes: [
            {"id": 1, "deal_id": 1, "from_stage": "New", "to_stage": "Qualified", "changed_at": moment(-5)},
            {"id": 2, "deal_id": 2, "from_stage": "New", "to_stage": "Won", "changed_at": moment(-4)},
        ],
    }
