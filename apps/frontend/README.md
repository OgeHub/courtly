npm install react-router-dom axios

## Booking pages

Admin court and booking pages include a link back to the admin dashboard.

- `/admin/bookings` lists all reservations with customer details and pagination.
- `/admin/bookings/day` selects a day and shows bookings, the total count, and
  confirmed-booking revenue grouped by currency across all pages.
- `/my-bookings` lets users view and cancel their own reservations and return to
  the dashboard. Cancellation requires confirmation and is allowed at least two
  hours before the UTC start instant (including exactly two hours). The button
  updates as time passes; server validation remains authoritative and API errors
  are displayed.

Booking cards display dates and times in the court's time zone, not the browser's.
Daily filters use each court's local calendar date.
Court prices use the court's configured currency. Booking prices use the
currency stored when the booking was created.

Availability defaults to today in the court's time zone and uses that date as
the date input's minimum. Sign-out clears the server's authentication cookie
before clearing local user state; failures are displayed for retry.

The frontend application enables TypeScript strict mode.

Run `npm run build` and `npm run lint` from this directory to validate the frontend.
Run `node --experimental-strip-types --test tests/date-time.test.ts` on Node 22.6+
to check court-local date handling.