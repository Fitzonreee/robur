"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createWorkout } from "@/data/workouts";

const createWorkoutSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  startedAt: z.coerce.date(),
});

export async function createWorkoutAction(
  input: z.infer<typeof createWorkoutSchema>,
) {
  const parsed = createWorkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0].message };
  }

  await createWorkout(parsed.data);
  revalidatePath("/dashboard");
  // No redirect here: the client navigates after a successful result.
  return { success: true as const };
}
