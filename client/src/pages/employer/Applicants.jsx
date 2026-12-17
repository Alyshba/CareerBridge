import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../services/api";
import useApi, { getError } from "../../hooks/useApi";
import { Alert, Async, Badge, Card, Field, PageHeader, Table } from "../../components/ui";
import { fileUrl, formatDate } from "../../utils/format";

const NEXT = {
  applied: ["screening", "shortlisted", "rejected"],
  screening: ["shortlisted", "rejected"],
  shortlisted: ["rejected"],
  interview: ["rejected"],
  offered: ["rejected"],
};

function ManageApplicant({ app, onDone }) {
  const [note, setNote] = useState("");
  const [iv, setIv] = useState({ scheduledAt: "", mode: "online", locationOrLink: "" });
  const [offerFile, setOfferFile] = useState(null);
  const [notice, setNotice] = useState(null);

  const run = async (action, okText) => {
    setNotice(null);
    try {
      await action();
      setNotice({ type: "success", text: okText });
      onDone();
    } catch (err) {
      setNotice({ type: "error", text: getError(err) });
    }
  };

  const changeStatus = (status) =>
    run(() => api.patch(`/applications/${app.id}/status`, { status, note }), `Moved to ${status}`);

  const schedule = (e) => {
    e.preventDefault();
    run(
      () =>
        api.post("/interviews", {
          applicationId: app.id,
          scheduledAt: new Date(iv.scheduledAt).toISOString(),
          mode: iv.mode,
          locationOrLink: iv.locationOrLink,
        }),
      "Interview scheduled"
    );
  };

  const sendOffer = (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("applicationId", app.id);
    fd.append("offer", offerFile);
    run(() => api.post("/offers", fd), "Offer sent to the student");
  };

  const moves = NEXT[app.status] || [];

  return (
    <Card title={`Manage: ${app.student_name}`}>
      <p>
        Current stage: <Badge value={app.status} />
      </p>
      {notice && <Alert type={notice.type}>{notice.text}</Alert>}

      {moves.length > 0 && (
        <>
          <Field label="Note (optional)">
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="row">
            {moves.map((m) => (
              <button
                key={m}
                className={`btn btn-small ${m === "rejected" ? "btn-danger" : ""}`}
                onClick={() => changeStatus(m)}
              >
                Move to {m}
              </button>
            ))}
          </div>
        </>
      )}

      {["shortlisted", "interview"].includes(app.status) && (
        <form onSubmit={schedule} style={{ marginTop: 16 }}>
          <h4>Schedule an interview</h4>
          <div className="form-grid">
            <Field label="Date and time">
              <input
                type="datetime-local"
                value={iv.scheduledAt}
                onChange={(e) => setIv({ ...iv, scheduledAt: e.target.value })}
                required
              />
            </Field>
            <Field label="Mode">
              <select value={iv.mode} onChange={(e) => setIv({ ...iv, mode: e.target.value })}>
                <option value="online">Online</option>
                <option value="onsite">Onsite</option>
                <option value="phone">Phone</option>
              </select>
            </Field>
            <Field label="Location or meeting link">
              <input value={iv.locationOrLink} onChange={(e) => setIv({ ...iv, locationOrLink: e.target.value })} />
            </Field>
          </div>
          <button className="btn btn-auto" type="submit">
            Schedule interview
          </button>
        </form>
      )}

      {app.status === "interview" && (
        <form onSubmit={sendOffer} style={{ marginTop: 16 }}>
          <h4>Send an offer letter</h4>
          <Field label="Offer letter (PDF, DOC or DOCX)">
            <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setOfferFile(e.target.files[0])} required />
          </Field>
          <button className="btn btn-auto" type="submit">
            Send offer
          </button>
          <p className="muted">Add the interview feedback on the Interviews page first, if you have not yet.</p>
        </form>
      )}
    </Card>
  );
}

export default function Applicants() {
  const { id } = useParams();
  const [form, setForm] = useState({ status: "", q: "", skill: "" });
  const [filters, setFilters] = useState({ status: "", q: "", skill: "" });
  const [selectedId, setSelectedId] = useState(null);

  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v) params.set(k, v);
  });

  const job = useApi(`/jobs/${id}`);
  const state = useApi(`/applications/job/${id}?${params.toString()}`);
  const match = useApi(`/matching/applicants/${id}`);

  const scoreOf = (applicationId) => {
    const found = match.data?.find((m) => m.application_id === applicationId);
    return found && found.matchScore !== null ? `${found.matchScore}%` : "-";
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const applyFilters = (e) => {
    e.preventDefault();
    setFilters(form);
  };

  const selected = state.data?.find((a) => a.id === selectedId);

  return (
    <>
      <PageHeader title={`Applicants: ${job.data?.title || ""}`}>
        <Link to="/my-jobs">Back to my postings</Link>
      </PageHeader>

      <Card>
        <form onSubmit={applyFilters}>
          <div className="form-grid">
            <Field label="Stage">
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="">All</option>
                {["applied", "screening", "shortlisted", "interview", "offered", "hired", "rejected", "withdrawn"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Name or email">
              <input name="q" value={form.q} onChange={handleChange} />
            </Field>
            <Field label="Has skill">
              <input name="skill" value={form.skill} onChange={handleChange} placeholder="e.g. React" />
            </Field>
          </div>
          <button className="btn btn-auto" type="submit">
            Filter
          </button>
        </form>
      </Card>

      <Card>
        <Async state={state}>
          {(rows) => (
            <Table
              columns={[
                { key: "student_name", label: "Student" },
                { key: "student_email", label: "Email" },
                { label: "Match", render: (r) => scoreOf(r.id) },
                { label: "Stage", render: (r) => <Badge value={r.status} /> },
                { label: "Applied", render: (r) => formatDate(r.applied_at) },
                {
                  label: "CV",
                  render: (r) => (
                    <a href={fileUrl(r.cv_path)} target="_blank" rel="noreferrer">
                      Open
                    </a>
                  ),
                },
                { label: "", render: (r) => <Link to={`/applications/${r.id}`}>History</Link> },
                {
                  label: "",
                  render: (r) => (
                    <button className="btn btn-small" onClick={() => setSelectedId(r.id)}>
                      Manage
                    </button>
                  ),
                },
              ]}
              rows={rows}
              empty="No applicants match"
            />
          )}
        </Async>
      </Card>

      {selected && <ManageApplicant key={selected.id + selected.status} app={selected} onDone={state.reload} />}
    </>
  );
}