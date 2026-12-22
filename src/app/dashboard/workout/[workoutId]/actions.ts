"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { updateWorkout } from "@/data/workouts";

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
