# QuickShow

Book cinema seats for Ahmedabad, Bangalore, Delhi and Mumbai: pick a film, a show and your exact seats, pay with a test card and download a PDF ticket.

It is a demo. Payments are pretend and the tickets are not real.

- Website: https://movie-ticket-booking-liart-beta.vercel.app (Vercel)
- API: https://movieticketbooking-2.onrender.com (Render, free plan: the first request after a quiet spell can take a minute)

## What it does

- Sign up, log in, change your name
- Browse, search and filter films, watch trailers, add upcoming releases to Google Calendar
- Choose a date, cinema and time, then up to 8 seats. The seat plan refreshes every 10 seconds
- MongoDB itself refuses to sell one seat twice, even if two people pay in the same instant
- See your tickets, download them as PDF with a QR code, cancel up to 2 hours before the show

## Built with

React 19, Vite, Tailwind CSS and React Router on the front. Node.js, Express 5 and Mongoose with MongoDB Atlas on the back.

## Run it on your computer

You need Node.js 22.12 or newer and a MongoDB, local or Atlas.

```bash
# back end, http://localhost:5000
cd backend
npm install
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm run dev
```

```bash
# front end, http://localhost:5173, in a second terminal
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run lint`, `npm run build` | Check and build the website |
| `cd backend && npm test` | API tests. They use a temporary database on `mongodb://127.0.0.1:27017`, or on `TEST_MONGO_URL` |
| `cd backend && npm run clean-sensitive-data` | Count card numbers and passwords saved by early versions. Add `-- --apply` to remove them |

## Change films, cinemas or the price

Edit [`backend/shared/catalog.js`](backend/shared/catalog.js). The website and the API both read this file, so deploy both after a change. Films move from "upcoming" to "now showing" by themselves on their release date. `trailer` is the ID at the end of a YouTube link; the pictures come from there too.

## API

All routes start with `/api`. 🔒 needs the header `Authorization: Bearer <token>`.

| Method | Route | |
|---|---|---|
| POST | `/signup` | Create an account, returns a token |
| POST | `/login` | Returns a token |
| PATCH | `/profile` 🔒 | Change your name |
| POST | `/get-show-bookings` | Taken seats for one show |
| POST | `/create-booking` 🔒 | Book and pay |
| GET | `/user-bookings` 🔒 | Your bookings |
| PATCH | `/cancel-booking/:bookingId` 🔒 | Cancel one of your bookings |

`GET /health` (no `/api`) says whether the server and its database are up.

## Deploy

**Render** (root directory `backend`, build `npm install`, start `npm start`, health check path `/health`):

| Variable | Value |
|---|---|
| `MONGO_URI` | Your Atlas connection string |
| `JWT_SECRET` | At least 32 random characters. The server does not start without it |
| `FRONTEND_URLS` | Optional. Sites allowed to call the API, separated by commas |

**Vercel** (root directory: the repository root):

| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | The Render address, without a slash at the end |

Both deploy by themselves when `main` changes.

## Author

[Meet Patel](https://github.com/MeetPatel306)
