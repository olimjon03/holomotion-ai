"""Local synthetic pointer/UI tests; never grant physical camera permissions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path="/usr/bin/chromium",headless=True,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1440,"height":930})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto("http://127.0.0.1:8788",wait_until="networkidle")
    page.wait_for_timeout(500)
    assert page.locator("h1").inner_text()=="Live Trace."
    assert page.locator("#modes button").count()==8
    assert page.locator("#points").inner_text()=="0"
    page.screenshot(path="docs/desktop.png")
    for mode in ["trace","xray","particles","draw","strings","circuits","portal","forge"]:
        page.locator(f'[data-mode="{mode}"]').click()
        page.wait_for_timeout(100)
        assert page.locator(f'[data-mode="{mode}"]').get_attribute("aria-pressed")=="true"
    page.locator('[data-mode="draw"]').click()
    box=page.locator("#view").bounding_box()
    page.mouse.move(box["x"]+box["width"]*.3,box["y"]+box["height"]*.4)
    page.mouse.down();page.mouse.move(box["x"]+box["width"]*.7,box["y"]+box["height"]*.6,steps=20);page.mouse.up()
    page.get_by_role("button",name="Clear drawing").click()
    page.locator('[data-mode="circuits"]').click()
    for x,tgt in [(0.22,.27),(.5,.5),(.78,.73)]:
        page.mouse.move(box["x"]+box["width"]*x,box["y"]+box["height"]*.79);page.mouse.down()
        page.mouse.move(box["x"]+box["width"]*tgt,box["y"]+box["height"]*.53,steps=12);page.mouse.up()
    page.get_by_role("button",name="Power on").click()
    assert page.get_by_role("button",name="Power off").is_visible()
    page.locator("#lang").select_option("ko")
    assert page.locator("h1").inner_text()=="가상 회로."
    page.locator("#lang").select_option("uz")
    assert page.locator("#camera").inner_text().find("Kamerani yoqish")>=0
    page.locator("#lang").select_option("en")
    page.locator('[data-mode="forge"]').click()
    page.set_viewport_size({"width":390,"height":844});page.wait_for_timeout(300)
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.screenshot(path="docs/mobile.png",full_page=True)
    assert not errors,errors
    browser.close()
print("Browser smoke passed: eight modes, draw, circuit drag/power, three languages, mobile layout, no JS errors.")
