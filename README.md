# Academix
Verified academic social network: college hubs, major explorer, peer mentorship booking, Q&amp;A inbox, and an AI admissions advisor. React + TypeScript + Vite.

## Backend

The API is the Spring Boot project `academix-backend`. It ships as a Docker image, so only Docker is needed:

```bash
docker compose up -d            # whole site: http://localhost:8088
```

To work on the frontend, run just the backend (with its MySQL) and Vite:

```bash
docker compose up -d backend    # http://localhost:8080
npm run dev                     # http://localhost:5173, /api is proxied to 8080
```

Each computer has its own database, kept in a Docker volume. `BACKEND_IMAGE`, `BACKEND_PORT` and `FRONTEND_PORT` can be
overridden in `.env`. The defaults are for local use: ports are bound to localhost only.

The session is an HttpOnly cookie set by the API. UI texts come from the backend's localization resources
(`GET /api/localization/{culture}`, cultures `az-az` and `en-us`); use `t('key', 'English fallback')` from `src/i18n.ts`
for new texts and add the key to the backend's `resources/localization/*.json`.
The Starter/Pro/Premium plan catalog, Stripe Payment Element checkout, and Settings billing screen are described in [docs/subscriptions.md](./docs/subscriptions.md). Configure Stripe and publish the legal-policy pages before enabling paid checkout in production.

## Find students

The Make Connections page searches discoverable accounts through `GET /api/people`. Search filters are combined with AND across fields; multiple values within a field are ORed. University and major IDs are normalized slugs from `data/universities.txt` and `data/majors.txt` (for example, `baku-higher-oil-school-bhos` and `computer-engineering`). University search also recognizes the aliases BHOS, BANM, and ADA.

Example request:

```http
GET /api/people?roles=student&universities=baku-higher-oil-school-bhos&majors=computer-engineering&years=2&interests=Mathematics%20%26%20Statistics&sort=best-match&cursor=0
```

Example response:

```json
{
  "items": [
    {
      "id": "public-account-id",
      "name": "Student Name",
      "avatar": "",
      "role": "student",
      "universityId": "baku-higher-oil-school-bhos",
      "university": "Baku Higher Oil School (BHOS)",
      "universityShortName": "BHOS (BANM)",
      "majorId": "computer-engineering",
      "major": "Computer Engineering",
      "year": 2,
      "programmeDurationYears": 4,
      "degreeLevel": "bachelors",
      "sharedInterests": ["Mathematics & Statistics"],
      "openToMessages": true,
      "openToMentoring": false,
      "verified": false
    }
  ],
  "total": 42,
  "nextCursor": "20",
  "facets": {
    "universities": [
      { "id": "baku-higher-oil-school-bhos", "name": "Baku Higher Oil School (BHOS)", "shortName": "BHOS (BANM)", "count": 42 }
    ],
    "majors": [
      { "id": "computer-engineering", "name": "Computer Engineering", "count": 42 }
    ],
    "years": [
      { "id": "2", "count": 42 }
    ]
  }
}
```

The accepted parameters are `roles`, `universities`, `majors`, `years`, `levels`, `interests`, `graduationYears`, `intakeYears`, `languages`, `location`, `q`, `sort`, and `cursor`. Repeated or comma-separated values are supported. Each catalog ID is checked against its catalog; lists are bounded (roles 3, universities/majors 10, years 6, degree levels 3, interests 30, graduation/intake years 10, and languages 20), `q` and `location` are limited to 100 characters, and sort values are allowlisted. Results are paginated in batches of 20.

Accounts persist in the existing `server/data/users.json` JSON store, not a relational database. Profile records now optionally include `universityId`, `majorId`, `degreeLevel`, `programmeDurationYears`, `enrollmentYear`, `expectedGraduationYear`, and `yearOfStudyOverride`, plus `discoverable`, `showUniversityInSearch`, and `showYearInSearch` privacy choices. University/major IDs are backfilled when the server loads older records. Study year is calculated from enrollment year and the current academic year (which rolls over in September), capped at programme length; an override is supported for exceptions. A discoverable scholar must complete their university, major, enrollment year, and programme length.

The API builds in-memory university, major, and enrollment-year indexes from opted-in profiles at startup and refreshes them after profile updates. These indexes are appropriate for the included single-process JSON demo; a production relational database should use persistent indexes on `universityId`, `majorId`, and `enrollmentYear`. People search excludes the viewer and non-discoverable accounts and returns no email address. University and study year are omitted when their visibility settings are off. `GET /api/people/:id` provides the same public profile fields for a discoverable profile.
