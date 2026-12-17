import { useState } from "react";
import api from "../../services/api";
import useApi, { useRun } from "../../hooks/useApi";
import { Async, Badge, Card, Field, Notice, PageHeader, Pagination, Table } from "../../components/ui";
import { formatDate } from "../../utils/format";

const ROLES = ["student", "employer", "coordinator", "evaluator", "admin"];

export default function Users() {
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "coordinator" });
  const [filter, setFilter] = useState({ role: "", q: "" });
  const [applied, setApplied] = useState({ role: "", q: "" });
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ page, limit: 10 });
  if (applied.role) params.set("role", applied.role);
  if (applied.q) params.set("q", applied.q);
  const state = useApi(`/admin/users?${params.toString()}`);
  const [notice, run] = useRun(state.reload);

  const create = (e) => {
    e.preventDefault();
    run(() => api.post("/admin/users", form), "User created");
  };

  const toggle = (u) =>
    run(() => api.patch(`/admin/users/${u.id}/active`, { isActive: !u.is_active }), u.is_active ? "User disabled" : "User enabled");

  const search = (e) => {
    e.preventDefault();
    setApplied(filter);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Users" subtitle="Create coordinator, evaluator and admin accounts, or disable users" />
      <Notice notice={notice} />
      <Card title="Create an account">
        <form onSubmit={create}>
          <div className="form-grid">
            <Field label="Full name">
              <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            </Field>
            <Field label="Email">
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </Field>
            <Field label="Password (8+ characters)">
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </Field>
            <Field label="Role">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <button className="btn btn-auto" type="submit">
            Create
          </button>
        </form>
      </Card>

      <Card title="All users">
        <form onSubmit={search} className="row" style={{ marginBottom: 12 }}>
          <select value={filter.role} onChange={(e) => setFilter({ ...filter, role: e.target.value })}>
            <option value="">All roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input placeholder="Name or email" value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
          <button className="btn btn-small" type="submit">
            Search
          </button>
        </form>
        <Async state={state}>
          {(d) => (
            <>
              <Table
                columns={[
                  { key: "full_name", label: "Name" },
                  { key: "email", label: "Email" },
                  { key: "role", label: "Role" },
                  { label: "Active", render: (r) => <Badge value={r.is_active ? "approved" : "rejected"} /> },
                  { label: "Created", render: (r) => formatDate(r.created_at) },
                  {
                    label: "",
                    render: (r) => (
                      <button className="btn btn-small btn-light" onClick={() => toggle(r)}>
                        {r.is_active ? "Disable" : "Enable"}
                      </button>
                    ),
                  },
                ]}
                rows={d.users}
              />
              <Pagination page={d.pagination.page} totalPages={d.pagination.totalPages} onChange={setPage} />
            </>
          )}
        </Async>
      </Card>
    </>
  );
}