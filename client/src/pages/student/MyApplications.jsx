import { Link } from "react-router-dom";
import useApi from "../../hooks/useApi";
import { Async, Badge, Card, PageHeader, Table } from "../../components/ui";
import { formatDate } from "../../utils/format";

export default function MyApplications() {
  const state = useApi("/applications/mine");

  return (
    <>
      <PageHeader title="My applications" />
      <Card>
        <Async state={state}>
          {(rows) => (
            <Table
              columns={[
                { key: "job_title", label: "Job" },
                { key: "company_name", label: "Company" },
                { label: "Status", render: (r) => <Badge value={r.status} /> },
                { label: "Applied", render: (r) => formatDate(r.applied_at) },
                { label: "", render: (r) => <Link to={`/applications/${r.id}`}>Details</Link> },
              ]}
              rows={rows}
              empty="You have not applied to any job yet"
            />
          )}
        </Async>
      </Card>
    </>
  );
}