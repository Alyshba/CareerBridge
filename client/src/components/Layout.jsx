import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import Icon from "./Icon";
import logo from "../assets/logo.png";

const MENU = {
  student: [
    ["Overview", [["/dashboard", "Dashboard", "layout"], ["/jobs", "Find jobs", "search"], ["/saved", "Saved jobs", "bookmark"]]],
    ["My journey", [["/applications", "Applications", "file"], ["/interviews", "Interviews", "calendar"], ["/offers", "Offers", "mail"], ["/internships", "Internship", "award"]]],
    ["Grow", [["/mock", "Mock interview", "mic"], ["/profile", "My profile", "user"]]],
  ],
  employer: [
    ["Overview", [["/dashboard", "Dashboard", "layout"], ["/funnel", "Hiring funnel", "filter"], ["/reports", "Reports", "download"]]],
    ["Hiring", [["/company", "Company", "briefcase"], ["/jobs/new", "Post a job", "plus"], ["/my-jobs", "My postings", "file"], ["/interviews", "Interviews", "calendar"], ["/internships", "Internships", "award"]]],
  ],
  coordinator: [
    ["Overview", [["/dashboard", "Dashboard", "layout"], ["/stats", "Statistics", "chart"], ["/reports", "Reports", "download"]]],
    ["Manage", [["/approvals", "Approvals", "check"], ["/internships", "Internships", "award"]]],
  ],
  evaluator: [["Overview", [["/dashboard", "Dashboard", "layout"], ["/internships", "Internships", "award"]]]],
  admin: [
    ["Overview", [["/dashboard", "Dashboard", "layout"], ["/stats", "Statistics", "chart"], ["/funnel", "Hiring funnel", "filter"], ["/reports", "Reports", "download"]]],
    ["Manage", [["/users", "Users", "users"], ["/audit", "Audit log", "shield"]]],
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const notifications = useApi("/notifications");
  const unread = notifications.data?.unread || 0;
  const groups = MENU[user.role] || [];
  const initials = user.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="shell">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side ${open ? "open" : ""}`}>
        <span className="brand-chip">
          <img src={logo} alt="CareerBridge" />
        </span>
        <nav className="side-nav">
          {groups.map(([title, items]) => (
            <div key={title}>
              <div className="side-title">{title}</div>
              {items.map(([to, label, icon]) => (
                <NavLink key={to} to={to} end={to === "/dashboard"} className="nav-item" onClick={() => setOpen(false)}>
                  <Icon name={icon} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-user">
          <div className="avatar">{initials}</div>
          <div className="who">
            <strong>{user.full_name}</strong>
            <small>{user.role}</small>
          </div>
          <button className="icon-btn" onClick={handleLogout} aria-label="Log out" title="Log out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
            <Icon name="menu" />
          </button>
          <div className="topbar-title">Hello, {user.full_name.split(" ")[0]}</div>
          <div className="topbar-right">
            <NavLink to="/notifications" className="icon-btn" aria-label="Notifications">
              <Icon name="bell" />
              {unread > 0 && <span className="dot">{unread > 9 ? "9+" : unread}</span>}
            </NavLink>
            <div className="avatar">{initials}</div>
          </div>
        </header>
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}