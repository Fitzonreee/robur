# Auth Coding Standards

These standards apply to ALL authentication and authorization code throughout this project. They are non-negotiable.

## 1. Clerk is the ONLY auth provider

**This app uses [Clerk](https://clerk.com) for ALL authentication** via `@clerk/nextjs`.

- Do NOT build custom auth: no hand-rolled sessions, JWTs, cookies, password handling, or login forms.
- Do NOT add other auth libraries (NextAuth/Auth.js, Better Auth, Supabase Auth, Neon Auth, etc.).
- Do NOT store passwords or credentials in the database. The Clerk user id (`userId`, a string such as `user_...`) is the only identity reference we store, on user-owned rows.
- Do NOT mirror Clerk user profile data (name, email, avatar) into our database. Read it from Clerk when needed.

## 2. Setup (already in place, do not duplicate)

| Concern             | Location                                      |
| ------------------- | --------------------------------------------- |
| Provider            | `<ClerkProvider>` in `src/app/layout.tsx`      |
| Request middleware  | `src/proxy.ts` (`clerkMiddleware()`)           |
| Sign-in page        | `src/app/sign-in/[[...sign-in]]/page.tsx`      |
| Sign-up page        | `src/app/sign-up/[[...sign-up]]/page.tsx`      |

- Next.js 16 uses `proxy.ts`, NOT `middleware.ts`. Do not create a `middleware.ts`.
- `ClerkProvider` is mounted once, in the root layout. Do not nest another.
- Keys live in `.env.local` (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`). Never commit them or hard-code them.

## 3. Use Clerk's prebuilt UI

- Use Clerk components for auth UI: `<SignIn />`, `<SignUp />`, `<SignInButton />`, `<SignUpButton />`, `<UserButton />`.
- Use `<Show when="signed-in">` / `<Show when="signed-out">` for conditional rendering. Do NOT use the older `<SignedIn>` / `<SignedOut>`.
- Do NOT build custom sign-in/sign-up flows with `useSignIn` / `useSignUp`. If Clerk's components need restyling, use Clerk's `appearance` prop.
- Clerk components are the one place auth UI is allowed to bypass the shadcn/ui-only rule in `docs/ui.md`.

## 4. Reading the current user (server only)

- Get the user on the server with `auth()` (for the id) or `currentUser()` (for profile data), both from `@clerk/nextjs/server`. Both are async: always `await` them.
- Prefer `auth()`. Only call `currentUser()` when profile fields are actually needed, as it makes an extra request.
- Do NOT use `useAuth` / `useUser` to gate data access or make security decisions. Client hooks are for UI only (e.g. showing a name). Never trust client-side auth state.
- Never accept a user id from URL params, search params, form data, headers, or any client input. The only source of truth is the Clerk session.

```ts
import { auth } from "@clerk/nextjs/server";

const { userId } = await auth();
if (!userId) throw new Error("Unauthorized");
```

## 5. Protecting routes

- Authenticated areas (e.g. `/dashboard`) MUST be protected in `src/proxy.ts` with `createRouteMatcher` and `auth.protect()`, so unauthenticated visitors are redirected to sign-in before anything renders.
- Public routes are the exception: the home page and the sign-in/sign-up pages.
- Route protection is a first line of defence, NOT a substitute for data-level checks. Every `/data` helper MUST still resolve the user id itself and scope its query by it (see `docs/data-fetching.md`).

```ts
// src/proxy.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) await auth.protect();
});
```

## 6. Authorization

- Every read or write of user-owned data MUST be scoped by the Clerk `userId` obtained server-side. A user may only ever access their own data.
- Mutations (Server Actions) MUST re-check the session themselves. Never assume the caller was already authenticated by the page that rendered the form.
- If there is no authenticated user, throw or redirect. Never fall back to unscoped data or a default user.
- Do not use Clerk roles, organizations, or billing unless the project explicitly adopts them first and this document is updated.

## 7. Redirects and secrets

- Redirect unauthenticated users to `/sign-in` and send signed-in users away from the sign-in/sign-up pages to `/dashboard`.
- `CLERK_SECRET_KEY` is server-only. Never prefix it with `NEXT_PUBLIC_` and never import server-only Clerk helpers into client components.
