# DCAA Android Tablet POS

The Android implementation lives in [`mobile`](./mobile), the local API in
[`api`](./api), and the Java compatibility change in
`src/dcaa_pos_/POS_MainController.java`.

## Implemented scope

- Cashier login with encrypted token storage.
- Landscape two-pane product catalog and cart.
- Four database-driven shortcut groups replacing hard-coded button handlers.
- Item search and USB/Bluetooth keyboard-style barcode input.
- Integer quantities plus audited manager authorization for decimal quantities.
- Cash tendered, change, idempotent checkout, receipt numbering, and daily sales.
- Online status and checkout lockout while the API is unavailable.
- Atomic Java and Android receipt allocation through the same sequence row.

Student credit/NFC remains available only in the Java desktop application.
Android v1 does not expose student data, camera scanning, or receipt printing.

## Rollout order

1. Back up production MySQL and restore a staging clone.
2. Build and test the API against the clone.
3. Apply `api/migrations/001_android_pos.sql` using `npm run migrate`.
4. Rebuild the patched Java application and validate cash and student-credit
   sales against staging.
5. Deploy the API behind local HTTPS and install its CA on the pilot tablet.
6. Build the preview APK with the production API hostname.
7. Pilot simultaneous Java and Android checkouts before production migration.

The migration must be deployed before the patched Java application because the
Java checkout now depends on `pos_receipt_sequence`, `pos_sales`, and
`invoice.sale_id`.
