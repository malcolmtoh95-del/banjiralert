/** Revision-checked writes prevent concurrent Worker requests overwriting each other. */
export interface StateDatabase {
  prepare(query: string): {
    bind(...values: unknown[]): any;
    first<T>(): Promise<T | null>;
    run(): Promise<{ meta: { changes: number } }>;
  };
}
export function d1Storage(database: StateDatabase) {
  async function ensure(initial: unknown) {
    await database
      .prepare(
        "INSERT OR IGNORE INTO banjiralert_state(id,payload,revision) VALUES(1,?,0)",
      )
      .bind(JSON.stringify(initial))
      .run();
  }
  return {
    async read<S>(initial: S): Promise<S> {
      await ensure(initial);
      const row = await database
        .prepare("SELECT payload FROM banjiralert_state WHERE id=1")
        .first<{ payload: string }>();
      if (!row) throw new Error("State missing");
      return JSON.parse(row.payload);
    },
    async write<S, T>(initial: S, fn: (s: S) => T): Promise<T> {
      await ensure(initial);
      for (let attempt = 0; attempt < 12; attempt++) {
        const row = await database
          .prepare("SELECT payload,revision FROM banjiralert_state WHERE id=1")
          .first<{ payload: string; revision: number }>();
        if (!row) throw new Error("State missing");
        const state: S = JSON.parse(row.payload);
        const result = fn(state);
        const updated = await database
          .prepare(
            "UPDATE banjiralert_state SET payload=?,revision=revision+1 WHERE id=1 AND revision=?",
          )
          .bind(JSON.stringify(state), row.revision)
          .run();
        if (updated.meta.changes === 1) return result;
      }
      throw new Error("Concurrent update; retry the request");
    },
  };
}
