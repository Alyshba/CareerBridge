import { useEffect, useState } from "react";
import api from "../../services/api";
import useApi, { getError, useRun } from "../../hooks/useApi";
import { Async, Alert, Card, Field, Notice, PageHeader, Table } from "../../components/ui";
import { fileUrl } from "../../utils/format";

const EMPTY_EDU = { institution: "", degree: "", fieldOfStudy: "", startYear: "", endYear: "", cgpa: "" };

export default function Profile() {
  const state = useApi("/students/me/profile");
  const departments = useApi("/students/departments");
  const [notice, run] = useRun(state.reload);
  const [form, setForm] = useState({ departmentId: "", rollNumber: "", phone: "", bio: "", portfolioUrl: "" });
  const [edu, setEdu] = useState(EMPTY_EDU);
  const [skillsText, setSkillsText] = useState("");
  const [suggest, setSuggest] = useState(null);
  const [parseError, setParseError] = useState("");

  const p = state.data;
  useEffect(() => {
    if (p) {
      setForm({
        departmentId: p.department_id || "",
        rollNumber: p.roll_number || "",
        phone: p.phone || "",
        bio: p.bio || "",
        portfolioUrl: p.portfolio_url || "",
      });
      setSkillsText(p.skills.map((s) => s.name).join(", "));
    }
  }, [p]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const saveProfile = (e) => {
    e.preventDefault();
    run(() => api.put("/students/me/profile", { ...form, departmentId: form.departmentId ? Number(form.departmentId) : null }), "Profile saved");
  };

  const uploadCv = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("cv", file);
    run(() => api.post("/students/me/cv", fd), "CV uploaded");
  };

  const readCv = async () => {
    setParseError("");
    setSuggest(null);
    try {
      const res = await api.post("/cv/parse");
      setSuggest(res.data.data);
    } catch (err) {
      setParseError(getError(err));
    }
  };

  const addSuggested = () =>
    run(() => api.post("/cv/apply-skills", { skills: suggest.skills }), "Suggested skills added");

  const saveSkills = () =>
    run(
      () => api.put("/students/me/skills", { skills: skillsText.split(",").map((s) => s.trim()).filter(Boolean) }),
      "Skills saved"
    );

  const addEducation = (e) => {
    e.preventDefault();
    run(
      () =>
        api.post("/students/me/education", {
          institution: edu.institution,
          degree: edu.degree,
          fieldOfStudy: edu.fieldOfStudy,
          startYear: edu.startYear ? Number(edu.startYear) : undefined,
          endYear: edu.endYear ? Number(edu.endYear) : undefined,
          cgpa: edu.cgpa ? Number(edu.cgpa) : undefined,
        }),
      "Education added"
    ).then(() => setEdu(EMPTY_EDU));
  };

  return (
    <>
      <PageHeader title="My profile" />
      <Notice notice={notice} />
      <Async state={state}>
        {(d) => (
          <>
            <Card title={`Profile completeness: ${d.completeness.percent}%`}>
              <div className="progress">
                <div style={{ width: `${d.completeness.percent}%` }} />
              </div>
              {d.completeness.missing.length > 0 && <p className="muted">Still missing: {d.completeness.missing.join(", ")}</p>}
            </Card>

            <Card title="Basic information">
              <p className="muted">
                {d.full_name} | {d.email}
              </p>
              <form onSubmit={saveProfile}>
                <div className="form-grid">
                  <Field label="Department">
                    <select name="departmentId" value={form.departmentId} onChange={change}>
                      <option value="">Select</option>
                      {(departments.data || []).map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Roll number">
                    <input name="rollNumber" value={form.rollNumber} onChange={change} />
                  </Field>
                  <Field label="Phone">
                    <input name="phone" value={form.phone} onChange={change} />
                  </Field>
                  <Field label="Portfolio link">
                    <input name="portfolioUrl" value={form.portfolioUrl} onChange={change} />
                  </Field>
                </div>
                <Field label="Short bio">
                  <textarea name="bio" rows="3" value={form.bio} onChange={change} />
                </Field>
                <button className="btn btn-auto" type="submit">
                  Save
                </button>
              </form>
            </Card>

            <Card title="CV">
              <p>
                {d.cv_path ? (
                  <a href={fileUrl(d.cv_path)} target="_blank" rel="noreferrer">
                    Open my current CV
                  </a>
                ) : (
                  "No CV uploaded yet"
                )}
              </p>
              <Field label="Upload a new CV (PDF, DOC or DOCX, max 4 MB)">
                <input type="file" accept=".pdf,.doc,.docx" onChange={uploadCv} />
              </Field>
              <button className="btn btn-small btn-light" onClick={readCv}>
                Read my CV and suggest skills
              </button>
              <Alert>{parseError}</Alert>
              {suggest && (
                <div style={{ marginTop: 12 }}>
                  <p>Skills found in your CV:</p>
                  <div className="tags">
                    {suggest.skills.length === 0 && <span className="muted">none found</span>}
                    {suggest.skills.map((s) => (
                      <span key={s} className="tag">
                        {s}
                      </span>
                    ))}
                  </div>
                  {suggest.skills.length > 0 && (
                    <button className="btn btn-small" onClick={addSuggested}>
                      Add these skills to my profile
                    </button>
                  )}
                  <p>Education lines found:</p>
                  <ul>
                    {suggest.education.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card title="Skills">
              <div className="tags">
                {d.skills.map((s) => (
                  <span key={s.id} className="tag">
                    {s.name}
                  </span>
                ))}
              </div>
              <Field label="Edit skills (comma separated)">
                <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
              </Field>
              <button className="btn btn-small" onClick={saveSkills}>
                Save skills
              </button>
            </Card>

            <Card title="Education">
              <Table
                columns={[
                  { key: "institution", label: "Institution" },
                  { key: "degree", label: "Degree" },
                  { key: "field_of_study", label: "Field" },
                  { label: "Years", render: (r) => `${r.start_year || "?"} - ${r.end_year || "?"}` },
                  { key: "cgpa", label: "CGPA" },
                  {
                    label: "",
                    render: (r) => (
                      <button
                        className="btn btn-small btn-danger"
                        onClick={() => run(() => api.delete(`/students/me/education/${r.id}`), "Removed")}
                      >
                        Remove
                      </button>
                    ),
                  },
                ]}
                rows={d.education}
                empty="No education added yet"
              />
              <form onSubmit={addEducation} style={{ marginTop: 12 }}>
                <div className="form-grid">
                  <Field label="Institution">
                    <input value={edu.institution} onChange={(e) => setEdu({ ...edu, institution: e.target.value })} required />
                  </Field>
                  <Field label="Degree">
                    <input value={edu.degree} onChange={(e) => setEdu({ ...edu, degree: e.target.value })} required />
                  </Field>
                  <Field label="Field of study">
                    <input value={edu.fieldOfStudy} onChange={(e) => setEdu({ ...edu, fieldOfStudy: e.target.value })} />
                  </Field>
                  <Field label="Start year">
                    <input type="number" value={edu.startYear} onChange={(e) => setEdu({ ...edu, startYear: e.target.value })} />
                  </Field>
                  <Field label="End year">
                    <input type="number" value={edu.endYear} onChange={(e) => setEdu({ ...edu, endYear: e.target.value })} />
                  </Field>
                  <Field label="CGPA (0 to 4)">
                    <input type="number" step="0.01" value={edu.cgpa} onChange={(e) => setEdu({ ...edu, cgpa: e.target.value })} />
                  </Field>
                </div>
                <button className="btn btn-auto" type="submit">
                  Add education
                </button>
              </form>
            </Card>
          </>
        )}
      </Async>
    </>
  );
}