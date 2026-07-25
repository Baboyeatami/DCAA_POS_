-- Run as a MySQL administrator after replacing the host and password.
-- The migration itself requires a temporary administrator/DDL account.
CREATE USER 'dcaa_pos_api'@'127.0.0.1'
  IDENTIFIED BY 'REPLACE_WITH_A_LONG_RANDOM_PASSWORD';

GRANT SELECT ON dcaa_pos.users TO 'dcaa_pos_api'@'127.0.0.1';
GRANT UPDATE (password_hash) ON dcaa_pos.users TO 'dcaa_pos_api'@'127.0.0.1';
GRANT SELECT ON dcaa_pos.items TO 'dcaa_pos_api'@'127.0.0.1';
GRANT SELECT ON dcaa_pos.shortcut_settings TO 'dcaa_pos_api'@'127.0.0.1';
GRANT SELECT, INSERT ON dcaa_pos.invoice TO 'dcaa_pos_api'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE ON dcaa_pos.pos_sales TO 'dcaa_pos_api'@'127.0.0.1';
GRANT SELECT, UPDATE ON dcaa_pos.pos_receipt_sequence TO 'dcaa_pos_api'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE ON dcaa_pos.pos_auth_sessions TO 'dcaa_pos_api'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE ON dcaa_pos.pos_manager_overrides TO 'dcaa_pos_api'@'127.0.0.1';
GRANT SELECT, INSERT ON dcaa_pos.pos_audit_events TO 'dcaa_pos_api'@'127.0.0.1';

FLUSH PRIVILEGES;
