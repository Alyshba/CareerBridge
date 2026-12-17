import { useState } from "react";
import api from "../../services/api";
import useApi, { useRun } from "../../hooks/useApi";
import { Async, Card, Field, Notice, PageHeader, Table } from "../../components/ui";
import { formatDateTime } from "../../utils/format";

export default function Mock() {
  const categories = useApi("/mock/categories");
  const history = useApi("/mock/attempts/mine");
  const [setup, setSetup] = useState({ category: "", count: "3" });
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [notice, run] = useRun(history.reload);

  const start = (e) => {
    e.preventDefault();
    setResult(null);
    run(async () => {
      const res = await api.post("/mock/attempts", {
        category: setup.category || undefined,
        count: Number(setup.count),
      });
      setAttempt(res.data.data);
      setAnswers({});
    }, "Mock interview started");
  };

  const submit = () =>
    run(async () => {
      const res = await api.post(`/mock/attempts/${attempt.attemptId}/answers`, {
        answers: attempt.questions.map((q) => ({ questionId: q.id, answerText: answers[q.id] || "" })),
      });
      setResult(res.data.data);
      setAttempt(null);
    }, "Your answers were scored");

  return (
    <>
      <PageHeader title="Mock interview" subtitle="Practise with a question bank. Answers are scored by the key points they cover." />
      <Notice notice={notice} />

      {!attempt && (
        <Card title="Start a practice round">
          <form onSubmit={start}>
            <div className="form-grid">
              <Field label="Category">
                <select value={setup.category} onChange={(e) => setSetup({ ...setup, category: e.target.value })}>
                  <option value="">Any</option>
                  {(categories.data || []).map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category} ({c.questions} questions)
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Number of questions">
                <input type="number" min="1" max="10" value={setup.count} onChange={(e) => setSetup({ ...setup, count: e.target.value })} />
              </Field>
            </div>
            <button className="btn btn-auto" type="submit">
              Start
            </button>
          </form>
        </Card>
      )}

      {attempt && (
        <Card title="Answer the questions">
          {attempt.questions.map((q, i) => (
            <Field key={q.id} label={`${i + 1}. ${q.question} (${q.max_score} points)`}>
              <textarea rows="3" value={answers[q.id] || ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
            </Field>
          ))}
          <button className="btn btn-auto" onClick={submit}>
            Submit answers
          </button>
        </Card>
      )}

      {result && (
        <Card title={`Your score: ${result.totalScore} / ${result.maxScore} (${result.percent}%)`}>
          {result.results.map((r) => (
            <div key={r.questionId} style={{ marginBottom: 12 }}>
              <strong>{r.question}</strong>
              <div>
                {r.score} / {r.maxScore}
              </div>
              {r.missingKeywords.length > 0 && (
                <div className="tags">
                  <span className="muted">Points you missed:</span>
                  {r.missingKeywords.map((k) => (
                    <span key={k} className="tag missing">
                      {k}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      <Card title="My previous attempts">
        <Async state={history}>
          {(rows) => (
            <Table
              columns={[
                { label: "Date", render: (r) => formatDateTime(r.started_at) },
                { label: "Score", render: (r) => (r.completed_at ? `${r.total_score} / ${r.max_score}` : "not finished") },
              ]}
              rows={rows}
              empty="No attempts yet"
            />
          )}
        </Async>
      </Card>
    </>
  );
}