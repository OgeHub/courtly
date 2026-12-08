npm install sequelize sequelize-typescript pg pg-hstore
npm install -D @types/sequelize
npm install @nestjs/sequelize
npm install @nestjs/config
npm install umzug
npm install -D tsx
npm install @nestjs/passport passport passport-jwt @nestjs/jwt bcrypt
npm install -D @types/passport-jwt @types/bcrypt
npm install class-validator class-transformer @nestjs/swagger

## Database scripts

Run migrations with `npm run migration:run`, roll back the latest migration with
`npm run migration:undo`, and seed users with `npm run seed:run`. Each command
builds the application before running its compiled script so Nest receives the
dependency-injection metadata it needs. Migrations retain their `.ts` names in
`SequelizeMeta`, including when the compiled `.js` files are executed.

## Court time zones and bookings

Creating a court requires `timeZone`, an IANA zone such as `Africa/Lagos` or
`America/New_York`. Opening and closing times are wall-clock times in that zone.
Existing courts migrated with the `UTC` default must be updated to their actual
zone; the correct zone cannot be inferred from existing data.

Availability dates are court-local calendar dates. Slots include UTC `startTime`
and `endTime` and display-friendly `localStartTime` and `localEndTime`. Send the slot's UTC
`startTime` as the booking's `startTime`, for example `2030-01-02T14:00:00.000Z`.
Each repeated daylight-saving hour has a distinct UTC start time. Durations are
elapsed hours. Booking responses retain UTC `startTime` and
`endTime` and also include the court's `timeZone` and offset-bearing
`localStartTime` and `localEndTime`. Date filters use each court's local date.
Changing a court's zone changes how existing UTC bookings are displayed and
filtered; it does not change their stored instants.

`GET /bookings/me`, `GET /bookings/admin`, and `GET /bookings/admin/day` accept
`page` (default 1) and `limit` (default 10, maximum 100). All return a `bookings`
array and `pagination: { total, page, limit, totalPages }`.
`/bookings/admin` is admin-only and lists all users' bookings, including cancelled
reservations, with customer `id`, `firstName`, `lastName`, and `email`. Like `/me`,
it accepts optional `period` (`UPCOMING` or `PAST`) and court-local `date` filters.
The daily admin endpoint requires `date` (`YYYY-MM-DD`). Its
`totalBookings` and `expectedRevenue` cover the entire selected day, not just
the current page. `expectedRevenue` is an array of `{ currency, total }`
objects, one per currency, with decimal totals as strings. It includes only
confirmed bookings and is empty when there are none.

Bookings store the court's currency at creation; later court currency changes do
not change existing bookings. Migration `0006` backfills existing bookings from
their courts' current currencies. Verify those court currencies before migrating:
the original booking currency cannot be recovered if it differed.

`PATCH /bookings/:id/cancel` cancels a booking belonging to the authenticated
user and returns the updated booking. Already-cancelled bookings and attempts
less than two hours before start receive HTTP 400 with a descriptive `message`.
Cancellation is allowed at exactly two hours before start.

## Cookie authentication

`POST /api/auth/login` returns `{ user: { id, firstName, lastName, email, role } }`
with status 200. The JWT is sent only in the `access_token` HttpOnly cookie, not
in the response body. The cookie uses `SameSite=Lax`, path `/`, and a lifetime
matching `JWT_EXPIRES_IN` (seconds). In production it also uses `Secure`, so HTTPS
is required.

`POST /api/auth/logout` returns status 204 and expires the authentication cookie
using the same path and security attributes. It also works without a valid
session, so expired cookies can be cleared.

A signed-in user without the required role receives HTTP 403 with
`message: "You don't have permission to perform this action"`. Protected requests
with missing, invalid, or expired tokens receive HTTP 401 with
`message: "Unauthorized: login to gain access"`. Other authentication errors,
such as an inactive user, retain their specific messages.

Protected routes read this cookie instead of an Authorization bearer header.
Browser clients should use `credentials: 'include'` when calling the API.
This setup assumes a same-site frontend; cross-origin requests additionally
require an explicit trusted CORS origin with credentials enabled. Cross-site
frontends would require a separate cookie and CSRF protection design. Keep GET
routes read-only; SameSite=Lax is not a substitute for CSRF protection if
cross-site state-changing requests are introduced.

### Localhost development

For a frontend at `http://localhost:3000`, run the API on a different port,
for example by setting `PORT=3001` and `NODE_ENV=development`. CORS allows that
frontend origin with credentials enabled. Different localhost ports are
cross-origin but same-site, so `SameSite=Lax` works without `SameSite=None`.
The cookie remains HttpOnly, is not Secure in development, and has no Domain
attribute. Use `localhost` consistently for both apps, not a mix of `localhost`
and `127.0.0.1`.

Send credentials on login and subsequent authenticated requests:

```typescript
await fetch('http://localhost:3001/api/auth/login', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
```

For Axios, use `withCredentials: true`. Do not read or store the JWT in frontend
JavaScript; the browser manages the HttpOnly cookie.

Helmet keeps its default protections, except HSTS and CSP's
`upgrade-insecure-requests` are disabled outside production to avoid forcing
local HTTP requests to HTTPS. Both remain enabled in production.
