import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import { Async, Badge, BarChart, Card, DonutChart, Stat, Table } from "../components/ui";
import { formatDateTime } from "../utils/format";

const Hero = ({ title, text, to, cta }) => (
  <div className="hero-card">
    <div>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
    {to && <Link className="btn" to={to}>{cta}</Link>}
  </div>
);

const Stats = ({ items }) => (
  <div className="stats">
    {items.map(([label, value, icon, tone]) => (
      <Stat key={label} label={label} value={value} icon={icon} tone={tone} />
    ))}
  </div>
);

const Todo = ({ items }) => (
  <Card title="Needs your attention">
    {items.map(([label, n, to]) => (
      <Link key={label} to={to} className="todo-row">
        <span>{label}</span>
        <b>{n}</b>
      </Link>
    ))}
  </Card>
);

const StudentView = ({ d, name }) => {
  const total = d.applicationsByStatus.reduce((s, r) => s + r.count, 0);
  const pc = d.profileCompleteness;
  return (
    <>
      <Hero title={`Welcome back, ${name}`} text="Track your applications, interviews and internship in one place." to="/jobs" cta="Find jobs" />
      <Stats items={[
        ["Applications", total, "file"],
        ["Upcoming interviews", d.upcomingInterviews.length, "calendar", "dark"],
        ["Unread notifications", d.unreadNotifications, "bell", "amber"],
        ["Profile complete", `${pc.percent}%`, "user", "green"],
      ]} />
      <div className="grid-2">
        <Card title="Applications by stage">
          <DonutChart data={d.applicationsByStatus} labelKey="status" valueKey="count" />
        </Card>
        <Card title="Complete your profile">
          <div className="progress"><div style={{ width: `${pc.percent}%` }} /></div>
          {pc.missing.length > 0 ? <p className="muted">Still missing: {pc.missing.join(", ")}</p> : <p>Your profile is complete.</p>}
          <Link className="btn btn-small btn-light" to="/profile">Edit profile</Link>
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
};

const EmployerView = ({ d, name }) => (
  <>
    <Hero title={`Hello, ${name}`} text="See where your applicants are in the hiring pipeline." to="/jobs/new" cta="Post a job" />
    <Stats items={[
      ["Postings", d.jobs.length, "briefcase"],
      ["Applicants", d.jobs.reduce((s, j) => s + j.applicants, 0), "users", "dark"],
      ["Upcoming interviews", d.upcomingInterviews, "calendar", "amber"],
    ]} />
    <div className="grid-2">
      <Card title="Applicants by stage">
        <DonutChart data={d.byStatus} labelKey="status" valueKey="count" />
      </Card>
      <Card title="My postings">
        <Table
          columns={[
            { key: "title", label: "Title" },
            { label: "Status", render: (r) => <Badge value={r.status} /> },
            { key: "applicants", label: "Applicants" },
            { label: "", render: (r) => <Link to={`/my-jobs/${r.id}/applicants`}>View</Link> },
          ]}
          rows={d.jobs}
          empty="No postings yet"
        />
      </Card>
    </div>
  </>
);

const CoordinatorView = ({ d, name }) => (
  <>
    <Hero title={`Hello, ${name}`} text="Review companies, postings and internships." to="/approvals" cta="Open approvals" />
    <Stats items={[
      ["Companies to verify", d.pendingCompanies, "briefcase"],
      ["Jobs to approve", d.pendingJobs, "file", "dark"],
      ["Internships to approve", d.pendingInternships, "award", "amber"],
      ["Ongoing internships", d.ongoingInternships, "check", "green"],
    ]} />
    <Todo items={[
      ["Companies waiting for verification", d.pendingCompanies, "/approvals"],
      ["Job postings waiting for approval", d.pendingJobs, "/approvals"],
      ["Internships waiting for approval", d.pendingInternships, "/internships"],
      ["Final reports to review", d.reportsToReview, "/internships"],
    ]} />
  </>
);

const EvaluatorView = ({ d, name }) => (
  <>
    <Hero title={`Hello, ${name}`} text="Evaluate your students and review their final reports." to="/internships" cta="Open internships" />
    <Stats items={[
      ["Assigned internships", d.assignedInternships, "award"],
      ["Ongoing", d.ongoingInternships, "check", "green"],
      ["Reports to review", d.reportsToReview, "file", "amber"],
    ]} />
  </>
);

const AdminView = ({ d, name }) => (
  <>
    <Hero title={`Hello, ${name}`} text="A live view of everything happening on the platform." to="/audit" cta="Open audit log" />
    <Stats items={[
      ["Jobs", d.totalJobs, "briefcase"],
      ["Applications", d.totalApplications, "file", "dark"],
      ["Internships", d.totalInternships, "award", "green"],
    ]} />
    <div className="grid-2">
      <Card title="Users by role">
        <DonutChart data={d.usersByRole} labelKey="role" valueKey="count" />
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

const VIEWS = { student: StudentView, employer: EmployerView, coordinator: CoordinatorView, evaluator: EvaluatorView, admin: AdminView };

export default function Dashboard() {
  const { user } = useAuth();
  const state = useApi("/analytics/dashboard");
  const View = VIEWS[user.role];
  return <Async state={state}>{(d) => <View d={d} name={user.full_name.split(" ")[0]} />}</Async>;
}