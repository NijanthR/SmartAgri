"""Compatibility entrypoint so both `uvicorn main:app` and `uvicorn app:main` work."""

from main import app

main = app
