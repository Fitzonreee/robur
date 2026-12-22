# UI Coding Standards

These standards apply to all UI code throughout this project.

## Components: shadcn/ui only

**ONLY shadcn/ui components may be used for the UI in this project.**

**ABSOLUTELY NO custom components may be created.** Every piece of UI must be built by composing existing shadcn/ui components.

- Add components with the shadcn CLI: `npx shadcn@latest add <component>`. They are installed to `src/components/ui/` (see `components.json`).
- Do not hand-write new components, wrappers, or abstractions around shadcn/ui components, in `src/components/` or anywhere else.
- Do not use other component libraries (Material UI, Chakra, Radix primitives directly, etc.).
- If shadcn/ui has no component for a need, compose the closest shadcn/ui components, and use Tailwind utility classes for layout and spacing. Do not invent a new component.
- Do not hand-edit the generated files in `src/components/ui/` to add custom behaviour.
- Icons come from `lucide-react`, the project's configured icon library.

**Exceptions** (do not add others without approval):

- `src/components/date-picker.tsx` (`DatePicker`) is a client component that composes shadcn `Popover` and `Calendar` to navigate the dashboard by `?date=`. Server components cannot pass click handlers, so this needs client code.
- `src/app/dashboard/workout/[workoutId]/edit-workout-form.tsx` (`EditWorkoutForm`) is a client component colocated with the edit workout page. The page must fetch on the server (`docs/data-fetching.md`) and the form needs client state, so the form lives in its own client file that receives the workout as props and calls the server action.
- `workout-log.tsx` (`WorkoutLog`), `add-exercise.tsx` (`AddExercise`) and `set-row.tsx` (`SetRow`), colocated in `src/app/dashboard/workout/[workoutId]/`, are client components for logging exercises and sets. They need client state and call server actions.

## Date pickers

Date inputs in forms MUST use the shadcn/ui date picker pattern: a `Popover` containing a `Calendar` (`mode="single"`), triggered by an outline `Button` with a `CalendarIcon` that shows the selected date formatted as `"do MMM yyyy"`. Do not use `<input type="date">` or `type="datetime-local"`. Where a time is also needed, pair the date picker with a shadcn `Input type="time"`.

## Date formatting

All date formatting must use [date-fns](https://date-fns.org/). Do not use `toLocaleDateString`, `Intl.DateTimeFormat`, moment, dayjs, or manual string building.

Dates are formatted as the ordinal day, abbreviated month, and full year. Use the format string `"do MMM yyyy"`:

| Date              | Output        |
| ----------------- | ------------- |
| 1 September 2025  | `1st Sep 2025` |
| 2 August 2025     | `2nd Aug 2025` |
| 3 January 2026    | `3rd Jan 2026` |
| 4 June 2024       | `4th Jun 2024` |

```ts
import { format } from "date-fns";

format(new Date(2025, 8, 1), "do MMM yyyy"); // "1st Sep 2025"
```
