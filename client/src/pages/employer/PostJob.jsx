import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { getError } from "../../hooks/useApi";
import { Alert, Card, Field, PageHeader } from "../../components/ui";

export default function PostJob() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    workMode: "onsite",
    durationWeeks: "",
    deadline: "",
    skills: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/jobs", {
        title: form.title,
        description: form.description,
        location: form.location,
        workMode: form.workMode,
        durationWeeks: form.durationWeeks ? Number(form.durationWeeks) : undefined,
        deadline: form.deadline,
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
      });
      navigate("/my-jobs");
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Post a job" subtitle="A coordinator must approve it before students can see it" />
      <Alert>{error}</Alert>
      <Card>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Title">
              <input name="title" value={form.title} onChange={handleChange} required />
            </Field>
            <Field label="Location">
              <input name="location" value={form.location} onChange={handleChange} />
            </Field>
            <Field label="Work mode">
              <select name="workMode" value={form.workMode} onChange={handleChange}>
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </Field>
            <Field label="Duration (weeks)">
              <input name="durationWeeks" type="number" min="1" value={form.durationWeeks} onChange={handleChange} />
            </Field>
            <Field label="Application deadline">
              <input name="deadline" type="date" value={form.deadline} onChange={handleChange} required />
            </Field>
            <Field label="Required skills (comma separated)">
              <input name="skills" value={form.skills} onChange={handleChange} placeholder="React, Node.js, SQL" />
            </Field>
          </div>
          <Field label="Description">
            <textarea name="description" rows="5" value={form.description} onChange={handleChange} required />
          </Field>
          <button className="btn btn-auto" type="submit" disabled={saving}>
            {saving ? "Submitting..." : "Submit for approval"}
          </button>
        </form>
      </Card>
    </>
  );
}