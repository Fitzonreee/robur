import Link from "next/link";
import {
  addDays,
  differenceInMinutes,
  format,
  isValid,
  parse,
  startOfDay,
  subDays,
} from "date-fns";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DumbbellIcon,
  PlusIcon,
} from "lucide-react";

import { DatePicker } from "@/components/date-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getWorkoutsForDay } from "@/data/workouts";

const DATE_PARAM_FORMAT = "yyyy-MM-dd";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: dateParam } = await searchParams;
  const parsed = dateParam
    ? parse(dateParam, DATE_PARAM_FORMAT, new Date())
    : null;
  const date = startOfDay(parsed && isValid(parsed) ? parsed : new Date());

  const workouts = await getWorkoutsForDay(date, addDays(date, 1));

  const prevHref = `/dashboard?date=${format(subDays(date, 1), DATE_PARAM_FORMAT)}`;
  const nextHref = `/dashboard?date=${format(addDays(date, 1), DATE_PARAM_FORMAT)}`;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            nativeButton={false}
            render={<Link href={prevHref} aria-label="Previous day" />}
          >
            <ChevronLeftIcon />
          </Button>
          <DatePicker date={date} />
          <Button
            variant="outline"
            size="icon"
            nativeButton={false}
            render={<Link href={nextHref} aria-label="Next day" />}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <CardTitle>Workouts</CardTitle>
            <CardDescription>
              Logged on {format(date, "do MMM yyyy")}
            </CardDescription>
          </div>
          <Button
            nativeButton={false}
            render={<Link href="/dashboard/workout/new" />}
          >
            <PlusIcon />
            New workout
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {workouts.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No workouts logged on this date.
            </p>
          )}
          {workouts.map((w) => (
            <Link
              key={w.id}
              href={`/dashboard/workout/${w.id}`}
              className="flex items-center justify-between gap-4 rounded-lg border p-4 transition-colors hover:bg-muted"
            >
              <div className="flex items-center gap-3">
                <DumbbellIcon className="size-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{w.name ?? "Untitled workout"}</p>
                  <p className="text-sm text-muted-foreground">
                    {w.exerciseCount}{" "}
                    {w.exerciseCount === 1 ? "exercise" : "exercises"}
                    {w.completedAt &&
                      ` · ${differenceInMinutes(w.completedAt, w.startedAt)} min`}
                  </p>
                </div>
              </div>
              <Badge variant={w.completedAt ? "default" : "secondary"}>
                {w.completedAt ? "Completed" : "In progress"}
              </Badge>
            </Link>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}
