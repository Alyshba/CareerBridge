import { Link } from "react-router-dom";
import useApi from "../../hooks/useApi";
import { Async, Badge, Card, PageHeader, Table } from "../../components/ui";
import { formatDate } from "../../utils/format";

export default function MyJobs() {
  const state = useApi("/jobs/mine");

  return (
    <>
      <PageHeader title="My postings">
        <Link to="/jobs/new">Post a new job</Link>
      </PageHeader>
      <Card>
        <Async state={state}>
          {(rows) => (
            <Table
              columns={[
                { key: "title", label: "Title" },
                { label: "Status", render: (r) => <Badge value={r.status} /> },
                { label: "Deadline", render: (r) => formatDate(r.deadline) },
                { label: "Skills", render: (r) => r.skills.join(", ") || "-" },
                { key: "review_remarks", label: "Coordinator remarks" },
                { label: "", render: (r) => <Link to={`/my-jobs/${r.id}/applicants`}>Applicants</Link> },
              ]}
              rows={rows}
              empty="You have not posted any job yet"
            />
          )}
        </Async>
      </Card>
    </>
  );
}