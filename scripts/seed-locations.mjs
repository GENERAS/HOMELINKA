import { Pool } from "@neondatabase/serverless";
import { rwandaLocation } from "@devrw/rwanda-location";
import { config } from "dotenv";

config({ path: ".env.local" });

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
const pool = new Pool({ connectionString });

const BATCH = 500;

function slugify(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function assignSlugs(rows, parentIndex) {
  const used = new Map();
  return rows.map((row) => {
    const parent = row[parentIndex];
    const set = used.get(parent) ?? new Set();
    let slug = slugify(row[1]) || String(row[0]);
    if (set.has(slug)) slug = `${slug}-${String(row[0]).toLowerCase()}`;
    set.add(slug);
    used.set(parent, set);
    return [...row, slug];
  });
}

function buildInsert(table, columns, rows, conflict) {
  const params = [];
  const tuples = rows.map((row) => {
    const cells = row.map((value) => {
      params.push(value);
      return `$${params.length}`;
    });
    return `(${cells.join(", ")})`;
  });
  return {
    text: `insert into ${table} (${columns.join(", ")}) values ${tuples.join(", ")} ${conflict}`,
    params,
  };
}

async function insertAll(client, table, columns, rows, conflict) {
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    const { text, params } = buildInsert(table, columns, batch, conflict);
    await client.query(text, params);
  }
  console.log(`${table.padEnd(10)} upserted ${rows.length}`);
}

async function main() {
  const provinces = assignSlugs(
    rwandaLocation.getProvinces().map((p) => [p.code, p.name]),
    -1,
  );
  const districts = assignSlugs(
    rwandaLocation
      .getDistricts()
      .map((d) => [d.code, d.name, d.provinceCode]),
    2,
  );
  const sectors = assignSlugs(
    rwandaLocation
      .getSectors()
      .map((s) => [s.code, s.name, s.districtCode]),
    2,
  );
  const cells = rwandaLocation
    .getCells()
    .map((c) => [c.code, c.name, c.sectorCode]);
  const villages = rwandaLocation
    .getVillages()
    .map((v) => [v.code, v.name, v.cellCode]);

  const client = await pool.connect();
  try {
    await client.query("begin");
    await insertAll(
      client,
      "provinces",
      ["code", "name", "slug"],
      provinces,
      "on conflict (code) do update set name = excluded.name, slug = excluded.slug",
    );
    await insertAll(
      client,
      "districts",
      ["code", "name", "province_code", "slug"],
      districts,
      "on conflict (code) do update set name = excluded.name, province_code = excluded.province_code, slug = excluded.slug",
    );
    await insertAll(
      client,
      "sectors",
      ["code", "name", "district_code", "slug"],
      sectors,
      "on conflict (code) do update set name = excluded.name, district_code = excluded.district_code, slug = excluded.slug",
    );
    await insertAll(
      client,
      "cells",
      ["code", "name", "sector_code"],
      cells,
      "on conflict (code) do update set name = excluded.name, sector_code = excluded.sector_code",
    );
    await insertAll(
      client,
      "villages",
      ["code", "name", "cell_code"],
      villages,
      "on conflict (code) do update set name = excluded.name, cell_code = excluded.cell_code",
    );

    const backfillProvince = await client.query(`
      update listings l
      set province_code = d.province_code, province_name = p.name
      from sectors s
      join districts d on s.district_code = d.code
      join provinces p on d.province_code = p.code
      where l.sector_code = s.code and l.province_code is null
    `);
    const backfillVillage = await client.query(`
      update listings l
      set village_code = v.code, village_name = v.name
      from (
        select distinct on (cell_code) cell_code, code, name
        from villages
        order by cell_code, code
      ) v
      where l.cell_code = v.cell_code and l.village_code is null
    `);
    await client.query("commit");

    console.log(
      `backfilled listings: province=${backfillProvince.rowCount} village=${backfillVillage.rowCount}`,
    );

    const counts = await client.query(`
      select 'provinces' as level, count(*)::int as n from provinces
      union all select 'districts', count(*)::int from districts
      union all select 'sectors', count(*)::int from sectors
      union all select 'cells', count(*)::int from cells
      union all select 'villages', count(*)::int from villages
    `);
    console.table(counts.rows);
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
