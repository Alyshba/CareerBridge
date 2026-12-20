import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import AuthShell from "../../components/AuthShell";
import { Alert } from "../../components/ui";
import { getError } from "../../hooks/useApi";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "student" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/register", form);
      await login(form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={<>Already have an account? <Link to="/login">Sign in</Link></>}
    >
      <Alert>{error}</Alert>
      <form onSubmit={handleSubmit}>
        <div className="role-pick">
          <button type="button" className={form.role === "student" ? "active" : ""} onClick={() => setForm({ ...form, role: "student" })}>
            <strong>Student</strong>
            <span>Find and apply for internships</span>
          </button>
          <button type="button" className={form.role === "employer" ? "active" : ""} onClick={() => setForm({ ...form, role: "employer" })}>
            <strong>Employer</strong>
            <span>Post roles and hire interns</span>
          </button>
        </div>
        <div className="field">
          <label>Full name</label>
          <input name="fullName" value={form.fullName} onChange={handleChange} placeholder="Your full name" required />
        </div>
        <div className="field">
          <label>Email</label>
          <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required />
        </div>
        <div className="field">
          <label>Password</label>
          <div className="pw-wrap">
            <input name="password" type={show ? "text" : "password"} value={form.password} onChange={handleChange} placeholder="At least 8 characters" required />
            <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </div>
        </div>
        <button className="btn btn-block" type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}