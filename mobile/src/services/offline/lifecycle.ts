import { getDb } from './db';
import { loadOutbox, resetOutbox } from './outbox';
import { forgetQueries, hydrateQueries } from './query-persist';

/**
 * Per-user offline data, driven by the session store. Failures are logged, never fatal:
 * the app still works online if the local database is unavailable.
 */
export async function prepareOfflineUser(userId: string): Promise<void> {
  try {
    await hydrateQueries(userId);
    await loadOutbox(userId);
  } catch (err) {
    console.warn('[offline] could not load local data', err);
  }
}

export async function forgetOfflineUser(userId: string): Promise<void> {
  resetOutbox();
  try {
    await forgetQueries(userId);
  } catch (err) {
    console.warn('[offline] could not clear local cache', err);
  }
}

/**
 * Account deletion: remove every row this user left on the device — queued actions, sync
 * issues, cached responses and per-user meta. Unlike sign-out nothing is kept for later.
 */
export async function purgeOfflineUser(userId: string): Promise<void> {
  await forgetOfflineUser(userId);
  try {
    const db = await getDb();
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync('DELETE FROM outbox WHERE user_id = ?', [userId]);
      await tx.runAsync('DELETE FROM sync_issues WHERE user_id = ?', [userId]);
      await tx.runAsync('DELETE FROM query_cache WHERE user_id = ?', [userId]);
      await tx.runAsync("DELETE FROM meta WHERE key LIKE '%:' || ?", [userId]);
    });
  } catch (err) {
    console.warn('[offline] could not purge local data', err);
  }
}
