import api from "../../services/api";
import useApi, { useRun } from "../../hooks/useApi";
import { Async, Badge, Card, Notice, PageHeader, Table } from "../../components/ui";
import { fileUrl, formatDate } from "../../utils/format";

export default function Offers() {
  const state = useApi("/offers/mine");
  const [notice, run] = useRun(state.reload);

  const respond = (id, decision) => run(() => api.patch(`/offers/${id}/respond`, { decision }), `Offer ${decision}`);

  return (
    <>
      <PageHeader title="My offers" subtitle="Accepting an offer starts your internship approval" />
      <Notice notice={notice} />
      <Card>
        <Async state={state}>
          {(rows) => (
            <Table
              columns={[
                { key: "job_title", label: "Job" },
                { key: "company_name", label: "Company" },
                { label: "Received", render: (r) => formatDate(r.created_at) },
                {
                  label: "Letter",
                  render: (r) => (
                    <a href={fileUrl(r.offer_letter_path)} target="_blank" rel="noreferrer">
                      Open
                    </a>
                  ),
                },
                { label: "Status", render: (r) => <Badge value={r.status} /> },
                {
                  label: "",
                  render: (r) =>
                    r.status === "pending" && (
                      <div className="row">
                        <button className="btn btn-small" onClick={() => respond(r.id, "accepted")}>
                          Accept
                        </button>
                        <button className="btn btn-small btn-danger" onClick={() => respond(r.id, "rejected")}>
                          Decline
                        </button>
                      </div>
                    ),
                },
              ]}
              rows={rows}
              empty="No offers yet"
            />
          )}
        </Async>
      </Card>
    </>
  );
}