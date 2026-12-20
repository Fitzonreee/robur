"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, DumbbellIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// Placeholder data for UI only. Replace with real data fetching later.
const workouts = [
  { id: 1, name: "Upper Body Push", exercises: 5, duration: "55 min", status: "Completed" },
  { id: 2, name: "Evening Run", exercises: 1, duration: "32 min", status: "Completed" },
  { id: 3, name: "Mobility", exercises: 4, duration: "15 min", status: "In progress" },
];

export default function DashboardPage() {
  const [date, setDate] = useState<Date>(new Date());
  const [open, setOpen] = useState(false);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button variant="outline" className="w-full justify-start sm:w-56" />
            }
          >
            <CalendarIcon />
            {format(date, "do MMM yyyy")}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="single"
              selected={date}
              defaultMonth={date}
              onSelect={(d) => {
                if (d) setDate(d);
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workouts</CardTitle>
          <CardDescription>
            Logged on {format(date, "do MMM yyyy")}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {workouts.map((w) => (
            <div
              key={w.id}
              className="flex items-center justify-between gap-4 rounded-lg border p-4"
            >
              <div className="flex items-center gap-3">
                <DumbbellIcon className="size-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{w.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {w.exercises} {w.exercises === 1 ? "exercise" : "exercises"} · {w.duration}
                  </p>
                </div>
              </div>
              <Badge variant={w.status === "Completed" ? "default" : "secondary"}>
                {w.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}
