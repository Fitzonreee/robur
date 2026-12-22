"use client";

import { useState, useTransition } from "react";
import { Trash2Icon } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { LoggedExercise } from "@/data/workout-exercises";
import { saveWeightUnit, type WeightUnit } from "@/lib/weight";

import { removeExerciseAction } from "./actions";
import { AddExercise } from "./add-exercise";
import { SetRow } from "./set-row";

const EMPTY_SET = { reps: null, weightKg: null, isWarmup: false };

function ExerciseCard({
  workoutId,
  exercise,
  unit,
}: {
  workoutId: number;
  exercise: LoggedExercise;
  unit: WeightUnit;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const lastSet = exercise.sets.at(-1);

  function remove() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await removeExerciseAction({
          workoutId,
          workoutExerciseId: exercise.id,
        });
        if (!result.success) setError(result.error);
      } catch {
        setError("Something went wrong. Please try again.");
      }
      setOpen(false);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{exercise.name}</CardTitle>
        <CardAction>
          <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger
              render={
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${exercise.name}`}
                />
              }
            >
              <Trash2Icon />
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {exercise.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This also deletes its sets from this workout.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={pending}
                  onClick={remove}
                >
                  {pending ? "Removing..." : "Remove"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Set</TableHead>
              <TableHead>Reps</TableHead>
              <TableHead>Weight ({unit})</TableHead>
              <TableHead>Warmup</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {exercise.sets.map((set, index) => (
              <SetRow
                // Remount when the unit or stored values change, so the inputs
                // show the converted, rounded values.
                key={`${set.id}-${unit}-${set.reps}-${set.weightKg}-${set.isWarmup}`}
                workoutId={workoutId}
                workoutExerciseId={exercise.id}
                setId={set.id}
                number={index + 1}
                unit={unit}
                initial={set}
              />
            ))}
            <SetRow
              // Remount after an add so it is prefilled from the new last set.
              key={`new-${lastSet?.id}-${unit}`}
              workoutId={workoutId}
              workoutExerciseId={exercise.id}
              number={exercise.sets.length + 1}
              unit={unit}
              initial={lastSet ?? EMPTY_SET}
            />
          </TableBody>
        </Table>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function WorkoutLog({
  workoutId,
  loggedExercises,
  exercises,
  initialUnit,
}: {
  workoutId: number;
  loggedExercises: LoggedExercise[];
  exercises: { id: number; name: string }[];
  initialUnit: WeightUnit;
}) {
  const [unit, setUnit] = useState(initialUnit);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Exercises</h2>
        <ToggleGroup
          aria-label="Weight unit"
          variant="outline"
          spacing={0}
          value={[unit]}
          onValueChange={(value) => {
            // Empty when the active unit is pressed again.
            const next = value[0] as WeightUnit | undefined;
            if (!next) return;
            setUnit(next);
            saveWeightUnit(next);
          }}
        >
          <ToggleGroupItem value="kg">kg</ToggleGroupItem>
          <ToggleGroupItem value="lb">lb</ToggleGroupItem>
        </ToggleGroup>
      </div>

      {loggedExercises.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No exercises logged yet.
        </p>
      )}
      {loggedExercises.map((exercise) => (
        <ExerciseCard
          key={exercise.id}
          workoutId={workoutId}
          exercise={exercise}
          unit={unit}
        />
      ))}

      <AddExercise workoutId={workoutId} exercises={exercises} />
    </section>
  );
}
