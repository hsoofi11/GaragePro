# FastAPI and PostgreSQL

This backend uses FastAPI for the API and PostgreSQL for saved data. SQLAlchemy maps the Python classes in `app/models.py` to database tables.

## Start PostgreSQL

Run these commands in PowerShell from the `backend` folder:

```powershell
Copy-Item ..\server\.env.example ..\server\.env
docker compose --env-file ..\server\.env -f ..\server\compose.yaml up -d database
```

## Start FastAPI

```powershell
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

The app reads `DATABASE_URL` from `backend/.env`. When FastAPI starts, SQLAlchemy creates any missing tables. Open `http://127.0.0.1:8000/api/health` to check the database connection, or `http://127.0.0.1:8000/docs` to see the API docs.

The API currently has routes for checking the database, listing and creating customers and vehicles, creating appointments, and showing the dashboard data. See `http://127.0.0.1:8000/docs` for the route list.

## Run backend tests

From the `backend` folder, run:

```powershell
python -m unittest discover -s tests
```

The appointment tests use a temporary SQLite database, so they do not need PostgreSQL or Docker running.

## Update an existing database for inspections

The inspection page adds a result and notes to the inspection table. If the table was already created, run this once from the `backend` folder while Docker Desktop is running:

```powershell
Get-Content .\add_inspection_fields.sql | docker compose --env-file ..\server\.env -f ..\server\compose.yaml exec -T database psql -U garage_user -d garage_db
```
