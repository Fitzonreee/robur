import { asc, eq, isNull, or } from "drizzle-orm";

import { db } from "@/db";
import { exercises } from "@/db/schema";

import { requireUserId } from "./require-user-id";

/** Global exercises plus the current user's own. */
export async function getExercises() {
  const userId = await requireUserId();

  return db
    .select({ id: exercises.id, name: exercises.name })
    .from(exercises)
    .where(or(isNull(exercises.userId), eq(exercises.userId, userId)))
    .orderBy(asc(exercises.name));
}

/** Reuses a visible exercise with the same name (ignoring case). */
export async function findOrCreateExercise(name: string) {
  const userId = await requireUserId();

  const wanted = name.toLowerCase();
  const existing = (await getExercises()).find(
    (e) => e.name.toLowerCase() === wanted,
  );
  if (existing) return existing;

  const [exercise] = await db
    .insert(exercises)
    .values({ name, userId })
    .returning({ id: exercises.id, name: exercises.name });
  return exercise;
}
