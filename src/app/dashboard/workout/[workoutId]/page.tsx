import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { getExercises } from "@/data/exercises";
import { getWorkoutExercises } from "@/data/workout-exercises";
import { getWorkout } from "@/data/workouts";
import { WEIGHT_UNIT_COOKIE } from "@/lib/weight";

import { EditWorkoutForm } from "./edit-workout-form";
import { WorkoutLog } from "./workout-log";

export default async function EditWorkoutPage({
  params,
}: {
  params: Promise<{ workoutId: string }>;
}) {
  const { workoutId } = await params;
  const id = Number(workoutId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const workout = await getWorkout(id);
  if (!workout) notFound();

  const [loggedExercises, exercises, cookieStore] = await Promise.all([
    getWorkoutExercises(id),
    getExercises(),
    cookies(),
  ]);
  const unit =
    cookieStore.get(WEIGHT_UNIT_COOKIE)?.value === "kg" ? "kg" : "lb";

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Edit workout</h1>
      <EditWorkoutForm
        workoutId={workout.id}
        initialName={workout.name ?? ""}
        initialStartedAt={workout.startedAt}
        initialCompletedAt={workout.completedAt}
      />
      <WorkoutLog
        workoutId={workout.id}
        loggedExercises={loggedExercises}
        exercises={exercises}
        initialUnit={unit}
      />
    </main>
  );
}
