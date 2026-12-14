# Legal Partner — Demo Credentials & Seed Guide

> **Notice:** All accounts, companies, services, bookings, and pricing below are **DEMO DATA** for local development and staging testing only.

## Demo Login Accounts

| Role | Email | Password | Associated Entity / Scope |
| --- | --- | --- | --- |
| **Platform Admin** | `admin@legalpartner.example.com` | `Admin123!` | Full marketplace governance (`/admin`) |
| **Customer (Primary)** | `customer@legalpartner.example.com` | `Demo123!` | Individual customer (`/workspace`) |
| **Customer 2 (Startup)** | `customer2@legalpartner.example.com` | `Demo123!` | KiteScale Labs Pvt Ltd (DEMO) |
| **Customer 3 (Enterprise)** | `customer3@legalpartner.example.com` | `Demo123!` | Indus Manufacturing Corp (DEMO) |
| **Provider 1** | `provider1@legalpartner.example.com` | `Demo123!` | Apex Legal Associates (DEMO) — Verified |
| **Provider 2** | `provider2@legalpartner.example.com` | `Demo123!` | Meridian Law Partners (DEMO) — Verified |
| **Provider 3** | `provider3@legalpartner.example.com` | `Demo123!` | Crestline Corporate Legal (DEMO) — Verified |
| **Provider 4** | `provider4@legalpartner.example.com` | `Demo123!` | Veritas Business Law (DEMO) — Pending (`SUBMITTED`) |
| **Provider 5** | `provider5@legalpartner.example.com` | `Demo123!` | Sterling Legal Consultants (DEMO) — Pending (`UNDER_REVIEW`) |

## Running the Demo Seed (Development / Staging Only)

The seed script requires `ALLOW_DEMO_SEED=true` and refuses to run if `NODE_ENV=production` or if `MONGODB_URI` targets a production database. It is **idempotent** and never modifies or deletes unrelated real records.

### Windows PowerShell
```powershell
$env:ALLOW_DEMO_SEED="true"
npm --workspace=server run seed:marketplace
```

### Bash / macOS / Linux
```bash
ALLOW_DEMO_SEED=true npm --workspace=server run seed:marketplace
```

## Cleaning Up Demo Data Only

Removes only records tagged by the demo seed (`@legalpartner.example.com`, `-demo` slugs, `LP-DEMO-BK-` bookings, and `[DEMO]` notifications):

### Windows PowerShell
```powershell
$env:ALLOW_DEMO_SEED="true"
npm --workspace=server run seed:marketplace:cleanup
```

### Bash / macOS / Linux
```bash
ALLOW_DEMO_SEED=true npm --workspace=server run seed:marketplace:cleanup
```
