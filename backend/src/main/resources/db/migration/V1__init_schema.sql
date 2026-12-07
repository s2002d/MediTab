CREATE TABLE account (
    id BIGINT NOT NULL AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    account_type VARCHAR(20) NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_account_email (email),
    CONSTRAINT chk_account_type CHECK (account_type IN ('PATIENT', 'GUARDIAN'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE auth_token (
    id BIGINT NOT NULL AUTO_INCREMENT,
    account_id BIGINT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    revoked_at DATETIME NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_auth_token_hash (token_hash),
    KEY idx_auth_token_account_exp (account_id, expires_at),
    CONSTRAINT fk_auth_token_account FOREIGN KEY (account_id) REFERENCES account (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE patient (
    id BIGINT NOT NULL AUTO_INCREMENT,
    account_id BIGINT NOT NULL,
    name VARCHAR(150) NOT NULL,
    date_of_birth DATE NULL,
    blood_group VARCHAR(10) NULL,
    allergies TEXT NULL,
    conditions TEXT NULL,
    patient_phone VARCHAR(30) NULL,
    guardian_name VARCHAR(150) NOT NULL,
    guardian_email VARCHAR(255) NOT NULL,
    guardian_phone VARCHAR(30) NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_patient_account_id (account_id, id),
    CONSTRAINT fk_patient_account FOREIGN KEY (account_id) REFERENCES account (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medicine (
    id BIGINT NOT NULL AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    name VARCHAR(150) NOT NULL,
    strength VARCHAR(80) NOT NULL,
    tablets_per_dose INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    instructions TEXT NULL,
    tablets_in_stock INT NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    schedule_effective_from DATETIME NOT NULL,
    low_stock_notified_at DATETIME NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_medicine_patient_active (patient_id, active),
    CONSTRAINT fk_medicine_patient FOREIGN KEY (patient_id) REFERENCES patient (id) ON DELETE CASCADE,
    CONSTRAINT chk_medicine_tablets_per_dose CHECK (tablets_per_dose >= 1),
    CONSTRAINT chk_medicine_stock CHECK (tablets_in_stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medicine_schedule_time (
    id BIGINT NOT NULL AUTO_INCREMENT,
    medicine_id BIGINT NOT NULL,
    dose_time TIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_medicine_dose_time (medicine_id, dose_time),
    CONSTRAINT fk_schedule_time_medicine FOREIGN KEY (medicine_id) REFERENCES medicine (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE dose (
    id BIGINT NOT NULL AUTO_INCREMENT,
    medicine_id BIGINT NOT NULL,
    patient_id BIGINT NOT NULL,
    scheduled_at DATETIME NOT NULL,
    status VARCHAR(20) NOT NULL,
    taken_at DATETIME NULL,
    taken_timeliness VARCHAR(20) NULL,
    tablets_deducted INT NOT NULL DEFAULT 0,
    reminder_sent_at DATETIME NULL,
    missed_notified_at DATETIME NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_dose_medicine_scheduled (medicine_id, scheduled_at),
    KEY idx_dose_scheduled_status (scheduled_at, status),
    KEY idx_dose_patient_scheduled (patient_id, scheduled_at),
    CONSTRAINT fk_dose_medicine FOREIGN KEY (medicine_id) REFERENCES medicine (id) ON DELETE CASCADE,
    CONSTRAINT fk_dose_patient FOREIGN KEY (patient_id) REFERENCES patient (id) ON DELETE CASCADE,
    CONSTRAINT chk_dose_status CHECK (status IN ('PENDING', 'DUE', 'TAKEN', 'SKIPPED', 'MISSED')),
    CONSTRAINT chk_dose_timeliness CHECK (taken_timeliness IS NULL OR taken_timeliness IN ('ON_TIME', 'LATE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE channelling_appointment (
    id BIGINT NOT NULL AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    doctor VARCHAR(150) NOT NULL,
    hospital VARCHAR(150) NOT NULL,
    appointment_at DATETIME NOT NULL,
    notes TEXT NULL,
    reminded_at DATETIME NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_channelling_patient_at (patient_id, appointment_at),
    CONSTRAINT fk_channelling_patient FOREIGN KEY (patient_id) REFERENCES patient (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medical_report (
    id BIGINT NOT NULL AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    report_date DATE NULL,
    doctor VARCHAR(150) NULL,
    hospital VARCHAR(150) NULL,
    summary TEXT NULL,
    extracted_data JSON NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_report_patient_date (patient_id, report_date, created_at),
    CONSTRAINT fk_report_patient FOREIGN KEY (patient_id) REFERENCES patient (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE notification (
    id BIGINT NOT NULL AUTO_INCREMENT,
    account_id BIGINT NOT NULL,
    patient_id BIGINT NULL,
    type VARCHAR(30) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_notification_account_id (account_id, id),
    CONSTRAINT fk_notification_account FOREIGN KEY (account_id) REFERENCES account (id) ON DELETE CASCADE,
    CONSTRAINT fk_notification_patient FOREIGN KEY (patient_id) REFERENCES patient (id) ON DELETE CASCADE,
    CONSTRAINT chk_notification_type CHECK (type IN (
        'DOSE_DUE',
        'DOSE_TAKEN_ON_TIME',
        'DOSE_TAKEN_LATE',
        'DOSE_MISSED',
        'LOW_STOCK',
        'CHANNELLING_TOMORROW'
    ))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE push_subscription (
    id BIGINT NOT NULL AUTO_INCREMENT,
    account_id BIGINT NOT NULL,
    endpoint VARCHAR(1000) NOT NULL,
    p256dh VARCHAR(255) NOT NULL,
    auth VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_push_account_endpoint (account_id, endpoint(255)),
    CONSTRAINT fk_push_account FOREIGN KEY (account_id) REFERENCES account (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
