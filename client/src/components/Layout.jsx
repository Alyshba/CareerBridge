import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";

const MENU = {
  student: [
    ["/dashboard", "Dashboard"],
    ["/jobs", "Find jobs"],
    ["/saved", "Saved jobs"],
    ["/applications", "My applications"],
    ["/interviews", "Interviews"],
    ["/offers", "Offers"],
    ["/internships", "My internship"],
    ["/mock", "Mock interview"],
    ["/profile", "My profile"],
  ],
  employer: [
    ["/dashboard", "Dashboard"],
    ["/company", "Company profile"],
    ["/jobs/new", "Post a job"],
    ["/my-jobs", "My postings"],
    ["/interviews", "Interviews"],
    ["/internships", "Internships"],
    ["/funnel", "Hiring funnel"],
    ["/reports", "Reports"],
  ],
  coordinator: [
    ["/dashboard", "Dashboard"],
    ["/approvals", "Approvals"],
    ["/internships", "Internships"],
    ["/stats", "Placement statistics"],
    ["/reports", "Reports"],
  ],
  evaluator: [
    ["/dashboard", "Dashboard"],
    ["/internships", "Internships"],
  ],
  admin: [
    ["/dashboard", "Dashboard"],
    ["/users", "Users"],
    ["/audit", "Audit log"],
    ["/stats", "Placement statistics"],
    ["/reports", "Reports"],
    ["/funnel", "Hiring funnel"],
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const notifications = useApi("/notifications");
  const unread = notifications.data?.unread || 0;
  const items = MENU[user.role] || [];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h2>CareerBridge</h2>
        <div className="who">
          {user.full_name} ({user.role})
        </div>
        {items.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === "/dashboard"}>
            {label}
          </NavLink>
        ))}
        <NavLink to="/notifications">Notifications{unread > 0 ? ` (${unread})` : ""}</NavLink>
        <button className="btn btn-light logout" onClick={handleLogout}>
          Log out
        </button>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}