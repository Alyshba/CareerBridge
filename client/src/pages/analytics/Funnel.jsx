import useApi from "../../hooks/useApi";
import { Async, AreaChart, BarChart, Card, PageHeader, Stat } from "../../components/ui";
import { formatDate } from "../../utils/format";

export default function Funnel() {
  const state = useApi("/analytics/funnel");
  return (
    <>
      <PageHeader title="Hiring funnel" subtitle="How many applications reached each stage" />
      <Async state={state}>
        {(d) => (
          <>
            <div className="stats">
              <Stat label="Hire rate" value={`${d.hireRatePercent}%`} icon="filter" tone="green" />
            </div>
            <div className="grid-2">
              <Card title="Application funnel">
                <BarChart data={d.funnel} labelKey="stage" valueKey="count" />
              </Card>
              <Card title="Applications per day (last 30 days)">
                <AreaChart data={d.applicationsPerDay.map((r) => ({ day: formatDate(r.day), count: r.count }))} labelKey="day" valueKey="count" />
              </Card>
            </div>
          </>
        )}
      </Async>
    </>
  );
}