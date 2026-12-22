import { and, asc, eq, inArray, isNull, max, or } from "drizzle-orm";

import { db } from "@/db";
import { exercises, sets, workoutExercises, workouts } from "@/db/schema";

import { requireUserId } from "./require-user-id";

type SetValues = {
  reps: number | null;
  weightKg: number | null;
  isWarmup: boolean;
};

/** Subquery: ids of the workouts the user owns. */
function ownedWorkoutIds(userId: string) {
  return db
    .select({ id: workouts.id })
    .from(workouts)
    .where(eq(workouts.userId, userId));
}

/** Subquery: ids of the workout exercises the user owns. */
function ownedWorkoutExerciseIds(userId: string) {
  return db
    .select({ id: workoutExercises.id })
    .from(workoutExercises)
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .where(eq(workouts.userId, userId));
}

// Drizzle reads and writes `numeric` columns as strings.
function toColumns({ weightKg, ...values }: SetValues) {
  return { ...values, weightKg: weightKg?.toFixed(2) ?? null };
}

/** A workout's exercises in order, each with its sets. */
export async function getWorkoutExercises(workoutId: number) {
  const userId = await requireUserId();

  const rows = await db
    .select({
      id: workoutExercises.id,
      name: exercises.name,
      setId: sets.id,
      reps: sets.reps,
      weightKg: sets.weightKg,
      isWarmup: sets.isWarmup,
    })
    .from(workoutExercises)
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .innerJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .leftJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        eq(workoutExercises.workoutId, workoutId),
        eq(workouts.userId, userId),
      ),
    )
    .orderBy(asc(workoutExercises.order), asc(sets.setNumber));

  const byId = new Map<
    number,
    { id: number; name: string; sets: ({ id: number } & SetValues)[] }
  >();
  for (const row of rows) {
    let entry = byId.get(row.id);
    if (!entry) {
      entry = { id: row.id, name: row.name, sets: [] };
      byId.set(row.id, entry);
    }
    // Null when the exercise has no sets yet (left join).
    if (row.setId !== null) {
      entry.sets.push({
        id: row.setId,
        reps: row.reps,
        weightKg: row.weightKg === null ? null : Number(row.weightKg),
        isWarmup: row.isWarmup ?? false,
      });
    }
  }
  return [...byId.values()];
}

export type LoggedExercise = Awaited<
  ReturnType<typeof getWorkoutExercises>
>[number];

export async function addExerciseToWorkout(
  workoutId: number,
  exerciseId: number,
) {
  const userId = await requireUserId();

  const [workout] = await db
    .select({ id: workouts.id })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)));
  const [exercise] = await db
    .select({ id: exercises.id })
    .from(exercises)
    .where(
      and(
        eq(exercises.id, exerciseId),
        or(isNull(exercises.userId), eq(exercises.userId, userId)),
      ),
    );
  if (!workout || !exercise) return null;

  const [last] = await db
    .select({ order: max(workoutExercises.order) })
    .from(workoutExercises)
    .where(eq(workoutExercises.workoutId, workoutId));

  const [added] = await db
    .insert(workoutExercises)
    .values({ workoutId, exerciseId, order: (last.order ?? 0) + 1 })
    .returning();
  return added;
}

export async function removeWorkoutExercise(id: number) {
  const userId = await requireUserId();

  const [removed] = await db
    .delete(workoutExercises)
    .where(
      and(
        eq(workoutExercises.id, id),
        inArray(workoutExercises.workoutId, ownedWorkoutIds(userId)),
      ),
    )
    .returning();
  return removed ?? null;
}

export async function addSet(workoutExerciseId: number, values: SetValues) {
  const userId = await requireUserId();

  const [owned] = await db
    .select({ id: workoutExercises.id })
    .from(workoutExercises)
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .where(
      and(
        eq(workoutExercises.id, workoutExerciseId),
        eq(workouts.userId, userId),
      ),
    );
  if (!owned) return null;

  const [last] = await db
    .select({ setNumber: max(sets.setNumber) })
    .from(sets)
    .where(eq(sets.workoutExerciseId, workoutExerciseId));

  const [added] = await db
    .insert(sets)
    .values({
      ...toColumns(values),
      workoutExerciseId,
      setNumber: (last.setNumber ?? 0) + 1,
    })
    .returning();
  return added;
}

export async function updateSet(setId: number, values: SetValues) {
  const userId = await requireUserId();

  const [updated] = await db
    .update(sets)
    .set(toColumns(values))
    .where(
      and(
        eq(sets.id, setId),
        inArray(sets.workoutExerciseId, ownedWorkoutExerciseIds(userId)),
      ),
    )
    .returning();
  return updated ?? null;
}

export async function deleteSet(setId: number) {
  const userId = await requireUserId();

  const [deleted] = await db
    .delete(sets)
    .where(
      and(
        eq(sets.id, setId),
        inArray(sets.workoutExerciseId, ownedWorkoutExerciseIds(userId)),
      ),
    )
    .returning();
  return deleted ?? null;
}
