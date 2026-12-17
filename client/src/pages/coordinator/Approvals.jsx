import { useState } from "react";
import api from "../../services/api";
import useApi, { getError } from "../../hooks/useApi";
import { Alert, Async, Card, PageHeader, Table } from "../../components/ui";
import { formatDate } from "../../utils/format";

export default function Approvals() {
  const companies = useApi("/companies?status=pending");
  const jobs = useApi("/jobs/pending");
  const [remarks, setRemarks] = useState({});
  const [notice, setNotice] = useState(null);

  const act = async (action, reload, okText) => {
    setNotice(null);
    try {
      await action();
      setNotice({ type: "success", text: okText });
      reload();
    } catch (err) {
      setNotice({ type: "error", text: getError(err) });
    }
  };

  const verify = (id, status) =>
    act(() => api.patch(`/companies/${id}/verify`, { status }), companies.reload, `Company ${status}`);

  const review = (id, status) =>
    act(
      () => api.patch(`/jobs/${id}/review`, { status, remarks: remarks[id] || "" }),
      jobs.reload,
      `Posting ${status}`
    );

  return (
    <>
      <PageHeader title="Approvals" subtitle="Verify companies and approve job postings" />
      {notice && <Alert type={notice.type}>{notice.text}</Alert>}

      <Card title="Companies waiting for verification">
        <Async state={companies}>
          {(rows) => (
            <Table
              columns={[
                { key: "name", label: "Company" },
                { key: "industry", label: "Industry" },
                { key: "location", label: "Location" },
                { key: "owner_email", label: "Owner" },
                { key: "description", label: "Description" },
                {
                  label: "",
                  render: (r) => (
                    <div className="row">
                      <button className="btn btn-small" onClick={() => verify(r.id, "verified")}>
                        Verify
                      </button>
                      <button className="btn btn-small btn-danger" onClick={() => verify(r.id, "rejected")}>
                        Reject
                      </button>
                    </div>
                  ),
                },
              ]}
              rows={rows}
              empty="No companies waiting"
            />
          )}
        </Async>
      </Card>

      <Card title="Job postings waiting for approval">
        <Async state={jobs}>
          {(rows) => (
            <Table
              columns={[
                { key: "title", label: "Title" },
                { key: "company_name", label: "Company" },
                { label: "Deadline", render: (r) => formatDate(r.deadline) },
                { label: "Skills", render: (r) => r.skills.join(", ") || "-" },
                { key: "description", label: "Description" },
                {
                  label: "Decision",
                  render: (r) => (
                    <div>
                      <input
                        placeholder="Remarks (optional)"
                        value={remarks[r.id] || ""}
                        onChange={(e) => setRemarks({ ...remarks, [r.id]: e.target.value })}
                      />
                      <div className="row" style={{ marginTop: 6 }}>
                        <button className="btn btn-small" onClick={() => review(r.id, "approved")}>
                          Approve
                        </button>
                        <button className="btn btn-small btn-danger" onClick={() => review(r.id, "rejected")}>
                          Reject
                        </button>
                      </div>
                    </div>
                  ),
                },
              ]}
              rows={rows}
              empty="No postings waiting"
            />
          )}
        </Async>
      </Card>
    </>
  );
}