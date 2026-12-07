# SerbisyoDesk

**A RESTful Barangay Service Request API**

Group **Kool Pal** · BSIT-3B · API Fundamentals · Laboratory 5

SerbisyoDesk is a small REST API that lets residents report a barangay problem
— a broken street light, uncollected garbage, a clogged canal — and lets
barangay staff track it from *pending* to *resolved*. The API stores everything
in a real database, validates every field before saving, and answers every
request with a predictable JSON shape.

---

## 1. What it does

| Requirement from Laboratory 5 | How SerbisyoDesk meets it |
| --- | --- |
| RESTful API | Resources live under `/api/v1`, named with nouns (`/requests`), never verbs |
| Consistent endpoint naming | Plural resource names, ids in the path, filters in the query string |
| Correct HTTP methods | `GET` reads, `POST` creates, `PUT` replaces, `PATCH` partially updates, `DELETE` removes |
| JSON request and response | `Content-Type: application/json` everywhere; one `data` or `error` envelope |
| All four CRUD operations | Create, Read (list and single), Update (PUT and PATCH), Delete (soft delete) |
| Real database integration | SQLite file database, foreign keys, `CHECK` constraints, indexes |
| Data validation | Required fields, lengths, Philippine mobile number pattern, existing category and staff ids |
| API documentation | `docs/API.md`, `docs/openapi.yaml`, Postman collection, and the API Documentation PDF |
| Testing and error handling | 21 automated checks (`npm run test:api`) covering success and failure paths |
| README | This file, also provided as a PDF |

## 2. Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Runtime | Node.js 22+ (built and tested on 26) | Same language on client and server, no build step |
| Web framework | Express 5 | Minimal, readable routing, very common in tutorials and industry |
| Database | SQLite through the built-in `node:sqlite` module | A real relational database with zero installation — the file is the database |
| Validation | Hand-written validators | Shows the rules explicitly instead of hiding them in a library |
| Client demo | One HTML file using `fetch()` | Proves the API works from a browser, not only from Postman |

Only two npm packages are used: `express` and `cors`. Everything else comes
from Node itself.

## 3. Requirements

- Node.js **22.5 or newer** (the `node:sqlite` module is only available from
  that version). Run `node -v` to check.
- npm (installed with Node).
- No MySQL, XAMPP, or separate database server is needed.
- Optional: Postman, for importing `docs/postman_collection.json`.

## 4. Quick start

```bash
# 1. go into the project
cd serbisyodesk

# 2. install the two dependencies
npm install

# 3. start the API
npm start
```

The console prints:

```
  SerbisyoDesk API
  ------------------------------------------
  Base URL : http://localhost:3000/api/v1
  Demo app : http://localhost:3000
```

Open <http://localhost:3000> for the demo page, or call the API directly:

```bash
curl http://localhost:3000/api/v1/health
curl http://localhost:3000/api/v1/requests
```

The first start creates `data/serbisyodesk.db` and loads six categories, four
staff members, and four sample requests, so the API is never empty on a fresh
clone.

## 5. Project structure

```
serbisyodesk/
├── server.js                    entry point: opens the database, starts Express
├── package.json
├── src/
│   ├── app.js                   middleware, static demo page, routes, error handler
│   ├── config.js                port, API prefix, enums, allowed status moves
│   ├── routes/
│   │   ├── index.js             mounts every router under /api/v1
│   │   ├── lookups.routes.js    /health, /categories, /staff
│   │   └── requests.routes.js   /requests and /requests/:id
│   ├── controllers/
│   │   ├── lookups.controller.js
│   │   └── requests.controller.js   all CRUD logic and SQL
│   ├── middleware/
│   │   └── errorHandler.js      404 handler and the single error formatter
│   ├── utils/
│   │   ├── httpError.js         ApiError with helpers for 400, 404, 409, 422
│   │   ├── validate.js          field rules for POST, PUT, and PATCH
│   │   └── reference.js         generates SR-2026-0001 style numbers
│   └── db/
│       ├── index.js             opens SQLite, applies schema, seeds once
│       ├── schema.sql           tables, constraints, indexes
│       └── seed.sql             sample data
├── db/
│   └── schema.mysql.sql         the same design in MySQL 8, for reference
├── docs/
│   ├── API.md                   endpoint reference in Markdown
│   ├── openapi.yaml             OpenAPI 3.0 specification
│   └── postman_collection.json  ready-to-import Postman collection
├── tests/
│   └── api.test.js              21 checks against a throwaway database
├── scripts/
│   └── reset-db.js              deletes and rebuilds the database
└── public/
    └── index.html               demo client used in the video
```

## 6. Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | Port the HTTP server listens on |
| `DB_PATH` | `data/serbisyodesk.db` | SQLite file. The test runner overrides it |

Example:

```bash
PORT=4000 npm start          # macOS / Linux
$env:PORT=4000; npm start    # PowerShell
```

## 7. API overview

Base URL: `http://localhost:3000/api/v1`

| Method | Path | Purpose | Success |
| --- | --- | --- | --- |
| GET | `/health` | Service and database status | 200 |
| GET | `/categories` | List request categories | 200 |
| GET | `/staff` | List barangay staff (`active_only=true` optional) | 200 |
| GET | `/requests` | List with filter, search, sort, pagination | 200 |
| GET | `/requests/summary` | Counts by status and category | 200 |
| GET | `/requests/:id` | Read one request | 200 |
| POST | `/requests` | File a new request | 201 |
| PUT | `/requests/:id` | Replace every content field | 200 |
| PATCH | `/requests/:id` | Update selected fields, including status | 200 |
| DELETE | `/requests/:id` | Soft delete | 204 |

A successful response always wraps its payload in `data`:

```json
{
  "data": {
    "id": 5,
    "reference_no": "SR-2026-0005",
    "status": "pending"
  }
}
```

A failed one always uses `error`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request body has invalid or missing fields.",
    "details": [
      { "field": "description", "message": "must be at least 10 characters" }
    ]
  }
}
```

Full details are in [`docs/API.md`](docs/API.md).

## 8. Trying it with curl

Create a request:

```bash
curl -X POST http://localhost:3000/api/v1/requests \
  -H "Content-Type: application/json" \
  -d "{\"requester_name\":\"Ana B. Cruz\",\"contact_number\":\"09171112222\",\"category_id\":2,\"purok\":\"Purok 6\",\"description\":\"Garbage bags are piling up beside the elementary school gate.\",\"priority\":\"high\"}"
```

Move it forward:

```bash
curl -X PATCH http://localhost:3000/api/v1/requests/5 \
  -H "Content-Type: application/json" \
  -d "{\"status\":\"in_progress\"}"
```

Try a rule that should fail:

```bash
curl -X PATCH http://localhost:3000/api/v1/requests/3 \
  -H "Content-Type: application/json" \
  -d "{\"status\":\"pending\"}"
# 409 INVALID_STATUS_TRANSITION - SR-2026-0003 is already resolved
```

Delete it:

```bash
curl -X DELETE http://localhost:3000/api/v1/requests/5
# 204 No Content
```

## 9. Database

Three tables:

- **categories** — the six kinds of report (road and drainage, waste
  collection, street lighting, water supply, peace and order, health and
  sanitation).
- **staff** — barangay personnel. Only active staff can be assigned.
- **requests** — the main table. `priority` and `status` are protected by
  `CHECK` constraints, `category_id` and `assigned_staff_id` are foreign keys,
  and `deleted_at` records soft deletes so history is never lost.

Useful commands:

```bash
npm run db:reset      # delete the file and rebuild with fresh sample data
```

Inspect the file with any SQLite viewer, or from Node:

```bash
node -e "const {getDb}=require('./src/db'); console.table(getDb().prepare('SELECT id,reference_no,status FROM requests').all())"
```

A MySQL 8 version of the same design is in `db/schema.mysql.sql`. The project
does not need it to run; it is there to show the design is not tied to one
engine.

## 10. Testing

```bash
npm run test:api
```

The runner starts the API on a random port with its own database file, runs 21
checks, prints one line per check, and writes `../build/evidence.json` for the
Testing Evidence report.

Expected result:

```
01. PASS  GET    200  Service is running
...
21. PASS  GET    404  Unknown endpoint

21/21 checks passed
```

The checks cover every endpoint, the happy path of each CRUD operation, and the
error paths: invalid body, invalid id, missing record, malformed JSON, and an
illegal status transition.

## 11. Error codes

| Status | Code | When |
| --- | --- | --- |
| 400 | `INVALID_JSON` | Body is not valid JSON |
| 400 | `INVALID_ID` | Path id is not a positive integer |
| 400 | `INVALID_QUERY` | A filter or sort value is not allowed |
| 404 | `RESOURCE_NOT_FOUND` | No request exists with that id |
| 404 | `ENDPOINT_NOT_FOUND` | The route itself does not exist |
| 409 | `INVALID_STATUS_TRANSITION` | The requested status move is not allowed |
| 422 | `VALIDATION_ERROR` | One or more body fields are missing or invalid |
| 500 | `INTERNAL_ERROR` | Unexpected server failure (details are logged, not returned) |

## 12. Troubleshooting

**`Error: Cannot find module 'node:sqlite'`**
You are on an older Node.js. Install Node 22.5 or newer and run `node -v`.

**`EADDRINUSE: address already in use :::3000`**
Another server is already using the port. Stop it, or start with another port:
`$env:PORT=4000; npm start`.

**The list is empty after deleting the sample rows**
Run `npm run db:reset` to rebuild the database with fresh sample data.

**Changes to `schema.sql` do not appear**
The schema only runs when the database opens. After editing it, run
`npm run db:reset`.

## 13. Limitations and future work

- **No authentication.** Anyone who can reach the server can change records.
  Login, roles, and token checks are the next step.
- **No resident accounts.** A request is identified by name and mobile number,
  not by a user account.
- **No file attachments.** Photos of the problem would help the crew, but
  uploads need storage and virus scanning.
- **Single barangay.** Multi-tenancy (one deployment for several barangays)
  would need a `barangays` table and a tenant column on every resource.
- **No notifications.** Residents are not yet sent an SMS or email when their
  request changes status.

## 14. Documentation map

- `docs/API.md` — every endpoint, parameter, and response example.
- `docs/openapi.yaml` — machine-readable specification (import into Swagger
  Editor, Postman, or Insomnia).
- `docs/postman_collection.json` — 18 ready requests, including error cases.
- `Kool_Pal_Lab5_API_Documentation.pdf` — formatted reference.
- `Kool_Pal_Lab5_Testing_Evidence.pdf` — captured test run and analysis.
- `Kool_Pal_Lab5_Video_Script.pdf` — the demonstration script.

## 15. The team

| Member | Main contribution |
| --- | --- |
| Christopher Lyod B. Mercado | Concept, scope, project proposal, final review |
| Kenth Justine B. Sumalinab | Express setup, routing, middleware, server configuration |
| Maria Stefanie Celine A. Dela Salde | Database schema, seed data, ER diagram, API documentation |
| Frankie Dhon M. Pelayo | Create and read endpoints, validation rules, demo client |
| Adrianne Rodjem P. Cabueñas | Update and delete endpoints, status rules, test runner |

Instructor: **Clint Laurence Dueñas** · Submitted **10 December 2026**.

---

*SerbisyoDesk was built for Laboratory 5 of API Fundamentals. It is a student
project: small on purpose, but complete, documented, and tested.*
