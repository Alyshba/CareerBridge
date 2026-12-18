import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.png";

const CHIPS = [
  ["IT", "q"],
  ["Islamabad", "city"],
  ["Lahore", "city"],
  ["Karachi", "city"],
  ["Remote", "q"],
];

const STEPS = [
  ["1", "Build your profile", "Add your education and skills and upload your CV. We suggest skills from it."],
  ["2", "Find and apply", "Search approved internships and see how well your skills match each one."],
  ["3", "Interview and get hired", "Track every stage, attend interviews and accept your offer letter online."],
  ["4", "Complete your internship", "Log your weeks and get evaluated by your supervisor and your faculty."],
];

const AUDIENCES = [
  ["For students", "One profile, one CV, and a clear view of every application from first click to final report."],
  ["For employers", "Verify your company, post internships, move applicants through the pipeline and send offers."],
  ["For universities", "Approve postings and internships, assign supervisors and evaluators, and follow placement numbers."],
];

const FEATURES = [
  "Skill-based job matching",
  "Application pipeline with full history",
  "Interview scheduling and feedback",
  "Offer letters and online acceptance",
  "Weekly logbook and attendance",
  "Supervisor and faculty evaluation",
  "Dashboards, reports and audit trail",
  "Mock interview practice",
];

const FAQ = [
  ["What is CareerBridge?", "A platform that connects students, employers and the university for the whole internship journey: applying, hiring, supervision and evaluation."],
  ["Who can sign up?", "Students and employers can create their own accounts. Coordinator, evaluator and admin accounts are created by the university administrator."],
  ["How do I apply for an internship?", "Create a student account, complete your profile, search the approved postings and apply with your CV and a cover letter."],
  ["Does my company need approval?", "Yes. A university coordinator verifies each company and approves each posting before students can see it."],
  ["How is my skill match calculated?", "It is the share of a job's required skills that appear on your profile. You can see which skills match and which are missing."],
  ["Is my data safe?", "Passwords are stored hashed, and every page and every action is checked against your role."],
];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");

  const search = (e) => {
    e.preventDefault();
    navigate(user ? "/jobs" : "/register");
  };

  const pick = ([label, field]) => (field === "q" ? setQ(label) : setCity(label));

  return (
    <div className="hp">
      <header className="hp-nav">
        <div className="hp-wrap">
          <Link to="/">
            <img className="hp-logo" src={logo} alt="CareerBridge" />
          </Link>
          <nav className="hp-links">
            <a href="#how">How it works</a>
            <a href="#who">Who it is for</a>
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="hp-actions">
            {user ? (
              <Link className="hp-btn hp-btn-primary" to="/dashboard">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link className="hp-btn hp-btn-ghost" to="/login">
                  Log in
                </Link>
                <Link className="hp-btn hp-btn-primary" to="/register">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="hp-hero">
        <div className="hp-wrap">
          <h1>
            Land your first <em>internship</em>, faster
          </h1>
          <p>Skill-based matching that connects students with the right opportunities, and guides them all the way to a completed internship.</p>

          <form className="hp-search" onSubmit={search}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, skill or company" />
            <span className="hp-sep" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
            <button type="submit">Search</button>
          </form>

          <div className="hp-chips">
            <span>Popular:</span>
            {CHIPS.map((c) => (
              <button key={c[0]} type="button" className="hp-chip" onClick={() => pick(c)}>
                {c[0]}
              </button>
            ))}
          </div>
          {!user && <p className="hp-note">Create a free account to search and apply.</p>}

          <div className="hp-cta-row">
            <Link className="hp-btn hp-btn-primary" to={user ? "/dashboard" : "/register"}>
              {user ? "Open my dashboard" : "Get started free"} →
            </Link>
          </div>
        </div>
      </section>

      <section className="hp-section" id="how">
        <div className="hp-wrap">
          <h2>How it works</h2>
          <p className="hp-sub">Four steps from profile to completed internship.</p>
          <div className="hp-grid">
            {STEPS.map(([n, title, text]) => (
              <div className="hp-card" key={n}>
                <div className="hp-num">{n}</div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hp-section" id="who" style={{ paddingTop: 0 }}>
        <div className="hp-wrap">
          <h2>Built for everyone involved</h2>
          <p className="hp-sub">Each role gets its own dashboard and tools.</p>
          <div className="hp-grid">
            {AUDIENCES.map(([title, text]) => (
              <div className="hp-card" key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hp-section" id="features" style={{ paddingTop: 0 }}>
        <div className="hp-wrap">
          <h2>What you can do</h2>
          <p className="hp-sub">Everything the internship journey needs, in one place.</p>
          <div className="hp-grid">
            {FEATURES.map((f) => (
              <div className="hp-feature" key={f}>
                {f}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hp-section hp-dark" id="faq">
        <div className="hp-wrap">
          <h2>Frequently asked questions</h2>
          <p className="hp-sub">Everything you need to know before you start.</p>
          <div className="hp-faq">
            {FAQ.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
          <div className="hp-cta">
            <div>
              <h2>Ready to find your next role?</h2>
              <p>Create your profile in a few minutes.</p>
            </div>
            <div className="hp-actions">
              <Link className="hp-btn hp-btn-primary" to={user ? "/dashboard" : "/register"}>
                {user ? "Open dashboard" : "Create a free account"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="hp-footer">
        <div className="hp-wrap">
          <div className="hp-footer-grid">
            <div>
              <span className="hp-footer-logo">
                <img className="hp-logo" src={logo} alt="CareerBridge" />
              </span>
              <p>Internship and recruitment management platform. Connecting students, employers and universities.</p>
            </div>
            <div>
              <h4>Students</h4>
              <Link to="/register">Create an account</Link>
              <Link to="/login">Log in</Link>
            </div>
            <div>
              <h4>Employers</h4>
              <Link to="/register">Post internships</Link>
              <Link to="/login">Employer log in</Link>
            </div>
            <div>
              <h4>Project</h4>
              <a href="#how">How it works</a>
              <a href="#faq">FAQ</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}