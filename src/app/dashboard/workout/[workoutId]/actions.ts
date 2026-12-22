"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { findOrCreateExercise } from "@/data/exercises";
import {
  addExerciseToWorkout,
  addSet,
  deleteSet,
  removeWorkoutExercise,
  updateSet,
} from "@/data/workout-exercises";
import { getWorkout, updateWorkout } from "@/data/workouts";

const updateWorkoutSchema = z
  .object({
    workoutId: z.number().int().positive(),
    name: z.string().trim().min(1, "Name is required").max(100),
    startedAt: z.coerce.date(),
    completedAt: z.coerce.date().nullable(),
  })
  .refine((v) => !v.completedAt || v.completedAt >= v.startedAt, {
    message: "Completed time cannot be before the start time",
    path: ["completedAt"],
  });

export async function updateWorkoutAction(
  input: z.infer<typeof updateWorkoutSchema>,
) {
  const parsed = updateWorkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0].message };
  }

  const { workoutId, ...values } = parsed.data;
  const workout = await updateWorkout(workoutId, values);
  if (!workout) {
    return { success: false as const, error: "Workout not found" };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/workout/${workoutId}`);
  // No redirect here: the client navigates after a successful result.
  return { success: true as const };
}

const id = z.number().int().positive();

const setValuesSchema = z
  .object({
    reps: z
      .number("Reps must be a number")
      .int("Reps must be a whole number")
      .min(0, "Reps cannot be negative")
      .max(1000, "Reps cannot be more than 1000")
      .nullable(),
    weightKg: z
      .number("Weight must be a number")
      .min(0, "Weight cannot be negative")
      .max(2000, "Weight is too large")
      .nullable(),
    isWarmup: z.boolean(),
  })
  .refine((v) => v.reps !== null || v.weightKg !== null, {
    message: "Enter reps or a weight",
  });

const addExerciseSchema = z.union([
  z.object({ workoutId: id, exerciseId: id }),
  z.object({
    workoutId: id,
    name: z.string().trim().min(1, "Name is required").max(100),
  }),
]);
const removeExerciseSchema = z.object({
  workoutId: id,
  workoutExerciseId: id,
});
const addSetSchema = z.object({
  workoutId: id,
  workoutExerciseId: id,
  values: setValuesSchema,
});
const updateSetSchema = z.object({
  workoutId: id,
  setId: id,
  values: setValuesSchema,
});
const deleteSetSchema = z.object({ workoutId: id, setId: id });

function failure(error: string) {
  return { success: false as const, error };
}

/** Two adds at once can pick the same position (Postgres error 23505). */
function isUniqueViolation(error: unknown) {
  const { code, cause } = error as { code?: string; cause?: { code?: string } };
  return code === "23505" || cause?.code === "23505";
}

function revalidateWorkout(workoutId: number) {
  revalidatePath(`/dashboard/workout/${workoutId}`);
}

export async function addExerciseAction(
  input: z.infer<typeof addExerciseSchema>,
) {
  const parsed = addExerciseSchema.safeParse(input);
  if (!parsed.success) return failure("Choose or name an exercise");
  const data = parsed.data;

  // Checked first so a bad workout id cannot leave a new exercise behind.
  if (!(await getWorkout(data.workoutId))) return failure("Workout not found");

  const exerciseId =
    "exerciseId" in data
      ? data.exerciseId
      : (await findOrCreateExercise(data.name)).id;

  try {
    const added = await addExerciseToWorkout(data.workoutId, exerciseId);
    if (!added) return failure("Exercise not found");
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return failure("Could not add the exercise. Please try again.");
  }

  revalidateWorkout(data.workoutId);
  revalidatePath("/dashboard");
  return { success: true as const };
}

export async function removeExerciseAction(
  input: z.infer<typeof removeExerciseSchema>,
) {
  const parsed = removeExerciseSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues[0].message);

  const removed = await removeWorkoutExercise(parsed.data.workoutExerciseId);
  if (!removed) return failure("Exercise not found");

  revalidateWorkout(parsed.data.workoutId);
  revalidatePath("/dashboard");
  return { success: true as const };
}

export async function addSetAction(input: z.infer<typeof addSetSchema>) {
  const parsed = addSetSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  const { workoutId, workoutExerciseId, values } = parsed.data;

  try {
    const added = await addSet(workoutExerciseId, values);
    if (!added) return failure("Exercise not found");
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return failure("Could not add the set. Please try again.");
  }

  revalidateWorkout(workoutId);
  return { success: true as const };
}

export async function updateSetAction(input: z.infer<typeof updateSetSchema>) {
  const parsed = updateSetSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  const { workoutId, setId, values } = parsed.data;

  const updated = await updateSet(setId, values);
  if (!updated) return failure("Set not found");

  revalidateWorkout(workoutId);
  return { success: true as const };
}

export async function deleteSetAction(input: z.infer<typeof deleteSetSchema>) {
  const parsed = deleteSetSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues[0].message);

  const deleted = await deleteSet(parsed.data.setId);
  if (!deleted) return failure("Set not found");

  revalidateWorkout(parsed.data.workoutId);
  return { success: true as const };
}
