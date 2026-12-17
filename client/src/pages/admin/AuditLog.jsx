import { useState } from "react";
import useApi from "../../hooks/useApi";
import { Async, Card, Field, PageHeader, Pagination, Table } from "../../components/ui";
import { formatDateTime } from "../../utils/format";

const ENTITIES = ["application", "company", "job", "internship", "interview", "offer", "user", "logbook"];

export default function AuditLog() {
  const [form, setForm] = useState({ action: "", entityType: "" });
  const [applied, setApplied] = useState({ action: "", entityType: "" });
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ page, limit: 15 });
  if (applied.action) params.set("action", applied.action);
  if (applied.entityType) params.set("entityType", applied.entityType);
  const state = useApi(`/admin/audit-logs?${params.toString()}`);

  const search = (e) => {
    e.preventDefault();
    setApplied(form);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Audit log" subtitle="Who did what and when (approvals, status changes, assignments)" />
      <Card>
        <form onSubmit={search}>
          <div className="form-grid">
            <Field label="Action (exact name, e.g. job_approved)">
              <input value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} />
            </Field>
            <Field label="Type">
              <select value={form.entityType} onChange={(e) => setForm({ ...form, entityType: e.target.value })}>
                <option value="">All</option>
                {ENTITIES.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <button className="btn btn-auto" type="submit">
            Filter
          </button>
        </form>
      </Card>
      <Card>
        <Async state={state}>
          {(d) => (
            <>
              <Table
                columns={[
                  { label: "When", render: (r) => formatDateTime(r.created_at) },
                  { label: "User", render: (r) => (r.user_name ? `${r.user_name} (${r.user_role})` : "-") },
                  { key: "action", label: "Action" },
                  { label: "Entity", render: (r) => `${r.entity_type} ${r.entity_id ?? ""}` },
                  { label: "Details", render: (r) => (r.details ? JSON.stringify(r.details) : "-") },
                ]}
                rows={d.logs}
                empty="No log entries match"
              />
              <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onChange={setPage} />
            </>
          )}
        </Async>
      </Card>
    </>
  );
}