# GaragePro

GaragePro is a garage-management web application developed as part of a CS312 university group assessment. 

## Features

- Dashboard and business reports
- Customer and vehicle records
- Appointment booking and status updates
- Mechanic and service management
- Parts and inventory tracking
- Vehicle inspections and billing/cost information
- Light and dark themes

## Technology

- React and Vite
- FastAPI and SQLAlchemy
- PostgreSQL, run locally with Docker Compose
- Vitest and React Testing Library for frontend tests

## Run locally

### Requirements

- Node.js and npm
- Python 3
- Docker Desktop

### 1. Start the database

From the project root in Git Bash, copy the example database settings and start PostgreSQL:

```bash
cp server/.env.example server/.env
docker compose --env-file server/.env -f server/compose.yaml up -d database
```

Run the `cp` command only the first time, or if you need to recreate your local settings.

### 2. Start the backend (Git Bash)

In a new Git Bash terminal:

```bash
cd backend
py -m venv .venv
source .venv/Scripts/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Once the backend is running, open <http://127.0.0.1:8000/docs> to view the API documentation. The backend uses the local Docker database by default.

### 3. Start the frontend (Git Bash)

In another Git Bash terminal, from the project root:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The development server proxies `/api` requests to the backend at `http://127.0.0.1:8000`.

## Tests

Run the frontend tests from the project root in Git Bash:

```bash
npm test -- --run
npm run lint
npm run build
```

Run the backend tests from the `backend` folder in Git Bash, with its virtual environment activated:

```bash
python -m unittest discover -s tests
```

## Contributions

This was a group project for a CS312 university assignment. My contributions included:

- Mechanics page: Implemented functions to add mechanics, search for mechanics using their fullname, hourly rate, email or status, can view active and inactive mechanics, and can edit mechanics details
- Reports Page: Implemented reports for last month's appointments, the most common models, and frequently replaced parts
- Backend: Contributed to the FastAPI application and SQLAlchemy models
- Tests: Wrote frontend tests for customers, mechanics, and reports