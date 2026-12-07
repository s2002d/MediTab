# MedRemind

MedRemind is a full-stack medication adherence, stock tracking, channelling reminder, and medical report extraction web application built for patients and their guardians.

## Tech Stack

- **Backend:** Java 21, Spring Boot 3.5, Spring Security (BCrypt + SHA-256 hashed Bearer tokens), Spring Data JPA, Bean Validation, Flyway, Maven
- **Frontend:** Angular (standalone components, Signals, Angular Material, PWA with Service Worker)
- **Database:** MySQL 8 (InnoDB, `utf8mb4`, `DATE` / `DATETIME`, `JSON`)
- **AI Report Reader:** Anthropic Claude Messages API (called strictly from the backend using `ANTHROPIC_API_KEY`)
- **Notifications:** In-app notification feed, Web Push (VAPID), optional SMTP email, and optional SMS (webhook or Twilio); external notifications are dispatched after DB commit

---

## Important Operational Note: Single Backend Instance

> **Run only one backend instance.**
> The minute-level reminder scheduler (`MedicationScheduler`) creates today's doses, sends due reminders, marks overdue doses as missed, checks low stock, and sends channelling reminders. Running multiple backend instances concurrently would cause duplicate notifications.

---

## Windows Local Setup (Without Docker)

### 1. Prerequisites

- **Java 21** (JDK 21)
- **Maven 3.9+** (or IntelliJ IDEA bundled Maven)
- **Node.js 22+** and **npm**
- **MySQL 8.0+**

### 2. Create the MySQL Database and Dedicated User

Start MySQL 8 on Windows and connect as an admin user (`mysql -u root -p`), then run:

```sql
CREATE DATABASE IF NOT EXISTS medremind
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'medremind'@'localhost' IDENTIFIED BY 'choose_a_strong_password';
GRANT ALL PRIVILEGES ON medremind.* TO 'medremind'@'localhost';
FLUSH PRIVILEGES;
```

> Never store or commit the MySQL `root` password in this repository. Always connect using the dedicated `medremind` user.

### 3. Configure Environment Variables

Copy `.env.example` to `.env` (for reference) and set environment variables in PowerShell before starting the backend:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/medremind?serverTimezone=Asia/Colombo&useUnicode=true&characterEncoding=utf8"
$env:DB_USER = "medremind"
$env:DB_PASSWORD = "choose_a_strong_password"
$env:APP_TIMEZONE = "Asia/Colombo"
$env:APP_CORS_ORIGIN = "http://localhost:4200"
$env:ANTHROPIC_API_KEY = "sk-ant-..."   # Optional: required only for AI report extraction
```

Optional Web Push & SMS variables (notifications stay in-app until configured):

```powershell
# Browser Web Push (optional)
$env:VAPID_PUBLIC_KEY = ""
$env:VAPID_PRIVATE_KEY = ""
$env:VAPID_SUBJECT = "mailto:admin@medremind.local"

# SMS Gateway (off by default)
$env:SMS_ENABLED = "false"
$env:SMS_PROVIDER = "webhook"   # or "twilio"
$env:SMS_WEBHOOK_URL = ""
$env:SMS_WEBHOOK_AUTH_HEADER = ""

# SMTP email (off by default)
$env:SMTP_ENABLED = "false"
$env:SMTP_HOST = "smtp.example.com"
$env:SMTP_PORT = "587"
$env:SMTP_USER = ""
$env:SMTP_PASSWORD = ""
$env:SMTP_FROM = "MedRemind <noreply@example.com>"
$env:SMTP_AUTH = "true"
$env:SMTP_STARTTLS = "true"
```

### 4. Run the Backend

```powershell
cd backend
mvn spring-boot:run
```

Flyway will automatically create all tables in `medremind`, and Hibernate (`ddl-auto=validate`) will verify the schema.

### 5. Run the Frontend

```powershell
cd frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser.

---

## Docker Compose Setup

1. Copy `.env.example` to `.env` and set `DB_PASSWORD` (and optionally `ANTHROPIC_API_KEY`).
2. Start all services:

```powershell
docker compose up --build
```

- MySQL 8 starts with a named volume (`mysql_data`) and health check.
- The backend waits until MySQL is healthy before starting.
- Open `http://localhost:4200` (Nginx proxies `/api/*` to the backend).

---

## Running Tests

### Backend (Unit Tests + Spring Context Test against MySQL 8)

```powershell
cd backend
mvn test
```

### Frontend (Production Build + Unit Tests)

```powershell
cd frontend
npm run build
npm test -- --no-watch
```
