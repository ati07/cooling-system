CREATE TABLE IF NOT EXISTS service_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  job_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT DEFAULT '',
  customer_address TEXT NOT NULL,
  ac_brand TEXT DEFAULT '',
  ac_model TEXT DEFAULT '',
  issue_description TEXT NOT NULL,
  service_performed TEXT DEFAULT '',
  technician_name TEXT DEFAULT 'Unassigned',
  charge_amount_inr INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  job_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS service_jobs_company_status_idx ON service_jobs(company_id, status);
CREATE INDEX IF NOT EXISTS service_jobs_created_idx ON service_jobs(created_at);
