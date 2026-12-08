# Satpuda &mdash; Library Management System (MERN)

A full-featured Library Management System built on the **MERN** stack (MongoDB, Express, React, Node.js).

## Features

**Authentication & roles**
- JWT-based login/register for staff accounts
- Two roles: `admin` (full access) and `librarian` (day-to-day circulation)
- Route protection on both the API and the client

**Book catalog**
- Add / edit / delete books (admin)
- Title, author, ISBN, category, publisher, year, rack location, cover image
- Track total vs. available copies automatically
- Full-text style search (title, author, ISBN), category filter, availability filter
- Pagination

**Member management**
- Add / edit / delete members, auto-generated membership IDs
- Member status: Active / Suspended / Expired
- Per-member loan history and outstanding fine tracking
- Search and pagination

**Circulation (issue / return)**
- Issue a book to a member with live search pickers
- Business rules enforced server-side:
  - No issuing when no copies are available
  - Members capped at 5 concurrent loans
  - Blocked if the member has unpaid fines or an inactive status
  - Can't double-issue the same title to the same member
- 14-day loan period (configurable), automatic overdue detection
- Fine calculation on return (configurable per-day rate) and a "mark fine paid" flow

**Dashboard**
- Total titles / copies, total & active members
- Books currently on loan, overdue count, outstanding fines
- Recent circulation activity feed and catalog breakdown by category

**Design**
- A distinct "library ledger" visual identity: warm paper background, deep ink-green +
  brass accents, Fraunces/Source Sans/IBM Plex Mono type system, and a signature
  rotated rubber-stamp status badge used throughout (Available / Issued / Overdue / etc).

## Project structure

```
library-management-system/
├── server/            Express + MongoDB API
│   ├── config/        DB connection
│   ├── models/        Mongoose schemas (User, Book, Member, Transaction)
│   ├── middleware/     Auth (JWT) and role-based authorization
│   ├── routes/         auth, books, members, transactions, dashboard
│   ├── utils/          JWT helper
│   ├── seed.js         Sample data seeder
│   └── server.js       App entrypoint
└── client/             React (Vite) frontend
    └── src/
        ├── api/         Axios instance with auth interceptor
        ├── context/      AuthContext (login/register/logout)
        ├── components/   Sidebar, Modal, Pagination, StatCard, StatusStamp...
        ├── pages/        Login, Register, Dashboard, Books, Members, Transactions
        └── styles/       Global stylesheet (design tokens)
```

## Getting started

### Prerequisites
- Node.js 18+
- A MongoDB instance (local `mongod`, or a free MongoDB Atlas cluster)

### 1. Backend setup

```bash
cd server
npm install
cp .env.example .env
# edit .env and set MONGO_URI (and JWT_SECRET) as needed
npm run seed      # optional: creates an admin user + sample books/members
npm run dev        # starts the API on http://localhost:5000
```

Seeded login (if you ran `npm run seed`):
```
email:    admin@library.com
password: admin123
```

### 2. Frontend setup

In a second terminal:

```bash
cd client
npm install
npm run dev        # starts the app on http://localhost:5173
```

The client expects the API at `http://localhost:5000/api` by default. To point it
elsewhere, create `client/.env` with:

```
VITE_API_URL=http://localhost:5000/api
```

### 3. Open the app

Visit `http://localhost:5173`, sign in (or register a new staff account), and you're in.

## Configuration (server/.env)

| Variable          | Description                                   | Default |
|-------------------|------------------------------------------------|---------|
| `MONGO_URI`       | MongoDB connection string                       | &mdash; |
| `PORT`            | API port                                        | 5000    |
| `JWT_SECRET`      | Secret for signing JWTs                         | &mdash; |
| `JWT_EXPIRES_IN`  | Token lifetime                                  | 7d      |
| `FINE_PER_DAY`    | Overdue fine charged per day                    | 1       |
| `LOAN_PERIOD_DAYS`| Days before a new loan is due                   | 14      |
| `CLIENT_ORIGIN`   | Comma-separated list of allowed CORS origins    | http://localhost:5173 |

## API overview

All endpoints (except `/api/auth/register` and `/api/auth/login`) require an
`Authorization: Bearer <token>` header.

| Method | Endpoint                          | Description                        | Access          |
|--------|------------------------------------|-------------------------------------|-----------------|
| POST   | `/api/auth/register`               | Create a staff account              | Public          |
| POST   | `/api/auth/login`                  | Sign in                             | Public          |
| GET    | `/api/auth/me`                     | Current user profile                | Authenticated   |
| GET    | `/api/books`                       | List/search/filter books            | Authenticated   |
| POST   | `/api/books`                       | Create a book                       | Admin           |
| PUT    | `/api/books/:id`                   | Update a book                       | Admin           |
| DELETE | `/api/books/:id`                   | Delete a book                       | Admin           |
| GET    | `/api/members`                     | List/search/filter members          | Authenticated   |
| POST   | `/api/members`                     | Create a member                     | Authenticated   |
| PUT    | `/api/members/:id`                 | Update a member                     | Authenticated   |
| DELETE | `/api/members/:id`                 | Delete a member                     | Admin           |
| GET    | `/api/transactions`                | List circulation records            | Authenticated   |
| POST   | `/api/transactions/issue`          | Issue a book to a member            | Authenticated   |
| POST   | `/api/transactions/:id/return`     | Return a book, calculate fines      | Authenticated   |
| POST   | `/api/transactions/:id/pay-fine`   | Mark a fine as paid                 | Authenticated   |
| GET    | `/api/dashboard/stats`             | Aggregate dashboard statistics      | Authenticated   |

## Notes

- Passwords are hashed with bcrypt; never stored in plain text.
- The `npm run seed` script is idempotent for the admin user (won't duplicate it),
  and only seeds books/members if the collections are empty.
- For production, set a strong `JWT_SECRET`, use a managed MongoDB instance, and
  build the client with `npm run build` (serve the `client/dist` output behind
  your web server or the Express app).
