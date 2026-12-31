import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { rmSync } from "node:fs";
import { createClient, type Client } from "@libsql/client";
import {
  addColumnTarget,
  applyPendingSqliteMigrations,
  bootstrapSqliteSchema,
  sqlStatements,
  toSqlite,
} from "./sqlite-migrate.ts";

const migrationsDir = join(dirname(fileURLToPath(import.meta.url)), "../../migrations");

function migrationFiles(): { name: string; sql: string }[] {
  return readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => ({ name, sql: readFileSync(join(migrationsDir, name), "utf8") }));
}

function memory(): Client {
  return createClient({ url: ":memory:" });
}

async function columnNames(client: Client, table: string): Promise<string[]> {
  const result = await client.execute(`PRAGMA table_info(${table})`);
  return result.rows.map((row) => String(row.name)).sort();
}

async function appliedNames(client: Client): Promise<string[]> {
  const result = await client.execute("select name from _migrations order by name");
  return result.rows.map((row) => String(row.name));
}

describe("sqlite migrations", () => {
  it("does not use ADD COLUMN IF NOT EXISTS", () => {
    const sql = readFileSync(join(migrationsDir, "0010_memorabilia_original.sql"), "utf8");
    const statements = sql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n");
    assert.doesNotMatch(statements, /if\s+not\s+exists/i);
    assert.match(sql, /add column original_url text/i);
    assert.match(sql, /add column original_pathname text/i);
    assert.deepEqual(
      addColumnTarget("alter table memorabilia_frame add column original_url text"),
      {
        table: "memorabilia_frame",
        column: "original_url",
      },
    );
  });

  it("applies every migration on a fresh libsql database", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      await bootstrapSqliteSchema(client, files);
      const applied = await appliedNames(client);
      assert.deepEqual(
        applied,
        files.map((file) => file.name),
      );
      const columns = await columnNames(client, "memorabilia_frame");
      assert.ok(columns.includes("original_url"));
      assert.ok(columns.includes("original_pathname"));
      assert.ok(columns.includes("url"));
      const tables = await client.execute(
        "select name from sqlite_master where type = 'table' order by name",
      );
      const names = tables.rows.map((row) => String(row.name));
      for (const table of [
        "user",
        "session",
        "account",
        "verification",
        "member_profile",
        "chat_message",
        "chat_upload",
        "memorabilia_frame",
        "media_rating",
        "tech_product",
        "_migrations",
      ]) {
        assert.ok(names.includes(table), table);
      }
    } finally {
      client.close();
    }
  });

  it("applies 0010 onto 0001–0009 and can run 0010 twice", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const prior = files.filter((file) => file.name < "0010_memorabilia_original.sql");
      const current = files.find((file) => file.name === "0010_memorabilia_original.sql");
      assert.ok(current);
      assert.ok(prior.length >= 9);
      await bootstrapSqliteSchema(client, prior);
      assert.equal(
        (await columnNames(client, "memorabilia_frame")).includes("original_url"),
        false,
      );

      await bootstrapSqliteSchema(client, files);
      assert.deepEqual(
        (await columnNames(client, "memorabilia_frame")).filter((name) =>
          name.startsWith("original_"),
        ),
        ["original_pathname", "original_url"],
      );

      await bootstrapSqliteSchema(client, files);
      assert.equal((await appliedNames(client)).filter((name) => name === current.name).length, 1);

      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: [current.name],
      });
      await bootstrapSqliteSchema(client, files);
      const columns = await columnNames(client, "memorabilia_frame");
      assert.equal(columns.filter((name) => name === "original_url").length, 1);
      assert.equal(columns.filter((name) => name === "original_pathname").length, 1);
      assert.ok((await appliedNames(client)).includes(current.name));
    } finally {
      client.close();
    }
  });

  it("skips a column added before a failed 0010 and does not record the failure", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const prior = files.filter((file) => file.name < "0010_memorabilia_original.sql");
      await bootstrapSqliteSchema(client, prior);
      await client.execute("alter table memorabilia_frame add column original_url text");
      const broken = {
        name: "0010_memorabilia_original.sql",
        sql: `
          alter table memorabilia_frame add column original_url text;
          alter table memorabilia_frame add column not valid sql;
        `,
      };
      await assert.rejects(() => applyPendingSqliteMigrations(client, [broken], []));
      assert.equal((await appliedNames(client)).includes(broken.name), false);
      assert.ok((await columnNames(client, "memorabilia_frame")).includes("original_url"));
      assert.equal(
        (await columnNames(client, "memorabilia_frame")).includes("original_pathname"),
        false,
      );

      await bootstrapSqliteSchema(client, files);
      const columns = await columnNames(client, "memorabilia_frame");
      assert.ok(columns.includes("original_url"));
      assert.ok(columns.includes("original_pathname"));
      assert.ok((await appliedNames(client)).includes("0010_memorabilia_original.sql"));
    } finally {
      client.close();
    }
  });

  it("inserts frame 1 once and does not recreate it after it is deleted", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      await bootstrapSqliteSchema(client, files);
      const frames = await client.execute(
        "select url, pathname, caption, alt_text, sort_order, width, height from memorabilia_frame order by sort_order, id",
      );
      assert.equal(frames.rows.length, 1);
      const frame = frames.rows[0];
      assert.equal(frame?.url, "/memorabilia/frame-01-batman-statue-v2.jpg");
      assert.equal(frame?.pathname, "static/frame-01-batman-statue-v2.jpg");
      assert.equal(frame?.caption, "Batman, on the Batcave base.");
      assert.equal(
        frame?.alt_text,
        "A large blue-and-grey Batman statue on a Batcave-style base, with several small Batman busts around it, on a wooden coffee table.",
      );
      assert.equal(Number(frame?.sort_order), 1);
      assert.equal(Number(frame?.width), 921);
      assert.equal(Number(frame?.height), 1038);
      const marker = await client.execute("select id, note from memorabilia_seed");
      assert.equal(marker.rows.length, 1);
      assert.equal(Number(marker.rows[0]?.id), 1);

      await client.execute("delete from memorabilia_frame");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0011_memorabilia_frame_one.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const again = await client.execute("select count(*) as n from memorabilia_frame");
      assert.equal(Number(again.rows[0]?.n), 0);
      const markerAgain = await client.execute("select count(*) as n from memorabilia_seed");
      assert.equal(Number(markerAgain.rows[0]?.n), 1);
      assert.ok((await appliedNames(client)).includes("0011_memorabilia_frame_one.sql"));
    } finally {
      client.close();
    }
  });

  it("renumbers memorabilia sort_order to 1..n without changing display order", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      await bootstrapSqliteSchema(client, files);
      await client.execute(`
        insert into memorabilia_frame (url, pathname, alt_text, caption, sort_order, created_ms)
        values
          ('/a', 'p-a', 'a', 'second', 5, 1),
          ('/b', 'p-b', 'b', 'fourth', 5, 2),
          ('/c', 'p-c', 'c', 'third', 4, 3)
      `);
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0020_memorabilia_frame_position.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const rows = await client.execute(
        "select caption, sort_order from memorabilia_frame order by sort_order asc, id asc",
      );
      assert.deepEqual(
        rows.rows.map((row) => row.caption),
        ["Batman, on the Batcave base.", "third", "second", "fourth"],
      );
      assert.deepEqual(
        rows.rows.map((row) => Number(row.sort_order)),
        [1, 2, 3, 4],
      );
    } finally {
      client.close();
    }
  });

  it("seeds the catalog once and does not recreate a deleted title", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const media = files.find((file) => file.name === "0012_media.sql");
      assert.ok(media);
      assert.doesNotMatch(media.sql, /\b(user|session|account)\b/i);
      assert.doesNotMatch(media.sql, /drop\s+table/i);
      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 210);
      const kinds = await client.execute(
        "select kind, count(*) as n from media_item group by kind order by kind",
      );
      assert.equal(Number(kinds.rows.find((row) => row.kind === "movie")?.n), 146);
      assert.equal(Number(kinds.rows.find((row) => row.kind === "tv")?.n), 64);
      const marker = await client.execute("select id, note from media_seed order by id");
      assert.equal(marker.rows.length, 10);
      assert.equal(marker.rows[0]?.note, "catalog-43");
      assert.equal(marker.rows[1]?.note, "2001-a-space-odyssey");
      assert.equal(marker.rows[2]?.note, "rescan-2026-11-01");
      assert.equal(marker.rows[3]?.note, "episodes-6-7");
      assert.equal(marker.rows[4]?.note, "episodes-8-9");
      assert.equal(marker.rows[5]?.note, "episode-10");
      assert.equal(marker.rows[6]?.note, "episode-11");
      assert.equal(marker.rows[7]?.note, "episode-12");
      assert.equal(marker.rows[8]?.note, "episode-13");
      assert.equal(marker.rows[9]?.note, "episode-14");
      for (const table of ["user", "session", "account"]) {
        const info = await client.execute(`PRAGMA table_info(${table})`);
        assert.ok(info.rows.length > 0, table);
      }

      await client.execute("delete from media_item where id = 'alien'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0012_media.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const again = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(again.rows[0]?.n), 209);
      const alien = await client.execute("select count(*) as n from media_item where id = 'alien'");
      assert.equal(Number(alien.rows[0]?.n), 0);
      const markerAgain = await client.execute("select count(*) as n from media_seed");
      assert.equal(Number(markerAgain.rows[0]?.n), 10);

      await bootstrapSqliteSchema(client, files);
      const third = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(third.rows[0]?.n), 209);
    } finally {
      client.close();
    }
  });

  it("seeds 43 titles on the preview database and does not insert them twice", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      const media = migrationFiles().find((file) => file.name === "0012_media.sql");
      assert.ok(media);
      await pg.exec(media.sql);
      const count = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(count.rows[0]?.n, 43);
      await pg.exec(media.sql);
      const again = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(again.rows[0]?.n, 43);
      await pg.query(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'john', 'two_up', 1)",
      );
      await pg.exec("delete from media_item where id = 'alien'");
      const rating = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_rating where media_item_id = 'alien'",
      );
      assert.equal(rating.rows[0]?.n, 0);
      await pg.exec(media.sql);
      const after = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(after.rows[0]?.n, 42);
    } finally {
      await pg.close();
    }
  });

  it("adds 2001: A Space Odyssey to an already seeded catalog without touching ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles().filter(
        (file) =>
          file.name !== "0014_media_rescan.sql" &&
          file.name !== "0016_media_ep6_ep7.sql" &&
          file.name !== "0019_media_ep8_ep9.sql" && file.name !== "0022_media_ep10.sql" && file.name !== "0023_media_ep11.sql" && file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql",
      );
      const prior = files.filter((file) => file.name !== "0013_media_space_odyssey.sql");
      const added = files.find((file) => file.name === "0013_media_space_odyssey.sql");
      assert.ok(added);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /\bupdate\s+media_item\b/i);
      assert.doesNotMatch(added.sql, /\bupdate\s+media_rating\b/i);
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 43);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'dan', 'ok', 5)",
      );
      const alienBefore = await client.execute(
        "select title, year, overview from media_item where id = 'alien'",
      );

      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 44);
      const row = await client.execute(
        "select kind, title, year, tmdb_id, tmdb_type, imdb_id, poster_path, overview from media_item where id = '2001-a-space-odyssey'",
      );
      assert.equal(row.rows.length, 1);
      assert.equal(row.rows[0]?.kind, "movie");
      assert.equal(row.rows[0]?.title, "2001: A Space Odyssey");
      assert.equal(row.rows[0]?.year, "1968");
      assert.equal(Number(row.rows[0]?.tmdb_id), 62);
      assert.equal(row.rows[0]?.tmdb_type, "movie");
      assert.equal(row.rows[0]?.imdb_id, "tt0062622");
      assert.equal(row.rows[0]?.poster_path, "/ve72VxNqjGM69Uky4WTo2bK6rfq.jpg");
      assert.match(String(row.rows[0]?.overview), /HAL 9000/);
      const rating = await client.execute(
        "select rating from media_rating where media_item_id = 'alien' and host = 'dan'",
      );
      assert.equal(rating.rows[0]?.rating, "ok");
      const alienAfter = await client.execute(
        "select title, year, overview from media_item where id = 'alien'",
      );
      assert.deepEqual(alienAfter.rows, alienBefore.rows);

      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute("select count(*) as n from media_item where tmdb_id = 62");
      assert.equal(Number(twice.rows[0]?.n), 1);

      await client.execute("delete from media_item where id = '2001-a-space-odyssey'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0013_media_space_odyssey.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute(
        "select count(*) as n from media_item where id = '2001-a-space-odyssey'",
      );
      assert.equal(Number(gone.rows[0]?.n), 0);
      const still = await client.execute(
        "select rating from media_rating where media_item_id = 'alien' and host = 'dan'",
      );
      assert.equal(still.rows[0]?.rating, "ok");
    } finally {
      client.close();
    }
  });

  it("does not replace 2001 when that title is already stored", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      const files = migrationFiles();
      const base = files.find((file) => file.name === "0012_media.sql");
      const added = files.find((file) => file.name === "0013_media_space_odyssey.sql");
      assert.ok(base);
      assert.ok(added);
      await pg.exec(base.sql);
      await pg.exec(`
        insert into media_item (
          id, kind, title, year, wikipedia_url, tmdb_id, tmdb_type, overview, episodes, sort_rank, created_at, updated_at
        ) values (
          'custom-odyssey', 'movie', '2001: A Space Odyssey', '1968',
          'https://en.wikipedia.org/wiki/2001:_A_Space_Odyssey', 62, 'movie', 'keep me', '[]', 0, 1, 1
        )
      `);
      await pg.exec(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('custom-odyssey', 'dan', 'two_up', 9)",
      );
      await pg.exec(added.sql);
      const rows = await pg.query<{ id: string; overview: string }>(
        "select id, overview from media_item where tmdb_id = 62",
      );
      assert.equal(rows.rows.length, 1);
      assert.equal(rows.rows[0]?.id, "custom-odyssey");
      assert.equal(rows.rows[0]?.overview, "keep me");
      const rating = await pg.query<{ rating: string }>(
        "select rating from media_rating where media_item_id = 'custom-odyssey' and host = 'dan'",
      );
      assert.equal(rating.rows[0]?.rating, "two_up");
      await pg.exec(added.sql);
      const again = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_item where tmdb_id = 62",
      );
      assert.equal(again.rows[0]?.n, 1);
      const others = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(others.rows[0]?.n, 44);
    } finally {
      await pg.close();
    }
  });

  it("adds the rescan titles once without changing an existing rating", async () => {
    const client = memory();
    try {
      const files = migrationFiles().filter(
        (file) => file.name !== "0016_media_ep6_ep7.sql" && file.name !== "0019_media_ep8_ep9.sql" && file.name !== "0022_media_ep10.sql" && file.name !== "0023_media_ep11.sql" && file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql",
      );
      const prior = files.filter((file) => file.name !== "0014_media_rescan.sql");
      const added = files.find((file) => file.name === "0014_media_rescan.sql");
      assert.ok(added);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /\bupdate\s+media_(item|rating)\b/i);
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 44);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'dan', 'two_up', 8)",
      );
      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 79);
      const blade = await client.execute(
        "select tmdb_id, tmdb_type, poster_path, episodes from media_item where id = 'blade-runner'",
      );
      assert.equal(Number(blade.rows[0]?.tmdb_id), 78);
      assert.equal(blade.rows[0]?.tmdb_type, "movie");
      assert.equal(blade.rows[0]?.poster_path, "/63N9uy8nd9j7Eog2axPQ8lbr3Wj.jpg");
      assert.match(String(blade.rows[0]?.episodes), /01:53:27/);
      const shows = await client.execute(
        "select id from media_item where tmdb_id in (501, 1972) order by id",
      );
      assert.deepEqual(
        shows.rows.map((row) => row.id),
        ["battlestar-galactica-1978", "battlestar-galactica-2004"],
      );
      const birds = await client.execute(
        "select poster_path from media_item where id = 'the-birds'",
      );
      assert.equal(birds.rows[0]?.poster_path, null);
      const below = await client.execute("select best_guess from media_item where id = 'below'");
      assert.equal(Number(below.rows[0]?.best_guess), 1);
      const rating = await client.execute(
        "select rating from media_rating where media_item_id = 'alien' and host = 'dan'",
      );
      assert.equal(rating.rows[0]?.rating, "two_up");
      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute(
        "select count(*) as n from media_item where id = 'blade-runner'",
      );
      assert.equal(Number(twice.rows[0]?.n), 1);
      await client.execute("delete from media_item where id = 'top-gun'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0014_media_rescan.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute(
        "select count(*) as n from media_item where id = 'top-gun'",
      );
      assert.equal(Number(gone.rows[0]?.n), 0);
      const kept = await client.execute(
        "select rating from media_rating where media_item_id = 'alien' and host = 'dan'",
      );
      assert.equal(kept.rows[0]?.rating, "two_up");
    } finally {
      client.close();
    }
  });

  it("adds the episode 6 and 7 titles once, links existing titles, and does not add ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles().filter((file) => file.name !== "0019_media_ep8_ep9.sql" && file.name !== "0022_media_ep10.sql" && file.name !== "0023_media_ep11.sql" && file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql");
      const prior = files.filter((file) => file.name !== "0016_media_ep6_ep7.sql");
      const added = files.find((file) => file.name === "0016_media_ep6_ep7.sql");
      assert.ok(added);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /insert\s+into\s+media_rating/i);
      assert.doesNotMatch(added.sql, /update\s+media_rating/i);
      assert.doesNotMatch(
        added.sql,
        /knightfall|black hawk|green mile|iron man 2|star trek|avengers/i,
      );
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 79);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'dan', 'two_up', 8), ('loki', 'john', 'ok', 9)",
      );
      const ratingsBefore = await client.execute("select count(*) as n from media_rating");
      const lokiBefore = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'loki'",
      );
      const lokiEpisodesBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'loki'")).rows[0]
          ?.episodes,
      );
      const avengersBefore = await client.execute(
        "select episodes from media_item where id = 'avengers-doomsday'",
      );
      const odysseyBefore = await client.execute(
        "select title, year, tmdb_id, poster_path, overview from media_item where id = '2001-a-space-odyssey'",
      );

      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 98);
      const ratingsAfter = await client.execute("select count(*) as n from media_rating");
      assert.equal(Number(ratingsAfter.rows[0]?.n), Number(ratingsBefore.rows[0]?.n));
      const newRatings = await client.execute(
        `select count(*) as n from media_rating where media_item_id in (
          'green-book', 'clarkson-s-farm', 'the-treet', 'suits', 'the-sopranos',
          'the-passion-of-the-christ', 'sound-of-freedom', 'supergirl', 'the-flash', 'invincible',
          'the-brave-and-the-bold', 'man-of-tomorrow', 'zack-snyder-s-justice-league',
          'godzilla-minus-zero', 'the-odyssey', 'wargames', 'contact', 'iron-man', 'lone-survivor'
        )`,
      );
      assert.equal(Number(newRatings.rows[0]?.n), 0);

      const green = await client.execute(
        "select kind, year, tmdb_id, tmdb_type, poster_path, episodes from media_item where id = 'green-book'",
      );
      assert.equal(green.rows[0]?.kind, "movie");
      assert.equal(green.rows[0]?.year, "2018");
      assert.equal(Number(green.rows[0]?.tmdb_id), 490132);
      assert.equal(green.rows[0]?.poster_path, "/7BsvSuDQuoqhWmU2fL7W2GOcZHU.jpg");
      assert.deepEqual(slugs(green.rows[0]?.episodes), [EP6, EP7]);

      const iron = await client.execute(
        "select title, year, tmdb_id, tmdb_type from media_item where id = 'iron-man'",
      );
      assert.equal(iron.rows[0]?.title, "Iron Man");
      assert.equal(iron.rows[0]?.year, "2008");
      assert.equal(Number(iron.rows[0]?.tmdb_id), 1726);
      assert.equal(iron.rows[0]?.tmdb_type, "movie");
      const ironMan2 = await client.execute(
        "select count(*) as n from media_item where lower(title) like 'iron man 2%' or tmdb_id = 10138",
      );
      assert.equal(Number(ironMan2.rows[0]?.n), 0);
      const greenMile = await client.execute(
        "select count(*) as n from media_item where lower(title) = 'the green mile'",
      );
      assert.equal(Number(greenMile.rows[0]?.n), 0);
      const flagged = await client.execute(
        `select count(*) as n from media_item
         where lower(title) like '%knightfall%'
            or lower(title) = 'black hawk down'
            or (lower(title) = 'batman' and (year like '1989%' or year like '1966%'))`,
      );
      assert.equal(Number(flagged.rows[0]?.n), 0);
      const trek = await client.execute(
        "select id from media_item where lower(title) like '%star trek%'",
      );
      assert.deepEqual(
        trek.rows.map((row) => row.id),
        ["star-trek-the-next-generation"],
      );

      const street = await client.execute(
        "select title, tmdb_id from media_item where id = 'the-treet'",
      );
      assert.equal(street.rows[0]?.title, "The $treet");
      assert.equal(Number(street.rows[0]?.tmdb_id), 1616);
      const brave = await client.execute(
        "select year, poster_path, wikipedia_url, tmdb_id from media_item where id = 'the-brave-and-the-bold'",
      );
      assert.equal(brave.rows[0]?.year, "upcoming");
      assert.equal(brave.rows[0]?.poster_path, null);
      assert.equal(brave.rows[0]?.wikipedia_url, null);
      assert.equal(Number(brave.rows[0]?.tmdb_id), 1081004);

      const lokiAfter = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'loki'",
      );
      assert.deepEqual(lokiAfter.rows, lokiBefore.rows);
      const lokiEpisodes = mentions(
        (await client.execute("select episodes from media_item where id = 'loki'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(lokiEpisodes.slice(0, lokiEpisodesBefore.length), lokiEpisodesBefore);
      assert.deepEqual(
        lokiEpisodes.slice(lokiEpisodesBefore.length).map((episode) => episode.slug),
        [EP6, EP7],
      );
      assert.equal(lokiEpisodes.find((episode) => episode.slug === EP6)?.title, EP6_TITLE);
      assert.equal(lokiEpisodes.find((episode) => episode.slug === EP7)?.title, EP7_TITLE);
      const lokiRating = await client.execute(
        "select rating from media_rating where media_item_id = 'loki' and host = 'john'",
      );
      assert.equal(lokiRating.rows[0]?.rating, "ok");

      const blade = mentions(
        (await client.execute("select episodes from media_item where id = 'blade-runner'")).rows[0]
          ?.episodes,
      );
      assert.equal(
        blade.some((episode) => episode.timestamp === "01:53:27"),
        true,
      );
      assert.equal(
        blade.some((episode) => episode.slug === EP7),
        true,
      );
      assert.equal(
        blade.some((episode) => episode.slug === EP6),
        false,
      );
      const partTwo = slugs(
        (await client.execute("select episodes from media_item where id = 'the-batman-part-ii'"))
          .rows[0]?.episodes,
      );
      assert.equal(partTwo.includes(EP6), true);
      assert.equal(partTwo.includes(EP7), false);
      const wanda = slugs(
        (await client.execute("select episodes from media_item where id = 'wandavision'")).rows[0]
          ?.episodes,
      );
      assert.equal(wanda.includes(EP7), true);
      assert.equal(wanda.includes(EP6), false);
      const vision = slugs(
        (await client.execute("select episodes from media_item where id = 'visionquest'")).rows[0]
          ?.episodes,
      );
      assert.equal(vision.includes(EP6), true);
      assert.equal(vision.includes(EP7), true);
      const space = await client.execute(
        "select title, year, tmdb_id, poster_path, overview, episodes from media_item where id = '2001-a-space-odyssey'",
      );
      assert.equal(space.rows[0]?.title, odysseyBefore.rows[0]?.title);
      assert.equal(space.rows[0]?.year, odysseyBefore.rows[0]?.year);
      assert.equal(Number(space.rows[0]?.tmdb_id), Number(odysseyBefore.rows[0]?.tmdb_id));
      assert.equal(space.rows[0]?.poster_path, odysseyBefore.rows[0]?.poster_path);
      assert.equal(space.rows[0]?.overview, odysseyBefore.rows[0]?.overview);
      assert.deepEqual(slugs(space.rows[0]?.episodes), [EP7]);
      const avengersAfter = await client.execute(
        "select episodes from media_item where id = 'avengers-doomsday'",
      );
      assert.equal(avengersAfter.rows[0]?.episodes, avengersBefore.rows[0]?.episodes);

      const linked = [
        "visionquest",
        "loki",
        "superman",
        "man-of-steel",
        "the-batman-part-ii",
        "wandavision",
        "blade-runner-2099",
        "blade-runner",
        "blade-runner-2049",
        "2001-a-space-odyssey",
      ];
      const found = await client.execute(
        `select id from media_item where id in (${linked.map((id) => `'${id}'`).join(", ")})`,
      );
      assert.equal(found.rows.length, linked.length);

      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(twice.rows[0]?.n), 98);
      const lokiTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'loki'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(lokiTwice, lokiEpisodes);
      const oneIron = await client.execute(
        "select count(*) as n from media_item where tmdb_id = 1726",
      );
      assert.equal(Number(oneIron.rows[0]?.n), 1);

      await client.execute("delete from media_item where id = 'iron-man'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0016_media_ep6_ep7.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute(
        "select count(*) as n from media_item where id = 'iron-man'",
      );
      assert.equal(Number(gone.rows[0]?.n), 0);
      const still = await client.execute(
        "select rating from media_rating where media_item_id = 'loki' and host = 'john'",
      );
      assert.equal(still.rows[0]?.rating, "ok");
      const lokiKept = mentions(
        (await client.execute("select episodes from media_item where id = 'loki'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(lokiKept, lokiEpisodes);
    } finally {
      client.close();
    }
  });

  it("does not insert a second Iron Man when that title is already stored", async () => {
    const client = memory();
    try {
      const files = migrationFiles().filter((file) => file.name !== "0019_media_ep8_ep9.sql" && file.name !== "0022_media_ep10.sql" && file.name !== "0023_media_ep11.sql" && file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql");
      const prior = files.filter((file) => file.name !== "0016_media_ep6_ep7.sql");
      await bootstrapSqliteSchema(client, prior);
      await client.execute(`
        insert into media_item (
          id, kind, title, year, tmdb_id, tmdb_type, overview, episodes, sort_rank, created_at, updated_at
        ) values (
          'custom-iron-man', 'movie', 'Iron Man', '2008', 1726, 'movie', 'keep me', '[]', 0, 1, 1
        )
      `);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('custom-iron-man', 'dan', 'two_up', 4)",
      );
      await bootstrapSqliteSchema(client, files);
      const rows = await client.execute(
        "select id, overview, episodes from media_item where lower(title) = 'iron man' or tmdb_id = 1726",
      );
      assert.equal(rows.rows.length, 1);
      assert.equal(rows.rows[0]?.id, "custom-iron-man");
      assert.equal(rows.rows[0]?.overview, "keep me");
      assert.deepEqual(slugs(rows.rows[0]?.episodes), [EP7]);
      const rating = await client.execute(
        "select rating from media_rating where media_item_id = 'custom-iron-man' and host = 'dan'",
      );
      assert.equal(rating.rows[0]?.rating, "two_up");
      const total = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(total.rows[0]?.n), 98);
    } finally {
      client.close();
    }
  });

  it("applies the episode 6 and 7 migration on the preview database", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      for (const file of migrationFiles().filter(
        (file) => file.name !== "0019_media_ep8_ep9.sql" && file.name !== "0022_media_ep10.sql" && file.name !== "0023_media_ep11.sql" && file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql",
      )) {
        await pg.exec(file.sql);
      }
      const count = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(count.rows[0]?.n, 98);
      const ratings = await pg.query<{ n: number }>("select count(*)::int as n from media_rating");
      assert.equal(ratings.rows[0]?.n, 0);
      const green = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'green-book'",
      );
      assert.deepEqual(slugs(green.rows[0]?.episodes), [EP6, EP7]);
      await pg.exec(migrationFiles().find((file) => file.name === "0016_media_ep6_ep7.sql")!.sql);
      const again = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_item where id = 'green-book'",
      );
      assert.equal(again.rows[0]?.n, 1);
      const loki = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'loki'",
      );
      const parsed = mentions(loki.rows[0]?.episodes);
      assert.equal(parsed.filter((episode) => episode.slug === EP6).length, 1);
      assert.equal(parsed.filter((episode) => episode.slug === EP7).length, 1);
    } finally {
      await pg.close();
    }
  });

  it("adds the episode 8 and 9 titles once, links existing titles, and does not add ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const prior = files.filter((file) => file.name !== "0019_media_ep8_ep9.sql" && file.name !== "0022_media_ep10.sql" && file.name !== "0023_media_ep11.sql" && file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql");
      const added = files.find((file) => file.name === "0019_media_ep8_ep9.sql");
      assert.ok(added);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /insert\s+into\s+media_rating/i);
      assert.doesNotMatch(added.sql, /update\s+media_rating/i);
      assert.doesNotMatch(added.sql, /knightfall|black hawk|green mile|twilight|batwoman|batgirl/i);
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 98);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'dan', 'two_up', 8), ('loki', 'john', 'ok', 9), ('superman', 'dan', 'four_up', 10)",
      );
      const ratingsBefore = await client.execute("select count(*) as n from media_rating");
      const lokiBefore = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'loki'",
      );
      const lokiEpisodesBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'loki'")).rows[0]
          ?.episodes,
      );
      const invincibleBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'invincible'")).rows[0]
          ?.episodes,
      );

      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 210);
      const kinds = await client.execute(
        "select kind, count(*) as n from media_item group by kind order by kind",
      );
      assert.equal(Number(kinds.rows.find((row) => row.kind === "movie")?.n), 146);
      assert.equal(Number(kinds.rows.find((row) => row.kind === "tv")?.n), 64);
      const ratingsAfter = await client.execute("select count(*) as n from media_rating");
      assert.equal(Number(ratingsAfter.rows[0]?.n), Number(ratingsBefore.rows[0]?.n));
      const newRatings = await client.execute(
        `select count(*) as n from media_rating where media_item_id in (
          'superman-returns', 'lois-clark-the-new-adventures-of-superman', 'smallville',
          'superman-lois', 'krypton', 'arrow', 'the-big-bang-theory', 'firefly',
          'justice-league', 'batman-v-superman-dawn-of-justice', 'the-batman',
          'casino-royale', 'on-her-majesty-s-secret-service', 'the-avengers-1961',
          'avengers-age-of-ultron', 'rogue-one-a-star-wars-story', 'falling-down',
          'kingpin', 'the-great-santini', 'the-punisher', 'logan', 'deadpool-wolverine',
          'the-matrix', 'colossus-the-forbin-project', 'the-lathe-of-heaven'
        )`,
      );
      assert.equal(Number(newRatings.rows[0]?.n), 0);

      const returns = await client.execute(
        "select kind, year, tmdb_id, tmdb_type, poster_path, episodes from media_item where id = 'superman-returns'",
      );
      assert.equal(returns.rows[0]?.kind, "movie");
      assert.equal(returns.rows[0]?.year, "2006");
      assert.equal(Number(returns.rows[0]?.tmdb_id), 1452);
      assert.equal(returns.rows[0]?.poster_path, "/385XwTQZDpRX2d3kxtnpiLrjBXw.jpg");
      assert.deepEqual(slugs(returns.rows[0]?.episodes), [EP8]);

      const batman = await client.execute(
        "select title, year, tmdb_id, tmdb_type, episodes from media_item where id = 'the-batman'",
      );
      assert.equal(batman.rows[0]?.title, "The Batman");
      assert.equal(batman.rows[0]?.year, "2022");
      assert.equal(Number(batman.rows[0]?.tmdb_id), 414906);
      assert.deepEqual(slugs(batman.rows[0]?.episodes), [EP8, EP9, EP11]);

      const avengers = await client.execute(
        "select id, kind, year, tmdb_id, episodes from media_item where id = 'the-avengers-1961'",
      );
      assert.equal(avengers.rows[0]?.kind, "tv");
      assert.equal(avengers.rows[0]?.year, "1961–1969");
      assert.equal(Number(avengers.rows[0]?.tmdb_id), 2473);
      assert.deepEqual(slugs(avengers.rows[0]?.episodes), [EP8, EP12]);

      const punisher = await client.execute(
        "select title, kind, year, tmdb_id, tmdb_type, episodes from media_item where id = 'the-punisher'",
      );
      assert.equal(punisher.rows[0]?.title, "The Punisher");
      assert.equal(punisher.rows[0]?.kind, "tv");
      assert.equal(Number(punisher.rows[0]?.tmdb_id), 67178);
      assert.deepEqual(slugs(punisher.rows[0]?.episodes), [EP9]);

      const matrix = await client.execute(
        "select episodes from media_item where id = 'the-matrix'",
      );
      assert.deepEqual(slugs(matrix.rows[0]?.episodes), [EP9]);

      const lokiAfter = mentions(
        (await client.execute("select episodes from media_item where id = 'loki'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        lokiAfter.map((episode) => episode.slug),
        [...lokiEpisodesBefore.map((episode) => episode.slug), EP8, EP14],
      );
      const lokiCols = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'loki'",
      );
      assert.deepEqual(lokiCols.rows, lokiBefore.rows);

      const invincibleAfter = mentions(
        (await client.execute("select episodes from media_item where id = 'invincible'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        invincibleAfter.map((episode) => episode.slug),
        [...invincibleBefore.map((episode) => episode.slug), EP9, EP14],
      );

      const ep9Links = [
        "spider-man-brand-new-day",
        "avengers-doomsday",
        "invincible",
        "fallout",
        "batman-begins",
        "the-brave-and-the-bold",
        "the-batman-part-ii",
        "man-of-tomorrow",
        "2001-a-space-odyssey",
        "the-batman",
      ];
      for (const id of ep9Links) {
        const row = await client.execute(`select episodes from media_item where id = '${id}'`);
        assert.ok(slugs(row.rows[0]?.episodes).includes(EP9), id);
      }

      const ep8Links = [
        "superman",
        "zack-snyder-s-justice-league",
        "the-batman-part-ii",
        "kraven-the-hunter",
        "spider-man-brand-new-day",
        "visionquest",
        "loki",
        "andor",
        "the-batman",
      ];
      for (const id of ep8Links) {
        const row = await client.execute(`select episodes from media_item where id = '${id}'`);
        assert.ok(slugs(row.rows[0]?.episodes).includes(EP8), id);
      }

      const skipped = await client.execute(
        `select count(*) as n from media_item where id in (
          'twilight', 'batman-1989', 'adventures-of-superman', 'black-hawk-down', 'batwoman', 'batgirl'
        ) or tmdb_id in (8966, 268, 557)`,
      );
      assert.equal(Number(skipped.rows[0]?.n), 0);

      const existingRating = await client.execute(
        "select rating from media_rating where media_item_id = 'superman' and host = 'dan'",
      );
      assert.equal(existingRating.rows[0]?.rating, "four_up");

      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(twice.rows[0]?.n), 210);
      const batmanTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'the-batman'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        slugs(batman.rows[0]?.episodes),
        batmanTwice.map((episode) => episode.slug),
      );
      assert.equal(batmanTwice.filter((episode) => episode.slug === EP8).length, 1);
      assert.equal(batmanTwice.filter((episode) => episode.slug === EP9).length, 1);

      await client.execute("delete from media_item where id = 'the-matrix'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0019_media_ep8_ep9.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute(
        "select count(*) as n from media_item where id = 'the-matrix'",
      );
      assert.equal(Number(gone.rows[0]?.n), 0);
      const still = await client.execute(
        "select rating from media_rating where media_item_id = 'loki' and host = 'john'",
      );
      assert.equal(still.rows[0]?.rating, "ok");
    } finally {
      client.close();
    }
  });

  it("applies the episode 8 and 9 migration on the preview database", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      for (const file of migrationFiles()) {
        await pg.exec(file.sql);
      }
      const count = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(count.rows[0]?.n, 210);
      const ratings = await pg.query<{ n: number }>("select count(*)::int as n from media_rating");
      assert.equal(ratings.rows[0]?.n, 0);
      const batman = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'the-batman'",
      );
      assert.deepEqual(slugs(batman.rows[0]?.episodes), [EP8, EP9, EP11]);
      await pg.exec(migrationFiles().find((file) => file.name === "0019_media_ep8_ep9.sql")!.sql);
      const again = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_item where id = 'the-batman'",
      );
      assert.equal(again.rows[0]?.n, 1);
      const loki = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'loki'",
      );
      const parsed = mentions(loki.rows[0]?.episodes);
      assert.equal(parsed.filter((episode) => episode.slug === EP8).length, 1);
    } finally {
      await pg.close();
    }
  });

  it("adds the episode 10 titles once, links existing titles, and does not add ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const prior = files.filter((file) => file.name !== "0022_media_ep10.sql" && file.name !== "0023_media_ep11.sql" && file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql");
      const added = files.find((file) => file.name === "0022_media_ep10.sql");
      assert.ok(added);
      assert.equal(sqlStatements(toSqlite(added.sql)).length, 18);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /insert\s+into\s+media_rating/i);
      assert.doesNotMatch(added.sql, /update\s+media_rating/i);
      assert.doesNotMatch(added.sql, /blade-runner-2049/);
      assert.doesNotMatch(added.sql, /tmdb_id = 820\b/);
      assert.doesNotMatch(added.sql, /tmdb_id = 2160\b/);
      assert.doesNotMatch(added.sql, /tmdb_id = 335984\b/);
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 123);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('blade-runner', 'dan', 'two_up', 8), ('i-robot', 'john', 'ok', 9), ('blade-runner-2049', 'dan', 'one_up', 10)",
      );
      const ratingsBefore = await client.execute("select count(*) as n from media_rating");
      const bladeBefore = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'blade-runner'",
      );
      const bladeEpisodesBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'blade-runner'")).rows[0]
          ?.episodes,
      );
      const laterBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'blade-runner-2049'")).rows[0]
          ?.episodes,
      );
      await client.execute(`
        insert into media_item (
          id, kind, title, year, tmdb_id, tmdb_type, overview, episodes, sort_rank, created_at, updated_at
        ) values (
          'voyage-film', 'movie', 'Voyage to the Bottom of the Sea', '1961', 2160, 'movie', 'keep the film', '[]', 0, 1, 1
        )
      `);

      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 211);
      const catalog = await client.execute(
        "select count(*) as n from media_item where id != 'voyage-film'",
      );
      assert.equal(Number(catalog.rows[0]?.n), 210);
      const kinds = await client.execute(
        "select kind, count(*) as n from media_item where id != 'voyage-film' group by kind order by kind",
      );
      assert.equal(Number(kinds.rows.find((row) => row.kind === "movie")?.n), 146);
      assert.equal(Number(kinds.rows.find((row) => row.kind === "tv")?.n), 64);
      const ratingsAfter = await client.execute("select count(*) as n from media_rating");
      assert.equal(Number(ratingsAfter.rows[0]?.n), Number(ratingsBefore.rows[0]?.n));
      const newRatings = await client.execute(
        `select count(*) as n from media_rating where media_item_id in (
          'forbidden-planet', 'avengers-endgame', 'the-brothers-sun', 'will-trent', 'euphoria',
          'splash', 'born-on-the-fourth-of-july', 'voltron', 'voltron-defender-of-the-universe',
          'gigantor', 'thundercats', 'the-time-tunnel', 'star-blazers', 'star-trek',
          'lost-in-space', 'voyage-to-the-bottom-of-the-sea'
        )`,
      );
      assert.equal(Number(newRatings.rows[0]?.n), 0);

      const planet = await client.execute(
        "select kind, year, tmdb_id, tmdb_type, poster_path, episodes from media_item where id = 'forbidden-planet'",
      );
      assert.equal(planet.rows[0]?.kind, "movie");
      assert.equal(planet.rows[0]?.year, "1956");
      assert.equal(Number(planet.rows[0]?.tmdb_id), 830);
      assert.equal(planet.rows[0]?.poster_path, "/aq0OQfRS7hDDI8vyD0ICbH9eguC.jpg");
      assert.deepEqual(slugs(planet.rows[0]?.episodes), [EP10]);

      const lost = await client.execute(
        "select kind, year, tmdb_id, tmdb_type, episodes from media_item where id = 'lost-in-space'",
      );
      assert.equal(lost.rows[0]?.kind, "tv");
      assert.equal(lost.rows[0]?.year, "1965–1968");
      assert.equal(Number(lost.rows[0]?.tmdb_id), 3051);
      assert.deepEqual(slugs(lost.rows[0]?.episodes), [EP10]);

      const voyage = await client.execute(
        "select kind, title, year, tmdb_id, tmdb_type, episodes from media_item where id = 'voyage-to-the-bottom-of-the-sea'",
      );
      assert.equal(voyage.rows[0]?.kind, "tv");
      assert.equal(voyage.rows[0]?.year, "1964–1968");
      assert.equal(Number(voyage.rows[0]?.tmdb_id), 321);
      assert.deepEqual(slugs(voyage.rows[0]?.episodes), [EP10]);
      const film = await client.execute(
        "select overview, episodes from media_item where id = 'voyage-film'",
      );
      assert.equal(film.rows[0]?.overview, "keep the film");
      assert.deepEqual(slugs(film.rows[0]?.episodes), []);

      const trek = await client.execute(
        "select title, kind, year, tmdb_id, episodes from media_item where id = 'star-trek'",
      );
      assert.equal(trek.rows[0]?.title, "Star Trek");
      assert.equal(trek.rows[0]?.year, "1966–1969");
      assert.equal(Number(trek.rows[0]?.tmdb_id), 253);
      assert.deepEqual(slugs(trek.rows[0]?.episodes), [EP10]);
      const nextGen = await client.execute(
        "select episodes from media_item where id = 'star-trek-the-next-generation'",
      );
      assert.equal(slugs(nextGen.rows[0]?.episodes).includes(EP10), false);

      const voltron = await client.execute(
        "select kind, year, tmdb_id, episodes from media_item where id = 'voltron'",
      );
      assert.equal(voltron.rows[0]?.kind, "movie");
      assert.equal(voltron.rows[0]?.year, "2027 (upcoming)");
      assert.equal(Number(voltron.rows[0]?.tmdb_id), 953295);
      assert.deepEqual(slugs(voltron.rows[0]?.episodes), [EP10]);

      const bladeAfter = mentions(
        (await client.execute("select episodes from media_item where id = 'blade-runner'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        bladeAfter.map((episode) => episode.slug),
        [...bladeEpisodesBefore.map((episode) => episode.slug), EP10],
      );
      const bladeCols = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'blade-runner'",
      );
      assert.deepEqual(bladeCols.rows, bladeBefore.rows);
      const laterAfter = mentions(
        (await client.execute("select episodes from media_item where id = 'blade-runner-2049'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        laterAfter.map((episode) => episode.slug),
        laterBefore.map((episode) => episode.slug),
      );
      assert.equal(laterAfter.some((episode) => episode.slug === EP10), false);

      const linked = [
        "blade-runner-2099",
        "blade-runner",
        "i-robot",
        "avengers-doomsday",
        "avengers-age-of-ultron",
        "avengers-secret-wars",
        "spider-man-brand-new-day",
      ];
      for (const id of linked) {
        const row = await client.execute({
          sql: "select episodes from media_item where id = ?",
          args: [id],
        });
        assert.ok(slugs(row.rows[0]?.episodes).includes(EP10), id);
      }
      const kept = await client.execute(
        "select rating from media_rating where media_item_id = 'i-robot' and host = 'john'",
      );
      assert.equal(kept.rows[0]?.rating, "ok");
      const laterRating = await client.execute(
        "select rating from media_rating where media_item_id = 'blade-runner-2049' and host = 'dan'",
      );
      assert.equal(laterRating.rows[0]?.rating, "one_up");
      const skipped = await client.execute(
        "select count(*) as n from media_item where lower(title) = 'jfk' or tmdb_id = 820",
      );
      assert.equal(Number(skipped.rows[0]?.n), 0);

      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(twice.rows[0]?.n), 211);
      const planetTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'forbidden-planet'")).rows[0]
          ?.episodes,
      );
      assert.equal(planetTwice.filter((episode) => episode.slug === EP10).length, 1);
      const bladeTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'blade-runner'")).rows[0]
          ?.episodes,
      );
      assert.equal(bladeTwice.filter((episode) => episode.slug === EP10).length, 1);

      await client.execute("delete from media_item where id = 'forbidden-planet'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0022_media_ep10.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute(
        "select count(*) as n from media_item where id = 'forbidden-planet'",
      );
      assert.equal(Number(gone.rows[0]?.n), 0);
      const still = await client.execute(
        "select rating from media_rating where media_item_id = 'blade-runner' and host = 'dan'",
      );
      assert.equal(still.rows[0]?.rating, "two_up");
    } finally {
      client.close();
    }
  });

  it("applies the episode 10 migration on the preview database", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      for (const file of migrationFiles()) {
        await pg.exec(file.sql);
      }
      const count = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(count.rows[0]?.n, 210);
      const ratings = await pg.query<{ n: number }>("select count(*)::int as n from media_rating");
      assert.equal(ratings.rows[0]?.n, 0);
      const planet = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'forbidden-planet'",
      );
      assert.deepEqual(slugs(planet.rows[0]?.episodes), [EP10]);
      const blade = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'blade-runner'",
      );
      assert.equal(slugs(blade.rows[0]?.episodes).filter((slug) => slug === EP10).length, 1);
      const later = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'blade-runner-2049'",
      );
      assert.equal(slugs(later.rows[0]?.episodes).includes(EP10), false);
      await pg.exec(migrationFiles().find((file) => file.name === "0022_media_ep10.sql")!.sql);
      const again = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_item where id = 'lost-in-space'",
      );
      assert.equal(again.rows[0]?.n, 1);
      const linked = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'i-robot'",
      );
      assert.equal(mentions(linked.rows[0]?.episodes).filter((episode) => episode.slug === EP10).length, 1);
    } finally {
      await pg.close();
    }
  });

  it("adds the episode 11 titles once, links existing titles, and does not add ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const prior = files.filter((file) => file.name !== "0023_media_ep11.sql" && file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql");
      const added = files.find((file) => file.name === "0023_media_ep11.sql");
      assert.ok(added);
      assert.equal(sqlStatements(toSqlite(added.sql)).length, 14);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /insert\s+into\s+media_rating/i);
      assert.doesNotMatch(added.sql, /update\s+media_rating/i);
      const sqlBody = added.sql.replace(/--[^\n]*/g, "");
      assert.doesNotMatch(sqlBody, /atlas shrugged|sin city|watchmen|spartacus|spaceballs/i);
      assert.doesNotMatch(added.sql, /tmdb_id = 245891\b/);
      assert.doesNotMatch(added.sql, /'John Wick'/);
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 139);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('batman-returns', 'dan', 'two_up', 8), ('the-batman', 'john', 'one_up', 9)",
      );
      const returnsBefore = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'batman-returns'",
      );
      const returnsEpisodesBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'batman-returns'")).rows[0]
          ?.episodes,
      );
      await client.execute(`
        insert into media_item (
          id, kind, title, year, tmdb_id, tmdb_type, overview, poster_path, episodes, sort_rank, created_at, updated_at
        ) values (
          'ghost-in-the-shell', 'movie', 'Ghost in the Shell', '1995', 9323, 'movie', 'keep the anime', '/kept.jpg', '[]', 0, 1, 1
        )
      `);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('ghost-in-the-shell', 'dan', 'ok', 11)",
      );
      const ratingsBefore = await client.execute("select count(*) as n from media_rating");

      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 210);
      const kinds = await client.execute(
        "select kind, count(*) as n from media_item group by kind order by kind",
      );
      assert.equal(Number(kinds.rows.find((row) => row.kind === "movie")?.n), 146);
      assert.equal(Number(kinds.rows.find((row) => row.kind === "tv")?.n), 64);
      const ratingsAfter = await client.execute("select count(*) as n from media_rating");
      assert.equal(Number(ratingsAfter.rows[0]?.n), Number(ratingsBefore.rows[0]?.n));
      const newRatings = await client.execute(
        `select count(*) as n from media_rating where media_item_id in (
          '300', '300-rise-of-an-empire', 'sparta', 'guardians-of-the-galaxy', 'good-morning-vietnam',
          'mr-nobody', 'children-of-men', 'ghost-in-the-shell-1995', 'ghost-in-the-shell-2017',
          'john-wick-chapter-2', 'solaris-1972', 'solaris-2002'
        )`,
      );
      assert.equal(Number(newRatings.rows[0]?.n), 0);

      const film = await client.execute(
        "select kind, title, year, tmdb_id, tmdb_type, poster_path, episodes from media_item where id = '300'",
      );
      assert.equal(film.rows[0]?.kind, "movie");
      assert.equal(film.rows[0]?.title, "300");
      assert.equal(film.rows[0]?.year, "2007");
      assert.equal(Number(film.rows[0]?.tmdb_id), 1271);
      assert.equal(film.rows[0]?.poster_path, "/h7Lcio0c9ohxPhSZg42eTlKIVVY.jpg");
      const filmEpisodes = mentions(film.rows[0]?.episodes);
      assert.deepEqual(slugs(film.rows[0]?.episodes), [EP11]);
      assert.equal(filmEpisodes[0]?.title, EP11_TITLE);

      const sparta = await client.execute(
        "select kind, year, wikipedia_url, tmdb_id, tmdb_type, poster_path, episodes from media_item where id = 'sparta'",
      );
      assert.equal(sparta.rows[0]?.kind, "tv");
      assert.equal(sparta.rows[0]?.year, "upcoming");
      assert.equal(sparta.rows[0]?.wikipedia_url, null);
      assert.equal(sparta.rows[0]?.poster_path, null);
      assert.equal(Number(sparta.rows[0]?.tmdb_id), 345104);
      assert.equal(sparta.rows[0]?.tmdb_type, "tv");
      assert.deepEqual(slugs(sparta.rows[0]?.episodes), [EP11]);

      const keptGhost = await client.execute(
        "select id, title, year, overview, poster_path, episodes from media_item where id = 'ghost-in-the-shell'",
      );
      assert.equal(keptGhost.rows[0]?.overview, "keep the anime");
      assert.equal(keptGhost.rows[0]?.year, "1995");
      assert.equal(keptGhost.rows[0]?.poster_path, "/kept.jpg");
      assert.deepEqual(slugs(keptGhost.rows[0]?.episodes), [EP11]);
      const duplicate = await client.execute(
        "select count(*) as n from media_item where id = 'ghost-in-the-shell-1995'",
      );
      assert.equal(Number(duplicate.rows[0]?.n), 0);
      const laterGhost = await client.execute(
        "select title, year, tmdb_id, poster_path, episodes from media_item where id = 'ghost-in-the-shell-2017'",
      );
      assert.equal(laterGhost.rows[0]?.title, "Ghost in the Shell");
      assert.equal(laterGhost.rows[0]?.year, "2017");
      assert.equal(Number(laterGhost.rows[0]?.tmdb_id), 315837);
      assert.equal(laterGhost.rows[0]?.poster_path, "/zCtL3UBgCoZzd7XTVGhvl6XY75E.jpg");
      assert.deepEqual(slugs(laterGhost.rows[0]?.episodes), [EP11]);
      const ghostRows = await client.execute(
        "select id, year from media_item where lower(title) = 'ghost in the shell' order by year",
      );
      assert.deepEqual(
        ghostRows.rows.map((row) => [row.id, row.year]),
        [
          ["ghost-in-the-shell", "1995"],
          ["ghost-in-the-shell-2017", "2017"],
        ],
      );

      const solaris = await client.execute(
        "select id, title, year, tmdb_id from media_item where lower(title) = 'solaris' order by year",
      );
      assert.deepEqual(
        solaris.rows.map((row) => [row.id, row.title, row.year, Number(row.tmdb_id)]),
        [
          ["solaris-1972", "Solaris", "1972", 593],
          ["solaris-2002", "Solaris", "2002", 2103],
        ],
      );

      const returnsAfter = mentions(
        (await client.execute("select episodes from media_item where id = 'batman-returns'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        returnsAfter.map((episode) => episode.slug),
        [...returnsEpisodesBefore.map((episode) => episode.slug), EP11],
      );
      assert.equal(returnsAfter.at(-1)?.title, EP11_TITLE);
      const returnsCols = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'batman-returns'",
      );
      assert.deepEqual(returnsCols.rows, returnsBefore.rows);
      const kept = await client.execute(
        "select rating from media_rating where media_item_id = 'batman-returns' and host = 'dan'",
      );
      assert.equal(kept.rows[0]?.rating, "two_up");
      const batmanRating = await client.execute(
        "select rating from media_rating where media_item_id = 'the-batman' and host = 'john'",
      );
      assert.equal(batmanRating.rows[0]?.rating, "one_up");
      const ghostRating = await client.execute(
        "select rating from media_rating where media_item_id = 'ghost-in-the-shell' and host = 'dan'",
      );
      assert.equal(ghostRating.rows[0]?.rating, "ok");

      const linked = [
        "blade-runner-2099",
        "the-batman",
        "the-batman-part-ii",
        "man-of-tomorrow",
        "avengers-doomsday",
        "spider-man-brand-new-day",
        "andor",
        "batman-returns",
      ];
      for (const id of linked) {
        const row = await client.execute({
          sql: "select episodes from media_item where id = ?",
          args: [id],
        });
        assert.ok(slugs(row.rows[0]?.episodes).includes(EP11), id);
      }
      const untouched = await client.execute("select episodes from media_item where id = 'alien'");
      assert.equal(slugs(untouched.rows[0]?.episodes).includes(EP11), false);
      const watchmen = await client.execute("select episodes from media_item where id = 'watchmen'");
      assert.equal(watchmen.rows.length, 1);
      assert.equal(slugs(watchmen.rows[0]?.episodes).includes(EP11), false);
      const skipped = await client.execute(
        `select count(*) as n from media_item
         where lower(title) in ('atlas shrugged', 'john wick', 'sin city', 'spartacus')
            or tmdb_id in (245891, 187, 9671, 46296, 61791)`,
      );
      assert.equal(Number(skipped.rows[0]?.n), 0);

      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(twice.rows[0]?.n), 210);
      const filmTwice = mentions(
        (await client.execute("select episodes from media_item where id = '300'")).rows[0]?.episodes,
      );
      assert.equal(filmTwice.filter((episode) => episode.slug === EP11).length, 1);
      const returnsTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'batman-returns'")).rows[0]
          ?.episodes,
      );
      assert.equal(returnsTwice.filter((episode) => episode.slug === EP11).length, 1);

      await client.execute("delete from media_item where id = 'children-of-men'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0023_media_ep11.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute(
        "select count(*) as n from media_item where id = 'children-of-men'",
      );
      assert.equal(Number(gone.rows[0]?.n), 0);
      const still = await client.execute(
        "select rating from media_rating where media_item_id = 'batman-returns' and host = 'dan'",
      );
      assert.equal(still.rows[0]?.rating, "two_up");
    } finally {
      client.close();
    }
  });

  it("applies the episode 11 migration on the preview database", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      for (const file of migrationFiles()) {
        await pg.exec(file.sql);
      }
      const count = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(count.rows[0]?.n, 210);
      const kinds = await pg.query<{ kind: string; n: number }>(
        "select kind, count(*)::int as n from media_item group by kind order by kind",
      );
      assert.equal(kinds.rows.find((row) => row.kind === "movie")?.n, 146);
      assert.equal(kinds.rows.find((row) => row.kind === "tv")?.n, 64);
      const ratings = await pg.query<{ n: number }>("select count(*)::int as n from media_rating");
      assert.equal(ratings.rows[0]?.n, 0);
      const ghosts = await pg.query<{ id: string; year: string; poster_path: string }>(
        "select id, year, poster_path from media_item where lower(title) = 'ghost in the shell' order by year",
      );
      assert.deepEqual(
        ghosts.rows.map((row) => [row.id, row.year]),
        [
          ["ghost-in-the-shell-1995", "1995"],
          ["ghost-in-the-shell-2017", "2017"],
        ],
      );
      assert.notEqual(ghosts.rows[0]?.poster_path, ghosts.rows[1]?.poster_path);
      const solaris = await pg.query<{ id: string }>(
        "select id from media_item where lower(title) = 'solaris' order by year",
      );
      assert.deepEqual(
        solaris.rows.map((row) => row.id),
        ["solaris-1972", "solaris-2002"],
      );
      const sparta = await pg.query<{ year: string; poster_path: string | null }>(
        "select year, poster_path from media_item where id = 'sparta'",
      );
      assert.equal(sparta.rows[0]?.year, "upcoming");
      assert.equal(sparta.rows[0]?.poster_path, null);
      const andor = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'andor'",
      );
      assert.equal(slugs(andor.rows[0]?.episodes).filter((slug) => slug === EP11).length, 1);
      await pg.exec(migrationFiles().find((file) => file.name === "0023_media_ep11.sql")!.sql);
      const again = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_item where id = '300'",
      );
      assert.equal(again.rows[0]?.n, 1);
      const linked = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'blade-runner-2099'",
      );
      assert.equal(
        mentions(linked.rows[0]?.episodes).filter((episode) => episode.slug === EP11).length,
        1,
      );
    } finally {
      await pg.close();
    }
  });

  it("adds the episode 12 titles once, links existing titles, and does not add ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const prior = files.filter((file) => file.name !== "0024_media_ep12.sql" && file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql");
      const added = files.find((file) => file.name === "0024_media_ep12.sql");
      assert.ok(added);
      assert.equal(sqlStatements(toSqlite(added.sql)).length, 22);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /insert\s+into\s+media_rating/i);
      assert.doesNotMatch(added.sql, /update\s+media_rating/i);
      const sqlBody = added.sql.replace(/--[^\n]*/g, "");
      assert.doesNotMatch(sqlBody, /jfk|ahsoka|iron man|kill bill|twin peaks|blue velvet|babylon 5|picard|voyager/i);
      assert.doesNotMatch(added.sql, /tmdb_id = 820\b/);
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 151);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('the-batman-part-ii', 'dan', 'two_up', 8), ('the-avengers-1961', 'john', 'one_up', 9), ('clarkson-s-farm', 'dan', 'ok', 10)",
      );
      const partBefore = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'the-batman-part-ii'",
      );
      const partEpisodesBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'the-batman-part-ii'")).rows[0]
          ?.episodes,
      );
      const avengersBefore = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, overview from media_item where id = 'the-avengers-1961'",
      );
      await client.execute(`
        insert into media_item (
          id, kind, title, year, tmdb_id, tmdb_type, overview, poster_path, episodes, sort_rank, created_at, updated_at
        ) values (
          'dune-lynch', 'movie', 'Dune', '1984', 841, 'movie', 'keep the lynch film', '/kept-dune.jpg', '[]', 0, 1, 1
        )
      `);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('dune-lynch', 'dan', 'two_up', 12)",
      );
      const ratingsBefore = await client.execute("select count(*) as n from media_rating");

      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 210);
      const kinds = await client.execute(
        "select kind, count(*) as n from media_item group by kind order by kind",
      );
      assert.equal(Number(kinds.rows.find((row) => row.kind === "movie")?.n), 146);
      assert.equal(Number(kinds.rows.find((row) => row.kind === "tv")?.n), 64);
      const ratingsAfter = await client.execute("select count(*) as n from media_rating");
      assert.equal(Number(ratingsAfter.rows[0]?.n), Number(ratingsBefore.rows[0]?.n));
      const newRatings = await client.execute(
        `select count(*) as n from media_rating where media_item_id in (
          'star-trek-starfleet-academy', 'star-trek-discovery', 'star-trek-enterprise', 'star-trek-deep-space-nine',
          'the-last-samurai', 'the-avengers-1998', 'dune-part-three', 'dune-part-two', 'dune-2021',
          'the-fall-guy-1981', 'the-bionic-woman', 'top-gun-maverick', 'elf', 'how-the-grinch-stole-christmas',
          'tombstone', 'the-accountant', 'the-accountant-2', 'hero-2002', 'alice-in-wonderland-2010'
        )`,
      );
      assert.equal(Number(newRatings.rows[0]?.n), 0);

      const academy = await client.execute(
        "select kind, title, year, tmdb_id, tmdb_type, poster_path, episodes from media_item where id = 'star-trek-starfleet-academy'",
      );
      assert.equal(academy.rows[0]?.kind, "tv");
      assert.equal(academy.rows[0]?.title, "Star Trek: Starfleet Academy");
      assert.equal(academy.rows[0]?.year, "2026–");
      assert.equal(Number(academy.rows[0]?.tmdb_id), 223530);
      assert.equal(academy.rows[0]?.poster_path, "/m4JnADIJkF5ck6jq7GUEcPBKxd0.jpg");
      assert.deepEqual(slugs(academy.rows[0]?.episodes), [EP12]);
      assert.equal(mentions(academy.rows[0]?.episodes)[0]?.title, EP12_TITLE);

      const keptDune = await client.execute(
        "select id, title, year, overview, poster_path, episodes from media_item where id = 'dune-lynch'",
      );
      assert.equal(keptDune.rows[0]?.overview, "keep the lynch film");
      assert.equal(keptDune.rows[0]?.year, "1984");
      assert.equal(keptDune.rows[0]?.poster_path, "/kept-dune.jpg");
      assert.deepEqual(slugs(keptDune.rows[0]?.episodes), [EP12]);
      const duplicateDune = await client.execute(
        "select count(*) as n from media_item where id = 'dune-1984'",
      );
      assert.equal(Number(duplicateDune.rows[0]?.n), 0);
      const dune2021 = await client.execute(
        "select title, year, tmdb_id, poster_path, episodes from media_item where id = 'dune-2021'",
      );
      assert.equal(dune2021.rows[0]?.title, "Dune");
      assert.equal(dune2021.rows[0]?.year, "2021");
      assert.equal(Number(dune2021.rows[0]?.tmdb_id), 438631);
      assert.equal(dune2021.rows[0]?.poster_path, "/v1tRXZ4JtD2Iv6fjkPvT4GiwslV.jpg");
      assert.deepEqual(slugs(dune2021.rows[0]?.episodes), [EP12]);
      const duneRows = await client.execute(
        "select id, year from media_item where lower(title) = 'dune' order by year",
      );
      assert.deepEqual(
        duneRows.rows.map((row) => [row.id, row.year]),
        [
          ["dune-lynch", "1984"],
          ["dune-2021", "2021"],
        ],
      );

      const avengers1998 = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, episodes from media_item where id = 'the-avengers-1998'",
      );
      assert.equal(avengers1998.rows[0]?.kind, "movie");
      assert.equal(avengers1998.rows[0]?.year, "1998");
      assert.equal(Number(avengers1998.rows[0]?.tmdb_id), 9320);
      assert.equal(avengers1998.rows[0]?.poster_path, "/1p5thyQ4pCy876HpdvFARqJ62N9.jpg");
      assert.deepEqual(slugs(avengers1998.rows[0]?.episodes), [EP12]);
      const avengers1961 = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, overview, episodes from media_item where id = 'the-avengers-1961'",
      );
      assert.equal(avengers1961.rows[0]?.kind, "tv");
      assert.equal(avengers1961.rows[0]?.year, "1961–1969");
      assert.equal(Number(avengers1961.rows[0]?.tmdb_id), 2473);
      assert.equal(avengers1961.rows[0]?.poster_path, avengersBefore.rows[0]?.poster_path);
      assert.equal(avengers1961.rows[0]?.overview, avengersBefore.rows[0]?.overview);
      assert.ok(slugs(avengers1961.rows[0]?.episodes).includes(EP8));
      assert.equal(slugs(avengers1961.rows[0]?.episodes).filter((slug) => slug === EP12).length, 1);

      const fallGuy = await client.execute(
        "select kind, year, tmdb_id, tmdb_type, episodes from media_item where id = 'the-fall-guy-1981'",
      );
      assert.equal(fallGuy.rows[0]?.kind, "tv");
      assert.equal(fallGuy.rows[0]?.year, "1981–1986");
      assert.equal(Number(fallGuy.rows[0]?.tmdb_id), 5031);
      assert.equal(fallGuy.rows[0]?.tmdb_type, "tv");
      assert.deepEqual(slugs(fallGuy.rows[0]?.episodes), [EP12]);

      const partAfter = mentions(
        (await client.execute("select episodes from media_item where id = 'the-batman-part-ii'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        partAfter.map((episode) => episode.slug),
        [...partEpisodesBefore.map((episode) => episode.slug), EP12],
      );
      assert.equal(partAfter.at(-1)?.title, EP12_TITLE);
      const partCols = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'the-batman-part-ii'",
      );
      assert.deepEqual(partCols.rows, partBefore.rows);
      const partRating = await client.execute(
        "select rating from media_rating where media_item_id = 'the-batman-part-ii' and host = 'dan'",
      );
      assert.equal(partRating.rows[0]?.rating, "two_up");
      const avengersRating = await client.execute(
        "select rating from media_rating where media_item_id = 'the-avengers-1961' and host = 'john'",
      );
      assert.equal(avengersRating.rows[0]?.rating, "one_up");
      const duneRating = await client.execute(
        "select rating from media_rating where media_item_id = 'dune-lynch' and host = 'dan'",
      );
      assert.equal(duneRating.rows[0]?.rating, "two_up");

      const linked = [
        "the-batman-part-ii",
        "batman-v-superman-dawn-of-justice",
        "on-her-majesty-s-secret-service",
        "the-avengers-1961",
        "avengers-doomsday",
        "the-six-million-dollar-man",
        "clarkson-s-farm",
      ];
      for (const id of linked) {
        const row = await client.execute({
          sql: "select episodes from media_item where id = ?",
          args: [id],
        });
        assert.ok(slugs(row.rows[0]?.episodes).includes(EP12), id);
      }
      const untouched = ["star-trek", "star-trek-the-next-generation", "top-gun", "the-batman", "casino-royale", "star-wars-ahsoka", "the-acolyte", "iron-man"];
      for (const id of untouched) {
        const row = await client.execute({
          sql: "select episodes from media_item where id = ?",
          args: [id],
        });
        assert.equal(row.rows.length, 1, id);
        assert.equal(slugs(row.rows[0]?.episodes).includes(EP12), false, id);
      }
      const skipped = await client.execute(
        "select count(*) as n from media_item where lower(title) = 'jfk' or tmdb_id = 820",
      );
      assert.equal(Number(skipped.rows[0]?.n), 0);

      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(twice.rows[0]?.n), 210);
      const academyTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'star-trek-starfleet-academy'")).rows[0]
          ?.episodes,
      );
      assert.equal(academyTwice.filter((episode) => episode.slug === EP12).length, 1);
      const partTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'the-batman-part-ii'")).rows[0]
          ?.episodes,
      );
      assert.equal(partTwice.filter((episode) => episode.slug === EP12).length, 1);

      await client.execute("delete from media_item where id = 'elf'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0024_media_ep12.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute("select count(*) as n from media_item where id = 'elf'");
      assert.equal(Number(gone.rows[0]?.n), 0);
      const still = await client.execute(
        "select rating from media_rating where media_item_id = 'the-batman-part-ii' and host = 'dan'",
      );
      assert.equal(still.rows[0]?.rating, "two_up");
    } finally {
      client.close();
    }
  });

  it("applies the episode 12 migration on the preview database", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      for (const file of migrationFiles()) {
        await pg.exec(file.sql);
      }
      const count = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(count.rows[0]?.n, 210);
      const kinds = await pg.query<{ kind: string; n: number }>(
        "select kind, count(*)::int as n from media_item group by kind order by kind",
      );
      assert.equal(kinds.rows.find((row) => row.kind === "movie")?.n, 146);
      assert.equal(kinds.rows.find((row) => row.kind === "tv")?.n, 64);
      const ratings = await pg.query<{ n: number }>("select count(*)::int as n from media_rating");
      assert.equal(ratings.rows[0]?.n, 0);
      const dunes = await pg.query<{ id: string; year: string; poster_path: string }>(
        "select id, year, poster_path from media_item where lower(title) = 'dune' order by year",
      );
      assert.deepEqual(
        dunes.rows.map((row) => [row.id, row.year]),
        [
          ["dune-1984", "1984"],
          ["dune-2021", "2021"],
        ],
      );
      assert.notEqual(dunes.rows[0]?.poster_path, dunes.rows[1]?.poster_path);
      const avengers = await pg.query<{ id: string; kind: string; year: string }>(
        "select id, kind, year from media_item where lower(title) = 'the avengers' order by year",
      );
      assert.deepEqual(
        avengers.rows.map((row) => [row.id, row.kind, row.year]),
        [
          ["the-avengers-1961", "tv", "1961–1969"],
          ["the-avengers-1998", "movie", "1998"],
        ],
      );
      const part = await pg.query<{ year: string; episodes: string }>(
        "select year, episodes from media_item where id = 'the-batman-part-ii'",
      );
      assert.equal(part.rows[0]?.year, "2028 (upcoming)");
      assert.equal(slugs(part.rows[0]?.episodes).filter((slug) => slug === EP12).length, 1);
      const maverick = await pg.query<{ year: string; tmdb_id: number }>(
        "select year, tmdb_id from media_item where id = 'top-gun-maverick'",
      );
      assert.equal(maverick.rows[0]?.year, "2022");
      assert.equal(maverick.rows[0]?.tmdb_id, 361743);
      const topGun = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'top-gun'",
      );
      assert.equal(slugs(topGun.rows[0]?.episodes).includes(EP12), false);
      await pg.exec(migrationFiles().find((file) => file.name === "0024_media_ep12.sql")!.sql);
      const again = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_item where id = 'dune-part-three'",
      );
      assert.equal(again.rows[0]?.n, 1);
      const linked = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'avengers-doomsday'",
      );
      assert.equal(
        mentions(linked.rows[0]?.episodes).filter((episode) => episode.slug === EP12).length,
        1,
      );
    } finally {
      await pg.close();
    }
  });

  it("adds the episode 13 titles once, links existing titles, and does not add ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const prior = files.filter((file) => file.name !== "0025_media_ep13.sql" && file.name !== "0027_media_ep14.sql");
      const added = files.find((file) => file.name === "0025_media_ep13.sql");
      assert.ok(added);
      assert.equal(sqlStatements(toSqlite(added.sql)).length, 31);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /insert\s+into\s+media_rating/i);
      assert.doesNotMatch(added.sql, /update\s+media_rating/i);
      const sqlBody = added.sql.replace(/--[^\n]*/g, "");
      assert.doesNotMatch(sqlBody, /captain america/i);
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 171);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('superman', 'dan', 'two_up', 8), ('vanilla-sky', 'john', 'one_up', 9), ('top-gun', 'dan', 'ok', 10)",
      );
      const supermanBefore = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'superman'",
      );
      const supermanEpisodesBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'superman'")).rows[0]
          ?.episodes,
      );
      const vanillaBefore = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, overview from media_item where id = 'vanilla-sky'",
      );
      await client.execute(`
        insert into media_item (
          id, kind, title, year, tmdb_id, tmdb_type, overview, poster_path, episodes, sort_rank, created_at, updated_at
        ) values (
          'spaceballs-kept', 'movie', 'Spaceballs', '1987', 957, 'movie', 'keep the 1987 film', '/kept-spaceballs.jpg', '[]', 0, 1, 1
        )
      `);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('spaceballs-kept', 'dan', 'two_up', 12)",
      );
      const ratingsBefore = await client.execute("select count(*) as n from media_rating");

      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 210);
      const kinds = await client.execute(
        "select kind, count(*) as n from media_item group by kind order by kind",
      );
      assert.equal(Number(kinds.rows.find((row) => row.kind === "movie")?.n), 146);
      assert.equal(Number(kinds.rows.find((row) => row.kind === "tv")?.n), 64);
      const ratingsAfter = await client.execute("select count(*) as n from media_rating");
      assert.equal(Number(ratingsAfter.rows[0]?.n), Number(ratingsBefore.rows[0]?.n));
      const newRatings = await client.execute(
        `select count(*) as n from media_rating where media_item_id in (
          'gran-torino', 'unforgiven', 'the-brand', 'spaceballs-the-new-one', 'ironheart',
          'black-panther', 'black-panther-wakanda-forever', 'blade-1998', 'the-legend-of-zelda',
          'digger', 'eyes-wide-shut', 'american-made', 'magnolia', 'collateral', 'american-psycho',
          'ray-2004', 'rob-lowe-the-outsider', 'the-outsiders', 'f1',
          'mission-impossible-the-final-reckoning', 'knight-and-day', 'top-gear', 'thor-ragnarok',
          'saturday-night-live', 'the-last-of-the-mohicans', 'the-incredibles', 'pans-labyrinth',
          'charlie-and-the-chocolate-factory'
        )`,
      );
      assert.equal(Number(newRatings.rows[0]?.n), 0);

      const gran = await client.execute(
        "select kind, title, year, tmdb_id, tmdb_type, poster_path, episodes from media_item where id = 'gran-torino'",
      );
      assert.equal(gran.rows[0]?.kind, "movie");
      assert.equal(gran.rows[0]?.title, "Gran Torino");
      assert.equal(gran.rows[0]?.year, "2008");
      assert.equal(Number(gran.rows[0]?.tmdb_id), 13223);
      assert.equal(gran.rows[0]?.poster_path, "/zUybYvxWdAJy5hhYovsXtHSWI1l.jpg");
      assert.deepEqual(slugs(gran.rows[0]?.episodes), [EP13]);
      assert.equal(mentions(gran.rows[0]?.episodes)[0]?.title, EP13_TITLE);

      const keptSpaceballs = await client.execute(
        "select id, title, year, overview, poster_path, episodes from media_item where id = 'spaceballs-kept'",
      );
      assert.equal(keptSpaceballs.rows[0]?.overview, "keep the 1987 film");
      assert.equal(keptSpaceballs.rows[0]?.year, "1987");
      assert.equal(keptSpaceballs.rows[0]?.poster_path, "/kept-spaceballs.jpg");
      assert.deepEqual(slugs(keptSpaceballs.rows[0]?.episodes), [EP13]);
      const duplicateSpaceballs = await client.execute(
        "select count(*) as n from media_item where id = 'spaceballs'",
      );
      assert.equal(Number(duplicateSpaceballs.rows[0]?.n), 0);
      const sequel = await client.execute(
        "select title, year, tmdb_id, poster_path, episodes from media_item where id = 'spaceballs-the-new-one'",
      );
      assert.equal(sequel.rows[0]?.title, "Spaceballs: The New One");
      assert.equal(sequel.rows[0]?.year, "2027 (upcoming)");
      assert.equal(Number(sequel.rows[0]?.tmdb_id), 1306322);
      assert.equal(sequel.rows[0]?.poster_path, "/2Aexrr55eKl75kf4SHzx0mYFEli.jpg");
      assert.deepEqual(slugs(sequel.rows[0]?.episodes), [EP13]);

      const blade = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, episodes from media_item where id = 'blade-1998'",
      );
      assert.equal(blade.rows[0]?.kind, "movie");
      assert.equal(blade.rows[0]?.year, "1998");
      assert.equal(Number(blade.rows[0]?.tmdb_id), 36647);
      assert.equal(blade.rows[0]?.poster_path, "/oWT70TvbsmQaqyphCZpsnQR7R32.jpg");
      assert.deepEqual(slugs(blade.rows[0]?.episodes), [EP13]);
      const bladeRunner = await client.execute(
        "select episodes from media_item where id = 'blade-runner'",
      );
      assert.equal(slugs(bladeRunner.rows[0]?.episodes).includes(EP13), false);

      const brand = await client.execute(
        "select kind, year, tmdb_id, poster_path, episodes from media_item where id = 'the-brand'",
      );
      assert.equal(brand.rows[0]?.kind, "movie");
      assert.equal(brand.rows[0]?.year, "upcoming");
      assert.equal(Number(brand.rows[0]?.tmdb_id), 972237);
      assert.deepEqual(slugs(brand.rows[0]?.episodes), [EP13]);

      const ray = await client.execute(
        "select title, year, tmdb_id, poster_path from media_item where id = 'ray-2004'",
      );
      assert.equal(ray.rows[0]?.title, "Ray");
      assert.equal(ray.rows[0]?.year, "2004");
      assert.equal(Number(ray.rows[0]?.tmdb_id), 1677);
      assert.equal(ray.rows[0]?.poster_path, "/tSPC7sO2XYNL9QcMmK88tuUALL5.jpg");

      const documentary = await client.execute(
        "select kind, year, tmdb_id, tmdb_type from media_item where id = 'rob-lowe-the-outsider'",
      );
      assert.equal(documentary.rows[0]?.kind, "movie");
      assert.equal(documentary.rows[0]?.year, "2026");
      assert.equal(Number(documentary.rows[0]?.tmdb_id), 1802703);
      assert.equal(documentary.rows[0]?.tmdb_type, "movie");

      const ironheart = await client.execute(
        "select kind, year, tmdb_id, tmdb_type, episodes from media_item where id = 'ironheart'",
      );
      assert.equal(ironheart.rows[0]?.kind, "tv");
      assert.equal(ironheart.rows[0]?.year, "2025");
      assert.equal(Number(ironheart.rows[0]?.tmdb_id), 114471);
      assert.equal(ironheart.rows[0]?.tmdb_type, "tv");
      assert.deepEqual(slugs(ironheart.rows[0]?.episodes), [EP13]);

      const supermanAfter = mentions(
        (await client.execute("select episodes from media_item where id = 'superman'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        supermanAfter.map((episode) => episode.slug),
        [...supermanEpisodesBefore.map((episode) => episode.slug), EP13],
      );
      assert.equal(supermanAfter.at(-1)?.title, EP13_TITLE);
      const supermanCols = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'superman'",
      );
      assert.deepEqual(supermanCols.rows, supermanBefore.rows);
      const vanillaAfter = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, overview, episodes from media_item where id = 'vanilla-sky'",
      );
      assert.equal(vanillaAfter.rows[0]?.kind, vanillaBefore.rows[0]?.kind);
      assert.equal(vanillaAfter.rows[0]?.title, vanillaBefore.rows[0]?.title);
      assert.equal(vanillaAfter.rows[0]?.year, vanillaBefore.rows[0]?.year);
      assert.equal(vanillaAfter.rows[0]?.poster_path, vanillaBefore.rows[0]?.poster_path);
      assert.equal(vanillaAfter.rows[0]?.overview, vanillaBefore.rows[0]?.overview);
      assert.ok(slugs(vanillaAfter.rows[0]?.episodes).includes(EP13));
      const supermanRating = await client.execute(
        "select rating from media_rating where media_item_id = 'superman' and host = 'dan'",
      );
      assert.equal(supermanRating.rows[0]?.rating, "two_up");
      const vanillaRating = await client.execute(
        "select rating from media_rating where media_item_id = 'vanilla-sky' and host = 'john'",
      );
      assert.equal(vanillaRating.rows[0]?.rating, "one_up");
      const topGunRating = await client.execute(
        "select rating from media_rating where media_item_id = 'top-gun' and host = 'dan'",
      );
      assert.equal(topGunRating.rows[0]?.rating, "ok");
      const spaceballsRating = await client.execute(
        "select rating from media_rating where media_item_id = 'spaceballs-kept' and host = 'dan'",
      );
      assert.equal(spaceballsRating.rows[0]?.rating, "two_up");

      const linked = [
        "the-big-bang-theory",
        "the-old-man-the-gun",
        "superman",
        "man-of-steel",
        "avengers-doomsday",
        "andor",
        "star-wars-starfighter",
        "project-hail-mary",
        "spider-man-brand-new-day",
        "vanilla-sky",
        "top-gun-maverick",
        "top-gun",
      ];
      for (const id of linked) {
        const row = await client.execute({
          sql: "select episodes from media_item where id = ?",
          args: [id],
        });
        assert.ok(slugs(row.rows[0]?.episodes).includes(EP13), id);
      }
      const untouched = ["mission-impossible", "blade-runner", "blade-runner-2049", "iron-man"];
      for (const id of untouched) {
        const row = await client.execute({
          sql: "select episodes from media_item where id = ?",
          args: [id],
        });
        assert.equal(row.rows.length, 1, id);
        assert.equal(slugs(row.rows[0]?.episodes).includes(EP13), false, id);
      }
      const skipped = await client.execute(
        "select count(*) as n from media_item where lower(title) = 'captain america'",
      );
      assert.equal(Number(skipped.rows[0]?.n), 0);

      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(twice.rows[0]?.n), 210);
      const granTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'gran-torino'")).rows[0]
          ?.episodes,
      );
      assert.equal(granTwice.filter((episode) => episode.slug === EP13).length, 1);
      const supermanTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'superman'")).rows[0]
          ?.episodes,
      );
      assert.equal(supermanTwice.filter((episode) => episode.slug === EP13).length, 1);

      await client.execute("delete from media_item where id = 'gran-torino'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0025_media_ep13.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute("select count(*) as n from media_item where id = 'gran-torino'");
      assert.equal(Number(gone.rows[0]?.n), 0);
      const still = await client.execute(
        "select rating from media_rating where media_item_id = 'superman' and host = 'dan'",
      );
      assert.equal(still.rows[0]?.rating, "two_up");
    } finally {
      client.close();
    }
  });

  it("applies the episode 13 migration on the preview database", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      for (const file of migrationFiles()) {
        await pg.exec(file.sql);
      }
      const count = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(count.rows[0]?.n, 210);
      const kinds = await pg.query<{ kind: string; n: number }>(
        "select kind, count(*)::int as n from media_item group by kind order by kind",
      );
      assert.equal(kinds.rows.find((row) => row.kind === "movie")?.n, 146);
      assert.equal(kinds.rows.find((row) => row.kind === "tv")?.n, 64);
      const ratings = await pg.query<{ n: number }>("select count(*)::int as n from media_rating");
      assert.equal(ratings.rows[0]?.n, 0);
      const spaceballs = await pg.query<{ id: string; year: string; poster_path: string }>(
        "select id, year, poster_path from media_item where lower(title) like 'spaceballs%' order by year",
      );
      assert.deepEqual(
        spaceballs.rows.map((row) => [row.id, row.year]),
        [
          ["spaceballs", "1987"],
          ["spaceballs-the-new-one", "2027 (upcoming)"],
        ],
      );
      const topGuns = await pg.query<{ id: string; year: string }>(
        "select id, year from media_item where lower(title) like 'top gun%' order by year",
      );
      assert.deepEqual(
        topGuns.rows.map((row) => [row.id, row.year]),
        [
          ["top-gun", "1986"],
          ["top-gun-maverick", "2022"],
        ],
      );
      const maverick = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'top-gun-maverick'",
      );
      assert.equal(slugs(maverick.rows[0]?.episodes).filter((slug) => slug === EP13).length, 1);
      const andor = await pg.query<{ year: string; episodes: string }>(
        "select year, episodes from media_item where id = 'andor'",
      );
      assert.equal(andor.rows[0]?.year, "2022–2025");
      assert.equal(slugs(andor.rows[0]?.episodes).filter((slug) => slug === EP13).length, 1);
      const chocolate = await pg.query<{ year: string; tmdb_id: number }>(
        "select year, tmdb_id from media_item where id = 'charlie-and-the-chocolate-factory'",
      );
      assert.equal(chocolate.rows[0]?.year, "2005");
      assert.equal(chocolate.rows[0]?.tmdb_id, 118);
      const mission = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'mission-impossible'",
      );
      assert.equal(slugs(mission.rows[0]?.episodes).includes(EP13), false);
      await pg.exec(migrationFiles().find((file) => file.name === "0025_media_ep13.sql")!.sql);
      const again = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_item where id = 'gran-torino'",
      );
      assert.equal(again.rows[0]?.n, 1);
      const linked = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'avengers-doomsday'",
      );
      assert.equal(
        mentions(linked.rows[0]?.episodes).filter((episode) => episode.slug === EP13).length,
        1,
      );
    } finally {
      await pg.close();
    }
  });

  it("adds the episode 14 titles once, links existing titles, and does not add ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const prior = files.filter((file) => file.name !== "0027_media_ep14.sql");
      const added = files.find((file) => file.name === "0027_media_ep14.sql");
      assert.ok(added);
      assert.equal(sqlStatements(toSqlite(added.sql)).length, 12);
      assert.doesNotMatch(added.sql, /drop\s+table/i);
      assert.doesNotMatch(added.sql, /insert\s+into\s+media_rating/i);
      assert.doesNotMatch(added.sql, /update\s+media_rating/i);
      const sqlBody = added.sql.replace(/--[^\n]*/g, "");
      assert.doesNotMatch(sqlBody, /robocop/i);
      assert.doesNotMatch(sqlBody, /donahue/i);
      assert.doesNotMatch(sqlBody, /60 minutes/i);
      assert.doesNotMatch(sqlBody, /knight rider/i);
      assert.doesNotMatch(sqlBody, /gladiator/i);
      assert.doesNotMatch(sqlBody, /forrest gump/i);
      assert.doesNotMatch(sqlBody, /captain america/i);
      await bootstrapSqliteSchema(client, prior);
      const before = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(before.rows[0]?.n), 200);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('avengers-doomsday', 'dan', 'two_up', 8), ('loki', 'john', 'one_up', 9), ('invincible', 'dan', 'ok', 10)",
      );
      const doomsdayBefore = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'avengers-doomsday'",
      );
      const doomsdayEpisodesBefore = mentions(
        (await client.execute("select episodes from media_item where id = 'avengers-doomsday'")).rows[0]
          ?.episodes,
      );
      const lokiBefore = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, overview from media_item where id = 'loki'",
      );
      await client.execute(`
        insert into media_item (
          id, kind, title, year, tmdb_id, tmdb_type, overview, poster_path, episodes, sort_rank, created_at, updated_at
        ) values (
          'the-town-kept', 'movie', 'The Town', '2010', 23168, 'movie', 'keep the 2010 film', '/kept-town.jpg', '[]', 0, 1, 1
        )
      `);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('the-town-kept', 'dan', 'two_up', 12)",
      );
      const ratingsBefore = await client.execute("select count(*) as n from media_rating");

      await bootstrapSqliteSchema(client, files);
      const count = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(count.rows[0]?.n), 210);
      const kinds = await client.execute(
        "select kind, count(*) as n from media_item group by kind order by kind",
      );
      assert.equal(Number(kinds.rows.find((row) => row.kind === "movie")?.n), 146);
      assert.equal(Number(kinds.rows.find((row) => row.kind === "tv")?.n), 64);
      const ratingsAfter = await client.execute("select count(*) as n from media_rating");
      assert.equal(Number(ratingsAfter.rows[0]?.n), Number(ratingsBefore.rows[0]?.n));
      const newRatings = await client.execute(
        `select count(*) as n from media_rating where media_item_id in (
          'wall-e', 'the-red-tent', 'pacific-rim', 'the-further-mis-adventures-of-cliff-booth',
          'once-upon-a-time-in-hollywood', 'good-will-hunting', '12-angry-men', 'dr-strangelove',
          'the-good-the-bad-and-the-ugly'
        )`,
      );
      assert.equal(Number(newRatings.rows[0]?.n), 0);

      const wall = await client.execute(
        "select kind, title, year, tmdb_id, tmdb_type, poster_path, episodes from media_item where id = 'wall-e'",
      );
      assert.equal(wall.rows[0]?.kind, "movie");
      assert.equal(wall.rows[0]?.title, "WALL·E");
      assert.equal(wall.rows[0]?.year, "2008");
      assert.equal(Number(wall.rows[0]?.tmdb_id), 10681);
      assert.equal(wall.rows[0]?.poster_path, "/hbhFnRzzg6ZDmm8YAmxBnQpQIPh.jpg");
      assert.deepEqual(slugs(wall.rows[0]?.episodes), [EP14]);
      assert.equal(mentions(wall.rows[0]?.episodes)[0]?.title, EP14_TITLE);

      const keptTown = await client.execute(
        "select id, title, year, overview, poster_path, episodes from media_item where id = 'the-town-kept'",
      );
      assert.equal(keptTown.rows[0]?.overview, "keep the 2010 film");
      assert.equal(keptTown.rows[0]?.year, "2010");
      assert.equal(keptTown.rows[0]?.poster_path, "/kept-town.jpg");
      assert.deepEqual(slugs(keptTown.rows[0]?.episodes), [EP14]);
      const duplicateTown = await client.execute(
        "select count(*) as n from media_item where id = 'the-town-2010'",
      );
      assert.equal(Number(duplicateTown.rows[0]?.n), 0);

      const tent = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, episodes from media_item where id = 'the-red-tent'",
      );
      assert.equal(tent.rows[0]?.kind, "movie");
      assert.equal(tent.rows[0]?.year, "1969");
      assert.equal(Number(tent.rows[0]?.tmdb_id), 8063);
      assert.equal(tent.rows[0]?.poster_path, "/ywTSr9hrYs72ZjIqZ9b805DNJfC.jpg");
      assert.deepEqual(slugs(tent.rows[0]?.episodes), [EP14]);

      const booth = await client.execute(
        "select kind, year, tmdb_id, poster_path, episodes from media_item where id = 'the-further-mis-adventures-of-cliff-booth'",
      );
      assert.equal(booth.rows[0]?.kind, "movie");
      assert.equal(booth.rows[0]?.year, "2026");
      assert.equal(Number(booth.rows[0]?.tmdb_id), 1457866);
      assert.equal(booth.rows[0]?.poster_path, "/thX8Rs7nfgmPHfCgjoFuRovy49l.jpg");
      assert.deepEqual(slugs(booth.rows[0]?.episodes), [EP14]);

      const hollywood = await client.execute(
        "select title, year, tmdb_id, poster_path from media_item where id = 'once-upon-a-time-in-hollywood'",
      );
      assert.equal(hollywood.rows[0]?.title, "Once Upon a Time in... Hollywood");
      assert.equal(hollywood.rows[0]?.year, "2019");
      assert.equal(Number(hollywood.rows[0]?.tmdb_id), 466272);
      assert.equal(hollywood.rows[0]?.poster_path, "/8j58iEBw9pOXFD2L0nt0ZXeHviB.jpg");

      const strangelove = await client.execute(
        "select title, year, tmdb_id, poster_path from media_item where id = 'dr-strangelove'",
      );
      assert.equal(
        strangelove.rows[0]?.title,
        "Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb",
      );
      assert.equal(strangelove.rows[0]?.year, "1964");
      assert.equal(Number(strangelove.rows[0]?.tmdb_id), 935);
      assert.equal(strangelove.rows[0]?.poster_path, "/gHm96BRW4GoI339rF1vYoYTB6Qe.jpg");

      const doomsdayAfter = mentions(
        (await client.execute("select episodes from media_item where id = 'avengers-doomsday'")).rows[0]
          ?.episodes,
      );
      assert.deepEqual(
        doomsdayAfter.map((episode) => episode.slug),
        [...doomsdayEpisodesBefore.map((episode) => episode.slug), EP14],
      );
      assert.equal(doomsdayAfter.at(-1)?.title, EP14_TITLE);
      const doomsdayCols = await client.execute(
        "select kind, title, year, wikipedia_url, tmdb_id, overview, poster_path, image, best_guess, sort_rank, created_at, updated_at from media_item where id = 'avengers-doomsday'",
      );
      assert.deepEqual(doomsdayCols.rows, doomsdayBefore.rows);
      const lokiAfter = await client.execute(
        "select kind, title, year, tmdb_id, poster_path, overview, episodes from media_item where id = 'loki'",
      );
      assert.equal(lokiAfter.rows[0]?.kind, lokiBefore.rows[0]?.kind);
      assert.equal(lokiAfter.rows[0]?.title, lokiBefore.rows[0]?.title);
      assert.equal(lokiAfter.rows[0]?.year, lokiBefore.rows[0]?.year);
      assert.equal(lokiAfter.rows[0]?.poster_path, lokiBefore.rows[0]?.poster_path);
      assert.equal(lokiAfter.rows[0]?.overview, lokiBefore.rows[0]?.overview);
      assert.ok(slugs(lokiAfter.rows[0]?.episodes).includes(EP14));
      const doomsdayRating = await client.execute(
        "select rating from media_rating where media_item_id = 'avengers-doomsday' and host = 'dan'",
      );
      assert.equal(doomsdayRating.rows[0]?.rating, "two_up");
      const lokiRating = await client.execute(
        "select rating from media_rating where media_item_id = 'loki' and host = 'john'",
      );
      assert.equal(lokiRating.rows[0]?.rating, "one_up");
      const invincibleRating = await client.execute(
        "select rating from media_rating where media_item_id = 'invincible' and host = 'dan'",
      );
      assert.equal(invincibleRating.rows[0]?.rating, "ok");
      const townRating = await client.execute(
        "select rating from media_rating where media_item_id = 'the-town-kept' and host = 'dan'",
      );
      assert.equal(townRating.rows[0]?.rating, "two_up");

      const linked = [
        "avengers-doomsday",
        "battlestar-galactica-2004",
        "avengers-secret-wars",
        "spider-man-brand-new-day",
        "loki",
        "invincible",
      ];
      for (const id of linked) {
        const row = await client.execute({
          sql: "select episodes from media_item where id = ?",
          args: [id],
        });
        assert.ok(slugs(row.rows[0]?.episodes).includes(EP14), id);
      }
      const untouched = [
        "battlestar-galactica-1978",
        "knight-rider",
        "alien",
        "iron-man",
      ];
      for (const id of untouched) {
        const row = await client.execute({
          sql: "select episodes from media_item where id = ?",
          args: [id],
        });
        assert.equal(row.rows.length, 1, id);
        assert.equal(slugs(row.rows[0]?.episodes).includes(EP14), false, id);
      }
      const skipped = await client.execute(
        `select count(*) as n from media_item
         where lower(title) in ('robocop', 'donahue', '60 minutes', 'gladiator', 'forrest gump', 'captain america')`,
      );
      assert.equal(Number(skipped.rows[0]?.n), 0);

      await bootstrapSqliteSchema(client, files);
      const twice = await client.execute("select count(*) as n from media_item");
      assert.equal(Number(twice.rows[0]?.n), 210);
      const wallTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'wall-e'")).rows[0]
          ?.episodes,
      );
      assert.equal(wallTwice.filter((episode) => episode.slug === EP14).length, 1);
      const doomsdayTwice = mentions(
        (await client.execute("select episodes from media_item where id = 'avengers-doomsday'")).rows[0]
          ?.episodes,
      );
      assert.equal(doomsdayTwice.filter((episode) => episode.slug === EP14).length, 1);

      await client.execute("delete from media_item where id = 'wall-e'");
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: ["0027_media_ep14.sql"],
      });
      await bootstrapSqliteSchema(client, files);
      const gone = await client.execute("select count(*) as n from media_item where id = 'wall-e'");
      assert.equal(Number(gone.rows[0]?.n), 0);
      const still = await client.execute(
        "select rating from media_rating where media_item_id = 'avengers-doomsday' and host = 'dan'",
      );
      assert.equal(still.rows[0]?.rating, "two_up");
    } finally {
      client.close();
    }
  });

  it("applies the episode 14 migration on the preview database", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      for (const file of migrationFiles()) {
        await pg.exec(file.sql);
      }
      const count = await pg.query<{ n: number }>("select count(*)::int as n from media_item");
      assert.equal(count.rows[0]?.n, 210);
      const kinds = await pg.query<{ kind: string; n: number }>(
        "select kind, count(*)::int as n from media_item group by kind order by kind",
      );
      assert.equal(kinds.rows.find((row) => row.kind === "movie")?.n, 146);
      assert.equal(kinds.rows.find((row) => row.kind === "tv")?.n, 64);
      const ratings = await pg.query<{ n: number }>("select count(*)::int as n from media_rating");
      assert.equal(ratings.rows[0]?.n, 0);
      const galacticas = await pg.query<{ id: string; year: string }>(
        "select id, year from media_item where lower(title) = 'battlestar galactica' order by year",
      );
      assert.deepEqual(
        galacticas.rows.map((row) => [row.id, row.year]),
        [
          ["battlestar-galactica-1978", "1978–1979"],
          ["battlestar-galactica-2004", "2004–2009"],
        ],
      );
      const reboot = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'battlestar-galactica-2004'",
      );
      assert.equal(slugs(reboot.rows[0]?.episodes).filter((slug) => slug === EP14).length, 1);
      const original = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'battlestar-galactica-1978'",
      );
      assert.equal(slugs(original.rows[0]?.episodes).includes(EP14), false);
      const wall = await pg.query<{ year: string; tmdb_id: number }>(
        "select year, tmdb_id from media_item where id = 'wall-e'",
      );
      assert.equal(wall.rows[0]?.year, "2008");
      assert.equal(wall.rows[0]?.tmdb_id, 10681);
      const knight = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'knight-rider'",
      );
      assert.equal(slugs(knight.rows[0]?.episodes).includes(EP14), false);
      await pg.exec(migrationFiles().find((file) => file.name === "0027_media_ep14.sql")!.sql);
      const again = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_item where id = 'wall-e'",
      );
      assert.equal(again.rows[0]?.n, 1);
      const linked = await pg.query<{ episodes: string }>(
        "select episodes from media_item where id = 'avengers-doomsday'",
      );
      assert.equal(
        mentions(linked.rows[0]?.episodes).filter((episode) => episode.slug === EP14).length,
        1,
      );
    } finally {
      await pg.close();
    }
  });

  it("copies every rating when four and three thumbs are added", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const added = files.find((file) => file.name === "0017_media_rating_thumbs.sql");
      assert.ok(added);
      const statements = sqlStatements(toSqlite(added.sql));
      assert.equal(statements.length, 5);
      assert.match(
        statements[2] ?? "",
        /insert into media_rating_new select \* from media_rating/i,
      );
      assert.doesNotMatch(added.sql, /\bupdate\s+media_rating\b/i);
      const prior = files.filter((file) => file.name !== added.name);
      await bootstrapSqliteSchema(client, prior);
      const expected = await seedRatingDistribution(client);
      assert.equal(expected.length, 139);
      const counts = new Map<string, number>();
      for (const row of expected) counts.set(row[2] ?? "", (counts.get(row[2] ?? "") ?? 0) + 1);
      assert.equal(counts.get("two_up"), 90);
      assert.equal(counts.get("one_up"), 12);
      assert.equal(counts.get("ok"), 14);
      assert.equal(counts.get("one_down"), 5);
      assert.equal(counts.get("two_down"), 2);
      assert.equal(counts.get("not_seen"), 16);

      await bootstrapSqliteSchema(client, files);
      assert.deepEqual(await readRatingRows(client), expected);
      const schema = String(
        (
          await client.execute(
            "select sql from sqlite_master where type = 'table' and name = 'media_rating'",
          )
        ).rows[0]?.sql,
      );
      assert.match(schema, /'four_up'/);
      assert.match(schema, /'three_up'/);
      assert.match(schema, /'two_up'/);
      assert.match(schema, /on delete cascade/i);
      assert.match(schema, /primary key/i);
      const leftover = await client.execute(
        "select name from sqlite_master where type = 'table' and name = 'media_rating_new'",
      );
      assert.equal(leftover.rows.length, 0);

      const before = await client.execute(
        "select rowid, media_item_id, host, rating, updated_at from media_rating order by rowid",
      );
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: [added.name],
      });
      await bootstrapSqliteSchema(client, files);
      const after = await client.execute(
        "select rowid, media_item_id, host, rating, updated_at from media_rating order by rowid",
      );
      assert.deepEqual(after.rows, before.rows);
      assert.deepEqual(await readRatingRows(client), expected);
      const applied = await client.execute({
        sql: "select count(*) as n from _migrations where name = ?",
        args: [added.name],
      });
      assert.equal(Number(applied.rows[0]?.n), 1);

      const items = await client.execute("select id from media_item order by id");
      const fresh = String(items.rows[70]?.id);
      const other = String(items.rows[71]?.id);
      assert.ok(fresh && other);
      await client.execute({
        sql: "insert into media_rating (media_item_id, host, rating, updated_at) values (?, 'john', 'four_up', 4)",
        args: [fresh],
      });
      await client.execute({
        sql: "insert into media_rating (media_item_id, host, rating, updated_at) values (?, 'dan', 'three_up', 3)",
        args: [fresh],
      });
      await client.execute({
        sql: "insert into media_rating (media_item_id, host, rating, updated_at) values (?, 'john', 'two_up', 2)",
        args: [other],
      });
      const stored = await client.execute({
        sql: "select host, rating from media_rating where media_item_id = ? order by host",
        args: [fresh],
      });
      assert.deepEqual(
        stored.rows.map((row) => [row.host, row.rating]),
        [
          ["dan", "three_up"],
          ["john", "four_up"],
        ],
      );
      await assert.rejects(() =>
        client.execute({
          sql: "insert into media_rating (media_item_id, host, rating, updated_at) values (?, 'dan', 'nope', 1)",
          args: [other],
        }),
      );
      await assert.rejects(() =>
        client.execute({
          sql: "insert into media_rating (media_item_id, host, rating, updated_at) values (?, 'dan', 'unrated', 1)",
          args: [other],
        }),
      );
      const still = await client.execute({
        sql: "select rating from media_rating where media_item_id = ? and host = 'john'",
        args: [other],
      });
      assert.equal(still.rows[0]?.rating, "two_up");

      await client.execute("pragma foreign_keys = on");
      const cascadeId = String(items.rows[72]?.id);
      assert.ok(cascadeId);
      await client.execute({
        sql: "insert into media_rating (media_item_id, host, rating, updated_at) values (?, 'dan', 'four_up', 8), (?, 'john', 'ok', 9)",
        args: [cascadeId, cascadeId],
      });
      await client.execute({ sql: "delete from media_item where id = ?", args: [cascadeId] });
      const gone = await client.execute({
        sql: "select count(*) as n from media_rating where media_item_id = ?",
        args: [cascadeId],
      });
      assert.equal(Number(gone.rows[0]?.n), 0);
      assert.deepEqual(
        await readRatingRows(client),
        [
          ...expected,
          [fresh, "dan", "three_up", "3"],
          [fresh, "john", "four_up", "4"],
          [other, "john", "two_up", "2"],
        ].sort((a, b) => a[0]!.localeCompare(b[0]!) || a[1]!.localeCompare(b[1]!)),
      );
    } finally {
      client.close();
    }
  });

  it("finishes a partial rating rebuild without changing stored ratings", async () => {
    const client = memory();
    try {
      const files = migrationFiles();
      const added = files.find((file) => file.name === "0017_media_rating_thumbs.sql");
      assert.ok(added);
      const prior = files.filter((file) => file.name !== added.name);
      await bootstrapSqliteSchema(client, prior);
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'john', 'two_up', 5), ('loki', 'dan', 'not_seen', 6)",
      );
      const expected = await readRatingRows(client);
      await client.execute(`
        create table media_rating_new (
          media_item_id text not null references media_item (id) on delete cascade,
          host text not null check (host in ('john', 'dan')),
          rating text not null check (rating in ('four_up', 'three_up', 'two_up', 'one_up', 'ok', 'one_down', 'two_down', 'not_seen')),
          updated_at bigint not null,
          primary key (media_item_id, host)
        )
      `);
      await client.execute(
        "insert into media_rating_new (media_item_id, host, rating, updated_at) values ('alien', 'john', 'ok', 1)",
      );

      await bootstrapSqliteSchema(client, files);
      assert.deepEqual(await readRatingRows(client), expected);
      const tables = await client.execute(
        "select name from sqlite_master where type = 'table' and name in ('media_rating', 'media_rating_new')",
      );
      assert.deepEqual(
        tables.rows.map((row) => row.name),
        ["media_rating"],
      );

      await client.execute("delete from media_rating");
      await client.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'dan', 'one_down', 11)",
      );
      await client.execute({
        sql: "delete from _migrations where name = ?",
        args: [added.name],
      });
      const kept = await readRatingRows(client);
      await client.execute(`
        create table media_rating_new (
          media_item_id text not null references media_item (id) on delete cascade,
          host text not null check (host in ('john', 'dan')),
          rating text not null check (rating in ('four_up', 'three_up', 'two_up', 'one_up', 'ok', 'one_down', 'two_down', 'not_seen')),
          updated_at bigint not null,
          primary key (media_item_id, host)
        )
      `);
      await client.execute("insert into media_rating_new select * from media_rating");
      await client.execute("drop table media_rating");
      await bootstrapSqliteSchema(client, files);
      assert.deepEqual(await readRatingRows(client), kept);
      const renamed = await client.execute(
        "select name from sqlite_master where type = 'table' and name in ('media_rating', 'media_rating_new')",
      );
      assert.deepEqual(
        renamed.rows.map((row) => row.name),
        ["media_rating"],
      );
    } finally {
      client.close();
    }
  });

  it("lets two racing rebuilds keep the same ratings", async () => {
    const path = "/tmp/spacebat-rating-0017.db";
    rmSync(path, { force: true });
    rmSync(`${path}-wal`, { force: true });
    rmSync(`${path}-shm`, { force: true });
    const left = createClient({ url: `file:${path}`, timeout: 250 });
    const right = createClient({ url: `file:${path}`, timeout: 250 });
    try {
      const files = migrationFiles();
      const added = files.find((file) => file.name === "0017_media_rating_thumbs.sql");
      assert.ok(added);
      const prior = files.filter((file) => file.name < added.name);
      await bootstrapSqliteSchema(left, prior);
      await left.execute(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'john', 'two_up', 15), ('loki', 'dan', 'ok', 16)",
      );
      const expected = await readRatingRows(left);
      const throughRebuild = files.filter((file) => file.name <= added.name);
      await Promise.all([
        bootstrapSqliteSchema(left, throughRebuild),
        bootstrapSqliteSchema(right, throughRebuild),
      ]);
      assert.deepEqual(await readRatingRows(left), expected);
      assert.deepEqual(await readRatingRows(right), expected);
      const recorded = await left.execute({
        sql: "select count(*) as n from _migrations where name = ?",
        args: [added.name],
      });
      assert.equal(Number(recorded.rows[0]?.n), 1);
    } finally {
      left.close();
      right.close();
      rmSync(path, { force: true });
      rmSync(`${path}-wal`, { force: true });
      rmSync(`${path}-shm`, { force: true });
    }
  });

  it("rebuilds the rating check on the preview database without changing rows", async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    try {
      await pg.waitReady;
      const files = migrationFiles();
      const base = files.find((file) => file.name === "0012_media.sql");
      const added = files.find((file) => file.name === "0017_media_rating_thumbs.sql");
      assert.ok(base);
      assert.ok(added);
      await pg.exec(base.sql);
      await pg.exec(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'john', 'two_up', 21), ('loki', 'dan', 'not_seen', 22)",
      );
      await pg.exec(added.sql);
      const rows = await pg.query<{
        media_item_id: string;
        host: string;
        rating: string;
        updated_at: string;
      }>(
        "select media_item_id, host, rating, updated_at::text from media_rating order by media_item_id, host",
      );
      assert.deepEqual(
        rows.rows.map((row) => [row.media_item_id, row.host, row.rating, row.updated_at]),
        [
          ["alien", "john", "two_up", "21"],
          ["loki", "dan", "not_seen", "22"],
        ],
      );
      await pg.exec(added.sql);
      const again = await pg.query<{ n: number }>("select count(*)::int as n from media_rating");
      assert.equal(again.rows[0]?.n, 2);
      await pg.exec(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('alien', 'dan', 'four_up', 4)",
      );
      await pg.exec(
        "insert into media_rating (media_item_id, host, rating, updated_at) values ('loki', 'john', 'three_up', 3)",
      );
      await assert.rejects(() =>
        pg.exec(
          "insert into media_rating (media_item_id, host, rating, updated_at) values ('loki', 'dan', 'nope', 1)",
        ),
      );
      await pg.exec("delete from media_item where id = 'alien'");
      const left = await pg.query<{ n: number }>(
        "select count(*)::int as n from media_rating where media_item_id = 'alien'",
      );
      assert.equal(left.rows[0]?.n, 0);
      const kept = await pg.query<{ rating: string }>(
        "select rating from media_rating where media_item_id = 'loki' and host = 'dan'",
      );
      assert.equal(kept.rows[0]?.rating, "not_seen");
    } finally {
      await pg.close();
    }
  });
});

const EP6 = "ai-meltdown-europe-cracks-gunn-to-batman-s-head-quantum";
const EP7 = "vets-the-brave-and-the-bold-jensen-hung-dc-re-loads-tokenize-this";
const EP8 = "one-light-day-away-space-superheroes-and-ant-ipo-ai-drama";
const EP9 = "dan-rides-a-robotaxi-in-texas-claude-at-2am-dc-the-future-is-the-past-taxes";
const EP10 = "jfk-whodunit-ai-and-the-three-laws-economic-charts-and-the-alien-simulation";
const EP11 = "spin-the-gunn-100-a-punch-trade-in-education-diy-gpu";
const EP11_TITLE = "Spin the Gunn, $100 a Punch, Trade-in eDuCaTiOn, DIY GPU";
const EP12 = "naval-crisis-dune-dc-driverless-trucks-and-the-battle-for-ai-control";
const EP12_TITLE = "Naval Crisis?, Dune, DC, Driverless Trucks, and the Battle for AI Control";
const EP13 = "christmas-eve-eve-dan-s-190-proof-vodka-doom-for-marvel-end-of-the-world-57-ai";
const EP13_TITLE = "Christmas Eve Eve, Dan's 190 Proof Vodka, Doom for Marvel?, End of the World #57) AI";
const EP14 = "claude-backlash-ai-your-vs-their-a-living-wage-a-very-tech-heavy-conversation";
const EP14_TITLE = "Claude Backlash, AI - Your$ vs Their$, A Living Wage: A Very Tech-Heavy Conversation";
const EP6_TITLE = "AI Meltdown, Europe Cracks, Gunn to Batman's Head, Quantum!?!";
const EP7_TITLE = 'Vets - The Brave and the Bold, Jensen "Hung", DC Re-Loads, Tokenize "This"';

function mentions(raw: unknown): { slug: string; title: string; timestamp?: string }[] {
  const parsed = JSON.parse(String(raw)) as { slug: string; title: string; timestamp?: string }[];
  assert.ok(Array.isArray(parsed));
  return parsed;
}

function slugs(raw: unknown): string[] {
  return mentions(raw).map((episode) => episode.slug);
}

const RATING_DISTRIBUTION = [
  ["two_up", 90],
  ["one_up", 12],
  ["ok", 14],
  ["one_down", 5],
  ["two_down", 2],
  ["not_seen", 16],
] as const;

async function seedRatingDistribution(client: Client): Promise<string[][]> {
  const items = await client.execute("select id from media_item order by id");
  const ids = items.rows.map((row) => String(row.id));
  assert.ok(ids.length >= 73);
  const expected: string[][] = [];
  let slot = 0;
  for (const [rating, count] of RATING_DISTRIBUTION) {
    for (let i = 0; i < count; i += 1) {
      const id = ids[Math.floor(slot / 2)];
      const host = slot % 2 === 0 ? "john" : "dan";
      const updated = 1_700_000_000_000 + slot;
      assert.ok(id);
      await client.execute({
        sql: "insert into media_rating (media_item_id, host, rating, updated_at) values (?, ?, ?, ?)",
        args: [id, host, rating, updated],
      });
      expected.push([id, host, rating, String(updated)]);
      slot += 1;
    }
  }
  assert.equal(slot, 139);
  expected.sort((a, b) => a[0]!.localeCompare(b[0]!) || a[1]!.localeCompare(b[1]!));
  return expected;
}

async function readRatingRows(client: Client): Promise<string[][]> {
  const result = await client.execute(
    "select media_item_id, host, rating, updated_at from media_rating order by media_item_id, host",
  );
  return result.rows.map((row) => [
    String(row.media_item_id),
    String(row.host),
    String(row.rating),
    String(row.updated_at),
  ]);
}
