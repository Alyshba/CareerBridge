import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useApi, { useRun } from "../../hooks/useApi";
import { Async, Badge, Card, Field, Notice, PageHeader, Table } from "../../components/ui";
import { fileUrl, formatDate, formatDateTime } from "../../utils/format";

function Decision({ id, onDone }) {
  const [f, setF] = useState({ startDate: "", endDate: "", remarks: "" });
  const [notice, run] = useRun(onDone);
  const decide = (decision) =>
    run(() => api.patch(`/internships/${id}/decision`, { decision, startDate: f.startDate, endDate: f.endDate, remarks: f.remarks }), `Internship ${decision}`);
  return (
    <Card title="Approval decision (coordinator)">
      <Notice notice={notice} />
      <div className="form-grid">
        <Field label="Start date">
          <input type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} />
        </Field>
        <Field label="End date">
          <input type="date" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} />
        </Field>
        <Field label="Remarks">
          <input value={f.remarks} onChange={(e) => setF({ ...f, remarks: e.target.value })} />
        </Field>
      </div>
      <div className="row">
        <button className="btn btn-small" onClick={() => decide("approved")}>
          Approve
        </button>
        <button className="btn btn-small btn-danger" onClick={() => decide("rejected")}>
          Reject
        </button>
      </div>
    </Card>
  );
}

function Supervisors({ id, onDone }) {
  const staff = useApi("/internships/staff");
  const [f, setF] = useState({ supervisorId: "", evaluatorId: "" });
  const [notice, run] = useRun(onDone);
  const list = staff.data || [];
  const save = (e) => {
    e.preventDefault();
    run(
      () =>
        api.patch(`/internships/${id}/supervisors`, {
          supervisorId: f.supervisorId ? Number(f.supervisorId) : undefined,
          evaluatorId: f.evaluatorId ? Number(f.evaluatorId) : undefined,
        }),
      "Supervisors assigned"
    );
  };
  return (
    <Card title="Assign supervisor and evaluator (coordinator)">
      <Notice notice={notice} />
      <form onSubmit={save}>
        <div className="form-grid">
          <Field label="Company supervisor">
            <select value={f.supervisorId} onChange={(e) => setF({ ...f, supervisorId: e.target.value })}>
              <option value="">Keep current</option>
              {list.filter((s) => s.role === "employer").map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.email})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Faculty evaluator">
            <select value={f.evaluatorId} onChange={(e) => setF({ ...f, evaluatorId: e.target.value })}>
              <option value="">Keep current</option>
              {list.filter((s) => s.role === "evaluator").map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.email})
                </option>
              ))}
            </select>
          </Field>
        </div>
        <button className="btn btn-auto" type="submit">
          Save assignment
        </button>
      </form>
    </Card>
  );
}

function Logbook({ id, role, ongoing }) {
  const state = useApi(`/internships/${id}/logbook`);
  const [f, setF] = useState({ weekNumber: "", activities: "", hoursWorked: "" });
  const [comment, setComment] = useState({});
  const [notice, run] = useRun(state.reload);
  const add = (e) => {
    e.preventDefault();
    run(
      () =>
        api.post(`/internships/${id}/logbook`, {
          weekNumber: Number(f.weekNumber),
          activities: f.activities,
          hoursWorked: f.hoursWorked ? Number(f.hoursWorked) : undefined,
        }),
      "Logbook entry saved"
    );
  };
  const review = (entryId, status) =>
    run(() => api.patch(`/internships/${id}/logbook/${entryId}`, { status, comment: comment[entryId] || "" }), `Entry ${status}`);

  return (
    <Card title="Weekly logbook">
      <Notice notice={notice} />
      <Async state={state}>
        {(rows) => (
          <Table
            columns={[
              { key: "week_number", label: "Week" },
              { key: "activities", label: "Activities" },
              { key: "hours_worked", label: "Hours" },
              { label: "Status", render: (r) => <Badge value={r.status} /> },
              { key: "supervisor_comment", label: "Supervisor comment" },
              {
                label: "",
                render: (r) =>
                  role === "employer" && r.status === "submitted" && (
                    <div>
                      <input placeholder="Comment" value={comment[r.id] || ""} onChange={(e) => setComment({ ...comment, [r.id]: e.target.value })} />
                      <div className="row" style={{ marginTop: 6 }}>
                        <button className="btn btn-small" onClick={() => review(r.id, "approved")}>
                          Approve
                        </button>
                        <button className="btn btn-small btn-light" onClick={() => review(r.id, "needs_revision")}>
                          Needs revision
                        </button>
                      </div>
                    </div>
                  ),
              },
            ]}
            rows={rows}
            empty="No logbook entries yet"
          />
        )}
      </Async>
      {role === "student" && ongoing && (
        <form onSubmit={add} style={{ marginTop: 12 }}>
          <div className="form-grid">
            <Field label="Week number">
              <input type="number" min="1" value={f.weekNumber} onChange={(e) => setF({ ...f, weekNumber: e.target.value })} required />
            </Field>
            <Field label="Hours worked">
              <input type="number" value={f.hoursWorked} onChange={(e) => setF({ ...f, hoursWorked: e.target.value })} />
            </Field>
          </div>
          <Field label="What did you do this week?">
            <textarea rows="3" value={f.activities} onChange={(e) => setF({ ...f, activities: e.target.value })} required />
          </Field>
          <button className="btn btn-auto" type="submit">
            Submit entry
          </button>
        </form>
      )}
    </Card>
  );
}

function Attendance({ id, role, ongoing }) {
  const state = useApi(`/internships/${id}/attendance`);
  const [f, setF] = useState({ workDate: "", hoursWorked: "8", status: "present" });
  const [notice, run] = useRun(state.reload);
  const add = (e) => {
    e.preventDefault();
    run(() => api.post(`/internships/${id}/attendance`, { workDate: f.workDate, hoursWorked: Number(f.hoursWorked), status: f.status }), "Attendance saved");
  };
  return (
    <Card title="Attendance and work hours">
      <Notice notice={notice} />
      <Async state={state}>
        {(d) => (
          <>
            <p>Total hours: {d.totalHours}</p>
            <Table
              columns={[
                { label: "Date", render: (r) => formatDate(r.work_date) },
                { key: "hours_worked", label: "Hours" },
                { label: "Status", render: (r) => <Badge value={r.status} /> },
              ]}
              rows={d.records}
              empty="No attendance recorded yet"
            />
          </>
        )}
      </Async>
      {role === "student" && ongoing && (
        <form onSubmit={add} style={{ marginTop: 12 }}>
          <div className="form-grid">
            <Field label="Date">
              <input type="date" value={f.workDate} onChange={(e) => setF({ ...f, workDate: e.target.value })} required />
            </Field>
            <Field label="Hours">
              <input type="number" min="0" max="24" value={f.hoursWorked} onChange={(e) => setF({ ...f, hoursWorked: e.target.value })} />
            </Field>
            <Field label="Status">
              <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="leave">Leave</option>
              </select>
            </Field>
          </div>
          <button className="btn btn-auto" type="submit">
            Save
          </button>
        </form>
      )}
    </Card>
  );
}

function Evaluation({ id, role, evaluations, onDone }) {
  const type = role === "employer" ? "company_supervisor" : role === "evaluator" ? "faculty" : null;
  const done = type && evaluations.some((e) => e.evaluator_type === type);
  const [f, setF] = useState({ score: "", comments: "" });
  const [notice, run] = useRun(onDone);
  const submit = (e) => {
    e.preventDefault();
    run(() => api.post(`/internships/${id}/evaluations`, { score: Number(f.score), comments: f.comments }), "Evaluation saved");
  };
  return (
    <Card title="Evaluations">
      <Notice notice={notice} />
      <Table
        columns={[
          { label: "By", render: (r) => (r.evaluator_type === "faculty" ? "Faculty evaluator" : "Company supervisor") },
          { key: "score", label: "Score (0-100)" },
          { key: "comments", label: "Comments" },
          { label: "Date", render: (r) => formatDate(r.created_at) },
        ]}
        rows={evaluations}
        empty="No evaluations yet"
      />
      {type && !done && (
        <form onSubmit={submit} style={{ marginTop: 12 }}>
          <div className="form-grid">
            <Field label="Score (0 to 100)">
              <input type="number" min="0" max="100" value={f.score} onChange={(e) => setF({ ...f, score: e.target.value })} required />
            </Field>
          </div>
          <Field label="Comments">
            <textarea rows="3" value={f.comments} onChange={(e) => setF({ ...f, comments: e.target.value })} />
          </Field>
          <button className="btn btn-auto" type="submit">
            Submit my evaluation
          </button>
        </form>
      )}
    </Card>
  );
}

function Report({ id, role, ongoing, report, onDone }) {
  const [file, setFile] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [notice, run] = useRun(onDone);
  const upload = (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("report", file);
    run(() => api.post(`/internships/${id}/report`, fd), "Report uploaded");
  };
  const review = (status) => run(() => api.patch(`/internships/${id}/report/review`, { status, remarks }), `Report ${status}`);
  return (
    <Card title="Final internship report">
      <Notice notice={notice} />
      {report ? (
        <p>
          Status: <Badge value={report.status} /> |{" "}
          <a href={fileUrl(report.file_path)} target="_blank" rel="noreferrer">
            Open report
          </a>{" "}
          {report.remarks && `| Remarks: ${report.remarks}`}
        </p>
      ) : (
        <p className="muted">No report uploaded yet</p>
      )}
      {role === "student" && ongoing && report?.status !== "approved" && (
        <form onSubmit={upload}>
          <Field label="Upload report (PDF, DOC or DOCX, max 4 MB)">
            <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} required />
          </Field>
          <button className="btn btn-auto" type="submit">
            Upload
          </button>
        </form>
      )}
      {["coordinator", "evaluator"].includes(role) && report?.status === "submitted" && (
        <div>
          <Field label="Remarks">
            <input value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </Field>
          <div className="row">
            <button className="btn btn-small" onClick={() => review("approved")}>
              Approve (completes the internship)
            </button>
            <button className="btn btn-small btn-danger" onClick={() => review("rejected")}>
              Reject
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

function Feedback({ id }) {
  const [f, setF] = useState({ rating: "5", comments: "" });
  const [notice, run] = useRun();
  const submit = (e) => {
    e.preventDefault();
    run(() => api.post(`/internships/${id}/feedback`, { rating: Number(f.rating), comments: f.comments }), "Feedback saved. Thank you!");
  };
  return (
    <Card title="Feedback after completion">
      <Notice notice={notice} />
      <form onSubmit={submit}>
        <Field label="Rating (1 to 5)">
          <select value={f.rating} onChange={(e) => setF({ ...f, rating: e.target.value })}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Comments">
          <textarea rows="3" value={f.comments} onChange={(e) => setF({ ...f, comments: e.target.value })} />
        </Field>
        <button className="btn btn-auto" type="submit">
          Send feedback
        </button>
      </form>
    </Card>
  );
}

function Body({ i, role, reload }) {
  const ongoing = i.status === "ongoing";
  const completed = i.status === "completed";
  return (
    <>
      <Card title={i.job_title}>
        <p className="muted">
          {i.company_name} | Student: {i.student_name}
        </p>
        <p>
          Status: <Badge value={i.status} /> | {formatDate(i.start_date)} to {formatDate(i.end_date)}
        </p>
        <p>
          Company supervisor: {i.supervisor_name || "not assigned (the company owner supervises)"} | Faculty evaluator:{" "}
          {i.evaluator_name || "not assigned"}
        </p>
        {i.approval_remarks && <p>Coordinator remarks: {i.approval_remarks}</p>}
      </Card>

      {role === "coordinator" && i.status === "pending_approval" && <Decision id={i.id} onDone={reload} />}
      {role === "coordinator" && i.status !== "rejected" && <Supervisors id={i.id} onDone={reload} />}

      {(ongoing || completed) && (
        <>
          <Logbook id={i.id} role={role} ongoing={ongoing} />
          <Attendance id={i.id} role={role} ongoing={ongoing} />
          <Evaluation id={i.id} role={role} evaluations={i.evaluations} onDone={reload} />
          <Report id={i.id} role={role} ongoing={ongoing} report={i.report} onDone={reload} />
        </>
      )}
      {completed && ["student", "employer"].includes(role) && <Feedback id={i.id} />}

      <Card title="Approval history">
        <Table
          columns={[
            { label: "From", render: (r) => (r.old_status ? <Badge value={r.old_status} /> : "-") },
            { label: "To", render: (r) => <Badge value={r.new_status} /> },
            { key: "remarks", label: "Remarks" },
            { key: "changed_by_name", label: "By" },
            { label: "When", render: (r) => formatDateTime(r.changed_at) },
          ]}
          rows={i.history}
        />
      </Card>
    </>
  );
}

export default function InternshipDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const state = useApi(`/internships/${id}`);
  return (
    <>
      <PageHeader title="Internship">
        <Link to="/internships">Back to the list</Link>
      </PageHeader>
      <Async state={state}>{(i) => <Body i={i} role={user.role} reload={state.reload} />}</Async>
    </>
  );
}