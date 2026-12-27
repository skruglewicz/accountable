from fastapi import APIRouter

from app import dashboard
from app.routes.shared import Now, Reading

router = APIRouter(prefix="/dashboard")


@router.get("")
def read(conn: Reading, now: Now):
    return dashboard.read(conn, now.date())
