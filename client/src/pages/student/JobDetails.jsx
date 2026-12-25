import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import useApi, { getError } from "../../hooks/useApi";
import { Alert, Async, Card, Field, PageHeader } from "../../components/ui";
import { formatDate } from "../../utils/format";

export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const job = useApi(`/jobs/${id}`);
  const match = useApi(`/matching/jobs/${id}`);
  const [coverLetter, setCoverLetter] = useState("");
  const [cv, setCv] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const apply = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("jobId", id);
      if (coverLetter) fd.append("coverLetter", coverLetter);
      if (cv) fd.append("cv", cv);
      await api.post("/applications", fd);
      navigate("/applications");
    } catch (err) {
      setError(getError(err));
    } finally {
      setSending(false);
    }
  };

  const score = match.data?.matchScore;

  return (
    <>
      <PageHeader title="Job details" />
      <Async state={job}>
        {(j) => (
          <>
            <Card title={j.title}>
              <p className="muted">
                {j.company_name} | {j.location || "Location not set"} | {j.work_mode} |{" "}
                {j.duration_weeks ? `${j.duration_weeks} weeks` : "Duration not set"}
              </p>
              <p>Deadline: {formatDate(j.deadline)}</p>
              <p style={{ whiteSpace: "pre-wrap" }}>{j.description}</p>
              <div className="tags">
                {j.skills.map((s) => (
                  <span key={s} className="tag">
                    {s}
                  </span>
                ))}
              </div>
            </Card>

            {match.data && (
              <Card title={`Your skill match: ${score === null || score === undefined ? "not available" : `${score}%`}`}>
                <div className="tags">
                  {match.data.matched_skills.map((s) => (
                    <span key={s} className="tag">
                      {s}
                    </span>
                  ))}
                  {match.data.missing_skills.map((s) => (
                    <span key={s} className="tag missing">
                      {s}
                    </span>
                  ))}
                </div>
                <p className="muted">Orange tags are skills you have. Grey tags are skills this job asks for that you are missing.</p>
              </Card>
            )}

            <Card title="Apply for this job">
              <Alert>{error}</Alert>
              <form onSubmit={apply}>
                <Field label="Cover letter">
                  <textarea rows="5" value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} />
                </Field>
                <Field label="CV (PDF, DOC or DOCX, max 4 MB). Leave empty to use the CV saved in your profile.">
                  <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setCv(e.target.files[0] || null)} />
                </Field>
                <button className="btn btn-auto" type="submit" disabled={sending}>
                  {sending ? "Sending..." : "Submit application"}
                </button>
              </form>
            </Card>
          </>
        )}
      </Async>
    </>
  );
}