import { Link } from "react-router-dom";
import api from "../../services/api";
import useApi from "../../hooks/useApi";
import { Async, Card, PageHeader, Table } from "../../components/ui";
import { formatDate } from "../../utils/format";

export default function Saved() {
  const state = useApi("/students/me/saved");

  const remove = async (id) => {
    await api.delete(`/students/me/saved/${id}`);
    state.reload();
  };

  return (
    <>
      <PageHeader title="Saved jobs" />
      <Card>
        <Async state={state}>
          {(rows) => (
            <Table
              columns={[
                { label: "Job", render: (r) => <Link to={`/jobs/${r.id}`}>{r.title}</Link> },
                { key: "company_name", label: "Company" },
                { label: "Deadline", render: (r) => formatDate(r.deadline) },
                {
                  label: "",
                  render: (r) => (
                    <button className="btn btn-small btn-light" onClick={() => remove(r.id)}>
                      Remove
                    </button>
                  ),
                },
              ]}
              rows={rows}
              empty="You have not saved any jobs yet"
            />
          )}
        </Async>
      </Card>
    </>
  );
}