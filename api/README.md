# DCAA POS API

Express 5 / TypeScript service that is the only database-facing component used
by the Android client. It keeps legacy invoice rows available to the Java
reports while adding atomic sale headers, receipt sequencing, sessions, and
manager-override auditing.

## Local setup

1. Back up MySQL and restore it into a test database.
2. Copy `.env.example` to `.env` and use a temporary DDL-capable MySQL account.
3. Install, migrate, build, and test:

   ```sh
   npm ci
   npm run migrate
   npm run build
   npm test
   npm run dev
   ```

4. After migration, create the restricted runtime account using
   `deploy/mysql-runtime-grants.example.sql` and update `.env`.
5. Verify `GET /health`, then configure Caddy and the systemd service from
   `deploy/`.

The migration runner records `001_android_pos.sql` in
`pos_schema_migrations`. Do not manually mark a partially applied migration as
complete; restore the test backup, correct the schema issue, and rerun it.

## Security and operations

- Never use the legacy MySQL root credentials for this API.
- API logs redact authorization headers, passwords, and override tokens.
- Shift sessions expire after 12 hours and logout revokes them immediately.
- The production endpoint is expected to run behind HTTPS.
- `openapi.yaml` is the client/server contract.
- Apply migrations to a clone before the production database.

## Required acceptance checks

- Run two simultaneous cash checkouts and confirm unique sequential receipts.
- Retry the same `clientTransactionId` and confirm only one sale exists.
- Force an invoice insert failure and confirm the header, sequence, and lines
  all roll back.
- Confirm Android-created lines still appear in the legacy Java sales report.
