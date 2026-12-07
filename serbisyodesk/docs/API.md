# SerbisyoDesk API — Reference

**Version 1.0.0** · Base URL `http://localhost:3000/api/v1`

Group Kool Pal · BSIT-3B · API Fundamentals, Laboratory 5

---

## Contents

1. [Overview](#1-overview)
2. [Conventions](#2-conventions)
3. [Endpoint summary](#3-endpoint-summary)
4. [System](#4-system)
5. [Lookups](#5-lookups)
6. [Requests](#6-requests)
7. [Data dictionary](#7-data-dictionary)
8. [Validation rules](#8-validation-rules)
9. [Status workflow](#9-status-workflow)
10. [Error codes](#10-error-codes)
11. [Using the collection](#11-using-the-collection)
12. [Out of scope](#12-out-of-scope)

---

## 1. Overview

SerbisyoDesk stores barangay service requests. A resident reports a problem in
their purok; barangay staff pick it up, work on it, and close it. The API is the
only thing that touches the database — the demo page, Postman, and curl are all
just clients.

The three resources are:

| Resource | Meaning |
| --- | --- |
| `categories` | The kinds of report a resident may file (six of them) |
| `staff` | Barangay personnel who can be assigned a request |
| `requests` | The reports themselves — the main resource |

Everything is JSON. There is no XML, no form encoding, and no HTML from the
API.

## 2. Conventions

### 2.1 Versioning

The version lives in the path: `/api/v1`. If the contract ever has to change in
a breaking way, a second prefix (`/api/v2`) can be mounted next to the first one
without breaking existing clients.

### 2.2 Naming

- Resources are plural nouns: `/requests`, not `/getRequests`.
- The id is a path segment: `/requests/5`.
- Filters, search, sorting, and pagination are query parameters, not new
  endpoints.
- HTTP methods carry the action; the URL never contains a verb.

### 2.3 Request format

Send `Content-Type: application/json` with a JSON object body. `GET` and
`DELETE` take no body. Unknown fields are ignored by `POST`/`PUT` and rejected
by `PATCH`, which is strict because a partial update with a typo would
otherwise silently do nothing.

### 2.4 Success envelope

Every successful response has a `data` key:

```json
{ "data": { "id": 5, "reference_no": "SR-2026-0005" } }
```

List endpoints add `meta`:

```json
{
  "data": [ ... ],
  "meta": { "page": 1, "limit": 10, "total": 4, "total_pages": 1 }
}
```

`DELETE` answers `204 No Content` with an empty body. `POST` answers `201` and
adds a `Location` header pointing at the new record.

### 2.5 Error envelope

Every failure, deliberate or accidental, has the same shape:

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

`details` is only present when there is something specific to list — a field
error or a status-transition explanation. A machine reads `code`; a person
reads `message`.

### 2.6 Status codes used

| Code | Meaning in this API |
| --- | --- |
| 200 | Read or update succeeded |
| 201 | A record was created |
| 204 | Delete succeeded, no body |
| 400 | Bad id, bad query value, or malformed JSON |
| 404 | No record or no route with that address |
| 409 | The request is valid but conflicts with the record's current state |
| 422 | The body is syntactically fine but has missing or invalid fields |
| 500 | An unexpected server error (details logged, not returned) |

422 is used instead of 400 for field validation because the request was
understood; it just cannot be accepted as written. 409 is used instead of 422
for a status move because the body is valid — the *record's history* is what
makes it impossible.

### 2.7 CORS

`cors()` is enabled for every origin, so the demo page and any local tool can
call the API during the demonstration. In production this would be restricted
to the barangay's own domain.

## 3. Endpoint summary

| # | Method | Path | Purpose |
| --- | --- | --- | --- |
| 1 | GET | `/health` | Service and database status |
| 2 | GET | `/categories` | List categories |
| 3 | GET | `/staff` | List staff |
| 4 | GET | `/requests` | List requests with filter, search, sort, pagination |
| 5 | GET | `/requests/summary` | Counts by status and category |
| 6 | GET | `/requests/:id` | Read one request |
| 7 | POST | `/requests` | Create a request |
| 8 | PUT | `/requests/:id` | Replace a request |
| 9 | PATCH | `/requests/:id` | Update part of a request |
| 10 | DELETE | `/requests/:id` | Soft delete a request |

> `/requests/summary` is registered before `/requests/:id`. Express matches
> routes in order, so without that ordering the word "summary" would be read as
> an id and answered with 400.

---

## 4. System

### GET /health

Checks that the process is alive and that the database answers a trivial query.

**Response 200**

```json
{
  "data": {
    "status": "ok",
    "service": "SerbisyoDesk API",
    "version": "1.0.0",
    "timestamp": "2026-11-30T12:29:35.896Z"
  }
}
```

`status` is `ok` when the database query succeeds. The endpoint is useful for
a monitoring tool and for the first line of the video demonstration.

---

## 5. Lookups

### GET /categories

Returns all six categories, sorted by name.

**Response 200**

```json
{
  "data": [
    {
      "id": 6,
      "name": "Health and Sanitation",
      "slug": "health-sanitation",
      "description": "Dengue hotspots, stray animals, sanitary concerns"
    },
    {
      "id": 5,
      "name": "Peace and Order",
      "slug": "peace-order",
      "description": "Noise complaints, disputes, curfew issues"
    }
  ],
  "meta": { "total": 6 }
}
```

The demo page loads this list to fill its category dropdown, which is why
`category_id` never has to be typed by hand.

### GET /staff

Returns barangay personnel, sorted by name.

| Query parameter | Type | Default | Meaning |
| --- | --- | --- | --- |
| `active_only` | boolean | `false` | When `true`, only staff who can be assigned are returned |

**Response 200**

```json
{
  "data": [
    {
      "id": 3,
      "full_name": "Elmer T. Cabasa",
      "role": "Maintenance Crew Lead",
      "is_active": true
    }
  ],
  "meta": { "total": 4 }
}
```

`is_active` is stored as `0` or `1` in SQLite and converted to a real boolean
before it leaves the API, so clients never have to know about the storage
detail.

---

## 6. Requests

### 6.1 GET /requests

Returns a page of requests, newest first by default. Soft-deleted rows are
excluded unless `include_deleted=true` is sent.

| Query parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `status` | string | — | `pending`, `in_progress`, `resolved`, `cancelled` |
| `priority` | string | — | `low`, `normal`, `high` |
| `category_id` | integer | — | Must be a positive integer |
| `q` | string | — | Searches description, requester name, and reference number |
| `page` | integer | `1` | 1-based |
| `limit` | integer | `10` | Capped at `50` |
| `sort` | string | `-created_at` | `id`, `reference_no`, `created_at`, `updated_at`, `priority`, `status`; prefix with `-` for descending |
| `include_deleted` | boolean | `false` | Include soft-deleted rows |

Filters combine with AND. An unknown enum value or sort field is a **400
`INVALID_QUERY`**, not an empty list, because a typo should be visible.

**Example**

```
GET /api/v1/requests?status=pending&limit=5&sort=-created_at
```

**Response 200**

```json
{
  "data": [
    {
      "id": 4,
      "reference_no": "SR-2026-0004",
      "category_id": 4,
      "category_name": "Water Supply",
      "assigned_staff_id": null,
      "assigned_staff_name": null,
      "requester_name": "Dennis A. Salazar",
      "contact_number": "09204234567",
      "purok": "Purok 2",
      "description": "We have had no water supply since Monday morning. The whole purok is affected and we are fetching water from the deep well.",
      "priority": "normal",
      "status": "pending",
      "created_at": "2026-11-29T12:29:23Z",
      "updated_at": "2026-11-29T12:29:23Z",
      "resolved_at": null,
      "deleted_at": null
    }
  ],
  "meta": { "page": 1, "limit": 5, "total": 2, "total_pages": 1 }
}
```

Joined values (`category_name`, `assigned_staff_name`) are included so the
client can render a row without making a second call per record.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `INVALID_QUERY` | A status, priority, category id, or sort value is not allowed |

### 6.2 GET /requests/summary

Aggregate counts for the dashboard. Deleted requests are excluded.

**Response 200**

```json
{
  "data": {
    "total_requests": 4,
    "open_requests": 3,
    "by_status": {
      "pending": 2,
      "in_progress": 1,
      "resolved": 1,
      "cancelled": 0
    },
    "by_category": [
      { "category_id": 4, "category": "Water Supply", "count": 1 },
      { "category_id": 3, "category": "Street Lighting", "count": 1 },
      { "category_id": 2, "category": "Waste Collection", "count": 1 },
      { "category_id": 1, "category": "Road and Drainage", "count": 1 }
    ]
  }
}
```

`by_status` always contains all four keys, even when the count is zero, so the
dashboard never has to check for missing properties.

`open_requests` counts `pending` plus `in_progress` — the work that still needs
attention.

### 6.3 GET /requests/:id

Returns one request, or 404 if it does not exist or has been deleted.

| Parameter | In | Type | Notes |
| --- | --- | --- | --- |
| `id` | path | integer | Must be a positive integer |
| `include_deleted` | query | boolean | When `true`, a soft-deleted record can still be read |

**Response 200**

```json
{
  "data": {
    "id": 5,
    "reference_no": "SR-2026-0005",
    "category_id": 2,
    "category_name": "Waste Collection",
    "assigned_staff_id": null,
    "assigned_staff_name": null,
    "requester_name": "Ana B. Cruz",
    "contact_number": "09171112222",
    "purok": "Purok 6",
    "description": "Garbage bags are piling up beside the elementary school gate since Tuesday.",
    "priority": "high",
    "status": "pending",
    "created_at": "2026-11-30T12:31:28Z",
    "updated_at": "2026-11-30T12:31:28Z",
    "resolved_at": null,
    "deleted_at": null
  }
}
```

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `INVALID_ID` | `id` is not a positive integer |
| 404 | `RESOURCE_NOT_FOUND` | No live record with that id |

### 6.4 POST /requests

Files a new request. A new request always starts as `pending`, whatever the
body says; `status` sent here is ignored.

**Body**

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `requester_name` | string | yes | 2–80 characters after trimming |
| `contact_number` | string | yes | `09` followed by 9 digits, or `+639` followed by 9 digits |
| `category_id` | integer | yes | Must exist in `categories` |
| `description` | string | yes | 10–500 characters after trimming |
| `purok` | string | no | Up to 60 characters |
| `priority` | string | no | `low`, `normal`, `high`; defaults to `normal` |
| `assigned_staff_id` | integer or null | no | Must exist and be active |

**Example request**

```json
{
  "requester_name": "Ana B. Cruz",
  "contact_number": "09171112222",
  "category_id": 2,
  "purok": "Purok 6",
  "description": "Garbage bags are piling up beside the elementary school gate since Tuesday.",
  "priority": "high"
}
```

**Response 201**

`Location: /api/v1/requests/5`

```json
{
  "data": {
    "id": 5,
    "reference_no": "SR-2026-0005",
    "category_id": 2,
    "category_name": "Waste Collection",
    "assigned_staff_id": null,
    "assigned_staff_name": null,
    "requester_name": "Ana B. Cruz",
    "contact_number": "09171112222",
    "purok": "Purok 6",
    "description": "Garbage bags are piling up beside the elementary school gate since Tuesday.",
    "priority": "high",
    "status": "pending",
    "created_at": "2026-11-30T12:31:28Z",
    "updated_at": "2026-11-30T12:31:28Z",
    "resolved_at": null,
    "deleted_at": null
  }
}
```

The reference number is generated on the server as `SR-<year>-<sequence>`. The
sequence uses the next id, and the generator checks for collisions, so no two
requests can share a reference.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `INVALID_JSON` | Body is not valid JSON |
| 422 | `VALIDATION_ERROR` | One or more fields are missing or invalid |

A 422 lists *every* bad field at once:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request body has invalid or missing fields.",
    "details": [
      { "field": "requester_name", "message": "must be at least 2 characters" },
      { "field": "contact_number", "message": "must be a valid PH mobile number, e.g. 09171234567 or +639171234567" },
      { "field": "description", "message": "must be at least 10 characters" },
      { "field": "category_id", "message": "does not match any category" }
    ]
  }
}
```

### 6.5 PUT /requests/:id

Full replacement of the content fields. Anything not sent is reset to its
default: `purok` to null, `priority` to `normal`, `assigned_staff_id` to null.
This is the correct verb when the client is sending the whole edited form.

`status` is optional here. When sent, it must be a legal transition.

**Body** — same rules as `POST`, plus:

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `status` | string | no | Must be a legal next status (see §9) |

**Example request**

```json
{
  "requester_name": "Ana B. Cruz",
  "contact_number": "09171112222",
  "category_id": 2,
  "purok": "Purok 6",
  "description": "Updated report: the garbage pile beside the school gate has grown since Tuesday.",
  "priority": "normal",
  "assigned_staff_id": 3
}
```

**Response 200** — the updated record, with `assigned_staff_name` filled in
from the join.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 404 | `RESOURCE_NOT_FOUND` | No live record with that id |
| 409 | `INVALID_STATUS_TRANSITION` | The requested status move is not allowed |
| 422 | `VALIDATION_ERROR` | A field is missing or invalid |

### 6.6 PATCH /requests/:id

Partial update. Send only what changed. This is the endpoint the demo page uses
for the "Start work" and "Mark resolved" buttons, because a status change is
one field, not a whole form.

**Body** — any subset of:

| Field | Type | Rules |
| --- | --- | --- |
| `requester_name` | string | 2–80 characters |
| `contact_number` | string | PH mobile pattern |
| `category_id` | integer | Must exist |
| `description` | string | 10–500 characters |
| `purok` | string | Up to 60 characters |
| `priority` | string | `low`, `normal`, `high` |
| `assigned_staff_id` | integer or null | Must exist and be active |
| `status` | string | Must be a legal next status |

An empty object is a 422, and so is an unknown field name — a partial update
that quietly changes nothing would be worse than an error.

**Example request**

```json
{ "status": "in_progress" }
```

**Response 200**

```json
{
  "data": {
    "id": 5,
    "reference_no": "SR-2026-0005",
    "status": "in_progress",
    "updated_at": "2026-11-30T12:31:28Z",
    "...": "remaining fields unchanged"
  }
}
```

When the new status is `resolved`, `resolved_at` is stamped in the same
statement. No client has to remember to send it.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `INVALID_ID` | The id is not a positive integer |
| 404 | `RESOURCE_NOT_FOUND` | No live record with that id |
| 409 | `INVALID_STATUS_TRANSITION` | The requested move is not allowed |
| 422 | `VALIDATION_ERROR` | Empty body, unknown field, or invalid value |

Example 409:

```json
{
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "a request that is already \"resolved\" can no longer change status",
    "details": [
      {
        "field": "status",
        "message": "a request that is already \"resolved\" can no longer change status"
      }
    ]
  }
}
```

### 6.7 DELETE /requests/:id

Soft delete. The row stays in the database with `deleted_at` filled in, so the
barangay keeps its history and a mistaken delete can be undone with one SQL
statement. Normal reads no longer return the record.

**Response 204** — no body.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `INVALID_ID` | The id is not a positive integer |
| 404 | `RESOURCE_NOT_FOUND` | Already deleted, or never existed |

Deleting twice is a 404, not a 204. The second call did not delete anything, so
saying "success" would be misleading.

---

## 7. Data dictionary

### Request object

| Field | Type | Nullable | Description |
| --- | --- | --- | --- |
| `id` | integer | no | Primary key, assigned by the database |
| `reference_no` | string | no | Human-readable id, `SR-2026-0005` |
| `category_id` | integer | no | Foreign key to `categories.id` |
| `category_name` | string | no | Joined for display; not stored on the row |
| `assigned_staff_id` | integer | yes | Foreign key to `staff.id` |
| `assigned_staff_name` | string | yes | Joined for display |
| `requester_name` | string | no | Name given by the resident |
| `contact_number` | string | no | PH mobile number, `09XXXXXXXXX` or `+639XXXXXXXXX` |
| `purok` | string | yes | Sub-village, free text |
| `description` | string | no | What the problem is |
| `priority` | string | no | `low`, `normal`, `high` |
| `status` | string | no | `pending`, `in_progress`, `resolved`, `cancelled` |
| `created_at` | string | no | UTC timestamp, `YYYY-MM-DDTHH:MM:SSZ` |
| `updated_at` | string | no | UTC timestamp of the last change |
| `resolved_at` | string | yes | Set automatically when status becomes `resolved` |
| `deleted_at` | string | yes | Set by DELETE; non-null means soft deleted |

### Category object

| Field | Type | Description |
| --- | --- | --- |
| `id` | integer | Primary key |
| `name` | string | Display name, unique |
| `slug` | string | URL-safe name, unique |
| `description` | string | Short explanation of what belongs here |

### Staff object

| Field | Type | Description |
| --- | --- | --- |
| `id` | integer | Primary key |
| `full_name` | string | Name shown in assignment lists |
| `role` | string | Position in the barangay |
| `is_active` | boolean | Inactive staff cannot be assigned |

---

## 8. Validation rules

Validation runs in `src/utils/validate.js` before any SQL is built. The
database repeats the important checks (`NOT NULL`, `CHECK`) as a second line of
defence, so a bug in the API still cannot store nonsense.

| Field | Rule | Message when broken |
| --- | --- | --- |
| `requester_name` | required, 2–80 characters | `is required` / `must be at least 2 characters` |
| `contact_number` | required, matches `^(09\d{9}|\+639\d{9})$` | `must be a valid PH mobile number, e.g. 09171234567 or +639171234567` |
| `description` | required, 10–500 characters | `must be at least 10 characters` |
| `purok` | optional, at most 60 characters | `must be at most 60 characters` |
| `priority` | optional, one of `low`, `normal`, `high` | `must be one of: low, normal, high` |
| `category_id` | required integer that exists | `is required and must be a number` / `does not match any category` |
| `assigned_staff_id` | optional integer that exists and is active | `does not match any staff member` / `staff member is not active` |
| `status` | one of the four statuses | `must be one of: pending, in_progress, resolved, cancelled` |

Text fields are trimmed before they are measured, so a name of two spaces is
empty, not two characters.

---

## 9. Status workflow

```
pending ──► in_progress ──► resolved
   │              │
   └──────────────┴──────► cancelled
```

Allowed moves:

| From | To | Meaning |
| --- | --- | --- |
| `pending` | `in_progress` | Staff started working |
| `pending` | `cancelled` | Withdrawn before any work |
| `in_progress` | `resolved` | Work finished |
| `in_progress` | `cancelled` | Stopped before completion |

`resolved` and `cancelled` are terminal. A request cannot jump from `pending`
straight to `resolved`, because no one has worked on it yet, and it cannot move
backwards, because the history would stop matching what happened.

An illegal move is **409 `INVALID_STATUS_TRANSITION`**, with the allowed next
status named in the message:

```json
{
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "cannot move from \"pending\" to \"resolved\"; allowed next status: in_progress, cancelled",
    "details": [
      { "field": "status", "message": "cannot move from \"pending\" to \"resolved\"; allowed next status: in_progress, cancelled" }
    ]
  }
}
```

Sending the same status the record already has is accepted as a no-op, so a
retried request from a flaky connection does not fail.

---

## 10. Error codes

| HTTP | Code | Meaning | Typical cause |
| --- | --- | --- | --- |
| 400 | `INVALID_JSON` | Body could not be parsed | Missing quote, trailing comma |
| 400 | `INVALID_ID` | Path id is not a positive integer | `/requests/abc`, `/requests/0` |
| 400 | `INVALID_QUERY` | A query value is not allowed | `?status=done`, `?sort=name` |
| 404 | `RESOURCE_NOT_FOUND` | Record does not exist or is deleted | `/requests/9999` |
| 404 | `ENDPOINT_NOT_FOUND` | Route does not exist | `/deliveries` |
| 409 | `INVALID_STATUS_TRANSITION` | Status move not allowed | Resolved back to pending |
| 422 | `VALIDATION_ERROR` | Body fields missing or invalid | Short description, bad phone |
| 500 | `INTERNAL_ERROR` | Unexpected failure | Database file damaged |

The 500 handler logs the real error on the server but returns a generic
message, so internal file paths and SQL text never reach a client.

---

## 11. Using the collection

Import `docs/postman_collection.json` into Postman. It defines a `baseUrl`
variable (`http://localhost:3000/api/v1`) and a `requestId` variable that the
create request fills in automatically from the 201 response, so the read,
update, and delete requests act on the row you just made.

The OpenAPI file `docs/openapi.yaml` can be imported into
<https://editor.swagger.io> for a browsable version of this document.

---

## 12. Out of scope

Documented honestly, because a missing feature is easier to defend when it is
named:

- **Authentication and roles.** No login, no tokens, no permission checks.
- **Resident accounts.** Requests are anonymous reports identified by name and
  mobile number.
- **File uploads.** No photos of the problem.
- **Notifications.** No SMS or email when a status changes.
- **Multi-barangay support.** One deployment serves one barangay.
- **Rate limiting.** Fine for a local demonstration, required before public
  deployment.

Each of these is listed in the README as future work.
