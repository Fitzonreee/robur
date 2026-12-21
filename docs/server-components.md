# Server Components Standards

These standards apply to ALL server components in this project (pages, layouts, and any async component without `"use client"`). They are non-negotiable.

## 1. `params` MUST be awaited

This is a Next.js 16 project. In Next.js 16, **`params` is a `Promise`** and MUST be awaited. Synchronous access is not supported.

This applies to every place `params` is provided:

- `page.tsx`
- `layout.tsx`
- `route.ts` handlers
- `generateMetadata`
- `generateStaticParams`-adjacent helpers that receive `params`

Rules:

- The component MUST be `async`.
- `params` MUST be typed as a `Promise<...>`.
- `params` MUST be awaited (`await params`) before any property is read. Never access `params.id` directly.
- Do NOT use `React.use(params)` in server components. Use `await`.

### Example

```tsx
// src/app/dashboard/workout/[workoutId]/page.tsx
export default async function EditWorkoutPage({
  params,
}: {
  params: Promise<{ workoutId: string }>;
}) {
  const { workoutId } = await params;

  // ...fetch via a /data helper and render
}
```

Using the globally available `PageProps` helper is also acceptable:

```tsx
export default async function Page(props: PageProps<"/dashboard/workout/[workoutId]">) {
  const { workoutId } = await props.params;
}
```

### Wrong

```tsx
// ❌ params is a Promise — this reads from the Promise, not the values
export default async function Page({ params }: { params: { workoutId: string } }) {
  const id = params.workoutId;
}
```

## 2. `searchParams` MUST also be awaited

`searchParams` is likewise a `Promise` in Next.js 16 and follows the same rules: type it as a `Promise<...>`, make the component `async`, and `await` it before reading values.

```tsx
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
}
```

## 3. Validate param values

`params` values are untrusted user input. After awaiting, validate/parse them (e.g. confirm an id is numeric, or a date matches the expected format) before passing them to a `/data` helper. Call `notFound()` from `next/navigation` when the value is invalid or the record does not exist.

Params MUST NOT be used to determine which user's data is accessed. See `docs/data-fetching.md` and `docs/auth.md`.

## 4. Other server component rules

- Server components fetch data by calling `/data` helpers directly (see `docs/data-fetching.md`).
- Do NOT pass `params` (the Promise) into client components. Await it in the server component and pass plain values as props.
- Server components MUST NOT use hooks like `useState`/`useEffect`, or browser-only APIs. Move interactivity into a small `"use client"` component.
