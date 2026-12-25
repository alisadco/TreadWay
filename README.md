# TreadBay

A shop management app for tire shops: track each job from estimate to invoice.

> **Status:** In development, for local use. Not ready for real customer or payment data.

## Features so far

**Accounts and shops**
- Register, log in and log out
- Create, join, switch and leave shops
- Font size setting

**Ticket board**
- Custom columns, plus built-in Estimate and Invoice
- Drag tickets between and within columns
- Reorder columns, and delete empty ones, from the Shops window
- Search by name, phone, vehicle, plate, service or ticket number
- Colored tags and service counts on cards

**Customers and vehicles**
- Search customers by name, phone or email
- Contact and address details
- Multiple vehicles per customer, and shared vehicles
- Color, VIN, plate, trim and odometer in/out
- Customer and vehicle history

**Money**
- Service lines and totals, with discounts, surcharges and sales tax
- Canned services made of parts, labor and misc items
- A4 receipts

**Inventory and vehicles**
- Stock that follows parts on tickets, min/max levels and a reorder report
- Tire size search that accepts `2256517`, `225/65R17` or `225 65 17`
- Stock lookup on a ticket, with prices and one-click sets of four
- VIN camera scanning and decoding
- Card and cash payment records, including deposits
- Only fully paid tickets can move to Invoice

**Reports**
- Revenue, cost of parts and profit per day, week or month

## Planned

**Payments**
- [ ] Card processing through a provider such as Stripe or Square (never store card numbers)
- [ ] Refunds and voids
- [x] Sales tax, fees and discounts

**Messaging**
- [x] Text messaging with customers, with consent and opt-out
- [ ] Text "your car is ready" and estimate approval links

**Receipts and invoices**
- [x] Print receipts
- [ ] Create PDF estimates, invoices and receipts
- [ ] Email a PDF
- [ ] Text a link to a PDF
- [ ] Keep a fixed copy of each invoice as it was issued

**Canned services**
- [x] Services page where each shop sets names, prices and labor (replaces the temporary list)
- [x] Packages, such as four tires with mounting, balancing and disposal

**Inventory**
- [ ] Tires by brand, model, size and quantity
- [x] Stock deducted when used on a ticket
- [ ] Low-stock alerts, suppliers and cost tracking

**Vehicle lookup**
- [x] Camera VIN scanning
- [x] VIN decoding with the NHTSA vPIC database
- [ ] Tire and wheel fitment from the Wheel-Size API
- [ ] License plate search through a plate-to-VIN service

## Suggested additions

- [ ] Appointment calendar
- [ ] Owner, manager and technician roles
- [ ] Assign a technician to a ticket
- [ ] Digital inspections with photos, tread depth and tire pressure
- [ ] Customer signature to approve work
- [ ] Tire DOT numbers for recall tracking
- [ ] Seasonal tire storage
- [ ] Wheel torque check log
- [ ] Rotation and service reminders
- [ ] End-of-day cash drawer report
- [ ] Accounting export (QuickBooks or CSV)
- [ ] Activity log of who changed what
- [ ] Automated tests, backups and secure hosting
- [ ] Protected join codes (approval, rotation and attempt limits)

## Tech stack

| Area | Tool |
|---|---|
| Frontend | React, Vite, Storybook |
| Backend | Spring Boot, Java 21, Spring Security |
| Database | PostgreSQL, Flyway |
| Local setup | Docker Compose |

## Run it locally (Windows PowerShell)

You need Docker Desktop (running), JDK 21 or newer and Node.js.

```powershell
# from the project root
docker compose up -d

# terminal 1
cd backend
.\mvnw.cmd spring-boot:run

# terminal 2
cd frontend
npm install
npm run dev
```

To send texts, set these in terminal 1 before starting the backend (never commit them):

```powershell
$env:TWILIO_ACCOUNT_SID="..."
$env:TWILIO_AUTH_TOKEN="..."
$env:TWILIO_FROM_NUMBER="+1..."
```

Open http://localhost:5173 and create an account. For Storybook, run `npm run storybook` in `frontend`.

To run it on a TrueNAS server, tested and updated by Jenkins, see [deploy/README.md](deploy/README.md).

Database changes go in new files under `backend/src/main/resources/db/migration`. Don't edit a migration that has already run.
