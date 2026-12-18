import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-shell">
      <aside className="auth-side">
        <Link to="/" className="brand-chip" style={{ alignSelf: "flex-start", position: "relative", zIndex: 2 }}>
          <img src={logo} alt="CareerBridge" />
        </Link>
        <div className="auth-pitch">
          <h2>
            Your internship journey, <span>from first click to final report.</span>
          </h2>
          <ul>
            <li>Match with internships by skill</li>
            <li>Track every stage of every application</li>
            <li>Log your weeks and get evaluated</li>
          </ul>
        </div>
        <p className="auth-foot">CareerBridge | Group 10</p>
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </aside>
      <main className="auth-main">
        <div className="auth-box">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
          {footer && <p className="auth-switch">{footer}</p>}
        </div>
      </main>
    </div>
  );
}