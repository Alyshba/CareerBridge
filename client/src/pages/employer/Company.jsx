import { useEffect, useState } from "react";
import api from "../../services/api";
import { getError } from "../../hooks/useApi";
import { Alert, Badge, Card, Field, PageHeader } from "../../components/ui";

export default function Company() {
  const [form, setForm] = useState({ name: "", industry: "", website: "", location: "", description: "" });
  const [status, setStatus] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    api
      .get("/companies/me")
      .then((res) => {
        const c = res.data.data;
        setForm({
          name: c.name || "",
          industry: c.industry || "",
          website: c.website || "",
          location: c.location || "",
          description: c.description || "",
        });
        setStatus(c.verification_status);
      })
      .catch(() => {
        // no company yet: the empty form is shown
      });
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await api.put("/companies/me", form);
      setStatus(res.data.data.verification_status);
      setNotice({ type: "success", text: "Company profile saved" });
    } catch (err) {
      setNotice({ type: "error", text: getError(err) });
    }
  };

  return (
    <>
      <PageHeader title="Company profile" />
      {status && (
        <p>
          Verification status: <Badge value={status} />{" "}
          {status === "pending" && <span className="muted">(a coordinator must verify your company before you can post jobs)</span>}
        </p>
      )}
      {notice && <Alert type={notice.type}>{notice.text}</Alert>}
      <Card>
        <form onSubmit={save}>
          <div className="form-grid">
            <Field label="Company name">
              <input name="name" value={form.name} onChange={handleChange} required />
            </Field>
            <Field label="Industry">
              <input name="industry" value={form.industry} onChange={handleChange} />
            </Field>
            <Field label="Website">
              <input name="website" value={form.website} onChange={handleChange} />
            </Field>
            <Field label="Location">
              <input name="location" value={form.location} onChange={handleChange} />
            </Field>
          </div>
          <Field label="Description">
            <textarea name="description" rows="4" value={form.description} onChange={handleChange} />
          </Field>
          <button className="btn btn-auto" type="submit">
            Save
          </button>
        </form>
      </Card>
    </>
  );
}