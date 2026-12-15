# Serendib Trails

Discover places across Sri Lanka, pin favourites on a map, plan day-by-day trips
with road routes, and rate the places you have visited.

```
client/   React + Vite web app (Leaflet maps)
server/   Express + MongoDB API
```

## First-time setup

You need Node.js 20.19 or newer (22.22 or newer to run the tests) and a MongoDB database.

```powershell
cd server
copy .env.example .env      # then fill in the values
npm install
npm run seed:admin          # creates the admin account from .env
npm run seed:places         # optional: 6 sample destinations

cd ..\client
copy .env.example .env
npm install

cd ..
npm install                 # lets one command start both apps
```

If you already have `.env` files, keep them and skip the `copy` lines.

## Running it

From the project folder:

```powershell
npm run dev                 # API on :5000 and website on :5173
```

Log lines start with `[api]` or `[web]`. Press Ctrl+C to stop both.

To run them separately, use `npm run dev` inside `server` and inside `client`.

Other client commands, run inside `client`: `npm run build` (production build), `npm run preview`,
`npm run lint`.

## Tests

From the project folder:

```powershell
npm test                    # server tests, then website tests
```

The server tests use a temporary database of their own, never the one in `server/.env`.
The first run downloads MongoDB for it (about 800 MB) into `.cache\mongodb-binaries` in your
user folder.

## Forgotten passwords

"Forgot your password?" on the sign-in page emails a link that works once, for 30 minutes.

- **On your own computer** (`SMTP_HOST` empty, `CLIENT_URL` on localhost) nothing is sent: the
  email, with its link, is printed in the `[api]` window.
- **On a live site** set `SMTP_HOST` and the other mail settings below, and set `CLIENT_URL` to
  the website's real address, or no email is sent.

## Settings

| File | Name | Purpose |
| --- | --- | --- |
| server/.env | `MONGO_URI` | Database connection (required) |
| server/.env | `JWT_SECRET` | Long random text that signs logins (required) |
| server/.env | `CLIENT_URL` | Address of the website: allowed to call the API, and used in emailed links |
| server/.env | `PORT` | API port, default 5000 |
| server/.env | `JWT_EXPIRES_IN` | How long a login lasts, default `7d` |
| server/.env | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used by `seed:admin` |
| server/.env | `TRUST_PROXY` | Set to `1` behind one reverse proxy |
| server/.env | `NODE_ENV` | `development` adds code details to error replies |
| server/.env | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Mail server for password reset emails |
| server/.env | `MAIL_FROM` | Sender shown on those emails |
| client/.env | `VITE_API_URL` | Address of the API, ending in `/api` |
| client/.env | `VITE_OSRM_URL` | Road routing server (optional) |

## Data

- Uploaded photos are stored in `server/uploads`. **Back this folder up** with
  the database: the database only holds the file names.
- `npm run seed:places` does nothing if the sample places already exist.
  `node scripts/seedPlaces.js --force` deletes and re-creates them, which
  removes them from wishlists and trips.

## Before going live

- Road routes use the free [OSRM demo server](https://project-osrm.org/), which
  is for non-commercial use, allows one request per second and has no uptime
  promise. Set `VITE_OSRM_URL` to your own or a paid server for real traffic.
- Map pictures come from OpenStreetMap's public tile server, which has its own
  [usage policy](https://operations.osmfoundation.org/policies/tiles/).
- Serve both the website and the API over HTTPS.
- Pages are loaded by address (such as `/places`), so the web host must answer unknown paths
  with `index.html`.
- Sign-in limits are kept in memory: they reset on restart and are counted
  separately by each server process.
- Never commit `.env` files. `.gitignore` already excludes them.
