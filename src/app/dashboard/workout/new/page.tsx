"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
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

import { createWorkoutAction } from "./actions";

const DATETIME_LOCAL_FORMAT = "yyyy-MM-dd'T'HH:mm";

export default function NewWorkoutPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [startedAt, setStartedAt] = useState(() =>
    format(new Date(), DATETIME_LOCAL_FORMAT),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const start = new Date(startedAt);
    if (Number.isNaN(start.getTime())) {
      setError("Start time is invalid");
      setSubmitting(false);
      return;
    }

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
              <Label htmlFor="startedAt">Started at</Label>
              <Input
                id="startedAt"
                type="datetime-local"
                value={startedAt}
                onChange={(e) => setStartedAt(e.target.value)}
                required
              />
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
