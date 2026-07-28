# Problem 2 - Backend Developer Challenge

Implemented complete Student Management CRUD for the existing Express and PostgreSQL backend.

## Changes

- Added working handlers for student list, create, detail, update, status change, and delete.
- Added `DELETE /api/v1/students/:id`.
- Added student-only id checks so staff/admin users are not returned as students.
- Added payload normalization for both frontend camelCase fields and README-style snake_case fields.
- Added partial update support by merging incoming fields with the current student record.
- Added transactional delete logic for `users`, `user_profiles`, refresh tokens, leave links, leave requests, status-review references, and notice references.
- Removed a startup-time external network side effect from the departments module so the backend starts and responds deterministically during local assessment.

## Verification

Verified with:

- `node -c` on changed backend modules.
- Direct PostgreSQL integration test for create, list, detail, update, status change, delete, and 404 after delete.
- Authenticated `curl` flow against the running backend with login cookies and CSRF header for:
  - `POST /api/v1/students`
  - `GET /api/v1/students`
  - `GET /api/v1/students/:id`
  - `PUT /api/v1/students/:id`
  - `POST /api/v1/students/:id/status`
  - `DELETE /api/v1/students/:id`
