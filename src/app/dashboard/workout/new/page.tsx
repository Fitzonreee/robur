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

import { createWorkoutAction } from "./actions";

const TIME_FORMAT = "HH:mm";

export default function NewWorkoutPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState<Date>(() => new Date());
  const [startTime, setStartTime] = useState(() =>
    format(new Date(), TIME_FORMAT),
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
    const [hours, minutes] = startTime.split(":").map(Number);
    const start = set(startDate, {
      hours,
      minutes,
      seconds: 0,
      milliseconds: 0,
    });

    try {
      const result = await createWorkoutAction({ name, startedAt: start });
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
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">New workout</h1>

      <Card>
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Workout details</CardTitle>
            <CardDescription>Name your workout and set when it started.</CardDescription>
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
                        {format(startDate, "do MMM yyyy")}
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
              {submitting ? "Creating..." : "Create workout"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </main>
  );
}
