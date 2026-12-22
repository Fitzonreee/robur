"use client";

import { useState, useTransition } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

import { addExerciseAction } from "./actions";

/** `id: null` is the "create this name" option. */
type Option = { id: number | null; name: string };

export function AddExercise({
  workoutId,
  exercises,
}: {
  workoutId: number;
  exercises: { id: number; name: string }[];
}) {
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const name = query.trim();
  const exists = exercises.some(
    (e) => e.name.toLowerCase() === name.toLowerCase(),
  );
  const options: Option[] =
    name && !exists ? [...exercises, { id: null, name }] : exercises;

  function add(option: Option) {
    setError(null);
    setQuery("");
    startTransition(async () => {
      try {
        const result = await addExerciseAction(
          option.id === null
            ? { workoutId, name: option.name }
            : { workoutId, exerciseId: option.id },
        );
        if (!result.success) setError(result.error);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Combobox
        items={options}
        value={null}
        onValueChange={(option: Option | null) => {
          if (option) add(option);
        }}
        inputValue={query}
        onInputValueChange={(value, details) => {
          // Selecting an item would otherwise copy its name into the input.
          if (details.reason !== "item-press") setQuery(value);
        }}
        itemToStringLabel={(option: Option) => option.name}
        disabled={pending}
      >
        <ComboboxInput
          aria-label="Add exercise"
          placeholder={pending ? "Adding..." : "Add an exercise"}
          maxLength={100}
          disabled={pending}
          className="w-full"
        />
        <ComboboxContent>
          <ComboboxEmpty>Type a name to create an exercise.</ComboboxEmpty>
          <ComboboxList>
            {(option: Option) => (
              <ComboboxItem key={option.id ?? "new"} value={option}>
                {option.id === null ? `Create "${option.name}"` : option.name}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
