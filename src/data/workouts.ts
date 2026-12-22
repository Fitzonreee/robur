import { auth } from "@clerk/nextjs/server";
import { and, asc, count, eq, gte, lt } from "drizzle-orm";

import { db } from "@/db";
import { workoutExercises, workouts } from "@/db/schema";

async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  return userId;
}

/** Workouts for the current user that started within [dayStart, dayEnd). */
export async function getWorkoutsForDay(dayStart: Date, dayEnd: Date) {
  const userId = await requireUserId();

  return db
    .select({
      id: workouts.id,
      name: workouts.name,
      startedAt: workouts.startedAt,
      completedAt: workouts.completedAt,
      exerciseCount: count(workoutExercises.id),
    })
    .from(workouts)
    .leftJoin(workoutExercises, eq(workoutExercises.workoutId, workouts.id))
    .where(
      and(
        eq(workouts.userId, userId),
        gte(workouts.startedAt, dayStart),
        lt(workouts.startedAt, dayEnd),
      ),
    )
    .groupBy(workouts.id)
    .orderBy(asc(workouts.startedAt));
}

export async function createWorkout(values: {
  name: string | null;
  startedAt: Date;
}) {
  const userId = await requireUserId();

  const [workout] = await db
    .insert(workouts)
    .values({ ...values, userId })
    .returning();
  return workout;
}

export async function getWorkout(id: number) {
  const userId = await requireUserId();

  const [workout] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.id, id), eq(workouts.userId, userId)));
  return workout ?? null;
}

export async function updateWorkout(
  id: number,
  values: { name: string | null; startedAt: Date; completedAt: Date | null },
) {
  const userId = await requireUserId();

  const [workout] = await db
    .update(workouts)
    .set(values)
    .where(and(eq(workouts.id, id), eq(workouts.userId, userId)))
    .returning();
  return workout ?? null;
}
