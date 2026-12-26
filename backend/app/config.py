"""Where the app keeps its data, which port it uses and which day it treats as today."""

import os
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from pathlib import Path

# There's no sign-in, so the app must only ever be reachable from this computer.
HOST = "127.0.0.1"
ALLOWED_HOSTS = ["127.0.0.1", "localhost"]

DEFAULT_DATABASE = Path(__file__).resolve().parents[1] / "data" / "accountable.db"


@dataclass(frozen=True)
class Settings:
    database: Path = DEFAULT_DATABASE
    api_port: int = 8000
    fixed_today: date | None = None
    """Set by tests, so they don't depend on the day they run."""

    def today(self) -> date:
        return self.fixed_today or date.today()


def load_settings(env: Mapping[str, str] = os.environ) -> Settings:
    today = env.get("ACCOUNTABLE_TODAY")
    return Settings(
        database=Path(env.get("ACCOUNTABLE_DB") or DEFAULT_DATABASE),
        api_port=int(env.get("ACCOUNTABLE_API_PORT") or 8000),
        fixed_today=date.fromisoformat(today) if today else None,
    )
