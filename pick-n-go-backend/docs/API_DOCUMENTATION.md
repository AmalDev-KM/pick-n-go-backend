# Pick N Go Backend — API Documentation

| Item | Details |
|---|---|
| **Version** | 1.0.0 |
| **Last updated** | 20 December 2026 |
| **Base URL (local)** | `http://localhost:3000` |
| **Base URL (live)** | `https://pick-n-go-store.netlify.app` (see 9.4) |
| **Interactive docs (Swagger)** | `http://localhost:3000/api-docs` |
| **OpenAPI JSON** | `http://localhost:3000/api-docs.json` |

This document explains how the Pick N Go backend works: how to run it, the shape of every response, and exactly how each endpoint behaves — what it accepts, how input is validated, and every response it can return. Section 10 describes the React web app (`pick-n-go-frontend/`) and how it uses the API.

---

## 1. Tech stack

| Area | Technology |
|---|---|
| Runtime | Node.js 24, TypeScript 6, ES modules (`import` / `export`) |
| Web framework | Express 5 |
| Database | PostgreSQL (hosted on Neon) |
| ORM | Prisma 7 (models, migrations, seed) with the `@prisma/adapter-pg` driver adapter |
| OTP and refresh token storage | Redis (Upstash), accessed with `redis` |
| Authentication | JWT (`jsonwebtoken`, HS256): access and refresh tokens, sent in the response and as httpOnly cookies (`cookie-parser`) |
| Email | Gmail SMTP, sent with `nodemailer` |
| Validation | Zod |
| Password hashing | bcryptjs (10 salt rounds) |
| API docs | OpenAPI 3.1 + Swagger UI |
| CORS | `cors`: currently allows all origins, with credentials |

---

## 2. Getting started

### 2.1 Environment variables

Create `pick-n-go-backend/.env` (never commit it — it is in `.gitignore`):

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `PORT` | No | `3000` | HTTP port (default 3000) |
| `DATABASE_URL` | Yes | `postgresql://user:pass@host-pooler/db?sslmode=require` | **Pooled** PostgreSQL connection, used by the running app |
| `DIRECT_URL` | Yes | `postgresql://user:pass@host/db?sslmode=require` | **Direct** (non-pooled) connection, used only by Prisma migrations. On Neon it is the same URL without `-pooler` in the host |
| `REDIS_URL` | Yes | `rediss://default:pass@host:6379` | Redis connection string. Use `rediss://` (TLS) for Upstash |
| `SMTP_HOST` | No | `smtp.gmail.com` | SMTP server (default Gmail) |
| `SMTP_PORT` | No | `465` | `465` = SSL, `587` = STARTTLS |
| `SMTP_USER` | Yes | `yourname@gmail.com` | Gmail address that sends emails |
| `SMTP_PASS` | Yes | 16-character App Password | Gmail App Password (not the normal Gmail password) |
| `MAIL_FROM_NAME` | No | `Pick N Go` | Sender display name |
| `JWT_ACCESS_SECRET` | Yes | 128 random hex characters | Signs access tokens. At least 32 characters |
| `JWT_REFRESH_SECRET` | Yes | 128 random hex characters | Signs refresh tokens. Must be **different** from the access secret |
| `JWT_ACCESS_EXPIRES_IN` | No | `2h` | Access token lifetime (default `2h`) |
| `JWT_REFRESH_EXPIRES_IN` | No | `1d` | Refresh token lifetime (default `1d`) |
| `ADMIN_NAME` | No | `Pick-n-go Admin` | Name of the first admin (default `Pick-n-go Admin`) |
| `ADMIN_EMAIL` | For the seed | `admin@example.com` | Email of the first admin, used to log in. Must not belong to a customer or vendor |
| `ADMIN_PASSWORD` | For the seed | A strong password | Password of the first admin, 8–72 characters |
| `NODE_ENV` | No | `development` | Set to `production` on the live site. This makes auth cookies HTTPS-only (`Secure`), allows no other website to call the API (2.4) and hides Swagger |

> **Gmail App Password:** turn on 2-Step Verification for the Google account, then create an App Password at https://myaccount.google.com/apppasswords.
>
> **Token lifetimes** accept `30m`, `2h`, `1d`, `7d` (units: `s`, `m`, `h`, `d`, `w`, `y`) or a plain number of **seconds** such as `7200`. Restart the server after changing them.
>
> **Generating a JWT secret:** `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`. Changing a secret logs everyone out, because existing tokens stop being valid.

### 2.2 Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (also generates the Prisma client) |
| `npm run db:migrate` | Development: create a migration from model changes and apply it (`prisma migrate dev`) |
| `npm run db:deploy` | Production: apply pending migrations (`prisma migrate deploy`) |
| `npm run db:seed` | Insert master data (user types, email templates) and create the first admin. Safe to run any number of times |
| `npm run db:update-templates` | **Overwrite** the email templates in the database with the files in `prisma/templates/` |
| `npm run db:generate` | Regenerate the Prisma client after changing models |
| `npm run db:studio` | Open Prisma Studio to browse and edit data in the browser |
| `npm run dev` | Start in development mode (auto-restarts on file changes) |
| `npm run build` | Compile `src/` into `dist/` (uses `tsconfig.build.json`) |
| `npm run typecheck` | Type-check every TypeScript file, including `prisma/` and `prisma.config.ts` |
| `npm start` | Run the compiled app from `dist/` |
| `npm run docs:pdf` | Regenerate this PDF from `docs/API_DOCUMENTATION.md` |

**First-time setup:** `npm install` → fill in `.env` → `npm run db:deploy` → `npm run db:seed` → `npm run dev`.

### 2.3 Startup sequence

When the server starts it:

1. Checks the JWT settings. **Startup fails** with a clear message if a secret is missing or too short, the two secrets are the same, or a lifetime is not valid.
2. Connects to PostgreSQL through Prisma — **startup fails** if this fails.
3. Connects to Redis — **startup fails** if this fails.
4. Checks the SMTP login — only **logs a warning** if this fails (the API still starts).
5. Starts listening and prints the Swagger URL.

### 2.4 CORS (calling the API from a frontend)

**In development**, CORS is open to every origin, so any frontend (for example a React app on `http://localhost:5173`) can call the API. The table below describes this.

**In production** (`NODE_ENV=production`), CORS is off: the web app and the API share one address, and browsers block other websites from reading the API.

| Setting | Value |
|---|---|
| Allowed origins | **All.** The API echoes back the caller's `Origin` |
| Credentials (cookies) | Allowed (`Access-Control-Allow-Credentials: true`) |
| Methods | GET, HEAD, PUT, PATCH, POST, DELETE |
| Headers | Whatever the browser asks for, including `Content-Type` and `Authorization` |
| Preflight (`OPTIONS`) | Answered automatically with **204** |

**Why the origin is echoed back instead of `*`:** browsers refuse `Access-Control-Allow-Origin: *` when cookies are involved. Echoing the caller's origin allows everyone and still lets the auth cookies work.

**Frontend requirement:** to send and receive the auth cookies, the frontend must enable credentials:

- `fetch`: `fetch(url, { credentials: "include" })`
- axios: `axios.create({ withCredentials: true })`

> **Cookies across different domains:** the auth cookies use `SameSite=Lax`, which works when the frontend and API are on the same site (for example `localhost:5173` → `localhost:3000`, or `app.example.com` → `api.example.com`). Two separate `*.netlify.app` sites count as different sites, so there the cookies would not be sent. That is why both projects are hosted on one Netlify site.

---

## 3. Standard response format

**Every** response — success or error, from any endpoint — uses the same envelope:

```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully. A verification OTP has been sent to your email",
  "body": { },
  "errors": null,
  "timestamp": "2026-12-09T10:15:30.123Z",
  "path": "/api/auth/register"
}
```

| Field | Type | Description |
|---|---|---|
| `success` | boolean | `true` for 2xx responses, `false` for errors |
| `statusCode` | integer | Same as the HTTP status code |
| `message` | string | Human-readable result, safe to show to users |
| `body` | object \| null | The payload. `null` when there is nothing to return |
| `errors` | array \| null | Field-level validation errors: `[{ "field": "...", "message": "..." }]`. `null` otherwise |
| `timestamp` | string (ISO 8601, UTC) | When the response was generated |
| `path` | string | The request path |

### 3.1 Validation errors

When input is invalid, the API returns **400** and lists **every** invalid field at once:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "body": null,
  "errors": [
    { "field": "name", "message": "Name must be at least 2 characters" },
    { "field": "email", "message": "Email must be a valid email address" },
    { "field": "password", "message": "Password must be at least 8 characters" }
  ],
  "timestamp": "2026-12-09T10:15:30.123Z",
  "path": "/api/auth/register"
}
```

### 3.2 System-wide errors

| Situation | Status | Message |
|---|---|---|
| Request body is not valid JSON | 400 | `Request body contains invalid JSON` |
| Route does not exist | 404 | `Route not found: <METHOD> <path>` |
| Unexpected server error | 500 | `Internal server error` (details are only logged on the server) |

### 3.3 Status codes used

| Code | Meaning in this API |
|---|---|
| 200 | Request succeeded |
| 201 | Resource created (registration) |
| 400 | Invalid input, wrong OTP or expired OTP |
| 401 | Wrong email or password, or a missing, invalid or expired token |
| 403 | Action not allowed (admin self-registration, unverified email at login or refresh, non-admin on an admin endpoint) |
| 404 | User or route not found |
| 409 | Conflict (email already registered, email already verified) |
| 429 | Too many requests (OTP attempts exceeded, resend cooldown, too many failed admin logins) |
| 500 | Unexpected server error |
| 502 | The email provider could not send the email |

---

## 4. Authentication flow

```
 Client                         API                         Redis / Email
   |  POST /api/auth/register    |                               |
   |---------------------------->|  create user (unverified)     |
   |                             |  generate 6-digit OTP ------->| store hash, 5 min expiry
   |                             |  send OTP email ------------->| Gmail SMTP
   |<---------- 201 -------------|                               |
   |                             |                               |
   |  POST /api/auth/verify-email|                               |
   |---------------------------->|  check OTP ------------------>|
   |<---------- 200 -------------|  mark email verified          |
   |                             |                               |
   |  POST /api/auth/login       |                               |
   |---------------------------->|  check password + verified    |
   |                             |  issue access + refresh ----->| store refresh token id
   |<-- 200 + tokens + cookies --|                               |
   |                             |                               |
   |  GET /api/auth/me (Bearer)  |                               |
   |---------------------------->|  verify access token          |
   |<---------- 200 -------------|                               |
```

If the OTP expires, is used up, or the email never arrived, the client calls `POST /api/auth/resend-otp`.

### 4.1 OTP rules

| Rule | Value |
|---|---|
| Format | 6 digits, may start with 0 (e.g. `048213`) |
| Generated with | Cryptographically secure random number (`crypto.randomInt`) |
| Validity | **5 minutes** |
| Storage | Redis. Only a SHA-256 **hash** of the OTP is stored, never the OTP itself |
| Wrong attempts allowed | **5**. On the 5th wrong attempt the OTP is deleted and a new one must be requested |
| Resend cooldown | **60 seconds** between sends |
| New OTP | Replaces the previous OTP and resets the attempt count |

Redis keys used:

| Key | Contents | Expiry |
|---|---|---|
| `otp:email_verification:<userId>` | `hash` (SHA-256 of OTP), `attempts` | 300 s |
| `otp:resend_cooldown:email_verification:<userId>` | `1` | 60 s |

### 4.2 Tokens (JWT)

A successful login returns two tokens. They are sent in the response body **and** set as cookies.

| | Access token | Refresh token |
|---|---|---|
| Purpose | Proves who the user is on protected endpoints | Gets a new token pair when the access token expires |
| Lifetime | `JWT_ACCESS_EXPIRES_IN` (default **2 hours**) | `JWT_REFRESH_EXPIRES_IN` (default **1 day**) |
| Signed with | `JWT_ACCESS_SECRET` (HS256) | `JWT_REFRESH_SECRET` (HS256) |
| Contents | `sub` (user id), `userType`, `type: "access"` | `sub` (user id), `jti` (unique id), `type: "refresh"` |
| Stored on the server | No | Yes, in Redis, so it can be revoked |
| Cookie | `accessToken`, path `/` | `refreshToken`, path `/api/auth` only |

The two token types use different secrets and a `type` claim, so a refresh token can never be used as an access token.

**Cookie settings**

| Setting | Value | Why |
|---|---|---|
| `HttpOnly` | on | Page JavaScript cannot read the tokens, which protects them from injected scripts |
| `Secure` | on when `NODE_ENV=production` | HTTPS-only in production. Off locally so cookies work on `http://localhost` |
| `SameSite` | `Lax` | The browser does not send the cookies on most cross-site requests |
| `Expires` | the token's own expiry | The cookie disappears when the token stops being valid |

**Using a protected endpoint.** Send the access token in **one** of these ways:

- **Header** (mobile apps, Postman, Swagger "Authorize"): `Authorization: Bearer <accessToken>`
- **Cookie** (browsers): sent automatically after login. The header is checked first.

**Refresh token rotation and reuse detection**

```
 login ------------------> access A1 + refresh R1   (R1 stored in Redis)
 refresh-token with R1 --> access A2 + refresh R2   (R1 deleted, R2 stored)
 refresh-token with R1 --> 401, and ALL refresh tokens of the user are revoked
```

- **One use only:** each refresh token can be used **once**. Using it returns a new pair and revokes the old refresh token.
- **Reuse detection:** if an already-used refresh token is presented, it may have been stolen. The API then revokes **every** refresh token of that user, logging out all their devices, and the user must log in again.
- **Logout:** revokes the refresh token and clears both cookies.
- **Access tokens after logout:** they are not stored on the server, so an access token keeps working until it expires (at most `JWT_ACCESS_EXPIRES_IN`). Keep that lifetime short.

**Suggested client flow:** call APIs with the access token. On a **401 "Access token expired"**, call `POST /api/auth/refresh-token` once and retry. If refreshing also fails with 401, send the user to the login screen.

Redis keys used for tokens:

| Key | Contents | Expiry |
|---|---|---|
| `refresh_token:<userId>:<jti>` | `1` | Same as the refresh token |

### 4.3 Admin accounts and sessions

**Creating the first admin.** Nobody can register as an admin. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (and optionally `ADMIN_NAME`) in `.env`, then run `npm run db:seed`. The account is created with a verified email. If **any** admin already exists, the seed leaves it unchanged, so editing `.env` later does not change the password.

**Separate logins.** Customers and vendors use `/api/auth`, admins use `/api/admin/auth`. Each login and refresh accepts only its own accounts. A wrong role gets the same **401 "Invalid email or password"** as a wrong password, so it does not reveal that the account exists.

**Separate cookies.** A customer and an admin can be logged in side by side in the same browser:

| | Customer / vendor | Admin |
|---|---|---|
| Access cookie | `accessToken`, path `/` | `adminAccessToken`, path `/api/admin` |
| Refresh cookie | `refreshToken`, path `/api/auth` | `adminRefreshToken`, path `/api/admin/auth` |

Token lifetimes, rotation, reuse detection and the other cookie settings are the same as in 4.2. With `rememberMe: false` the admin cookies have no expiry date, so the browser drops them when it closes. Refreshing keeps that choice (stored in the refresh token as `persistent`).

**Protecting an admin endpoint.** Put `authenticateAdmin` (`src/middlewares/authenticate.ts`) before the controller. No valid token gives **401**; a valid token of a non-admin gives **403 "Admin access required"**.

**Failed logins.** After **5** wrong attempts for the same email and IP address, admin login is blocked for **15 minutes** (429). A successful login resets the count. It is stored in Redis as `login_attempts:admin:<email>:<ip>`. If the API runs behind a proxy or load balancer, set Express's `trust proxy`, otherwise every visitor appears to have the proxy's IP address.

---

## 5. Endpoints

All endpoints accept and return JSON. Send the header `Content-Type: application/json`.

### 5.1 POST /api/auth/register

Creates a new user account and emails a verification OTP.

**Request body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | Yes | Trimmed. 2–100 characters |
| `email` | string | Yes | Trimmed and converted to lowercase. Valid email. Max 255 characters. Must not already be registered |
| `password` | string | Yes | 8–72 characters (max 72 bytes — the bcrypt limit) |
| `userTypeId` | integer | No | Positive integer that exists in `user_types`. **Defaults to customer** when omitted. The **admin** type is not allowed |

**Example request**

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "StrongPass123",
  "userTypeId": 1
}
```

**What happens**

1. Input is validated.
2. The user type is resolved (`userTypeId`, or `customer` if omitted). Admin is rejected.
3. The email is checked for duplicates.
4. The password is hashed with bcrypt and the user is saved with `is_email_verified = false`.
5. A 6-digit OTP is generated, stored in Redis and emailed using the `EMAIL_VERIFICATION_OTP` template.
6. If the email fails to send, the user is **still created** (201) and `verificationEmailSent` is `false` — the client should offer "Resend OTP".

**Responses**

| Status | When | `message` |
|---|---|---|
| **201** | User created, OTP emailed | `User registered successfully. A verification OTP has been sent to your email` |
| **201** | User created, email failed | `User registered successfully, but the verification email could not be sent. Please use resend OTP` |
| **400** | Invalid input, or `userTypeId` does not exist | `Validation failed` (see `errors`) |
| **403** | `userTypeId` is the admin type | `Registration as 'admin' is not allowed` |
| **409** | Email already registered | `An account with this email already exists` |

**Example 201 response**

```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully. A verification OTP has been sent to your email",
  "body": {
    "user": {
      "id": 1,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "userType": { "id": 1, "name": "customer" },
      "isEmailVerified": false,
      "emailVerifiedAt": null,
      "createdAt": "2026-12-09T10:15:30.000Z",
      "updatedAt": "2026-12-09T10:15:30.000Z"
    },
    "verificationEmailSent": true,
    "otpExpiresInSeconds": 300
  },
  "errors": null,
  "timestamp": "2026-12-09T10:15:30.123Z",
  "path": "/api/auth/register"
}
```

> The password and its hash are **never** returned by any endpoint.

---

### 5.2 POST /api/auth/verify-email

Verifies the user's email using the OTP they received.

**Request body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `email` | string | Yes | Valid email (trimmed, lowercased) |
| `otp` | string | Yes | Exactly 6 digits. Send it as a **string** so leading zeros are kept |

**Example request**

```json
{ "email": "jane@example.com", "otp": "482913" }
```

**Responses**

| Status | When | `message` | `body` |
|---|---|---|---|
| **200** | OTP correct — email is now verified | `Email verified successfully` | `{ "user": { ... } }` |
| **400** | Invalid input | `Validation failed` | `null` |
| **400** | Wrong OTP (attempts remain) | `Invalid OTP` | `{ "remainingAttempts": 3 }` |
| **400** | OTP expired, never sent, or already used up | `OTP has expired or was not found. Please request a new OTP` | `null` |
| **404** | No user with this email | `No account found with this email` | `null` |
| **409** | Email already verified | `Email is already verified` | `null` |
| **429** | 5th wrong attempt — OTP deleted | `Too many failed attempts (5). Please request a new OTP` | `null` |

After a successful verification the OTP is deleted, so it cannot be used again.

---

### 5.3 POST /api/auth/resend-otp

Sends a new verification OTP. Use it when the OTP expired, the attempts ran out, or the email did not arrive.

**Request body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `email` | string | Yes | Valid email (trimmed, lowercased) |

**Example request**

```json
{ "email": "jane@example.com" }
```

**Responses**

| Status | When | `message` | `body` |
|---|---|---|---|
| **200** | New OTP sent | `A new verification OTP has been sent to your email` | `{ "otpExpiresInSeconds": 300 }` |
| **400** | Invalid input | `Validation failed` | `null` |
| **404** | No user with this email | `No account found with this email` | `null` |
| **409** | Email already verified | `Email is already verified` | `null` |
| **429** | Called again within 60 seconds | `Please wait 42 seconds before requesting a new OTP` | `{ "retryAfterSeconds": 42 }` |
| **502** | The email provider failed | `Could not send the verification email. Please try again later` | `null` |

The new OTP replaces the old one, so any earlier OTP stops working.

---

### 5.4 POST /api/auth/login

Checks a user's email and password and, on success, issues an **access token** and a **refresh token** (section 4.2). The email **must be verified** first.

**Request body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `email` | string | Yes | Valid email (trimmed, lowercased) |
| `password` | string | Yes | Not empty |

**Example request**

```json
{ "email": "jane@example.com", "password": "StrongPass123" }
```

**Responses**

| Status | When | `message` | `body` |
|---|---|---|---|
| **200** | Correct credentials, email verified. Tokens returned and cookies set | `Login successful` | `{ "user": { ... }, "tokens": { ... } }` |
| **400** | Invalid input | `Validation failed` | `null` |
| **401** | Wrong email **or** wrong password | `Invalid email or password` | `null` |
| **403** | Correct credentials but email not verified | `Email is not verified. Please verify your email before logging in` | `null` |

**Example 200 response**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Login successful",
  "body": {
    "user": {
      "id": 1,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "userType": { "id": 1, "name": "customer" },
      "isEmailVerified": true,
      "emailVerifiedAt": "2026-12-09T10:17:02.000Z",
      "createdAt": "2026-12-09T10:15:30.000Z",
      "updatedAt": "2026-12-09T10:17:02.000Z"
    },
    "tokens": {
      "tokenType": "Bearer",
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "accessTokenExpiresAt": "2026-12-11T12:17:02.000Z",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshTokenExpiresAt": "2026-12-12T10:17:02.000Z"
    }
  },
  "errors": null,
  "timestamp": "2026-12-11T10:17:02.123Z",
  "path": "/api/auth/login"
}
```

The response also sets two cookies (see section 4.2):

```
Set-Cookie: accessToken=eyJ...; Path=/; Expires=...; HttpOnly; SameSite=Lax
Set-Cookie: refreshToken=eyJ...; Path=/api/auth; Expires=...; HttpOnly; SameSite=Lax
```

> For security, a wrong email and a wrong password return the **same** 401 message and take the same amount of time.

---

### 5.5 POST /api/auth/refresh-token

Exchanges a refresh token for a **new** access and refresh token pair, and sets new cookies. The old refresh token stops working.

**Where the refresh token is read from:** the `refreshToken` cookie first (browsers), otherwise the body (mobile apps).

**Request body** (optional when the cookie is present)

| Field | Type | Required | Rules |
|---|---|---|---|
| `refreshToken` | string | No | Not empty if sent |

**Responses**

| Status | When | `message` | `body` |
|---|---|---|---|
| **200** | New pair issued | `Token refreshed successfully` | `{ "tokens": { ... } }` (same shape as login) |
| **401** | No token in cookie or body | `Refresh token is required` | `null` |
| **401** | Token invalid, tampered or expired | `Invalid or expired refresh token. Please log in again` | `null` |
| **401** | Token already used, revoked, or logged out. **All of the user's sessions are revoked** | `Refresh token has already been used or revoked. Please log in again` | `null` |
| **401** | The user was deleted | `User no longer exists. Please log in again` | `null` |
| **403** | The user's email is not verified | `Email is not verified. Please verify your email before logging in` | `null` |

---

### 5.6 POST /api/auth/logout

Revokes the refresh token and clears both auth cookies. It **always returns 200**, even with no token or an invalid one, so logging out can never fail.

**Request body** (optional): `{ "refreshToken": "..." }`. The cookie is used if present.

| Status | When | `message` |
|---|---|---|
| **200** | Always | `Logged out successfully` |

The response clears the cookies:

```
Set-Cookie: accessToken=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax
Set-Cookie: refreshToken=; Path=/api/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax
```

---

### 5.7 GET /api/auth/me (protected)

Returns the logged-in user. Send the access token as `Authorization: Bearer <accessToken>`, or rely on the `accessToken` cookie.

| Status | When | `message` | `body` |
|---|---|---|---|
| **200** | Valid access token | `Current user fetched successfully` | `{ "user": { ... } }` |
| **401** | No token | `Authentication required` | `null` |
| **401** | Token expired | `Access token expired` | `null` |
| **401** | Token tampered, wrong secret, or a refresh token was sent | `Invalid access token` | `null` |
| **404** | The user was deleted after the token was issued | `User not found` | `null` |

**Trying it in Swagger:** call **login** first. Then either run `/me` directly, because the browser sends the cookie, or click **Authorize**, paste the `accessToken` value and run `/me`.

### 5.8 Admin endpoints (`/api/admin/auth`)

For the admin console. See **4.3** for how admin accounts and sessions work.

| Endpoint | Body | Success | Errors |
|---|---|---|---|
| `POST /login` | `email`, `password`, `rememberMe` (optional boolean, default `true`) | **200** `Login successful` with `user` and `tokens`, sets the admin cookies | **400** validation, **401** `Invalid email or password` (also for non-admin accounts), **429** `Too many failed attempts. Please try again in 15 minute(s)` with `body.retryAfterSeconds` |
| `POST /refresh-token` | `refreshToken` (optional, if not sent as a cookie) | **200** with new `tokens`, sets new admin cookies | **401** missing, invalid, expired, already used or non-admin refresh token |
| `POST /logout` | `refreshToken` (optional) | **200** `Logged out successfully`, clears the admin cookies | None, always succeeds |
| `GET /me` (protected) | None | **200** with `user` | **401** no valid access token, **403** `Admin access required` |

The `user` and `tokens` objects have the same shape as in 5.4, with `userType.name` set to `admin`.

---

## 6. Database

The database is managed with **Prisma**. Each table is defined as a **model** in its own file under `prisma/models/`. Prisma generates the SQL migrations from these models, and the app reads and writes data through the generated Prisma client. There is no hand-written SQL in the app.

| Model | File | Table |
|---|---|---|
| `UserType` | `prisma/models/userType.prisma` | `user_types` |
| `User` | `prisma/models/user.prisma` | `users` |
| `EmailTemplate` | `prisma/models/emailTemplate.prisma` | `email_templates` |

Model fields use camelCase (`passwordHash`). They are mapped to snake_case columns (`password_hash`) in the database.

### 6.1 UserType (`user_types`, master table)

| Field (column) | Type | Notes |
|---|---|---|
| `id` | Int | Primary key, auto-increment |
| `name` | String, max 50 | Unique |
| `createdAt` (`created_at`) | DateTime | Defaults to now |

Seed data (`npm run db:seed`):

| id | name | Can self-register? |
|---|---|---|
| 1 | customer | Yes (default) |
| 2 | vendor | Yes |
| 3 | admin | No. The first one is created by the seed (see 4.3) |

> Clients should not hard-code these ids. The API looks up the default type by name.

### 6.2 User (`users`)

| Field (column) | Type | Notes |
|---|---|---|
| `id` | Int | Primary key, auto-increment |
| `name` | String, max 100 | |
| `email` | String, max 255 | Unique, stored lowercase |
| `passwordHash` (`password_hash`) | String | bcrypt hash, never returned by the API |
| `userTypeId` (`user_type_id`) | Int | Relation to `UserType` (indexed) |
| `isEmailVerified` (`is_email_verified`) | Boolean | Defaults to `false` |
| `emailVerifiedAt` (`email_verified_at`) | DateTime, optional | Set when verified |
| `createdAt`, `updatedAt` | DateTime | `updatedAt` is set automatically by Prisma on every update |

### 6.3 EmailTemplate (`email_templates`)

| Field (column) | Type | Notes |
|---|---|---|
| `id` | Int | Primary key |
| `code` | String, max 100 | Unique key used by the code, e.g. `EMAIL_VERIFICATION_OTP` |
| `subject` | String, max 255 | May contain placeholders |
| `htmlBody` (`html_body`) | Text | HTML version, may contain placeholders |
| `textBody` (`text_body`) | Text | Plain-text version for email clients that do not show HTML |
| `isActive` (`is_active`) | Boolean | Only active templates are used |
| `createdAt`, `updatedAt` | DateTime | |

### 6.4 Changing the database

1. Edit or add a model file in `prisma/models/`.
2. Run `npm run db:migrate -- --name <short_description>`. This creates a migration in `prisma/migrations/`, applies it, and regenerates the client.
3. Commit the model and the new migration folder together.
4. On other machines or in production, run `npm run db:deploy`.

> Migrations connect through `DIRECT_URL`, because Neon's pooled connection does not support them. The app itself uses the pooled `DATABASE_URL`.

**Connection settings** (`src/config/prisma.ts`): opening a new connection to Neon occasionally hangs, so the app gives up after **8 seconds** instead of waiting forever. The request then fails with a 500 and can be tried again. Idle connections are kept for **4 minutes**, so new ones are rarely needed.

---

## 7. Email templates

Emails are **not** hard-coded. Each time an email is sent, the API:

1. Fetches the active template by its `code` from `email_templates`, using Prisma.
2. Replaces every `{{placeholder}}` with real values. Values put into the HTML body are HTML-escaped, so user input such as a name cannot inject HTML.
3. Sends the email through Gmail SMTP.

If a template uses a placeholder that has no value, the email is **not** sent and an error is logged. A half-filled email never reaches a user.

### 7.1 Available templates

| Code | Used by | Placeholders | Files |
|---|---|---|---|
| `EMAIL_VERIFICATION_OTP` | Register, Resend OTP | `{{name}}`, `{{otp}}`, `{{expiryMinutes}}`, `{{email}}`, `{{year}}` | `prisma/templates/emailVerificationOtp.html` and `.txt` |

The design comes from the "Verification Email Template" screen in Stitch, rebuilt with tables and inline styles because email apps do not run scripts or Tailwind.

**Logo:** use `<img src="cid:pick-n-go-logo">` in a template. The API then attaches `assets/email/pick-n-go-logo.png` inside the email, so it needs no public image URL. The `assets/` folder must be deployed together with `dist/`.

### 7.2 Changing a template

1. Edit the files in `prisma/templates/` (the subject is in `prisma/emailTemplates.ts`).
2. Run `npm run db:update-templates` to copy them into the database.

Changes take effect on the next email, with no restart needed.

> `db:update-templates` overwrites the database version, so any edit made directly in the database (for example in Prisma Studio) is lost. `npm run db:seed` only creates missing templates and never overwrites an existing one.
>
> If a template uses a **new** placeholder, deploy the code that supplies its value first, then update the template. Otherwise the email is not sent.

---

## 8. Project structure

```
pick-n-go-backend/
  API_DOCUMENTATION.pdf          this document
  prisma.config.ts               Prisma CLI config (schema folder, migrations, seed, DIRECT_URL)
  tsconfig.json                  editor/type-check config (all TS files, no output)
  tsconfig.build.json            build config (src/ -> dist/)
  assets/email/                  logo attached to emails
  netlify/functions/api.mjs      runs the Express app on Netlify (live site only)
  docs/                          documentation source (Markdown) and PDF builder
  prisma/
    schema.prisma                generator + datasource
    models/                      one file per model
      userType.prisma
      user.prisma
      emailTemplate.prisma
    migrations/                  SQL migrations generated by Prisma
    templates/                   email template content (HTML and plain text)
    emailTemplates.ts            list of email templates (code, subject, files)
    seed.ts                      seeds user types, email templates and the first admin
    seedAdmin.ts                 creates the first admin from .env (used by the seed)
    updateTemplates.ts           overwrites the email templates in the database
  src/
    index.ts                     startup: connect DB, Redis, SMTP, then listen
    app.ts                       Express app: middleware, Swagger, routes, error handlers
    config/
      prisma.ts                  Prisma client (pooled DATABASE_URL)
      redis.ts                   Redis client
      mailer.ts                  Gmail SMTP transport
      jwt.ts                     JWT settings from .env (validated at startup)
    docs/openapi.ts              OpenAPI spec (request schemas generated from Zod)
    middlewares/                 validate.ts (Zod), errorHandler.ts, authenticate.ts (authenticate, authenticateAdmin)
    utils/                       apiResponse.ts, AppError.ts, templateRenderer.ts, authCookies.ts, password.ts
    types/express.d.ts           adds req.user to Express requests
    generated/prisma/            generated Prisma client (not committed, built on npm install)
    modules/
      auth/
        controllers/auth.controller.ts   reads the request, calls the service, sends the response
        services/auth.service.ts         business rules: register, verify, resend, login, refresh, logout, me
        services/token.service.ts        create and verify JWTs, store/revoke refresh tokens in Redis
        services/otp.service.ts          OTP generation, Redis storage, verification, cooldown
        services/email.service.ts        fetch template (Prisma), render, send
        routes/auth.routes.ts            URL + validation middleware + controller
        validators/auth.validator.ts     Zod schemas for request bodies
      adminAuth/                         admin login; reuses the auth services above
        controllers/adminAuth.controller.ts
        services/loginThrottle.service.ts  blocks an email + IP after 5 failed logins
        routes/adminAuth.routes.ts
        validators/adminAuth.validator.ts
```

### 8.1 How a request flows

```
route (auth.routes.ts)
  -> validateBody(Zod schema from validators/)    400 on invalid input
  -> controller (controllers/)                    calls the service, then sendSuccess()
  -> service (services/)                          business rules, Prisma queries, Redis
       throws AppError(status, message)  ->  errorHandler  ->  standard error response
```

### 8.2 Adding a new feature module

Create `src/modules/<feature>/` with the same four folders:

1. `validators/<feature>.validator.ts`: Zod schemas.
2. `services/<feature>.service.ts`: business rules using `prisma` directly. Throw `AppError` for failures.
3. `controllers/<feature>.controller.ts`: call the service and respond with `sendSuccess`.
4. `routes/<feature>.routes.ts`: an Express `Router` using `validateBody(schema)`. Add `authenticate` before the controller for routes that need a logged-in user (`authenticateAdmin` for admins only), and read the user from `req.user` (`{ id, userType }`). Mount it in `src/app.ts`.

If the feature needs new tables, add models in `prisma/models/` and run `npm run db:migrate`. Then add the endpoints to `src/docs/openapi.ts` and update this document.

---

## 9. Git workflow & CI

### 9.1 Branches

| Branch | Purpose |
|---|---|
| `main` | Stable code |
| `develop` | Latest **tested** code. Every feature is merged here through a pull request |
| `feature/<name>` | One branch per feature, always created **from `develop`** |

```
main
 └── develop  <── PR ── feature/authentication
               <── PR ── feature/<next-feature>
```

### 9.2 Working on a feature

```bash
git switch develop
git pull
git switch -c feature/<name>
# ...work and commit...
git push -u origin feature/<name>
# open a pull request: base = develop
```

`develop` is protected on GitHub:

- Changes reach it **only through pull requests**. No direct pushes, for everyone including admins.
- The **CI check "Build & type-check" must pass**, and the branch must be up to date with `develop`, before merging.
- Force-pushes and deleting `develop` are blocked.

### 9.3 CI pipeline (GitHub Actions)

The workflow lives in `.github/workflows/ci.yml` at the repository root.

| When it runs | Why |
|---|---|
| Every pull request into `develop` (opened or updated) | Catch problems **before** merging |
| Every push to `develop` (a merged pull request) | Confirm the merged result still builds |

Job **Build & type-check** (in `pick-n-go-backend/`, on Node.js 24):

1. `npm ci`: clean install from `package-lock.json`. This also generates the Prisma client.
2. `npx prisma validate`: checks the Prisma models.
3. `npm run typecheck`: type-checks every TypeScript file.
4. `npm run build`: compiles `src/` into `dist/`.

CI uses **no secrets**. It never connects to the database, Redis or Gmail, and it doesn't need a `.env` file. If a newer run starts for the same pull request, the older one is cancelled.

**To run the same checks locally before opening a pull request:** `npm ci && npx prisma validate && npm run typecheck && npm run build`.

**Frontend workflow.** `.github/workflows/frontend-ci.yml` runs job **Frontend lint, type-check & build** (in `pick-n-go-frontend/`, on Node.js 24): `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`. It only runs when a pull request or push to `develop` changes `pick-n-go-frontend/**` (or the workflow file itself). It is not a required check, so backend-only pull requests are never blocked waiting for it. It uses no secrets.

### 9.4 Hosting (Netlify)

The live site is **https://pick-n-go-store.netlify.app**. One Netlify site serves both projects, set up in `netlify.toml` at the repository root:

| Address | What answers |
|---|---|
| `/api/*` | The Express app, as a Netlify Function (`pick-n-go-backend/netlify/functions/api.mjs`). `src/index.ts` is not used there |
| Everything else | The built web app (`pick-n-go-frontend/dist`). Unknown addresses get `index.html`, so React Router handles them |

- **Settings:** the live values of the variables in 2.1 are stored in Netlify under **Project configuration → Environment variables**, never in the repository. The live site has its own JWT secrets. `PORT`, `DIRECT_URL` and `ADMIN_*` are not needed there. After changing a value, publish again.
- **Shared data:** the live site uses the **same database and Redis** as local development. Create separate ones before real customers use it.
- **Database changes** are not applied by publishing. Run `npm run db:deploy` first.
- **Region:** functions run in Ohio (US) and the database is in Singapore, so API calls are slower than locally.
- **Access:** the live address is public. Preview addresses need a Netlify login.

**Publishing a new version** is done by hand, from an up-to-date `develop`:

```bash
git clone --branch develop https://github.com/AmalDev-KM/pick-n-go-backend.git live
cd live
npx netlify-cli login
npx netlify-cli link --name pick-n-go-store
npx netlify-cli deploy --prod
```

Use a fresh clone as shown, not your working folder: the build reinstalls all packages, which breaks running dev servers.

---

## 10. Frontend (web app)

The web app (customer pages and admin console) lives in `pick-n-go-frontend/` in the same repository. It talks to this API from the browser.

### 10.1 Stack

| Area | Technology |
|---|---|
| Build tool | Vite 8 (`npm run dev` serves on `http://localhost:5173`) |
| UI | React 19, TypeScript 7 |
| Styling | Tailwind CSS 4 with the `@tailwindcss/forms` plugin. The design tokens (colours, type scale, spacing, radius, motion) are copied 1:1 from the Stitch project "Pick-n-go Registration Portal" into `src/index.css` |
| Routing | React Router 8 |
| HTTP | axios, with `withCredentials: true` so the browser sends and stores the auth cookies |
| Forms | React Hook Form + Zod (same rules as the backend validators) |
| Fonts and icons | Manrope, Public Sans, JetBrains Mono, Material Symbols Outlined (Google Fonts) |

### 10.2 Running it

1. Start the backend (`npm run dev` in `pick-n-go-backend/`).
2. In `pick-n-go-frontend/`, copy `.env.example` to `.env` and set `VITE_API_URL` to the backend URL (default `http://localhost:3000`). On the live site it is `/`, meaning the same address as the web app.
3. `npm install`, then `npm run dev`, and open `http://localhost:5173`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server with hot reload |
| `npm run lint` | Lints with oxlint |
| `npm run typecheck` | Type-checks the app (`tsc -b`) |
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run preview` | Serves the built `dist/` locally |

### 10.3 Pages

| Route | Who can open it | What it does |
|---|---|---|
| `/register` | Guests | Customer registration. Calls `POST /api/auth/register` **without `userTypeId`**, so every account is a customer. Seller registration will be a separate page |
| `/verify-email` | Guests | Step 2: the 6-digit OTP. Calls `POST /api/auth/verify-email` and `POST /api/auth/resend-otp` |
| `/login` | Guests | Calls `POST /api/auth/login`, which sets the auth cookies |
| `/` | Signed-in users | Temporary landing page that shows the signed-in user (`GET /api/auth/me`) and a **Sign out** button (`POST /api/auth/logout`). It will be replaced by the storefront |
| `/admin/login` | Guests (admin) | Admin sign-in. Calls `POST /api/admin/auth/login` |
| `/admin` | Signed-in admins | Dashboard ("Platform Overview"): key figures, daily revenue chart, operations, recent orders and top vendors. **All figures are sample data** for now, and the page shows a "SAMPLE DATA" badge. Only the signed-in admin's name and email are real |

Guests who open `/admin` are sent to `/admin/login`, and any unknown `/admin/...` URL goes to `/admin`. A customer session never opens the admin pages.

Guests who open `/` are sent to `/login`. Signed-in users who open a guest page are sent to `/`. Any unknown URL goes to `/`.

**Shown but not working yet** (on purpose): the **Continue with Google** and **Continue with Apple** buttons, the **Forgot Password** links, the admin **Sign in with Hardware Security Key** button, the dashboard's **Export Ledger** button and every admin menu item except **Overview**, and the **Terms of Service** / **Privacy Policy** links. Clicking them does nothing. The category chips on the register page can be selected, but the choice is not sent anywhere.

### 10.4 How each screen uses the API

**Register**

- Live validation as the user types: name 2–100 characters, a valid email, password 8–72 characters (at most 72 bytes). The strength meter and the "Letter & number" / "Symbol" pills are guidance only; the backend enforces only the length.
- **201** → the email is saved in `sessionStorage` and the user goes to `/verify-email`. If `verificationEmailSent` is `false`, the verify screen asks them to use **Resend OTP**.
- **409** (email already registered) → error on the email field, with a **Sign in instead** link.
- **400** with `errors[]` → each message is shown under its field.
- Any other error → message banner above the terms text.

**Verify email**

- The email comes from the register or login screen. It is kept in `sessionStorage`, so a page reload stays on this screen. Without an email the user is sent to `/register`.
- Six boxes: typing moves to the next box, Backspace goes back, the arrow keys move, and pasting (or the browser's one-time-code autofill) fills all six.
- **200** → success banner, then `/login` with an "Email verified" banner. The login fields are **empty**.
- **400 Invalid OTP** → "That code isn't right. *N* attempts left." (from `body.remainingAttempts`), and the boxes are cleared.
- **400 expired** and **429 too many attempts** → the server message, which asks the user to request a new OTP.
- **409 already verified** → straight to `/login`.
- **Resend OTP** follows the backend's 60-second cooldown and shows a countdown ("Resend in 0:42"). A **429** from resend sets the countdown from `body.retryAfterSeconds`.

**Login**

- The email and password fields always open **empty**. They stay read-only until the user clicks or tabs into them, so the browser's password manager cannot fill them in when the page loads. Saved logins are still offered in the browser's dropdown once the user is in the field. The only exception: **Sign in instead** on the register page (after a 409) pre-fills the email.
- **200** → the cookies are set by the backend, a short "Signed in!" banner shows, then the user goes to `/` (or the page they first asked for).
- **401** → "Invalid email or password".
- **403 email not verified** → the user goes to `/verify-email` and a fresh code is sent automatically. If a code was sent less than 60 seconds ago, the screen asks them to use that code instead.

**Admin login**

- "Admin username" is the admin's email. Both fields open empty and stay read-only until focused, as on the customer login.
- **Keep me signed in** is sent as `rememberMe`. Ticked (the default): the session lasts as long as the refresh token (1 day). Unticked: it ends when the browser closes.
- **200** → the button shows "Signed In", then the user goes to `/admin`.
- **401** → "Invalid email or password". **429** → the server message with the waiting time.

**Admin dashboard**

- Makes no API calls yet. Every figure comes from `src/features/adminDashboard/sampleData.ts`, including the counts in the menu. To wire it up, replace those constants with API calls that return the same types.
- **Today / 7D / 30D** changes the four key figures. The chart always shows the same seven days.
- The search box and the status buttons filter the **Recent Orders** table in the browser.
- **Sign out** is next to the admin's name at the bottom of the menu, or at the top right on small screens.

**Errors on every screen:** if the backend can't be reached, the message is "We couldn't reach Pick-n-go. Check your connection and try again." A 500 shows a generic "Something went wrong on our side" message.

### 10.5 Session handling

- Tokens are **never stored in JavaScript**. The browser keeps the httpOnly `accessToken` and `refreshToken` cookies, and axios sends them because of `withCredentials`.
- On start-up the app calls `GET /api/auth/me` to find out who is signed in. Guests therefore see `401` responses for `/me` and `/refresh-token` in the browser console. This is expected.
- **Silent refresh:** when an API call returns **401** (the access cookie expired, or the browser already deleted it), the app calls `POST /api/auth/refresh-token` once and retries the original request. Several calls failing at the same time share one refresh call. If the refresh also fails, the user is treated as signed out. Auth endpoints (login, register, verify, resend, refresh, logout) never trigger a refresh.
- **Two sessions:** `AuthProvider` runs once for the customer pages (`CustomerRoot`) and once for the admin pages (`AdminRoot`), each with its own endpoints and cookies. Calls to `/api/admin/...` refresh through the admin endpoint, all others through the customer one.
- **Admin theme:** admin pages use the same class names. `index.css` switches the colour tokens to black and white while `.theme-admin` is on the page.
- The frontend (`localhost:5173`) and the API (`localhost:3000`) are the same *site*, because ports don't count, so the `SameSite=Lax` cookies work in development. In production, serve the frontend and API from the same site, or revisit the cookie settings together with the CORS restriction.

### 10.6 Frontend structure

```
pick-n-go-frontend/
├── index.html               # fonts, favicon, root element
├── .env.example             # VITE_API_URL
└── src/
    ├── main.tsx             # RouterProvider
    ├── index.css            # Tailwind + Stitch design tokens + admin colours
    ├── api/client.ts        # axios instance, refresh-on-401, error normalisation
    ├── assets/images/       # logo and showcase photo (from the Stitch designs)
    ├── components/ui/       # Icon, buttons, TextField, Alert, StepProgress, social buttons, loaders
    ├── layouts/             # AuthLayout (customer forms), AdminLayout (admin menu + page)
    ├── lib/                 # class names, number and rupee formats, small hooks
    ├── routes/              # router, CustomerRoot / AdminRoot, ProtectedRoute / GuestRoute guards
    ├── pages/HomePage.tsx   # temporary signed-in page
    ├── features/adminAuth/  # admin API calls, form schema, AdminBrand, AdminLoginPage
    ├── features/adminDashboard/ # sampleData, dashboard cards, AdminDashboardPage
    └── features/auth/
        ├── api/auth.api.ts      # typed calls to /api/auth/*
        ├── schemas/             # Zod form schemas (mirror the backend rules)
        ├── context/             # AuthProvider and useAuth()
        ├── components/          # OtpInput, PasswordStrength, InterestChips
        ├── pages/               # RegisterPage, VerifyEmailPage, LoginPage
        ├── passwordRules.ts     # strength meter rules
        ├── formHelpers.ts       # server errors → form fields, field status
        └── pendingVerification.ts   # sessionStorage: email waiting for verification
```

---

## 11. Changelog

| Date | Branch | Changes |
|---|---|---|
| 20 Dec 2026 | `feature/netlify-hosting` | Live site on Netlify: the web app and the API share one address. In production, other websites can't call the API and Swagger is hidden. See 9.4. |
| 20 Dec 2026 | `feature/admin-login` | Admin login. New endpoints under `/api/admin/auth` (login, refresh-token, logout, me) with their own cookies, the `authenticateAdmin` middleware, and a 15-minute block after 5 failed logins. `npm run db:seed` creates the first admin from `ADMIN_*` in `.env`. Admin accounts can no longer use the customer login. New pages `/admin/login` and `/admin` (Stitch designs); the dashboard shows sample data for now. Database connections now time out after 8 seconds and stay open for 4 minutes when idle. |
| 20 Dec 2026 | `feature/frontend-auth` | New OTP email design from Stitch, with the logo attached inside the email and the subject changed to "Verify your email - Pick-n-go". New placeholders `{{email}}` and `{{year}}`. New command `npm run db:update-templates`. No API changes. |
| 19 Dec 2026 | `feature/frontend-auth` | New React frontend (`pick-n-go-frontend/`) built from the Stitch designs: customer Register, Verify email (OTP) and Login pages, connected to the auth API with cookie sessions, silent token refresh and route guards. Google/Apple sign-in, Forgot Password and Terms/Privacy links are shown but not working yet. The login page opens with empty fields (no email carried over from verification, and the browser's password-manager autofill blocked on page load). New **Frontend CI** workflow (lint, type-check, build) that runs only when the frontend changes. No backend API changes. |
| 11 Dec 2026 | `develop`, `feature/ci-pipeline` | Git workflow: `develop` branch created from `main`, feature branches are created from `develop` and merged by pull request. GitHub Actions CI (build, type-check, Prisma validation) runs on pull requests into `develop` and on pushes to it. `develop` is protected. `prisma.config.ts` now works without a `.env` file. |
| 11 Dec 2026 | `feature/authentication` | CORS enabled for all origins with credentials (development setting, to be restricted before production). |
| 11 Dec 2026 | `feature/authentication` | JWT authentication: login now returns an access token (2h) and a refresh token (1d), with lifetimes set in `.env`, and sets them as httpOnly cookies. New endpoints: `POST /api/auth/refresh-token` (rotation with reuse detection), `POST /api/auth/logout`, `GET /api/auth/me` (protected). New `authenticate` middleware. Refresh tokens stored in Redis. Swagger supports Bearer and cookie auth. |
| 9 Dec 2026 | `feature/authentication` | Moved to the Prisma ORM: one model file per table, Prisma migrations and seed (`db:migrate`, `db:deploy`, `db:seed`, `db:studio`), `DIRECT_URL` for migrations. Removed the repository layer and `schema.sql`/`db:init`. The auth module is now split into `controllers/`, `services/`, `routes/` and `validators/`. API behaviour unchanged. |
| 9 Dec 2026 | `feature/authentication` | Register, verify email (OTP), resend OTP and login endpoints. Standard response envelope, global error handling, Swagger UI, database-stored email templates, Redis OTP storage. |
| 4 Dec 2026 | `main` | Project setup: Express 5, TypeScript, ES modules, PostgreSQL connection. |
