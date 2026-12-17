import { useNavigate } from "react-router-dom";
import api from "../services/api";
import useApi from "../hooks/useApi";
import { Async, Card, PageHeader } from "../components/ui";
import { formatDateTime } from "../utils/format";

export default function Notifications() {
  const state = useApi("/notifications");
  const navigate = useNavigate();

  const open = async (n) => {
    try {
      if (!n.is_read) await api.patch(`/notifications/${n.id}/read`);
    } catch {
      // ignore: opening the link matters more
    }
    if (n.link) navigate(n.link);
    else state.reload();
  };

  const readAll = async () => {
    await api.patch("/notifications/read-all");
    state.reload();
  };

  return (
    <>
      <PageHeader title="Notifications" />
      <Async state={state}>
        {(d) => (
          <Card
            title={`${d.unread} unread`}
            actions={
              <button className="btn btn-small btn-light" onClick={readAll}>
                Mark all as read
              </button>
            }
          >
            {d.notifications.length === 0 && <p className="muted">No notifications yet</p>}
            {d.notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => open(n)}
                style={{ padding: "8px 0", borderBottom: "1px solid #e5e7eb", cursor: "pointer", fontWeight: n.is_read ? "normal" : "bold" }}
              >
                {n.message}
                <div className="muted" style={{ fontSize: 12, fontWeight: "normal" }}>
                  {formatDateTime(n.created_at)}
                </div>
              </div>
            ))}
          </Card>
        )}
      </Async>
    </>
  );
}