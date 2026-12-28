"""The backend: a JSON API under /api, for this computer only."""

from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app import seed
from app.config import ALLOWED_HOSTS, HOST, Settings, load_settings
from app.db import open_database
from app.routes import activities, contacts, dashboard, deals, organizations
from app.rules import Invalid
from app.schemas import field_messages


def refuse(detail: str, fields: dict[str, str]) -> JSONResponse:
    return JSONResponse({"detail": detail, "fields": fields}, status_code=422)


def refuse_request(_request: Request, error: RequestValidationError) -> JSONResponse:
    fields = field_messages(error.errors())
    return refuse("Some fields need changing" if fields else "The request couldn't be read", fields)


def refuse_change(_request: Request, error: Invalid) -> JSONResponse:
    return refuse("Some fields need changing", error.fields)


def create_app(settings: Settings) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        engine = open_database(settings.database)
        try:
            seed.fill_if_new(engine, settings.today())
            app.state.engine = engine
            app.state.settings = settings
            yield
        finally:
            engine.dispose()

    # The usual documentation pages load their code from the internet, so they're off.
    app = FastAPI(
        title="Accountable", lifespan=lifespan, openapi_url="/api/openapi.json", docs_url=None, redoc_url=None
    )
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=ALLOWED_HOSTS)
    app.exception_handler(RequestValidationError)(refuse_request)
    app.exception_handler(Invalid)(refuse_change)
    for section in (organizations, contacts, deals, activities, dashboard):
        app.include_router(section.router, prefix="/api")
    return app


if __name__ == "__main__":
    settings = load_settings()
    # Quiet unless something is wrong: the address to open is the frontend's, and it's the only one shown.
    uvicorn.run(create_app(settings), host=HOST, port=settings.api_port, log_level="warning")
