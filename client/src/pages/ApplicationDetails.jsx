import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import useApi, { getError } from "../hooks/useApi";
import { Alert, Async, Badge, Card, PageHeader, Table } from "../components/ui";
import { fileUrl, formatDateTime } from "../utils/format";

const WITHDRAWABLE = ["applied", "screening", "shortlisted", "interview", "offered"];

export default function ApplicationDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const state = useApi(`/applications/${id}`);
  const [error, setError] = useState("");

  const withdraw = async () => {
    setError("");
    try {
      await api.patch(`/applications/${id}/withdraw`);
      state.reload();
    } catch (err) {
      setError(getError(err));
    }
  };

  return (
    <>
      <PageHeader title="Application details">
        <button className="btn btn-small btn-light" onClick={() => navigate(-1)}>
          Back
        </button>
      </PageHeader>
      <Alert>{error}</Alert>
      <Async state={state}>
        {(a) => (
          <>
            <Card title={a.job_title}>
              <p>
                {a.company_name} | Student: {a.student_name} ({a.student_email})
              </p>
              <p>
                Status: <Badge value={a.status} />
              </p>
              <p>Applied: {formatDateTime(a.applied_at)}</p>
              <p style={{ whiteSpace: "pre-wrap" }}>Cover letter: {a.cover_letter || "-"}</p>
              <p>
                <a href={fileUrl(a.cv_path)} target="_blank" rel="noreferrer">
                  View CV
                </a>
              </p>
              {user.role === "student" && WITHDRAWABLE.includes(a.status) && (
                <button className="btn btn-small btn-danger" onClick={withdraw}>
                  Withdraw application
                </button>
              )}
            </Card>
            <Card title="Status history">
              <Table
                columns={[
                  { label: "From", render: (r) => (r.old_status ? <Badge value={r.old_status} /> : "-") },
                  { label: "To", render: (r) => <Badge value={r.new_status} /> },
                  { key: "note", label: "Note" },
                  { key: "changed_by_name", label: "By" },
                  { label: "When", render: (r) => formatDateTime(r.changed_at) },
                ]}
                rows={a.history}
              />
            </Card>
          </>
        )}
      </Async>
    </>
  );
}