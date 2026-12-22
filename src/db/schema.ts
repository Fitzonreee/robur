import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

/** Exercise catalog. Stored once; workouts reference it via workout_exercises. */
export const exercises = pgTable(
  'exercises',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    // Clerk user id. NULL = global/seeded exercise.
    userId: text('user_id'),
    name: text().notNull(),
    createdAt: timestamptz('created_at').defaultNow().notNull(),
    updatedAt: timestamptz('updated_at')
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('exercises_user_id_idx').on(t.userId)],
);

export const workouts = pgTable(
  'workouts',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    // Clerk user id.
    userId: text('user_id').notNull(),
    name: text(),
    startedAt: timestamptz('started_at').notNull(),
    completedAt: timestamptz('completed_at'),
    createdAt: timestamptz('created_at').defaultNow().notNull(),
    updatedAt: timestamptz('updated_at')
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('workouts_user_id_started_at_idx').on(t.userId, t.startedAt.desc())],
);

/** An exercise performed within a workout. */
export const workoutExercises = pgTable(
  'workout_exercises',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    workoutId: integer('workout_id')
      .notNull()
      .references(() => workouts.id, { onDelete: 'cascade' }),
    exerciseId: integer('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'restrict' }),
    // Position within the workout. Note: "order" is a reserved SQL word (Drizzle quotes it).
    order: integer().notNull(),
    createdAt: timestamptz('created_at').defaultNow().notNull(),
  },
  (t) => [
    unique('workout_exercises_workout_id_order_unq').on(t.workoutId, t.order),
    index('workout_exercises_exercise_id_idx').on(t.exerciseId),
  ],
);

export const sets = pgTable(
  'sets',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    workoutExerciseId: integer('workout_exercise_id')
      .notNull()
      .references(() => workoutExercises.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    reps: integer(),
    // Canonical unit is kg; convert to lb in the UI.
    weightKg: numeric('weight_kg', { precision: 6, scale: 2 }),
    isWarmup: boolean('is_warmup').default(false).notNull(),
    completedAt: timestamptz('completed_at'),
    createdAt: timestamptz('created_at').defaultNow().notNull(),
  },
  (t) => [
    unique('sets_workout_exercise_id_set_number_unq').on(t.workoutExerciseId, t.setNumber),
    check('sets_reps_nonnegative', sql`${t.reps} >= 0`),
    check('sets_weight_kg_nonnegative', sql`${t.weightKg} >= 0`),
  ],
);

export type Exercise = typeof exercises.$inferSelect;
export type NewExercise = typeof exercises.$inferInsert;
export type Workout = typeof workouts.$inferSelect;
export type NewWorkout = typeof workouts.$inferInsert;
export type WorkoutExercise = typeof workoutExercises.$inferSelect;
export type NewWorkoutExercise = typeof workoutExercises.$inferInsert;
export type WorkoutSet = typeof sets.$inferSelect;
export type NewWorkoutSet = typeof sets.$inferInsert;