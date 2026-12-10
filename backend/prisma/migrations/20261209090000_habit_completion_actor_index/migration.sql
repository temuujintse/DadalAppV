-- CreateIndex (CONCURRENTLY: no write lock on live HabitCompletion; must stay the only statement — Postgres rejects CONCURRENTLY inside a transaction block)
CREATE INDEX CONCURRENTLY IF NOT EXISTS "HabitCompletion_completedById_localDate_idx" ON "HabitCompletion"("completedById", "localDate");
