from flask import Flask

app = Flask(__name__, static_folder="../frontend/dist", static_url_path="")


@app.get("/")
def home():
    return app.send_static_file("index.html")


@app.get("/api/health")
def health():
    return {"ok": True}


import os, secrets, re, datetime as dt
from dotenv import load_dotenv
from flask import request, session, g, abort
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy.exc import IntegrityError
from werkzeug.exceptions import HTTPException
import cv2, numpy as np

load_dotenv()
app.config.update(
    SECRET_KEY=os.getenv("SECRET_KEY") or secrets.token_hex(32),
    SQLALCHEMY_DATABASE_URI=os.getenv("DATABASE_URL", "sqlite:///pulse.db"),
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.getenv("SECURE_COOKIE") == "1",
    MAX_CONTENT_LENGTH=300000,
)
db = SQLAlchemy(app)
C, I, S, F = db.Column, db.Integer, db.String, db.ForeignKey


class Base(db.Model):
    __abstract__ = True
    id = C(I, primary_key=True)
    created = C(db.DateTime, default=lambda: dt.datetime.now(dt.UTC))


class Room(Base):
    name = C(S(80))
    code = C(S(32), unique=True)


class User(Base):
    room = C(I, F("room.id"))
    name = C(S(80))
    email = C(S(160), unique=True)
    password = C(S(256))
    role = C(S(10))


class Lesson(Base):
    room = C(I, F("room.id"))
    subject = C(S(80))
    day = C(S(10))
    title = C(S(80))
    token = C(S(64), unique=True)
    active = C(db.Boolean, default=True)
    faces = C(I)
    audio = C(db.JSON)


class Mark(Base):
    lesson = C(I, F("lesson.id"))
    student = C(I, F("user.id"))
    present = C(db.Boolean, default=False)
    method = C(S(24), default="Pending")
    __table_args__ = (db.UniqueConstraint("lesson", "student"),)


def add(cls, **kw):
    obj = cls(**kw)
    db.session.add(obj)
    db.session.flush()
    return obj


def identifier(k):
    value = str(g.data.get(k))
    if not re.fullmatch("[1-9][0-9]{0,8}", value):
        abort(400, "Invalid identifier")
    return int(value)


def field(k, n=80):
    v = g.data.get(k)
    if not isinstance(v, str) or not 0 < len(v.strip()) <= n:
        abort(400, "Check " + k)
    return v.strip()


def staff():
    if g.user.role == "student":
        abort(403)


def check(x):
    if not x:
        abort(404)
    if x.room != g.user.room:
        abort(403)
    return x


def lesson():
    x = check(db.session.get(Lesson, identifier("id")))
    if not x.active:
        abort(409, "Session closed")
    return x


@app.errorhandler(HTTPException)
def err(e):
    return {"error": e.description}, e.code


@app.errorhandler(IntegrityError)
def conflict(e):
    db.session.rollback()
    return {"error": "Already registered or submitted"}, 409


@app.before_request
def access():
    if not request.path.startswith("/api/") or request.path == "/api/health":
        return
    g.data = {}
    if request.method != "GET":
        g.data = request.get_json()
        if not isinstance(g.data, dict):
            abort(400)
    if request.path in ["/api/auth/login", "/api/auth/register"]:
        return
    g.user = db.session.get(User, session.get("uid", -1))
    if not g.user:
        abort(401, "Please sign in")


def enroll(student=False):
    email = field("email", 160).lower()
    password = field("password", 128)
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) or len(password) < 8:
        abort(400, "Use a valid email and 8+ character password")
    role = "student" if student else field("role")
    if student:
        room = g.user.room
    elif role == "student":
        r = Room.query.filter_by(code=field("code")).first()
        if not r:
            abort(403, "Invalid class code")
        room = r.id
    elif role in ["teacher", "admin"]:
        if field("code") != os.getenv(
            "ADMIN_CODE" if role == "admin" else "STAFF_CODE"
        ):
            abort(403, "Invalid staff invitation")
        room = add(Room, name=field("room"), code=secrets.token_urlsafe(9)).id
    else:
        abort(400)
    return add(
        User,
        name=field("name"),
        email=email,
        password=generate_password_hash(password),
        role=role,
        room=room,
    )


@app.post("/api/auth/register")
def register():
    u = enroll()
    db.session.commit()
    session.clear()
    session["uid"] = u.id
    return {"ok": True}


@app.post("/api/auth/login")
def login():
    u = User.query.filter_by(email=field("email", 160).lower()).first()
    if not u or not check_password_hash(u.password, field("password", 128)):
        abort(401, "Invalid login")
    session.clear()
    session["uid"] = u.id
    return {"ok": True}


@app.post("/api/auth/logout")
def logout():
    session.clear()
    return {}


def person(u):
    return dict(id=u.id, name=u.name, email=u.email, role=u.role)


def roster():
    return (
        User.query.filter_by(room=g.user.room, role="student").order_by(User.name).all()
    )


@app.route("/api/students", methods=["GET", "POST"])
def students():
    staff()
    if request.method == "GET":
        return list(map(person, roster()))
    u = enroll(True)
    db.session.commit()
    return person(u)


@app.route("/api/students/<int:i>", methods=["GET", "PUT"])
def edit(i):
    staff()
    u = check(db.session.get(User, i))
    if u.role != "student":
        abort(403)
    if request.method == "PUT":
        u.name = field("name")
        db.session.commit()
    return person(u)


@app.post("/api/attendance/start")
def start():
    staff()
    try:
        day = dt.date.fromisoformat(field("day")).isoformat()
    except ValueError:
        abort(400)
    x = add(
        Lesson,
        room=g.user.room,
        subject=field("subject"),
        day=day,
        title=field("title"),
        token=secrets.token_urlsafe(20),
    )
    for u in roster():
        add(Mark, lesson=x.id, student=u.id)
    db.session.commit()
    return {"id": x.id, "token": x.token}


@app.post("/api/attendance/end")
def end():
    staff()
    x = lesson()
    x.active = False
    for m in Mark.query.filter_by(lesson=x.id, method="Pending"):
        m.method = "Absent"
    db.session.commit()
    return {}


@app.post("/api/attendance/mark")
def mark():
    if g.user.role == "student":
        x = check(Lesson.query.filter_by(token=field("token"), active=True).first())
        count = Mark.query.filter_by(
            lesson=x.id, student=g.user.id, method="Pending"
        ).update(dict(method="QR", present=True))
        if not count:
            abort(409, "Already checked in or outside this roster")
    else:
        x = check(db.session.get(Lesson, identifier("id")))
        m = Mark.query.filter_by(
            lesson=x.id, student=identifier("student")
        ).first_or_404()
        if type(g.data.get("present")) != bool:
            abort(400)
        m.present = g.data["present"]
        m.method = "Teacher" if m.present else "Teacher absent"
    db.session.commit()
    return {}


@app.post("/api/vision")
def vision():
    import base64, binascii

    staff()
    x = lesson()
    try:
        raw = base64.b64decode(field("frame", 290000), validate=True)
        if not raw.startswith(b"\xff\xd8"):
            abort(400)
        from PIL import Image
        import io

        with Image.open(io.BytesIO(raw)) as image:
            if image.width > 1024 or image.height > 1024:
                abort(400)
        img = cv2.imdecode(np.frombuffer(raw, np.uint8), 0)
        if img is None:
            abort(400)
    except (OSError, ValueError, binascii.Error, cv2.error):
        abort(400)
    detector = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    )
    x.faces = len(detector.detectMultiScale(img, 1.15, 5))
    db.session.commit()
    return {"faces": x.faces}


@app.get("/api/attendance")
@app.get("/api/attendance/student/<int:i>")
def attendance(i=None):
    if g.user.role == "student":
        if i and i != g.user.id:
            abort(403)
        i = g.user.id
    q = Mark.query.join(Lesson).filter(Lesson.room == g.user.room)
    if i:
        q = q.filter(Mark.student == i)
    return [
        dict(student=m.student, lesson=m.lesson, present=m.present, method=m.method)
        for m in q
    ]


@app.post("/api/audio")
def audio():
    staff()
    x = lesson()
    for k, lo, hi in [("level", -100, 1), ("activity", 0, 100)]:
        if type(g.data.get(k)) != int or not lo <= g.data[k] <= hi:
            abort(400)
    x.audio = {k: g.data[k] for k in ("level", "activity")}
    db.session.commit()
    return {}


class Prompt(Base):
    lesson = C(I, F("lesson.id"))
    kind = C(S(12))
    question = C(S(240))
    options = C(db.JSON)
    correct = C(S(100))


class Response(Base):
    prompt = C(I, F("prompt.id"))
    student = C(I, F("user.id"))
    answer = C(S(240))
    __table_args__ = (db.UniqueConstraint("prompt", "student"),)


weights = {"quiz": 40, "poll": 30, "activity": 30}


@app.post("/api/engagement/<kind>")
def engagement(kind):
    if kind == "submit":
        if g.user.role != "student":
            abort(403)
        p = db.get_or_404(Prompt, identifier("prompt"))
        x = check(db.session.get(Lesson, p.lesson))
        if (
            not x.active
            or not Mark.query.filter_by(student=g.user.id, lesson=x.id).first()
        ):
            abort(403)
        a = field("answer", 240)
        if p.options and a not in p.options:
            abort(400)
        add(Response, prompt=p.id, student=g.user.id, answer=a)
    else:
        staff()
        x = lesson()
        if kind not in weights:
            abort(400)
        opts = []
        correct = None
        if kind != "activity":
            opts = [v.strip() for v in field("options", 600).split("|")]
            if not 2 <= len(set(opts)) == len(opts) or any(
                not 0 < len(v) <= 100 for v in opts
            ):
                abort(400, "Use distinct options separated by |")
            if kind == "quiz":
                correct = opts[0]
                secrets.SystemRandom().shuffle(opts)
        add(
            Prompt,
            lesson=x.id,
            kind=kind,
            question=field("question", 240),
            options=opts,
            correct=correct,
        )
    db.session.commit()
    return {}


def pct(a, b):
    return round(100 * a / b) if b else None


def score(rates):
    available = [k for k in weights if rates.get(k) != None]
    if available:
        return round(
            sum(weights[k] * rates[k] for k in available)
            / sum(weights[k] for k in available)
        )


def analyze(x, target=None):
    marks = Mark.query.filter_by(lesson=x.id).all()
    if target:
        marks = [m for m in marks if m.student == target]
    if target and not marks:
        return
    ids = {m.student for m in marks}
    n = len(ids)
    prompts = []
    hits = attempts = 0
    for p in Prompt.query.filter_by(lesson=x.id).order_by(Prompt.id):
        answers = {
            a.student: a.answer
            for a in Response.query.filter_by(prompt=p.id)
            if a.student in ids
        }
        if p.correct:
            attempts += len(answers)
            hits += sum(a == p.correct for a in answers.values())
        prompts.append(
            dict(
                id=p.id,
                kind=p.kind,
                question=p.question,
                options=p.options,
                answers=answers,
                count=len(answers),
                correct=p.correct if not target or not x.active else None,
            )
        )
    rates = {
        k: pct(
            sum(p["count"] for p in prompts if p["kind"] == k),
            n * sum(p["kind"] == k for p in prompts),
        )
        for k in weights
    }
    present = sum(m.present for m in marks)
    return dict(
        id=x.id,
        subject=x.subject,
        title=x.title,
        day=x.day,
        active=x.active,
        token=x.token if not target and x.active else None,
        total=n,
        present=present,
        attendance=pct(present, n),
        score=score(rates),
        accuracy=pct(hits, attempts),
        prompts=prompts,
        marks={m.student: m.method for m in marks},
        audio=None if target else x.audio,
        faces=None if target else x.faces,
        **rates,
    )


def history(target=None):
    if g.user.role == "student":
        target = g.user.id
    return [
        v
        for x in Lesson.query.filter_by(room=g.user.room).order_by(
            Lesson.day.desc(), Lesson.id.desc()
        )
        if (v := analyze(x, target))
    ]


@app.get("/api/engagement/analytics")
@app.post("/api/ai/analyze")
def analysis():
    return history()


def tips(rows, people):
    out = []
    done = [r for r in rows if not r["active"]]
    if done:
        a = done[0]
        if a["quiz"] != None and a["quiz"] < 70:
            out.append(
                f"Quiz participation was {a['quiz']}%. Try a short warm-up quiz."
            )
        if a["accuracy"] != None and a["accuracy"] < 70:
            out.append(
                f"Quiz accuracy was {a['accuracy']}%. Review the questions before moving on."
            )
        scores = [r["score"] for r in done if r["score"] != None]
        if len(scores) > 1 and scores[0] < scores[1]:
            out.append(
                f"Participation fell from {scores[1]}% to {scores[0]}%. Try a small-group activity."
            )
        for u in people:
            own = [r for r in done if u.id in r["marks"]]
            rate = pct(
                sum(
                    r["marks"][u.id] not in ("Absent", "Pending", "Teacher absent")
                    for r in own
                ),
                len(own),
            )
            if rate != None and rate < 75:
                out.append(
                    f"{u.name} attended {rate}% of {len(own)} sessions. Check for access barriers privately."
                )
            quizzes = [p for r in own for p in r["prompts"] if p["kind"] == "quiz"]
            if (
                len(quizzes) > 1
                and u.id not in quizzes[0]["answers"]
                and u.id in quizzes[1]["answers"]
            ):
                out.append(
                    f"{u.name} missed the latest quiz after participating previously. Offer another opportunity."
                )
    return out


@app.get("/api/ai/recommendations")
def recommendations():
    staff()
    return tips(history(), roster())


@app.get("/api/dashboard/stats")
@app.get("/api/dashboard/charts")
def dashboard():
    u = g.user
    r = db.session.get(Room, u.room)
    rows = history()
    people = roster() if u.role != "student" else []
    return dict(
        me=person(u),
        room=r.name,
        code=r.code if u.role != "student" else None,
        students=list(map(person, people)),
        rows=rows,
        tips=tips(rows, people) if people else [],
    )


@app.get("/api/attendance/report")
@app.get("/api/reports/<kind>")
def report(kind="attendance"):
    from flask import Response as File
    import io, csv
    from reportlab.pdfgen.canvas import Canvas

    target = request.args.get("student", type=int)
    if target and target != g.user.id:
        staff()
        check(db.session.get(User, target))
    rows = [
        r
        for r in history(target)
        if request.args.get("start", "") <= r["day"] <= request.args.get("end", "9999")
        and request.args.get("subject", "") in ("", r["subject"])
    ]
    keys = [
        "day",
        "subject",
        "title",
        "active",
        "present",
        "total",
        "attendance",
        "quiz",
        "poll",
        "activity",
        "score",
        "accuracy",
    ]
    data = [keys] + [[r[k] if r[k] != None else "-" for k in keys] for r in rows]
    if target or g.user.role == "student":
        data.insert(0, ["Student", db.session.get(User, target or g.user.id).name])
    elif kind == "engagement":
        data.extend([["Recommendation", s] for s in tips(rows, roster())])
    if request.args.get("format") == "pdf":
        import textwrap

        b = io.BytesIO()
        c = Canvas(b, pagesize=(842, 595))
        y = 550
        c.drawString(32, y, "ClassPulse AI  /  " + kind.title() + " report")
        y -= 26
        for row in data:
            for line in textwrap.wrap("   |   ".join(map(str, row)), 115):
                if y < 35:
                    c.showPage()
                    y = 550
                c.setFont("Helvetica", 11)
                c.drawString(32, y, line)
                y -= 18
        c.save()
        return File(
            b.getvalue(),
            mimetype="application/pdf",
            headers={"Content-Disposition": "attachment; filename=ClassPulse.pdf"},
        )
    b = io.StringIO()
    w = csv.writer(b)
    for row in data:
        w.writerow(
            [
                ("'" + s if s.startswith(("=", "+", "-", "@")) else s)
                for s in map(str, row)
            ]
        )
    return File(
        b.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=ClassPulse.csv"},
    )


@app.delete("/api/sessions/<int:i>")
def remove(i):
    staff()
    x = check(db.session.get(Lesson, i))
    erase(x)
    db.session.commit()
    return {}


def erase(x):
    for p in Prompt.query.filter_by(lesson=x.id):
        Response.query.filter_by(prompt=p.id).delete()
        db.session.delete(p)
    Mark.query.filter_by(lesson=x.id).delete()
    db.session.flush()
    db.session.delete(x)


@app.cli.command("purge")
def purge():
    days = int(os.getenv("RETENTION_DAYS", "180"))
    assert days > 0
    for x in Lesson.query.filter(
        Lesson.created < dt.datetime.now(dt.UTC) - dt.timedelta(days=days)
    ):
        erase(x)
    db.session.commit()


with app.app_context():
    db.create_all()
    if db.engine.dialect.name != "sqlite": db.engine.dispose()
if __name__ == "__main__":
    app.run(port=5050)
