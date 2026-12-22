from playwright.sync_api import sync_playwright
from uuid import uuid4

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path="/usr/bin/chromium",
        args=[
            "--no-sandbox",
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
        ],
    )
    t = b.new_page()
    s = b.new_page(viewport={"width": 375, "height": 812})
    for page, role in [(t, "teacher"), (s, "student")]:
        page.on("pageerror", lambda e: print(e))
        page.set_default_timeout(5000)
        page.goto("http://localhost:5050")
        page.wait_for_selector("h1")
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        if page == t:
            page.screenshot(path="/tmp/landing.png")
        page.get_by_text("Get started", exact=True).first.click()
        page.select_option("select", role)
        if page == t:
            page.fill("[name=room]", "Biology")
        for k, v in dict(
            name=role,
            email=uuid4().hex + "@example.org",
            password="schooltest",
            code="invite" if page == t else code,
        ).items():
            page.fill("[name=" + k + "]", v)
        page.click("form button:last-child")
        page.wait_for_selector(".content")
        if page == t:
            page.get_by_text("Students", exact=True).first.click()
            code = page.locator("h3").first.inner_text().split()[-1]
    t.get_by_text("Refresh").click()
    t.get_by_text("Attendance", exact=True).first.click()
    t.fill("[name=subject]", "Science")
    t.fill("[name=title]", "Lesson")
    t.get_by_text("Start session").click()
    t.wait_for_selector("text=Copy check-in link")
    token = t.request.get("http://localhost:5050/api/dashboard/stats").json()["rows"][
        0
    ]["token"]
    s.goto("http://localhost:5050/#check=" + token)
    s.wait_for_selector("text=Checked in successfully")
    t.on("dialog", lambda d: d.accept())
    t.get_by_text("Enable camera").click()
    t.wait_for_selector("text=faces detected")
    t.get_by_text("Engagement", exact=True).first.click()
    t.fill("[name=question]", "Ready?")
    t.fill("[name=options]", "Yes|No")
    t.get_by_text("Publish").click()
    t.get_by_text("Enable microphone").click()
    t.wait_for_selector("text=dBFS")
    s.get_by_text("Refresh").click()
    s.get_by_text("View", exact=True).first.click()
    s.select_option("[name=answer]", "Yes")
    s.get_by_text("Submit response").click()
    s.wait_for_selector("text=Your response")
    assert s.evaluate("document.body.scrollWidth<=innerWidth")
    print("Browser flow passed")
