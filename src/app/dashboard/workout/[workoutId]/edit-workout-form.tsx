"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, set } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { updateWorkoutAction } from "./actions";

const TIME_FORMAT = "HH:mm";

/** Combine a calendar date with an "HH:mm" time string. */
function combine(date: Date, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return set(date, { hours, minutes, seconds: 0, milliseconds: 0 });
}

export function EditWorkoutForm({
  workoutId,
  initialName,
  initialStartedAt,
  initialCompletedAt,
}: {
  workoutId: number;
  initialName: string;
  initialStartedAt: Date;
  initialCompletedAt: Date | null;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [startDate, setStartDate] = useState<Date>(initialStartedAt);
  const [startTime, setStartTime] = useState(() =>
    format(initialStartedAt, TIME_FORMAT),
  );
  const [endDate, setEndDate] = useState<Date | undefined>(
    initialCompletedAt ?? undefined,
  );
  const [endTime, setEndTime] = useState(() =>
    initialCompletedAt ? format(initialCompletedAt, TIME_FORMAT) : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    if (!startTime) {
      setError("Start time is required");
      setSubmitting(false);
      return;
    }
    const start = combine(startDate, startTime);
    const end = endDate ? combine(endDate, endTime || "00:00") : null;

    try {
      const result = await updateWorkoutAction({
        workoutId,
        name,
        startedAt: start,
        completedAt: end,
      });
      if (!result.success) {
        setError(result.error);
        setSubmitting(false);
        return;
      }
      router.push(`/dashboard?date=${format(start, "yyyy-MM-dd")}`);
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle>Workout details</CardTitle>
          <CardDescription>
            Update the name and times for this workout.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="Push day"
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="startDate">Started at</Label>
            <div className="flex gap-2">
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      id="startDate"
                      type="button"
                      variant="outline"
                      className="w-44 justify-start"
                    >
                      <CalendarIcon />
                      {startDate ? format(startDate, "do MMM yyyy") : "Pick a date"}
                    </Button>
                  }
                />
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    defaultMonth={startDate}
                    onSelect={(selected) => {
                      if (selected) setStartDate(selected);
                    }}
                  />
                </PopoverContent>
              </Popover>
              <Input
                aria-label="Started at time"
                type="time"
                className="w-32"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="endDate">Completed at (optional)</Label>
            <div className="flex gap-2">
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      id="endDate"
                      type="button"
                      variant="outline"
                      className="w-44 justify-start"
                    >
                      <CalendarIcon />
                      {endDate ? format(endDate, "do MMM yyyy") : "Pick a date"}
                    </Button>
                  }
                />
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    defaultMonth={endDate}
                    onSelect={(selected) => {
                      if (selected) setEndDate(selected);
                    }}
                  />
                </PopoverContent>
              </Popover>
              <Input
                aria-label="Completed at (optional) time"
                type="time"
                className="w-32"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                
              />
              {endDate && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEndDate(undefined);
                    setEndTime("");
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </CardContent>
        <CardFooter className="mt-4 justify-end gap-2">
          <Button
            variant="outline"
            type="button"
            nativeButton={false}
            render={<Link href="/dashboard" />}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : "Save changes"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
