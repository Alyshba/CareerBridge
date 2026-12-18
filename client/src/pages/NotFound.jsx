import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

export default function NotFound() {
  return (
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: "center" }}>
        <img src={logo} alt="CareerBridge" style={{ width: 80, marginBottom: 12 }} />
        <h1>Page not found</h1>
        <p className="muted">This page does not exist or was moved.</p>
        <Link className="btn btn-auto" to="/" style={{ display: "inline-block", textDecoration: "none" }}>
          Go to the home page
        </Link>
      </div>
    </div>
  );
}