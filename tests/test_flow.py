import os, cv2, numpy as np, base64

os.environ.update(DATABASE_URL="sqlite://", STAFF_CODE="invite")
from backend.run import app


def test_class():
    t = app.test_client()
    s = app.test_client()

    def post(c, path, **data):
        return c.post("/api/" + path, json=data)

    def reg(c, role, code):
        assert (
            post(
                c,
                "auth/register",
                role=role,
                email=role + "@example.org",
                password="12345678",
                name=role,
                code=code,
                room="Science",
            ).status_code
            == 200
        )

    reg(t, "teacher", "invite")
    from backend.run import Room

    with app.app_context():
        reg(s, "student", Room.query.first().code)
    assert s.get("/api/students").status_code == 403
    x = post(t, "attendance/start", day="2026-01-01", subject="Math", title="One").json
    for status in (200, 409):
        assert post(s, "attendance/mark", token=x["token"]).status_code == status
    assert s.get("/api/attendance").json[0]["present"]
    i = str(x["id"])
    frame = base64.b64encode(
        cv2.imencode(".jpg", np.zeros((100, 100), np.uint8))[1]
    ).decode()
    assert post(t, "vision", id=i, frame=frame).json["faces"] == 0
    assert post(t, "audio", id=i, level=-32, activity=20).status_code == 200
    for kind in ["quiz", "poll", "activity"]:
        assert (
            post(
                t, "engagement/" + kind, id=i, question="Question", options="Yes|No"
            ).status_code
            == 200
        )
        p = s.get("/api/engagement/analytics").json[0]["prompts"][-1]
        assert p["correct"] == None
        assert (
            post(s, "engagement/submit", prompt=str(p["id"]), answer="Yes").status_code
            == 200
        )
    h = t.get("/api/engagement/analytics").json[0]
    assert h["score"] == 100 and h["accuracy"] == 100 and h["audio"]["activity"] == 20
    from backend.run import score

    assert score({}) is None and score({"quiz": 100, "poll": 0}) == 57
    assert post(t, "attendance/end", id=i).status_code == 200
    assert t.get("/api/dashboard/stats").json["rows"][0]["attendance"] == 100
    assert t.get("/api/reports/attendance").data.startswith(b"day")
    assert t.get("/api/reports/engagement?format=pdf").data.startswith(b"%PDF")
    assert post(s, "auth/logout").status_code == 200
    assert s.get("/api/dashboard/stats").status_code == 401
    assert (
        post(
            s, "auth/login", email="student@example.org", password="12345678"
        ).status_code
        == 200
    )
    assert post(s, "attendance/start").status_code == 403
    assert t.delete("/api/sessions/" + i, json={}).status_code == 200
