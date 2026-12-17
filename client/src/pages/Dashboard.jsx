import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import { Async, Badge, BarChart, Card, PageHeader, Stat, Table } from "../components/ui";
import { formatDateTime } from "../utils/format";

const Stats = ({ items }) => (
  <div className="stats">
    {items.map(([label, value]) => (
      <Stat key={label} label={label} value={value} />
    ))}
  </div>
);

const StudentView = ({ d }) => (
  <>
    <Stats
      items={[
        ["Applications", d.applicationsByStatus.reduce((s, r) => s + r.count, 0)],
        ["Unread notifications", d.unreadNotifications],
        ["Profile complete", `${d.profileCompleteness.percent}%`],
      ]}
    />
    <div className="grid-2">
      <Card title="Profile completeness">
        <div className="progress">
          <div style={{ width: `${d.profileCompleteness.percent}%` }} />
        </div>
        {d.profileCompleteness.missing.length > 0 ? (
          <p className="muted">Still missing: {d.profileCompleteness.missing.join(", ")}</p>
        ) : (
          <p>Your profile is complete.</p>
        )}
        <Link to="/profile">Edit profile</Link>
      </Card>
      <Card title="My applications by status">
        <BarChart data={d.applicationsByStatus} labelKey="status" valueKey="count" />
      </Card>
    </div>
    <Card title="Upcoming interviews">
      <Table
        columns={[
          { key: "job_title", label: "Job" },
          { label: "When", render: (r) => formatDateTime(r.scheduled_at) },
          { key: "mode", label: "Mode" },
        ]}
        rows={d.upcomingInterviews}
        empty="No upcoming interviews"
      />
    </Card>
  </>
);

const EmployerView = ({ d }) => (
  <>
    <Stats
      items={[
        ["Postings", d.jobs.length],
        ["Applicants", d.jobs.reduce((s, j) => s + j.applicants, 0)],
        ["Upcoming interviews", d.upcomingInterviews],
      ]}
    />
    <div className="grid-2">
      <Card title="Applicants by stage">
        <BarChart data={d.byStatus} labelKey="status" valueKey="count" color="#0e7c86" />
      </Card>
      <Card title="My postings">
        <Table
          columns={[
            { key: "title", label: "Title" },
            { label: "Status", render: (r) => <Badge value={r.status} /> },
            { key: "applicants", label: "Applicants" },
            { label: "", render: (r) => <Link to={`/my-jobs/${r.id}/applicants`}>View applicants</Link> },
          ]}
          rows={d.jobs}
          empty="No postings yet"
        />
      </Card>
    </div>
  </>
);

const CoordinatorView = ({ d }) => (
  <>
    <Stats
      items={[
        ["Companies to verify", d.pendingCompanies],
        ["Jobs to approve", d.pendingJobs],
        ["Internships to approve", d.pendingInternships],
        ["Ongoing internships", d.ongoingInternships],
        ["Reports to review", d.reportsToReview],
      ]}
    />
    <Card title="Quick links">
      <div className="row">
        <Link to="/approvals">Approvals</Link>
        <Link to="/internships">Internships</Link>
        <Link to="/stats">Statistics</Link>
      </div>
    </Card>
  </>
);

const EvaluatorView = ({ d }) => (
  <>
    <Stats
      items={[
        ["Assigned internships", d.assignedInternships],
        ["Ongoing", d.ongoingInternships],
        ["Reports to review", d.reportsToReview],
      ]}
    />
    <Card>
      <Link to="/internships">Open my internships</Link>
    </Card>
  </>
);

const AdminView = ({ d }) => (
  <>
    <Stats
      items={[
        ["Jobs", d.totalJobs],
        ["Applications", d.totalApplications],
        ["Internships", d.totalInternships],
      ]}
    />
    <div className="grid-2">
      <Card title="Users by role">
        <BarChart data={d.usersByRole} labelKey="role" valueKey="count" color="#0e7c86" />
      </Card>
      <Card title="Recent activity">
        <Table
          columns={[
            { key: "user_name", label: "User" },
            { key: "action", label: "Action" },
            { label: "When", render: (r) => formatDateTime(r.created_at) },
          ]}
          rows={d.recentActivity}
          empty="No activity yet"
        />
      </Card>
    </div>
  </>
);

const VIEWS = {
  student: StudentView,
  employer: EmployerView,
  coordinator: CoordinatorView,
  evaluator: EvaluatorView,
  admin: AdminView,
};

export default function Dashboard() {
  const { user } = useAuth();
  const state = useApi("/analytics/dashboard");
  const View = VIEWS[user.role];

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome, ${user.full_name}`} />
      <Async state={state}>{(d) => <View d={d} />}</Async>
    </>
  );
}