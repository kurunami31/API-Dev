# SerbisyoDesk — Kool Pal Lab 5 API Development

**Group:** Kool Pal  
**Course & Section:** BSIT-3B  
**Instructor:** Clint Laurence Dueñas  
**Submission Date:** December 10, 2026

## System Overview

SerbisyoDesk is a RESTful Barangay Service Request API that lets residents report barangay problems (broken street lights, uncollected garbage, clogged canals, etc.) and lets staff track each request from **pending** → **in_progress** → **resolved** (or **cancelled**).

The API demonstrates proper RESTful design, full CRUD operations, real database integration with validation, and complete documentation.

## Quick Start

```bash
cd serbisyodesk
npm install
npm start
```

- **API Base URL:** `http://localhost:3000/api/v1`
- **Demo Client:** `http://localhost:3000`

### Available Commands

| Command | Description |
|---------|-------------|
| `npm start` | Start the API server |
| `npm run dev` | Start with auto-restart on file changes |
| `npm run test:api` | Run the 21 automated checks |
| `npm run db:reset` | Recreate and seed the database (stop server first) |

## Deliverables

| File | Description |
|------|-------------|
| `Kool_Pal_Lab5_Project_Proposal.pdf` | Project proposal with Target Users, Managed Resources, CRUD Operations, and Learning Outcomes mapping (12 pages) |
| `Kool_Pal_Lab5_API_Documentation.pdf` | Complete API reference with endpoints, parameters, examples, and diagrams (16 pages) |
| `Kool_Pal_Lab5_Testing_Evidence.pdf` | Automated test run (21/21 passing) + Postman walkthrough with 6 real request/response captures (17 pages) |
| `Kool_Pal_Lab5_README.pdf` | Setup, configuration, structure, and troubleshooting (9 pages) |
| `Kool_Pal_Lab5_Video_Script.pdf` | Timecoded shooting script for the 13-minute demo video (9 pages) |
| `Kool_Pal_Lab5_SourceCode.zip` | Complete source code (38 files, no node_modules) |

## Tech Stack

- **Runtime:** Node.js 22+ (built on 26)
- **Framework:** Express 5
- **Database:** SQLite via built-in `node:sqlite`
- **Validation:** Hand-written validators
- **Client:** One HTML page using `fetch()`
- **Dependencies:** Only `express` and `cors`

## API Endpoints (10 routes under `/api/v1`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Service health check |
| GET | `/categories` | List request categories |
| GET | `/staff` | List barangay staff |
| GET | `/requests` | List requests (filter, search, paginate) |
| GET | `/requests/summary` | Dashboard counts by status & category |
| GET | `/requests/:id` | Read one request |
| POST | `/requests` | Create a request (201 + Location) |
| PUT | `/requests/:id` | Replace all content fields |
| PATCH | `/requests/:id` | Partial update (including status) |
| DELETE | `/requests/:id` | Soft delete (204) |

## Documentation

- **Human-readable:** `serbisyodesk/docs/API.md`
- **OpenAPI 3.0:** `serbisyodesk/docs/openapi.yaml`
- **Postman Collection:** `serbisyodesk/docs/postman_collection.json`

## Team Roles

| Member | Primary Responsibility |
|--------|------------------------|
| Christopher Lyod B. Mercado | Concept, scope, proposal, schedule, final review, submission |
| Kenth Justine B. Sumalinab | Express app, routing, middleware, error handler, server config |
| Maria Stefanie Celine A. Dela Salde | Database schema, seed data, ER diagram, API documentation |
| Frankie Dhon M. Pelayo | Create/read endpoints, validation, demo page, Postman collection |
| Adrianne Rodjem P. Cabueñas | Update/delete endpoints, status rules, test runner, testing evidence |

## Video Demonstration

A 10–15 minute YouTube Unlisted video demonstrating all CRUD operations, database integration, API documentation, and validation/error handling. Every member appears and explains their contribution.

**Title:** `Kool Pal – API Development – SerbisyoDesk: Barangay Service Request API`

---

*This repository contains the complete Laboratory 5 submission for API Fundamentals.*