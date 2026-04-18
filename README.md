# AtlaZ

Supply chain finance workspace UI with **supplier invoice discounting** onboarding (Supabase-backed).

## Local setup

### 1. Supabase

1. Create a [Supabase](https://supabase.com) project.
2. In **SQL Editor**, run the migrations **in order**:
   - `supabase/migrations/001_supplier_onboarding.sql`
   - `supabase/migrations/002_storage_bucket_and_policies.sql`
   - `supabase/migrations/003_meridian_buyer_seed.sql` (adds demo buyer **Meridian Procurement Ltd**)
3. Confirm the storage bucket `onboarding-documents` exists (**Storage** → buckets) after migration `002`.

### 2. Environment

Copy `.env.example` to `.env.local` and set:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key (client) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (server tools + seed script) |
| `OPENAI_BASE_URL` | Optional — defaults to `http://localhost:11434/v1` (Ollama). Use `https://api.openai.com/v1` for OpenAI. |
| `OPENAI_API_KEY` | Optional — defaults to `ollama` (Ollama dummy key). Set your OpenAI key for cloud. |
| `OPENAI_MODEL` | Optional — defaults to `qwen2.5:latest` for local Ollama (or set e.g. `gpt-4o-mini` for OpenAI). |
| `NEXT_PUBLIC_APP_ORIGIN` | Optional — printed in seed output (defaults to `http://localhost:3000`) |

### 3. Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Demo: Northwind × Meridian (full invoice discounting flow)

Seed data:

- **Buyer (database):** Meridian Procurement Ltd (`22222222-2222-4222-8222-222222222201`) — appears in the buyer dropdown.
- **Supplier onboarding:** **Northwind Components SAS** — you enter this on the profile step; the seeded case starts with **empty** profile fields.
- **Program:** Invoice discounting (`invoice_discounting`).

### Seed the demo case

```bash
npm run seed:northwind
```

The script prints a URL. The stable case id is:

`44444444-4444-4444-8444-444444444401`

So the workspace is always:

`http://localhost:3000/workspace/supplier/44444444-4444-4444-8444-444444444401`

(Override the host with `NEXT_PUBLIC_APP_ORIGIN` if needed.)

To wipe the demo case and start again from **profile** with an empty supplier row:

```bash
npm run seed:northwind -- --reset
```

Constants live in `scripts/seed-constants.mjs`.

### Manual test checklist

1. **Profile** — Enter company name **Northwind Components SAS**, country **FR** (or another allowed ISO code from the app rules), annual invoice volume **≥ 100,000 USD** (e.g. `500000`). Save.
2. **Documents** — Upload two files (e.g. PDFs) for **incorporation** and **financials**. The API uploads to storage and marks them verified so you can continue.
3. **Buyer link** — Choose **Meridian Procurement Ltd** and save.
4. **Eligibility** — Run the eligibility check; it should pass when country, volume, documents, and buyer relationship are satisfied.
5. **Review** — Type `YES` in the confirmation field, then submit for approval.
6. **Approval** — In the right-hand panel, choose **Approve** (invoice discounting context).
7. **Activate** — After approval, use **Activate program access** to set the case to **active**.

If anything fails, check Supabase env vars, storage bucket policies, and the browser network tab for API errors.

---

## Workspace preview (playground)

The `/workspace` route is a separate AG-UI playground with local demo payloads, not the live supplier onboarding flow.

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
