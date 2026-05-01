# Kabiraj Chapagain - Vehicle Parts Customer & Service Module

This project focuses on the assigned coursework features:

- Feature 6: Staff can register new customers with vehicle details
- Feature 10: Staff can search customers by vehicle number, phone, ID, or name
- Feature 13: Customers can book appointments, request unavailable parts, and review services
- Feature 9: Staff can generate customer-related reports

## Technology Stack

- Frontend: HTML, CSS, JavaScript
- Backend: ASP.NET Core Web API (.NET 8)
- ORM: Entity Framework Core
- Database: PostgreSQL

## Run PostgreSQL

```powershell
docker compose up -d
```

## Run Backend

```powershell
cd backend
dotnet restore
dotnet run
```

The backend runs migrations automatically and seeds sample data.
Swagger should open at:

```text
http://localhost:5000/swagger
```

If your backend runs on a different port, update `frontend/js/app.js`:

```js
const API = 'http://localhost:5000/api';
```

## Run Frontend

No React or npm is required. Open this file in your browser:

```text
frontend/index.html
```

Recommended: use VS Code Live Server extension for the frontend.

## Important API Endpoints

### Feature 6

```http
POST /api/customers
GET /api/customers
GET /api/customers/{id}
```

### Feature 10

```http
GET /api/customers/search?query=BA-01-PA-1234
GET /api/customers/search?query=9800000001
GET /api/customers/search?query=Kabir
GET /api/customers/search?query=1
```

### Feature 13

```http
POST /api/customer-services/appointments
GET /api/customer-services/appointments
POST /api/customer-services/part-requests
GET /api/customer-services/part-requests
POST /api/customer-services/reviews
GET /api/customer-services/reviews
```

### Feature 9

```http
GET /api/reports/customer-summary
```

## Suggested Report Text for Individual Contribution

My assigned contribution was the customer and service module. I implemented staff customer registration with vehicle details, customer search by ID/name/phone/vehicle number, customer service interactions including appointment booking, unavailable part requests and service reviews, and customer-related reports for top spenders, regular customers and pending credit balances.

