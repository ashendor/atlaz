#!/usr/bin/env node
/**
 * Seeds the Northwind Components SAS × Meridian Procurement Ltd invoice discounting demo.
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (same as .env.local).
 *
 * Usage:
 *   node scripts/seed-northwind-demo.mjs
 *   node scripts/seed-northwind-demo.mjs --reset
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import {
  MERIDIAN_BUYER_ID,
  NORTHWIND_SUPPLIER_ID,
  DEMO_CASE_ID,
  DEMO_CASE_NUMBER,
} from "./seed-constants.mjs";

function loadEnvLocal() {
  const p = resolve(process.cwd(), ".env.local");
  if (!existsSync(p)) {
    console.error("Missing .env.local — copy from .env.example and add Supabase keys.");
    process.exit(1);
  }
  const env = {};
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const key = t.slice(0, eq).trim();
    let val = t.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

const reset = process.argv.includes("--reset");

async function main() {
  const env = loadEnvLocal();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
    process.exit(1);
  }

  const sb = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (reset) {
    const { error: delErr } = await sb
      .from("onboarding_cases")
      .delete()
      .eq("id", DEMO_CASE_ID);
    if (delErr) {
      console.warn("Delete demo case (optional):", delErr.message);
    }
    await sb.from("entities").upsert(
      {
        id: NORTHWIND_SUPPLIER_ID,
        kind: "supplier",
        legal_name: "",
        country: "",
        active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );
  }

  const { data: existing } = await sb
    .from("onboarding_cases")
    .select("id, stage")
    .eq("case_number", DEMO_CASE_NUMBER)
    .maybeSingle();

  if (existing && !reset) {
    const origin = env.NEXT_PUBLIC_APP_ORIGIN || "http://localhost:3000";
    console.log("");
    console.log("Demo case already exists.");
    console.log("  Case ID:  ", existing.id);
    console.log("  Stage:    ", existing.stage);
    console.log("  Open:     ", `${origin}/workspace/supplier/${existing.id}`);
    console.log("");
    if (existing.stage !== "profile") {
      console.log("For a fresh run from empty profile, execute:");
      console.log("  npm run seed:northwind -- --reset");
      console.log("");
    }
    return;
  }

  const { error: merErr } = await sb.from("entities").upsert(
    {
      id: MERIDIAN_BUYER_ID,
      kind: "buyer",
      legal_name: "Meridian Procurement Ltd",
      country: "GB",
      lei: "549300MERIDIAN00000001",
      annual_invoice_volume_usd: 25000000,
      active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (merErr) throw new Error(`Meridian buyer: ${merErr.message}`);

  const { error: supErr } = await sb.from("entities").upsert(
    {
      id: NORTHWIND_SUPPLIER_ID,
      kind: "supplier",
      legal_name: "",
      country: "",
      active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (supErr) throw new Error(`Supplier: ${supErr.message}`);

  const { error: caseErr } = await sb.from("onboarding_cases").upsert(
    {
      id: DEMO_CASE_ID,
      case_number: DEMO_CASE_NUMBER,
      stage: "profile",
      supplier_entity_id: NORTHWIND_SUPPLIER_ID,
      buyer_entity_id: null,
      approval_status: null,
      approval_notes: null,
      activated_at: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (caseErr) throw new Error(`Case: ${caseErr.message}`);

  await sb.from("agent_events").delete().eq("case_id", DEMO_CASE_ID);

  const { error: evErr } = await sb.from("agent_events").insert([
    {
      case_id: DEMO_CASE_ID,
      event_type: "case_started",
      payload: { caseNumber: DEMO_CASE_NUMBER },
    },
    {
      case_id: DEMO_CASE_ID,
      event_type: "supplier_profile_requested",
      payload: {},
    },
  ]);
  if (evErr) throw new Error(`agent_events: ${evErr.message}`);

  const origin = env.NEXT_PUBLIC_APP_ORIGIN || "http://localhost:3000";
  console.log("");
  console.log("Invoice discounting demo seeded.");
  console.log("  Program:   invoice discounting");
  console.log("  Supplier:  Northwind Components SAS (enter on profile step)");
  console.log("  Buyer:     Meridian Procurement Ltd (link after documents)");
  console.log("  Case ID:   ", DEMO_CASE_ID);
  console.log("  Open:      ", `${origin}/workspace/supplier/${DEMO_CASE_ID}`);
  console.log("");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
