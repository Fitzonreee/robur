"use client";

import { useState, useTransition } from "react";
import { PlusIcon, SaveIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import { fromKg, toKg, type WeightUnit } from "@/lib/weight";

import { addSetAction, deleteSetAction, updateSetAction } from "./actions";

type SetValues = {
  reps: number | null;
  weightKg: number | null;
  isWarmup: boolean;
};

/** An existing set (`setId`), or the blank row that adds one. */
export function SetRow({
  workoutId,
  workoutExerciseId,
  setId,
  number,
  unit,
  initial,
}: {
  workoutId: number;
  workoutExerciseId: number;
  setId?: number;
  number: number;
  unit: WeightUnit;
  initial: SetValues;
}) {
  const initialReps = initial.reps?.toString() ?? "";
  const initialWeight =
    initial.weightKg === null ? "" : String(fromKg(initial.weightKg, unit));

  const [reps, setReps] = useState(initialReps);
  const [weight, setWeight] = useState(initialWeight);
  const [isWarmup, setIsWarmup] = useState(initial.isWarmup);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isNew = setId === undefined;
  const dirty =
    reps !== initialReps ||
    weight !== initialWeight ||
    isWarmup !== initial.isWarmup;
  const label = `set ${number}`;

  function run(action: () => Promise<{ success: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.success) setError(result.error ?? "Something went wrong.");
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  function save() {
    if (pending) return;
    const values = {
      reps: reps === "" ? null : Number(reps),
      // An untouched weight keeps its stored value, so converting between
      // units never changes it.
      weightKg:
        weight === initialWeight
          ? initial.weightKg
          : weight === ""
            ? null
            : toKg(Number(weight), unit),
      isWarmup,
    };
    run(() =>
      setId === undefined
        ? addSetAction({ workoutId, workoutExerciseId, values })
        : updateSetAction({ workoutId, setId, values }),
    );
  }

  function saveOnEnter(e: React.KeyboardEvent) {
    if (e.key === "Enter") save();
  }

  return (
    <>
      <TableRow>
        <TableCell className="text-muted-foreground">{number}</TableCell>
        <TableCell>
          <Input
            aria-label={`Reps for ${label}`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            className="w-20"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            onKeyDown={saveOnEnter}
          />
        </TableCell>
        <TableCell>
          <Input
            aria-label={`Weight in ${unit} for ${label}`}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            className="w-24"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onKeyDown={saveOnEnter}
          />
        </TableCell>
        <TableCell>
          <Checkbox
            aria-label={`Warmup ${label}`}
            checked={isWarmup}
            onCheckedChange={setIsWarmup}
          />
        </TableCell>
        <TableCell>
          <div className="flex justify-end gap-1">
            <Button
              type="button"
              size="icon"
              variant={isNew ? "default" : "outline"}
              aria-label={isNew ? `Add ${label}` : `Save ${label}`}
              disabled={pending || (!isNew && !dirty)}
              onClick={save}
            >
              {isNew ? <PlusIcon /> : <SaveIcon />}
            </Button>
            {setId !== undefined && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Delete ${label}`}
                disabled={pending}
                onClick={() =>
                  run(() => deleteSetAction({ workoutId, setId }))
                }
              >
                <Trash2Icon />
              </Button>
            )}
          </div>
        </TableCell>
      </TableRow>
      {error && (
        <TableRow>
          <TableCell colSpan={5}>
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
