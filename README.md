# TECSO – multi-shop marketplace

TECSO is a React + TypeScript marketplace with a FastAPI + SQLAlchemy backend. The public site lets visitors browse shops and published products; only TECSO admins can create shops and seller accounts. Sellers are restricted to their own shop.

## Requirements

- Python **3.12** (recommended; Python 3.11 also supported)
- Node.js 18 or newer
- npm

> Avoid Python 3.15 for this project until all native dependencies publish compatible wheels. In Windows PowerShell, check with `py -0p`.

## Windows quick start

1. Open a terminal in the `tecso` folder.
2. Copy `backend/.env.example` to `backend/.env` and change the admin password and secret key.
3. Run `setup-windows.bat` once.
4. Run `start-backend.bat` in one terminal and `start-frontend.bat` in another.
5. Open <http://localhost:5173>. API docs: <http://127.0.0.1:8000/docs>.

If the batch files are blocked, run their commands manually as shown below.

## Manual setup

### Backend

```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m app.seed
uvicorn app.main:app --reload --port 8000
```

### Frontend

```powershell
cd frontend
npm ci
npm run dev
```

The Vite development server proxies `/api` and `/uploads` to `http://127.0.0.1:8000`.

## Local demo logins

These are for a local seeded database only. Change them before any shared or production use.

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `Admin@12345` (unless overridden before seeding) |
| Seller – Fresh Mart | `freshmart_seller` | `Seller@123` |
| Seller – Style Hub | `stylehub_seller` | `Seller@123` |
| Seller – Tech World | `techworld_seller` | `Seller@123` |
| Seller – Home Needs | `homeneeds_seller` | `Seller@123` |

Sign in at `/login`. Set `TECSO_ADMIN_USERNAME` and `TECSO_ADMIN_PASSWORD` in `backend/.env` **before** running the seed command for the first time. Seller demo credentials are created by the local seed script and must be changed before deployment.

`python -m app.seed --reset` deletes and recreates all local database data. Do not run it against a production database.

## Supabase PostgreSQL

The backend uses SQLAlchemy and connects directly to PostgreSQL. The Supabase anon key is not used for database access. Configure the backend only:

```dotenv
DATABASE_URL=postgresql+psycopg://postgres:<URL_ENCODED_PASSWORD>@<POOLER_HOST>:6543/postgres
TECSO_SECRET_KEY=<unique-long-random-secret>
CORS_ORIGINS=https://your-frontend-domain.example
```

Use the Supabase dashboard's Connect panel to copy the pooler host and port. URL-encode special characters in the database password. Keep `DATABASE_URL` and `TECSO_SECRET_KEY` on the backend host; never place them in `frontend/.env` or any `VITE_` variable.

For a fresh database, start the backend once to create tables, then run `python -m app.seed` from `backend` to add local demo data. For an existing Supabase database, take a backup before connecting. Schema changes after launch should be managed with Alembic migrations; `create_all` is not a migration system.

## Supabase Storage for product images

Local development stores uploads in `backend/uploads`. To use persistent Supabase Storage:

1. In Supabase Storage, create a bucket named `tecso-products` (or set another bucket name below).
2. Set the bucket to **public** so product image URLs can be displayed on public shop pages. Keep write permissions private; uploads are performed by the backend.
3. Add these variables to `backend/.env` on the server:

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
SUPABASE_STORAGE_BUCKET=tecso-products
```

4. Restart the backend and test an image upload while signed in as an admin or seller.

The service-role key is used only by the backend upload endpoint and must never be copied into frontend code, a public repository, screenshots, or client-side environment variables. If Supabase Storage is configured but the upload fails, TECSO returns an error rather than silently storing the image on temporary local disk.

## Project areas

- Public marketplace: `/`, `/shops`, `/shops/<slug>`, `/products`, `/feedback`
- Admin console: `/admin` – overview, shops, templates, sellers, products, reviews and feedback
- Seller workspace: `/seller` – dashboard, products, reviews and shop details
- Backend routes: `backend/app/routers/`
- SQLAlchemy models: `backend/app/models.py`
- Frontend routes/pages: `frontend/src/`

## Tests and production checklist

```powershell
cd backend
.venv\Scripts\Activate.ps1
pytest -q
cd ..\frontend
npm run build
```

Before public deployment:

- Rotate any database password or signing key that has ever been committed, uploaded, or shared.
- Use a unique `TECSO_SECRET_KEY` and non-demo admin/seller passwords.
- Set production `CORS_ORIGINS` and use HTTPS.
- Back up PostgreSQL and add Alembic migrations before changing live schemas.
- Configure persistent Supabase Storage (or another object store); local uploads are not durable on ephemeral hosts.
- Add monitoring, backups, and a persistent rate-limit store if running multiple backend workers.

## Single-file demo

`cd frontend && npx vite build -c vite.demo.config.ts` creates the browser-only preview in `dist-demo/`. Its data is stored in the browser and is not connected to the real backend or Supabase. Do not use the demo build as the production marketplace.
