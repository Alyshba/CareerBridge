import { useState } from "react";
import { Link } from "react-router-dom";
import useApi from "../../hooks/useApi";
import { Async, Badge, Card, Field, PageHeader, Table } from "../../components/ui";
import { formatDate } from "../../utils/format";

export default function Internships() {
  const [status, setStatus] = useState("");
  const state = useApi(`/internships${status ? `?status=${status}` : ""}`);

  return (
    <>
      <PageHeader title="Internships" />
      <Card>
        <Field label="Filter by status">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="pending_approval">Pending approval</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </Field>
        <Async state={state}>
          {(rows) => (
            <Table
              columns={[
                { key: "job_title", label: "Job" },
                { key: "company_name", label: "Company" },
                { key: "student_name", label: "Student" },
                { label: "Status", render: (r) => <Badge value={r.status} /> },
                { label: "Period", render: (r) => `${formatDate(r.start_date)} - ${formatDate(r.end_date)}` },
                { key: "supervisor_name", label: "Supervisor" },
                { key: "evaluator_name", label: "Evaluator" },
                { label: "", render: (r) => <Link to={`/internships/${r.id}`}>Open</Link> },
              ]}
              rows={rows}
              empty="No internships yet. They start when a student accepts an offer."
            />
          )}
        </Async>
      </Card>
    </>
  );
}