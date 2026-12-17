import { useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import useApi, { useRun } from "../hooks/useApi";
import { Async, Badge, Card, Field, Notice, PageHeader, Table } from "../components/ui";
import { formatDateTime } from "../utils/format";

export default function Interviews() {
  const { user } = useAuth();
  const state = useApi("/interviews/mine");
  const [openId, setOpenId] = useState(null);
  const [fb, setFb] = useState({ rating: "5", comments: "", recommendation: "hire" });
  const [notice, run] = useRun(() => {
    setOpenId(null);
    state.reload();
  });
  const isEmployer = user.role === "employer";

  const submit = (e) => {
    e.preventDefault();
    run(
      () => api.post(`/interviews/${openId}/feedback`, { rating: Number(fb.rating), comments: fb.comments, recommendation: fb.recommendation }),
      "Feedback saved"
    );
  };

  const columns = [
    { key: "job_title", label: "Job" },
    { key: "student_name", label: "Student" },
    { label: "When", render: (r) => formatDateTime(r.scheduled_at) },
    { key: "mode", label: "Mode" },
    { key: "location_or_link", label: "Where or link" },
    { label: "Status", render: (r) => <Badge value={r.status} /> },
  ];
  if (isEmployer) {
    columns.push({
      label: "Feedback",
      render: (r) =>
        r.rating ? (
          `${r.rating}/5 (${r.recommendation || "-"})`
        ) : (
          <button className="btn btn-small" onClick={() => setOpenId(r.id)}>
            Add feedback
          </button>
        ),
    });
  }

  return (
    <>
      <PageHeader title="Interviews" />
      <Notice notice={notice} />
      <Card>
        <Async state={state}>{(rows) => <Table columns={columns} rows={rows} empty="No interviews scheduled" />}</Async>
      </Card>
      {openId && (
        <Card title="Interview feedback">
          <form onSubmit={submit}>
            <div className="form-grid">
              <Field label="Rating (1 to 5)">
                <select value={fb.rating} onChange={(e) => setFb({ ...fb, rating: e.target.value })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Recommendation">
                <select value={fb.recommendation} onChange={(e) => setFb({ ...fb, recommendation: e.target.value })}>
                  <option value="hire">Hire</option>
                  <option value="hold">Hold</option>
                  <option value="reject">Reject</option>
                </select>
              </Field>
            </div>
            <Field label="Comments">
              <textarea rows="3" value={fb.comments} onChange={(e) => setFb({ ...fb, comments: e.target.value })} />
            </Field>
            <button className="btn btn-auto" type="submit">
              Save feedback
            </button>
          </form>
        </Card>
      )}
    </>
  );
}