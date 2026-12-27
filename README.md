# Rate Limiter

A rate limiting service you put next to your API. Your API asks it one question per request, "allow or deny?", and it answers using a token bucket stored in Redis.

It is multi-tenant: each project has its own API keys and its own rules, and a small dashboard to manage them.

Built with NestJS, Redis, PostgreSQL (Prisma) and a Next.js dashboard.

> For a walkthrough of the algorithm and the Lua script at the centre of this project, see the blog post: [Rate Limiting Explained with One 43-Line Lua Script](https://portfolio3-0-mocha.vercel.app/blog/rate-limiting-explained-with-one-lua-script).

## How it works

1. Your API sends `POST /v1/limit/check` with its API key, the route, the HTTP method, and the client's IP or user id.
2. The service loads the project's rules (cached in memory for 30 seconds) and picks the ones that match the route and method.
3. For each matching rule it runs a token bucket script inside Redis. All the checks go to Redis in one round trip.
4. The request is allowed only if every matching rule allows it. The response says `allow` or `deny` and includes rate limit headers you can pass on to your client.

The token bucket is a [Lua script](src/limit-check/lua/token-bucket.lua) that Redis runs as a single atomic step, so two requests arriving together can never spend the same token.

## Features

- **Token bucket limits** with a burst size and a refill rate per rule.
- **Rules per project**, matched by route pattern (globs such as `/api/users/*`) and HTTP method.
- **Four ways to identify a client**: by IP, by user id, by both, or one global bucket.
- **Fails open**: if Redis does not answer within 50 ms, the request is allowed, so the limiter cannot take your API down.
- **API keys** that are stored hashed, shown once, and can be rotated or revoked.
- **Dashboard** for projects, keys and rules, with email and password login.
- **Swagger docs** at `/docs` and a health check at `/health`.

## Quick start

You need Node.js 22 or newer and Docker.

```bash
git clone https://github.com/PrasanBora/rate-limiter.git
cd rate-limiter

# Postgres on port 5555 and Redis on port 6380
docker compose up -d

cp .env.example .env
```

Open `.env` and replace the two JWT secrets. This command prints a value you can use for each:

```bash
openssl rand -base64 32
```

Then install, set up the database, and start the service:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

The API is now on `http://localhost:3000`. Check that it can reach both databases:

```bash
curl http://localhost:3000/health
```

```json
{ "success": true, "data": { "status": "ok", "checks": { "postgres": "ok", "redis": "ok" } } }
```

## Try it

Every response is wrapped as `{ "success": true, "data": ... }`.

**1. Create an account.** The response contains an `accessToken`.

```bash
curl -X POST http://localhost:3000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.com","password":"correct-horse-battery","name":"Demo"}'
```

**2. Create a project.** The response contains the project `id`.

```bash
curl -X POST http://localhost:3000/v1/projects \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"my-api"}'
```

**3. Create an API key.** The full key, which starts with `rl_live_`, is shown only in this response.

```bash
curl -X POST http://localhost:3000/v1/projects/$PROJECT_ID/keys \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"label":"local"}'
```

**4. Create a rule.** This one allows a burst of 5 login attempts per IP, refilling 1 per second.

```bash
curl -X POST http://localhost:3000/v1/projects/$PROJECT_ID/rules \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "login-burst",
    "routePattern": "/api/login",
    "httpMethod": "POST",
    "matchSource": "ip",
    "maxTokens": 5,
    "refillRate": 1,
    "refillIntervalMs": 1000
  }'
```

**5. Check a request.** Run this six times quickly.

```bash
curl -X POST http://localhost:3000/v1/limit/check \
  -H "X-Api-Key: $API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"route":"/api/login","method":"POST","source_ip":"203.0.113.7"}'
```

The first five are allowed, with `remaining` counting down from 4 to 0:

```json
{
  "success": true,
  "data": {
    "decision": "allow",
    "remaining": 4,
    "retry_after_ms": 0,
    "matched_rule": { "rule_name": "login-burst", "max_tokens": 5, "remaining": 4, "retry_after_ms": null },
    "rules_evaluated": 1,
    "rate_limit_headers": { "X-RateLimit-Limit": 5, "X-RateLimit-Remaining": 4, "X-RateLimit-Reset": 1798397045 }
  }
}
```

The sixth is denied and says when to retry:

```json
{
  "success": true,
  "data": {
    "decision": "deny",
    "remaining": 0,
    "retry_after_ms": 916,
    "matched_rule": { "rule_name": "login-burst", "max_tokens": 5, "remaining": 0, "retry_after_ms": 916 },
    "rules_evaluated": 1,
    "rate_limit_headers": { "X-RateLimit-Limit": 5, "X-RateLimit-Remaining": 0, "X-RateLimit-Reset": 1798397046, "Retry-After": 1 }
  }
}
```

A request that matches no rule is allowed, with `matched_rule: null`.

## Using it from your API

Call the check before you handle a request, and return `429` when the answer is `deny`. A minimal Express middleware:

```js
async function rateLimit(req, res, next) {
  try {
    const response = await fetch('http://localhost:3000/v1/limit/check', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': process.env.RATE_LIMITER_KEY,
      },
      body: JSON.stringify({
        route: req.path,
        method: req.method,
        source_ip: req.ip,
        user_id: req.user?.id,
      }),
    });
    const { data } = await response.json();

    res.set(data.rate_limit_headers);
    if (data.decision === 'deny') {
      return res.status(429).json({ error: 'Too many requests' });
    }
  } catch {
    // If the limiter is unreachable, let the request through.
  }
  next();
}
```

## Rules

| Field | Meaning | Default |
| --- | --- | --- |
| `name` | A label, unique within the project | required |
| `routePattern` | Route to match. Globs are supported, and `*` matches every route | `*` |
| `httpMethod` | `GET`, `POST` and so on, or `ANY` | `ANY` |
| `matchSource` | Who gets a bucket: `ip`, `user_id`, `ip_user` (one per pair) or `global` | `ip` |
| `maxTokens` | Bucket size: the largest burst allowed | required |
| `refillRate` | Tokens added per interval | required |
| `refillIntervalMs` | Length of one interval, in milliseconds | required |
| `priority` | Order in which rules are loaded | `0` |
| `isEnabled` | Turn the rule on or off | `true` |

A rule that limits by `user_id` or `ip_user` is skipped for requests that do not send a `user_id`.

## API

Routes marked JWT need `Authorization: Bearer <accessToken>`. The check route needs `X-Api-Key`.

| Method and route | Auth | What it does |
| --- | --- | --- |
| `POST /auth/register` | none | Create an account |
| `POST /auth/login` | none | Log in |
| `POST /auth/refresh` | refresh token | Get a new access token |
| `GET`, `PATCH /v1/users/me` | JWT | Read or update your profile |
| `POST`, `GET /v1/projects` | JWT | Create or list projects |
| `GET`, `PATCH`, `DELETE /v1/projects/:id` | JWT | Read, update or delete a project |
| `POST`, `GET /v1/projects/:projectId/keys` | JWT | Create or list API keys |
| `DELETE /v1/projects/:projectId/keys/:keyId` | JWT | Revoke a key |
| `POST /v1/projects/:projectId/keys/:keyId/rotate` | JWT | Replace a key with a new one |
| `POST`, `GET /v1/projects/:projectId/rules` | JWT | Create or list rules |
| `GET`, `PATCH`, `DELETE /v1/projects/:projectId/rules/:ruleId` | JWT | Read, update or delete a rule |
| `POST /v1/limit/check` | API key | Ask whether a request is allowed |
| `GET /health` | none | Status of Postgres and Redis |
| `GET /docs` | none | Swagger UI |

## Dashboard

The dashboard is a separate Next.js app in `frontend/`. The API already uses port 3000, so run the dashboard on another port:

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:3000 npm run dev -- -p 3001
```

Open `http://localhost:3001`, register, and create a project, a key and a rule from there.

## Configuration

| Variable | Meaning |
| --- | --- |
| `PORT` | Port the API listens on. Default `3000` |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Secrets used to sign login tokens |
| `JWT_ACCESS_EXPIRY`, `JWT_REFRESH_EXPIRY` | Token lifetimes, such as `15m` and `7d` |
| `NEXT_PUBLIC_API_URL` | Dashboard only: where the API is |

## Deployment

The `Dockerfile` builds the API and applies database migrations when the container starts. `railway.toml` and `frontend/railway.toml` hold the Railway settings for the API and the dashboard.

To run a production build without Docker:

```bash
npm run build
npm run start:prod
```

## Project layout

```
src/
  limit-check/   the check endpoint, rule matching, and the token bucket script
  rules/         rule management and the in-memory rules cache
  api-keys/      key creation, hashing, rotation, and the API key guard
  projects/      projects
  auth/, users/  accounts, login and refresh tokens
  redis/, prisma/, health/, common/
prisma/          database schema and migrations
frontend/        the Next.js dashboard
```

## Known limitations

- **A denied request still spends tokens in other matching rules.** Each rule's bucket is checked on its own, so when one rule denies a request, the others have already taken a token for it.
- **The clock comes from the API server.** The current time is passed into the Lua script, so several API servers with slightly different clocks can disagree. Using the Redis `TIME` command inside the script would fix this.
- **Rule changes can take up to 30 seconds to apply** when more than one API server is running, because each server caches rules in memory.
- **There are no automated tests yet.**
