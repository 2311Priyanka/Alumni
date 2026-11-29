# Alumni Bridge — Professional MERN Campus Engagement Platform

A role-aware college alumni engagement portal built with React, Vite, Express, MongoDB and Mongoose.

## What is included

### Main workspace
- Professional responsive dashboard and navigation shell
- Student, alumni, faculty and administrator role awareness
- Summary metrics, community impact visualization and quick actions
- Notifications panel and institutional workspace identity

### College and student-support modules
- Student fee-assistance request form and request tracking
- Faculty/admin review queue in the existing API
- Alumni-facing approved support opportunities
- Project proposal and sponsorship showcase with milestone progress
- Contribution order creation and Razorpay webhook handling in the existing API
- Internship listings and student applications
- Alumni directory and profile discovery interface
- Mentorship discovery and request interface
- College events, reunions and campus-visit interface
- External evaluator network and evaluation schedule interface
- Impact analytics and administration screens
- Audit and verification API foundations

## Important implementation status

This ZIP is a substantially expanded professional frontend on top of the supplied MERN starter. The original backend already provides working foundations for authentication, fee-assistance submission/review, project submission/review, internship posting/application, notifications, verification queue, basic analytics and Razorpay order/webhook processing.

Some of the additional screens (alumni directory, mentorship, event management, evaluator scheduling, detailed impact reporting and some dashboard charts) currently use clearly illustrative frontend demonstration data and interaction messages. They are UI modules, not yet connected to persistent backend APIs. Implement the matching models, controllers, routes, permissions and tests before treating those functions as production-ready.

Likewise, the chart values, project cards, people, internship examples, events and impact metrics shown in the dashboard are sample data. Replace them with approved institutional records and live API responses before presenting them as real college statistics.

Payments are not a general-purpose wallet. Use sandbox credentials first. Real contributions require college approval, a documented fund ownership and reconciliation process, and confirmation of applicable payment-provider and legal requirements. A captured payment does not itself confirm a student aid allocation.

## Requirements

- Node.js LTS (Node 20 or later recommended)
- npm
- MongoDB local instance or MongoDB Atlas account
- Git (recommended)
- Postman (recommended for API testing)

## Run locally

Open two terminals from the project root.

### 1. Configure and run the backend

```bash
cd server
cp .env.example .env
npm install
```

Edit `server/.env` and provide a MongoDB connection string and a long random JWT secret. Keep this file private and never commit it.

```env
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

Start the API:

```bash
npm run dev
```

Health check: `http://localhost:5000/health`

### 2. Seed demonstration accounts (optional)

In another terminal:

```bash
cd server
npm run seed
```

Demo accounts (change these credentials before any shared demo):

| Role | Email | Password |
|---|---|---|
| Admin | admin@college.edu | Password@123 |
| Faculty | faculty@college.edu | Password@123 |
| Student | student@college.edu | Password@123 |
| Alumni | alumni@college.edu | Password@123 |

The seed script marks these demo accounts as verified so role workflows can be tested. Do not use these credentials in production.

### 3. Run the frontend

In a third terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

The Vite development server proxies `/api` requests to `http://localhost:5000`.

## Suggested build order for remaining production work

1. Replace sample dashboard data with API endpoints and loading/error/empty states.
2. Implement persistent models and APIs for alumni profiles and directory search.
3. Implement mentorship requests, matching, consent, session tracking and notifications.
4. Implement event creation, approvals, RSVP, attendance and campus-visit coordination.
5. Implement evaluator profiles, invitations, availability, scheduling, rubric and feedback.
6. Add contribution history, reconciliation, refunds and admin financial reports.
7. Add private file storage and secure upload/download permissions.
8. Add email/in-app notification delivery and user preference management.
9. Add comprehensive unit, API integration, end-to-end, security and accessibility tests.
10. Configure production deployment, monitoring, backups, incident response and privacy notices.

## Suggested production architecture

- React + Vite + React Router: browser application
- Tailwind-compatible custom design system: styling
- Lucide React: icons
- Motion for React: restrained interface motion
- TanStack Query: API cache and asynchronous state
- Express: REST API and business rules
- MongoDB + Mongoose: persistent data
- Secure HTTP-only cookie authentication
- Role and record-level authorization on the server
- Private object storage for student documents
- Payment provider checkout + verified webhooks + idempotent processing
- Vercel (frontend), Render or equivalent (API), MongoDB Atlas (database)

## Security notes

- Never expose payment secrets or database credentials to the browser.
- Use HTTPS and secure cookie settings in production.
- Configure CORS for the exact production frontend origin.
- Enforce role and record ownership checks in every protected API.
- Store only password hashes.
- Protect student financial documents with private storage and short-lived access links.
- Verify payment signatures server-side and process webhook events idempotently.
- Maintain audit logs for approvals, account changes and financial reconciliation.
- Establish retention, deletion and consent policies with the college.

## Current backend routes

- `/api/v1/auth`
- `/api/v1/assistance`
- `/api/v1/projects`
- `/api/v1/contributions`
- `/api/v1/internships`
- `/api/v1/notifications`
- `/api/v1/admin`

See `server/routes/` for implementation and access control.

## Academic and institutional caveat

This is a development starter and demonstration application, not a certified student-finance or institutional ERP system. Before live use, the college must approve eligibility rules, review authority, fund custody, allocation, refunds, privacy, data retention, grievance handling and evaluator appointment procedures.
