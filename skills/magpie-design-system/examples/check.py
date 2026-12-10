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
 for os,selected,expected in [('dark','light','light'),('dark','system','dark'),('light','dark','dark'),('light','system','light')]:
  page.emulate_media(color_scheme=os)
  page.locator('#theme').select_option(selected)
  assert page.evaluate('getComputedStyle(document.documentElement).colorScheme')==expected
  assert '同步失败' in page.locator('.problem').inner_text()
 page.locator('#theme').select_option('dark')
 page.reload()
 assert page.locator('#theme').input_value()=='dark'
 page.set_viewport_size(dict(width=320,height=512))
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 print('design: 4 system/explicit cases, persistence, visible status text and 320px reflow passed')
