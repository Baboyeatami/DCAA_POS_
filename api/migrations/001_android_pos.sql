-- Run against a verified backup/clone before production.
-- This migration targets MySQL 8 and preserves legacy invoice rows.

ALTER TABLE users
  ADD COLUMN password_hash VARCHAR(255) NULL AFTER Password;

DROP TRIGGER IF EXISTS users_invalidate_pos_password_hash;
CREATE TRIGGER users_invalidate_pos_password_hash
BEFORE UPDATE ON users
FOR EACH ROW
SET NEW.password_hash =
  IF(NOT (NEW.Password <=> OLD.Password), NULL, NEW.password_hash);

ALTER TABLE invoice ENGINE = InnoDB;

CREATE TABLE pos_receipt_sequence (
  id TINYINT UNSIGNED NOT NULL,
  next_value BIGINT UNSIGNED NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE = InnoDB;

INSERT INTO pos_receipt_sequence (id, next_value)
SELECT 1,
       COALESCE(MAX(CASE
         WHEN OR_ REGEXP '^[0-9]+$' THEN CAST(OR_ AS UNSIGNED)
         ELSE NULL
       END), 0) + 1
  FROM invoice;

CREATE TABLE pos_sales (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  receipt_number VARCHAR(10) NOT NULL,
  client_transaction_id CHAR(36) NOT NULL,
  cashier_user_id INT NOT NULL,
  payment_method ENUM('CASH', 'STUDENT_CREDIT') NOT NULL DEFAULT 'CASH',
  total DECIMAL(15,2) NOT NULL,
  cash_tendered DECIMAL(15,2) NOT NULL,
  change_amount DECIMAL(15,2) NOT NULL,
  manager_override_user_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pos_sales_receipt (receipt_number),
  UNIQUE KEY uq_pos_sales_client_transaction (client_transaction_id),
  KEY ix_pos_sales_cashier_date (cashier_user_id, created_at)
) ENGINE = InnoDB;

ALTER TABLE invoice
  ADD COLUMN sale_id BIGINT UNSIGNED NULL,
  ADD KEY ix_invoice_sale_id (sale_id),
  ADD CONSTRAINT fk_invoice_pos_sale
    FOREIGN KEY (sale_id) REFERENCES pos_sales(id);

CREATE TABLE pos_auth_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_hash CHAR(64) NOT NULL,
  user_id INT NOT NULL,
  role VARCHAR(32) NOT NULL,
  device_name VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pos_auth_token (token_hash),
  KEY ix_pos_auth_user (user_id, expires_at)
) ENGINE = InnoDB;

CREATE TABLE pos_manager_overrides (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_hash CHAR(64) NOT NULL,
  manager_user_id INT NOT NULL,
  cashier_user_id INT NOT NULL,
  sale_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pos_override_token (token_hash),
  KEY ix_pos_override_cashier (cashier_user_id, expires_at),
  CONSTRAINT fk_override_pos_sale
    FOREIGN KEY (sale_id) REFERENCES pos_sales(id)
) ENGINE = InnoDB;

CREATE TABLE pos_audit_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_type VARCHAR(64) NOT NULL,
  actor_user_id INT NOT NULL,
  cashier_user_id INT NULL,
  sale_id BIGINT UNSIGNED NULL,
  details JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_pos_audit_created (created_at),
  KEY ix_pos_audit_sale (sale_id),
  CONSTRAINT fk_audit_pos_sale
    FOREIGN KEY (sale_id) REFERENCES pos_sales(id)
) ENGINE = InnoDB;
