import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import useApi, { getError } from "../../hooks/useApi";
import { Alert, Async, Card, Field, PageHeader, Pagination } from "../../components/ui";
import { formatDate } from "../../utils/format";

const EMPTY = { q: "", location: "", workMode: "", skill: "", sort: "newest" };

export default function Jobs() {
  const [form, setForm] = useState(EMPTY);
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState(null);
  const skills = useApi("/students/skills");

  const params = new URLSearchParams({ page, limit: 6, sort: filters.sort });
  ["q", "location", "workMode", "skill"].forEach((k) => {
    if (filters[k]) params.set(k, filters[k]);
  });
  const state = useApi(`/jobs?${params.toString()}`);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const search = (e) => {
    e.preventDefault();
    setFilters(form);
    setPage(1);
  };

  const save = async (id) => {
    try {
      await api.post(`/students/me/saved/${id}`);
      setNotice({ type: "success", text: "Job saved" });
    } catch (err) {
      setNotice({ type: "error", text: getError(err) });
    }
  };

  return (
    <>
      <PageHeader title="Find jobs" subtitle="Search approved internships and jobs" />
      {notice && <Alert type={notice.type}>{notice.text}</Alert>}
      <Card>
        <form onSubmit={search}>
          <div className="form-grid">
            <Field label="Search">
              <input name="q" value={form.q} onChange={handleChange} placeholder="Title or keyword" />
            </Field>
            <Field label="Location">
              <input name="location" value={form.location} onChange={handleChange} />
            </Field>
            <Field label="Work mode">
              <select name="workMode" value={form.workMode} onChange={handleChange}>
                <option value="">Any</option>
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </Field>
            <Field label="Skill">
              <select name="skill" value={form.skill} onChange={handleChange}>
                <option value="">Any</option>
                {(skills.data || []).map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Sort by">
              <select name="sort" value={form.sort} onChange={handleChange}>
                <option value="newest">Newest first</option>
                <option value="deadline">Closest deadline</option>
              </select>
            </Field>
          </div>
          <button className="btn btn-auto" type="submit">
            Search
          </button>
        </form>
      </Card>

      <Async state={state}>
        {(data) => (
          <>
            {data.jobs.length === 0 && <p className="muted">No jobs match your search.</p>}
            <div className="grid-2">
              {data.jobs.map((j) => (
                <Card key={j.id}>
                  <h3>
                    <Link to={`/jobs/${j.id}`}>{j.title}</Link>
                  </h3>
                  <p className="muted">
                    {j.company_name} | {j.location || "Location not set"} | {j.work_mode}
                  </p>
                  <p>Deadline: {formatDate(j.deadline)}</p>
                  <div className="tags">
                    {j.skills.map((s) => (
                      <span key={s} className="tag">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="row">
                    <Link to={`/jobs/${j.id}`}>View and apply</Link>
                    <button className="btn btn-small btn-light" onClick={() => save(j.id)}>
                      Save
                    </button>
                  </div>
                </Card>
              ))}
            </div>
            <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
          </>
        )}
      </Async>
    </>
  );
}