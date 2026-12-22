import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowRight,
  LayoutDashboard,
  Users,
  ScanLine,
  ChartSpline,
  Lightbulb,
  LogOut,
  Moon,
  Sun,
  Eye,
  ShieldCheck,
  MessageSquareText,
  CheckCircle2,
  GraduationCap,
  Menu,
  ChevronRight,
  LockKeyhole,
} from "lucide-react";
import {
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { CheckIn, Sensor } from "./Media";
import "./style.css";
const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
const percent = (n) => (n == null ? "—" : n + "%");
async function api(path, data, method = "POST") {
  const res = await fetch(
    "/api/" + path,
    data
      ? {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Request failed");
  return result;
}
function Brand() {
  return (
    <strong className="brand">
      <i>
        <Activity />
      </i>
      ClassPulse <em>AI</em>
    </strong>
  );
}
function Graph({ rows }) {
  return (
    <ResponsiveContainer width="100%" height={215}>
      <AreaChart
        data={rows}
        margin={{ top: 12, right: 16, left: -16, bottom: 0 }}
      >
        <defs>
          {["#2563eb", "#8b5cf6"].map((c, i) => (
            <linearGradient key={i} id={"g" + i} x2="0" y2="1">
              <stop stopColor={c} stopOpacity=".24" />
              <stop offset="100%" stopColor={c} stopOpacity=".01" />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid
          vertical={false}
          strokeDasharray="4 5"
          stroke="#9aaac744"
        />
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          fontSize={11}
        />
        <YAxis
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          fontSize={11}
        />
        <Tooltip contentStyle={{ color: "#172554" }} />
        {["attendance", "score"].map((k, i) => (
          <Area
            key={k}
            name={i ? "Participation" : "Attendance"}
            type="monotone"
            dataKey={k}
            stroke={i ? "#8b5cf6" : "#2563eb"}
            strokeWidth={3}
            dot={{ r: 3, fill: "white" }}
            fill={"url(#g" + i + ")"}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}
const features = [
  [
    ScanLine,
    "Smart attendance",
    "Start a session, share a QR code and review check-ins. Camera counts are optional.",
  ],
  [
    MessageSquareText,
    "Live participation",
    "Invite students to answer a poll, try a quiz or share a short response.",
  ],
  [
    ShieldCheck,
    "Privacy first",
    "Review group trends without identifying faces, saving audio or guessing attention.",
  ],
];
function Landing({ go }) {
  return (
    <>
      <header>
        <Brand />
        <nav>
          <a href="#features">Features</a>
          <a href="#steps">How it works</a>
        </nav>
        <div>
          <button className="plain" onClick={() => go("Login")}>
            Log in
          </button>
          <button onClick={() => go("Register")}>
            Get started <ArrowRight />
          </button>
        </div>
      </header>
      <main className="hero">
        <div className="intro">
          <small className="badge">
            <GraduationCap /> Classroom intelligence
          </small>
          <h1>
            See your class
            <br />
            more <em>clearly.</em>
          </h1>
          <p>
            Take attendance, track participation and plan your next lesson with
            privacy built in.
          </p>
          <div className="actions">
            <button onClick={() => go("Register")}>
              Get started <ArrowRight />
            </button>
            <a href="#steps">
              How it works <ChevronRight />
            </a>
          </div>
        </div>
        <div className="stage">
          <div className="sample panel">
            <div className="between">
              <h3>Class overview</h3>
              <small>Example • Week 4</small>
            </div>
            <div className="metrics">
              <div>
                <small>Attendance</small>
                <h2>94%</h2>
              </div>
              <div>
                <small>Participation</small>
                <h2>82%</h2>
              </div>
            </div>
            <Graph
              rows={["Mon", "Tue", "Wed", "Thu", "Fri"].map((label, i) => ({
                label,
                attendance: [65, 85, 76, 92, 94][i],
                score: [36, 54, 48, 68, 82][i],
              }))}
            />
          </div>
          <div className="float">
            <i>
              <CheckCircle2 />
            </i>
            <div>
              Check-in complete<small>30 of 32 students present</small>
            </div>
          </div>
        </div>
      </main>
      <section id="features" className="cards">
        {features.map(([Icon, title, text]) => (
          <article className="panel" key={title}>
            <i>
              <Icon />
            </i>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </section>
      <section id="steps">
        <h2>How it works</h2>
        <p>
          1. Create a classroom with a staff invitation. &nbsp; 2. Share the
          class code before starting a session. &nbsp; 3. Collect check-ins and
          review results.
        </p>
        <button onClick={() => go("Login")}>Log in</button>
      </section>
    </>
  );
}
function Form({ submit, children, label, extra }) {
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        let f = e.currentTarget;
        if (await submit(Object.fromEntries(new FormData(f)))) f.reset();
      }}
    >
      {children}
      <button>{label}</button>
      {extra}
    </form>
  );
}
function Input({ name, label, type = "text", ...rest }) {
  return (
    <label>
      {label}
      <input required type={type} name={name} maxLength={80} {...rest} />
    </label>
  );
}
function Credentials({ show, toggle }) {
  return (
    <>
      <Input label="Email" name="email" type="email" />
      <Input
        label="Password"
        name="password"
        type={show ? "text" : "password"}
        minLength={8}
        placeholder="At least 8 characters"
      />
      {toggle && (
        <button className="plain" type="button" onClick={toggle}>
          <Eye />
          {show ? "Hide" : "Show"} password
        </button>
      )}
    </>
  );
}
function Auth({ page, go, act }) {
  const reg = page === "Register",
    [role, set] = state("student"),
    [show, toggle] = state(false);
  return (
    <main className="auth panel">
      <Brand />
      <h2>{reg ? "Create account" : "Welcome back"}</h2>
      {location.hash.startsWith("#check=") && <p>Sign in to check in.</p>}
      <Form
        submit={(v) => act("auth/" + page.toLowerCase(), v)}
        label={reg ? "Create account" : "Log in"}
      >
        {reg && (
          <>
            <Input name="name" label="Full name" />
            <label>
              Role
              <select
                name="role"
                value={role}
                onChange={(e) => set(e.target.value)}
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            {role != "student" && <Input name="room" label="Classroom name" />}
            <Input
              name="code"
              label={role == "student" ? "Class code" : "Staff invitation"}
            />
          </>
        )}
        <Credentials show={show} toggle={() => toggle(!show)} />
      </Form>
      <button className="plain" onClick={() => go(reg ? "Login" : "Register")}>
        {reg ? "Already registered? Log in" : "Create account"}
      </button>
      <button className="plain" onClick={() => go("")}>
        Home
      </button>
    </main>
  );
}
function Activities({ x, staff, act, me }) {
  const [kind, set] = state("poll");
  return (
    <>
      {staff && x.active && (
        <div className="panel">
          <h3>Invite participation</h3>
          <Form
            label="Publish"
            submit={(v) =>
              act("engagement/" + kind, { ...v, id: String(x.id) })
            }
          >
            <select value={kind} onChange={(e) => set(e.target.value)}>
              <option value="poll">Poll</option>
              <option value="quiz">Quiz</option>
              <option value="activity">Activity</option>
            </select>
            <Input name="question" label="Question" maxLength={240} />
            {kind != "activity" && (
              <Input
                name="options"
                maxLength={600}
                label={
                  "Separate choices with | " +
                  (kind === "quiz"
                    ? "(correct answer first, then shuffled)"
                    : "")
                }
                placeholder="Yes | No"
              />
            )}
          </Form>
          <Sensor api={api} id={x.id} />
          <p>
            Only room averages are saved. Speech-band sound can include noise.
          </p>
        </div>
      )}
      {!x.prompts.length && <p>No activities yet.</p>}
      {x.prompts.map((p) => (
        <article className="panel" key={p.id}>
          <small>{p.kind}</small>
          <h3>{p.question}</h3>
          {staff ? (
            <>
              <p>
                {p.count} of {x.total} responded
              </p>
              {p.options.length
                ? p.options.map((o) => (
                    <div key={o}>
                      {o} ·{" "}
                      {Object.values(p.answers).filter((a) => a === o).length}
                    </div>
                  ))
                : Object.entries(p.answers).map(([i, a]) => (
                    <p key={i}>
                      {staff.find((s) => s.id == i)?.name} — {a}
                    </p>
                  ))}
            </>
          ) : p.answers[me.id] ? (
            <p>Your response · {p.answers[me.id]}</p>
          ) : x.active ? (
            <Form
              label="Submit response"
              submit={(v) =>
                act("engagement/submit", { ...v, prompt: String(p.id) })
              }
            >
              {p.options.length ? (
                <select required name="answer">
                  <option value="">Choose an answer</option>
                  {p.options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <Input label="Response" name="answer" maxLength={240} />
              )}
            </Form>
          ) : (
            <p>Closed</p>
          )}
          {p.correct && <small>Correct answer · {p.correct}</small>}
        </article>
      ))}
    </>
  );
}
function Analytics({ rows, staff }) {
  const [period, set] = state(7),
    [end, date] = state(today()),
    [subject, choose] = state(""),
    [student, person] = state("");
  const start = new Date(Date.parse(end || today()) - (period - 1) * 86400000)
    .toISOString()
    .slice(0, 10);
  const visible = rows
    .filter(
      (r) =>
        r.day >= start &&
        r.day <= end &&
        (!subject || r.subject === subject) &&
        (!student || r.marks[student]),
    )
    .map((r) => {
      if (!student) return r;
      const rates = ["quiz", "poll", "activity"].map((k, i) => {
        const ps = r.prompts.filter((p) => p.kind === k);
        return ps.length
          ? [
              i ? 30 : 40,
              Math.round(
                (100 * ps.filter((p) => p.answers[student]).length) / ps.length,
              ),
            ]
          : [0, 0];
      });
      const w = rates.reduce((s, [a]) => s + a, 0);
      return {
        ...r,
        attendance: ["Teacher", "QR"].includes(r.marks[student]) ? 100 : 0,
        score: w
          ? Math.round(rates.reduce((s, [a, b]) => s + a * b, 0) / w)
          : null,
      };
    });
  const query = new URLSearchParams({ start, end, subject, student });
  return (
    <section className="panel">
      <div className="actions">
        <select value={period} onChange={(e) => set(+e.target.value)}>
          <option value="1">Daily</option>
          <option value="7">Weekly</option>
          <option value="30">Monthly (30 days)</option>
        </select>
        <Input
          label="Ending"
          name="date"
          type="date"
          value={end}
          onChange={(e) => date(e.target.value)}
        />
        <select onChange={(e) => choose(e.target.value)}>
          <option value="">All subjects</option>
          {[...new Set(rows.map((r) => r.subject))].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {staff && (
          <select onChange={(e) => person(e.target.value)}>
            <option value="">Whole class</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <Trend rows={visible} />
      {visible.map((r) => (
        <p key={r.id}>
          {r.day} · {r.subject} / {r.title} · Attendance {percent(r.attendance)}{" "}
          · Participation {percent(r.score)}
        </p>
      ))}
      <div className="actions">
        {["csv", "pdf"].map((f) => (
          <a
            className="btn"
            key={f}
            href={"/api/reports/engagement?" + query + "&format=" + f}
          >
            Download {f.toUpperCase()}
          </a>
        ))}
      </div>
    </section>
  );
}
function Trend({ rows }) {
  return (
    <>
      <h3>Session trends</h3>
      <small>🔵 Attendance　 🟣 Participation</small>
      {rows.length ? (
        <Graph
          rows={rows.map((r) => ({ ...r, label: r.day.slice(5) })).reverse()}
        />
      ) : (
        <p>No sessions in this period.</p>
      )}
    </>
  );
}
function Dashboard({ data, act, refresh }) {
  const { rows, me, students, tips, room, code } = data,
    staff = code ? students : null;
  const [page, go] = state("Overview"),
    [id, pick] = state(""),
    [search, find] = state(""),
    [open, menu] = state(false);
  const x = rows.find((r) => r.id == id) || rows[0];
  const people = students.filter((u) =>
    (u.name + " " + u.email).toLowerCase().includes(search.toLowerCase()),
  );
  const filter = (
    <input
      type="search"
      placeholder="Search students"
      value={search}
      onChange={(e) => find(e.target.value)}
    />
  );
  const pages = {
    Overview: LayoutDashboard,
    Attendance: ScanLine,
    Engagement: MessageSquareText,
    Reports: ChartSpline,
    ...(staff ? { Students: Users, Recommendations: Lightbulb } : {}),
  };
  const marks = rows.reduce((s, r) => s + r.present, 0),
    total = rows.reduce((s, r) => s + r.total, 0);
  const key = x && String(x.id);
  return (
    <div className="app">
      <aside className={open ? "open" : ""}>
        <Brand />
        <button className="mobile plain" onClick={() => menu(!open)}>
          <Menu />
        </button>
        <nav>
          {Object.entries(pages).map(([p, Icon]) => (
            <button
              className={p === page ? "selected" : "plain"}
              key={p}
              onClick={() => {
                go(p);
                menu(false);
                find("");
              }}
            >
              <Icon />
              {p}
            </button>
          ))}
          <button className="plain" onClick={() => act("auth/logout", {})}>
            <LogOut />
            Log out
          </button>
        </nav>
      </aside>
      <main className="content">
        <small>
          {room} / {me.role} · {me.name}
        </small>
        <div className="between">
          <h2>{page}</h2>
          <button className="plain" onClick={refresh}>
            Refresh
          </button>
        </div>
        {page === "Students" && (
          <>
            <article className="panel">
              <h3>Class code · {code}</h3>
              <p>
                Share privately before starting attendance. Each session uses
                its starting roster.
              </p>
              <details>
                <summary>Add student</summary>
                <Form label="Save student" submit={(v) => act("students", v)}>
                  <Input label="Name" name="name" />
                  <Credentials />
                </Form>
              </details>
            </article>
            <article className="panel">
              {filter}
              {people.map((u) => (
                <div key={u.id} className="row">
                  <div>
                    {u.name}
                    <small>{u.email}</small>
                  </div>
                  <button
                    onClick={() => {
                      const name = prompt("Student name", u.name);
                      if (name) act("students/" + u.id, { name }, "PUT");
                    }}
                  >
                    Rename
                  </button>
                </div>
              ))}
            </article>
          </>
        )}
        {page === "Reports" && <Analytics rows={rows} staff={staff} />}
        {page === "Recommendations" && (
          <>
            <p>
              Based on completed sessions. Attendance below 75% and quiz
              measures below 70% trigger review.
            </p>
            {tips.length ? (
              tips.map((t, i) => (
                <article key={i} className="panel">
                  {t}
                </article>
              ))
            ) : (
              <article className="panel">
                No recommendations yet. Review results after closing a session.
              </article>
            )}
          </>
        )}
        {page === "Overview" && (
          <>
            <div className="cards">
              {[
                [
                  staff ? "Students" : "Sessions",
                  staff ? students.length : rows.length,
                ],
                [
                  "Overall attendance",
                  total ? percent(Math.round((100 * marks) / total)) : "—",
                ],
                ["Classes today", rows.filter((r) => r.day === today()).length],
              ].map(([k, v]) => (
                <section key={k} className="panel">
                  <small>{k}</small>
                  <h2>{v}</h2>
                </section>
              ))}
            </div>
            <article className="panel">
              <Trend
                rows={rows.filter(
                  (r) =>
                    Date.parse(today()) - Date.parse(r.day) < 604800000 &&
                    r.day <= today(),
                )}
              />
            </article>
            <article className="panel">
              <h3>Notifications</h3>
              {rows
                .filter((r) => r.active)
                .map((r) => (
                  <div className="row" key={r.id}>
                    {r.subject} · {r.title} · {r.prompts.length} activities
                    <button
                      onClick={() => {
                        pick(String(r.id));
                        go("Engagement");
                      }}
                    >
                      View
                    </button>
                  </div>
                ))}
              {!rows.some((r) => r.active) && <p>No open sessions.</p>}
            </article>
          </>
        )}
        {page === "Attendance" && staff && (
          <article className="panel">
            <h3>Start attendance</h3>
            <p>
              {room} · {students.length} enrolled. Add students before starting.
            </p>
            {students.length ? (
              <Form
                label="Start session"
                submit={async (v) => {
                  const result = await act("attendance/start", v);
                  if (result) pick(String(result.id));
                  return result;
                }}
              >
                <Input name="subject" label="Subject" />
                <Input name="title" label="Session" />
                <Input
                  name="day"
                  type="date"
                  label="Date"
                  defaultValue={today()}
                />
              </Form>
            ) : (
              <button onClick={() => go("Students")}>Add students</button>
            )}
          </article>
        )}
        {["Attendance", "Engagement", "Overview"].includes(page) &&
          (x ? (
            <>
              <article className="panel">
                <label>
                  Session
                  <select value={key} onChange={(e) => pick(e.target.value)}>
                    {rows.map((r) => (
                      <option value={r.id} key={r.id}>
                        {r.day} · {r.subject} / {r.title} ·{" "}
                        {r.active ? "Open" : "Closed"}
                      </option>
                    ))}
                  </select>
                </label>
                <h3>
                  {staff
                    ? x.present +
                      " present · " +
                      (x.total - x.present) +
                      (x.active ? " unmarked or absent" : " absent")
                    : x.marks[me.id]}
                </h3>
                <p>
                  Attendance {percent(x.attendance)} · Participation{" "}
                  {percent(x.score)} · Quiz accuracy {percent(x.accuracy)}
                </p>
                <p>
                  Quiz {percent(x.quiz)} · Poll {percent(x.poll)} · Activity{" "}
                  {percent(x.activity)}
                </p>
                <small>
                  Participation weights are 40%, 30% and 30%, adjusted for
                  available activities. A dash means insufficient data.
                </small>
                {x.audio && (
                  <p>
                    Room average {x.audio.level} dBFS · Speech-band activity{" "}
                    {x.audio.activity}%
                  </p>
                )}
                {x.faces != null && <p>Last camera count · {x.faces}</p>}
              </article>
              {page === "Engagement" && (
                <Activities key={key} {...{ x, staff, act, me }} />
              )}
              {page === "Attendance" &&
                (staff ? (
                  <>
                    {x.active && <CheckIn key={key} x={x} api={api} />}
                    <article className="panel">
                      {filter}
                      {people
                        .filter((u) => x.marks[u.id])
                        .map((u) => {
                          const yes = ["QR", "Teacher"].includes(x.marks[u.id]);
                          return (
                            <div className="row" key={u.id}>
                              <div>
                                {u.name}
                                <small>
                                  {yes ? "Present · " : ""}
                                  {x.marks[u.id]}
                                </small>
                              </div>
                              <button
                                onClick={() =>
                                  act("attendance/mark", {
                                    id: key,
                                    student: String(u.id),
                                    present: !yes,
                                  })
                                }
                              >
                                Mark {yes ? "absent" : "present"}
                              </button>
                            </div>
                          );
                        })}
                      {x.active ? (
                        <button
                          onClick={() => act("attendance/end", { id: key })}
                        >
                          Close session
                        </button>
                      ) : (
                        <button
                          className="plain"
                          onClick={() =>
                            confirm(
                              "Permanently delete this session and responses?",
                            ) && act("sessions/" + key, {}, "DELETE")
                          }
                        >
                          Delete session
                        </button>
                      )}
                    </article>
                  </>
                ) : (
                  <p>
                    Scan the teacher’s QR code with your phone camera to check
                    in.
                  </p>
                ))}
            </>
          ) : (
            <section className="panel">
              {staff
                ? "Enroll students, then start a session from Attendance."
                : "No sessions yet. Ask your teacher to include you in the next roster."}
            </section>
          ))}
      </main>
    </div>
  );
}
function App() {
  const [data, set] = state(),
    [page, go] = state(location.hash.startsWith("#check=") ? "Login" : ""),
    [message, say] = state(""),
    [dark, theme] = state(localStorage.theme === "dark");
  async function refresh() {
    try {
      const d = await api("dashboard/stats");
      set(d);
      if (location.hash.startsWith("#check=") && !d.code) {
        const token = location.hash.slice(7);
        history.replaceState(null, "", "/");
        await act("attendance/mark", { token });
      }
    } catch (e) {
      if (e.message === "Please sign in") set(null);
      else {
        say(e.message);
        set((old) => old || null);
      }
    }
  }
  useEffect(() => {
    refresh();
    addEventListener("hashchange", refresh);
    return () => removeEventListener("hashchange", refresh);
  }, []);
  useEffect(() => {
    if (data) {
      const t = setInterval(refresh, 12000);
      return () => clearInterval(t);
    }
  }, [!!data]);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => say(""), 4500);
      return () => clearTimeout(t);
    }
  }, [message]);
  async function act(path, v, method) {
    try {
      say("Saving…");
      const r = await api(path, v, method);
      if (path === "auth/logout") {
        set(null);
        go("");
        say("");
        return true;
      }
      say(
        path === "attendance/mark" && v.token
          ? "Checked in successfully"
          : "Saved",
      );
      await refresh();
      return r;
    } catch (e) {
      say(e.message);
    }
  }
  return (
    <div className={dark ? "dark shell" : "shell"}>
      {data === undefined ? (
        "Loading…"
      ) : data ? (
        <Dashboard {...{ data, act, refresh }} />
      ) : page ? (
        <Auth {...{ page, go, act }} />
      ) : (
        <Landing go={go} />
      )}
      <button
        className="theme"
        aria-label="Toggle theme"
        onClick={() => {
          localStorage.theme = dark ? "light" : "dark";
          theme(!dark);
        }}
      >
        {dark ? <Sun /> : <Moon />}
      </button>
      {message && (
        <button role="status" className="toast" onClick={() => say("")}>
          {message}
        </button>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
