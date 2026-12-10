# Dependencies: Playwright for Python and a Playwright Chromium install.
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
 page=b.new_page()
 page.on('pageerror',lambda err:print('PAGE ERROR',err))
 page.goto((base/'index.html').as_uri())
 for w,h,n in [(360,640,1),(768,1024,3),(1280,720,3),(550,360,2)]:
  page.set_viewport_size(dict(width=w,height=h))
  assert page.locator('.cards').evaluate('(el)=>getComputedStyle(el).gridTemplateColumns.split(" ").length')==n,(w,n)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),w
  if w==360: assert page.locator('.wide-list').evaluate('el=>el.scrollWidth>el.clientWidth')
 page.set_viewport_size(dict(width=1280,height=720))
 page.add_style_tag(content='.scope{max-inline-size:370px}')
 assert page.locator('.cards').evaluate('(el)=>getComputedStyle(el).gridTemplateColumns.split(" ").length')==1
 page.locator('#review').click()
 assert page.evaluate('document.activeElement.id')=='audit'
 print('layout: 4 viewport scenarios, local scroll, container-constrained mode and focus passed')
