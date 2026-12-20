# Data Fetching Standards

These standards apply to ALL data fetching throughout this project. They are non-negotiable.

## 1. Server components ONLY

**ALL data fetching in this app MUST be done via server components.** This is incredibly important.

Data MUST NOT be fetched:

- via route handlers (`route.ts` / `app/api/*`)
- via client components (`"use client"`), including `useEffect`, SWR, React Query, or `fetch` on the client
- via any other mechanism

If a page needs data, the server component (the page or a server component beneath it) calls a helper from `/data` directly and passes the result down to client components as props where needed.

Client components may receive data as props. They must never fetch it.

## 2. Database queries live in `/data` helpers

**ALL database queries MUST be done via helper functions within the `/data` directory** (`src/data/`, via the `@/data/*` alias).

- Server components call these helpers. They must not query `db` directly.
- Helpers MUST use the **Drizzle ORM** query builder (`db` from `@/db`, tables from `@/db/schema`).
- **DO NOT USE RAW SQL.** No `db.execute(sql\`...\`)`, no hand-written query strings, no other database clients. Drizzle operators (`eq`, `and`, `desc`, etc.) are fine.
- Organize helpers by domain, e.g. `src/data/workouts.ts`, `src/data/exercises.ts`.

## 3. Users can ONLY access their own data

**A logged-in user MUST ONLY be able to access their own data. They MUST NOT be able to access any other user's data.** This is incredibly important.

- Every helper that reads or writes user-owned data MUST scope the query by the current user's id (the `userId` column, which holds the Clerk user id).
- Get the user id from the Clerk session on the server (`auth()` from `@clerk/nextjs/server`) inside the helper. Do NOT accept the user id as a parameter from callers, and never trust a user id from URL params, search params, form data, or any client input.
- If there is no authenticated user, throw or redirect. Never fall back to returning unscoped data.
- When fetching a single record by id (e.g. a workout), the query MUST filter on both the record id AND the user id, so guessing another user's ids returns nothing.
- Tables that are only reachable through a parent (e.g. workout exercises/sets) MUST be joined to or filtered through the parent's `userId`.
- Global/seeded rows (e.g. `exercises.userId IS NULL`) may be read by everyone but never modified by users.

### Example

```ts
// src/data/workouts.ts
import { auth } from "@clerk/nextjs/server";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { workouts } from "@/db/schema";

async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

export async function getWorkouts() {
  const userId = await requireUserId();
  return db
    .select()
    .from(workouts)
    .where(eq(workouts.userId, userId))
    .orderBy(desc(workouts.startedAt));
}

export async function getWorkout(id: number) {
  const userId = await requireUserId();
  const [workout] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.id, id), eq(workouts.userId, userId)));
  return workout ?? null;
}
```

```tsx
// src/app/dashboard/page.tsx (server component, no "use client")
import { getWorkouts } from "@/data/workouts";

export default async function DashboardPage() {
  const workouts = await getWorkouts();
  // render, passing data to client components as props if needed
}
```
