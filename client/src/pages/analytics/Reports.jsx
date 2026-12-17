import { useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Alert, Card, PageHeader } from "../../components/ui";
import { PlacementStats } from "./Stats";

export default function Reports() {
  const { user } = useAuth();
  const [error, setError] = useState("");
  const staff = ["coordinator", "admin"].includes(user.role);

  const download = async (path, filename) => {
    setError("");
    try {
      const res = await api.get(path, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Could not download the report");
    }
  };

  return (
    <>
      <PageHeader title="Reports" subtitle="Download as CSV (opens in Excel) or print this page" />
      <Alert>{error}</Alert>
      <Card title="Export" actions={null}>
        <div className="row no-print">
          {staff && (
            <button className="btn btn-auto" onClick={() => download("/analytics/reports/placements.csv", "placements.csv")}>
              Download placement report (CSV)
            </button>
          )}
          <button className="btn btn-auto" onClick={() => download("/analytics/reports/applications.csv", "applications.csv")}>
            Download applications report (CSV)
          </button>
          <button className="btn btn-auto btn-light" onClick={() => window.print()}>
            Print this page
          </button>
        </div>
      </Card>
      {staff && <PlacementStats />}
    </>
  );
}