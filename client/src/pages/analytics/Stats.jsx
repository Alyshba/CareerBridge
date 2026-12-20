import useApi from "../../hooks/useApi";
import { Async, BarChart, Card, PageHeader, Stat } from "../../components/ui";

export function PlacementStats() {
  const state = useApi("/analytics/placements");
  return (
    <Async state={state}>
      {(d) => (
        <>
          <div className="stats">
            <Stat label="Students placed" value={d.totals.placed} />
            <Stat label="Internships completed" value={d.totals.completed} />
          </div>
          <div className="grid-2">
            <Card title="Placements by department">
              <BarChart data={d.byDepartment} labelKey="department" valueKey="placed" />
            </Card>
            <Card title="Placements by company">
              <BarChart data={d.byCompany} labelKey="company" valueKey="placed" color="#0e7c86" />
            </Card>
          </div>
          <Card title="Placements by skill">
            <BarChart data={d.bySkill} labelKey="skill" valueKey="placed" color="#7b1fa2" />
          </Card>
        </>
      )}
    </Async>
  );
}

export default function Stats() {
  return (
    <>
      <PageHeader title="Placement statistics" />
      <PlacementStats />
    </>
  );
}