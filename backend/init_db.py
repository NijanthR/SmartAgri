import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def main() -> None:
    db_url = (os.getenv("db") or os.getenv("DATABASE_URL") or "").strip()
    if not db_url:
        raise RuntimeError("Missing 'db' or 'DATABASE_URL' in backend/.env")

    schema_sql = (BASE_DIR / "schema.sql").read_text(encoding="utf-8")

    # prepare_threshold=None disables server-side prepared statements for Supabase port 6543 transaction pooler
    with psycopg.connect(db_url, prepare_threshold=None, autocommit=True) as conn:
        with conn.cursor() as cur:
            cur.execute(schema_sql)
            cur.execute(
                """
                select table_name
                from information_schema.tables
                where table_schema = 'public'
                order by table_name;
                """
            )
            tables = [row[0] for row in cur.fetchall()]
            print("Public tables:", tables)

            for table in tables:
                cur.execute(f"select count(*) from public.{table};")
                count = cur.fetchone()[0]
                print(f"  - {table}: {count} rows")


if __name__ == "__main__":
    main()
