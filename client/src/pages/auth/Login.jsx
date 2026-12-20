import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import AuthShell from "../../components/AuthShell";
import { Alert } from "../../components/ui";
import { getError } from "../../hooks/useApi";

const DEMOS = ["student", "employer", "coordinator", "evaluator", "admin"];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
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
      title="Welcome back"
      subtitle="Sign in to continue to your dashboard."
      footer={<>New to CareerBridge? <Link to="/register">Create an account</Link></>}
    >
      <Alert>{error}</Alert>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Email</label>
          <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required />
        </div>
        <div className="field">
          <label>Password</label>
          <div className="pw-wrap">
            <input name="password" type={show ? "text" : "password"} value={form.password} onChange={handleChange} placeholder="Your password" required />
            <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </div>
        </div>
        <button className="btn btn-block" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <div className="demo-row">
        <p>Try a demo account (password: Password123)</p>
        {DEMOS.map((r) => (
          <button key={r} type="button" className="demo-chip" onClick={() => setForm({ email: `${r}@careerbridge.test`, password: "Password123" })}>
            {r}
          </button>
        ))}
      </div>
    </AuthShell>
  );
}