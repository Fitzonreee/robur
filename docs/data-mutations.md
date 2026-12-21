# Data Mutations Standards

These standards apply to ALL data mutations (create, update, delete) throughout this project. They are non-negotiable. For reading data, see `docs/data-fetching.md`. For auth, see `docs/auth.md`.

## 1. Mutations live in `/data` helpers

**ALL database mutations MUST be done via helper functions within the `/data` directory** (`src/data/`, via the `@/data/*` alias). These helpers wrap the database calls made with Drizzle ORM.

- Server actions and components MUST NOT call `db` directly. They call a `/data` helper.
- Helpers MUST use the **Drizzle ORM** query builder (`db` from `@/db`, tables from `@/db/schema`): `db.insert`, `db.update`, `db.delete`.
- **DO NOT USE RAW SQL.** No `db.execute(sql\`...\`)`, no hand-written query strings, no other database clients.
- Organize helpers by domain, alongside the read helpers, e.g. `src/data/workouts.ts`.
- Helpers MUST resolve the user id themselves via Clerk `auth()` and scope every write by it. Do NOT accept a user id as a parameter. Updates and deletes MUST filter on both the record id AND the user id. See `docs/data-fetching.md` section 3 and `docs/auth.md`.

## 2. Mutations happen ONLY in server actions

**ALL data mutations MUST be done via Server Actions** (`"use server"`).

Mutations MUST NOT be done via:

- route handlers (`route.ts` / `app/api/*`)
- client components talking to the database or an API directly
- any other mechanism

## 3. Server actions live in colocated `actions.ts` files

- Server actions MUST live in a file named **`actions.ts`**, colocated with the route or feature that uses them (e.g. `src/app/dashboard/actions.ts`, `src/app/dashboard/workout/[workoutId]/actions.ts`).
- Each `actions.ts` starts with the `"use server"` directive.
- Do NOT define server actions inline in components or in files with any other name.
- An action's job is: validate input, call a `/data` helper, then revalidate. Never redirect (see section 7). Keep database logic out of `actions.ts`.

## 4. Action parameters MUST be typed, and MUST NOT be `FormData`

- Every parameter of a server action MUST have an explicit TypeScript type.
- **Do NOT use `FormData` as a parameter type.** Actions take plain, typed objects or values.
- Client components read their form state and call the action with a typed object, e.g. `await createWorkout({ name, startedAt })`.
- Do not use `any` or `unknown` as the declared parameter type. Derive the type from the Zod schema (see below).

## 5. ALL server actions MUST validate arguments with Zod

**Every server action MUST validate the arguments passed to it with [Zod](https://zod.dev).** TypeScript types are erased at runtime and server actions are public HTTP endpoints, so the client cannot be trusted to send what the types say.

- Define a Zod schema for each action's input in the same `actions.ts`, and call `.safeParse()` (or `.parse()`) on the arguments BEFORE doing anything else.
- Derive the parameter type from the schema with `z.infer<typeof schema>`. One source of truth.
- Only the validated output (`result.data`) may be passed on to a `/data` helper.
- Validate ids, strings (min/max length), numbers (int, positive, bounds), dates, and enums. Do not accept unbounded input.
- Do not pass a user id in the arguments. The user is resolved from the Clerk session inside the `/data` helper.

## 6. Return values and errors

- Actions return a small serializable result, e.g. `{ success: true }` or `{ success: false, error: string }`. Return validation failures instead of throwing so the client can show them.
- Unauthenticated users: throw (or redirect). Never fall back to unscoped data.
- After a successful mutation, call `revalidatePath` (from `next/cache`) for the affected route. Do NOT call `redirect` (see section 7).

## 7. NO `redirect()` in server actions

**Server actions MUST NOT call `redirect()`** (from `next/navigation`), nor `permanentRedirect()`.

- Redirects MUST be done client side, after the call to the server action resolves.
- The action returns its result (e.g. `{ success: true }`). The client component checks it and navigates with `router.push` (from `useRouter` in `next/navigation`), and only on success.
- Failures are returned as `{ success: false, error }`, not redirected, so the client can show the error and stay on the page.
- Unauthenticated users are the one case handled in the action by throwing (section 6), not by redirecting. Route protection in `src/proxy.ts` handles the sign-in redirect.

```tsx
"use client";

const router = useRouter();

const result = await createWorkoutAction({ name, startedAt });
if (!result.success) {
  setError(result.error);
  return;
}
router.push("/dashboard");
```

## Example

```ts
// src/data/workouts.ts
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { workouts } from "@/db/schema";

async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

export async function createWorkout(values: { name: string; startedAt: Date }) {
  const userId = await requireUserId();
  const [workout] = await db
    .insert(workouts)
    .values({ ...values, userId })
    .returning();
  return workout;
}

export async function deleteWorkout(id: number) {
  const userId = await requireUserId();
  await db
    .delete(workouts)
    .where(and(eq(workouts.id, id), eq(workouts.userId, userId)));
}
```

```ts
// src/app/dashboard/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createWorkout as insertWorkout } from "@/data/workouts";

const createWorkoutSchema = z.object({
  name: z.string().trim().min(1).max(100),
  startedAt: z.coerce.date(),
});

export async function createWorkoutAction(
  input: z.infer<typeof createWorkoutSchema>,
) {
  const parsed = createWorkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0].message };
  }

  await insertWorkout(parsed.data);
  revalidatePath("/dashboard");
  return { success: true as const };
}
```

```tsx
// client component calling the action with a typed object (NOT FormData)
"use client";

import { createWorkoutAction } from "./actions";

// ...
const result = await createWorkoutAction({ name, startedAt });
```
