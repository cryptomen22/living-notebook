"""Notebook navigation checks. Run from repo root with Python Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_error(self, *args):
        print('HTTP error', self.path)

    def log_message(self, *args):
        pass


def check(page, width, height):
    page.set_default_timeout(3000)
    find = page.locator
    narrow = width < 560
    touch = width < 1000

    def activate(selector, edge=None):
        button = find(selector)
        button.scroll_into_view_if_needed()
        box = button.bounding_box()
        # The approved compact cover uses 36 px rows at 568×320.
        minimum = 36 if button.evaluate('el => !!el.closest("#front")') else 42
        assert box and box['width'] >= 44 and box['height'] >= minimum, (selector, box)
        x = box['width'] / 2 if edge is None else edge * box['width']
        pos = {'x': x, 'y': box['height'] / 2}
        if touch:
            button.tap(position=pos)
        else:
            button.click(position=pos)

    def verify(number):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if number == 0:
            assert find('#front').is_visible()
            return
        if number == 1:
            assert find('#index').is_visible()
            assert find('[data-page]').count() == 11
            assert find('#previous').inner_text() == 'Cover'
            if (width, height) in [(414, 896), (896, 414)]:
                assert page.evaluate('document.documentElement.scrollHeight <= innerHeight')
            return
        assert find('#lesson-title').inner_text().startswith(f'{number:02} · ')
        assert find('.status').is_visible() == (number != 3)
        assert find('#forward').is_disabled() == (number == 12)
        assert find('#tabs').is_visible() == narrow
        assert find('#model').is_visible()
        assert find('#calculator').is_visible() != narrow
        if not narrow:
            assert find('#model').bounding_box()['x'] < find('#calculator').bounding_box()['x']

    verify(0)
    activate('[data-label="lesson"]')
    verify(3)
    activate('#contents')
    activate('#previous')
    activate('[data-label="guide"]')
    assert find('dialog').is_visible()
    activate('dialog button')
    assert find('[data-label="resume"]').is_disabled()
    activate('.next')
    verify(1)
    activate('[data-page="8"]', .95)
    verify(8)
    assert 'Functions & Graphs' in find('#lesson-title').inner_text()
    if narrow:
        # Test-only input models future lesson state across tabs and rotation.
        page.evaluate("""() => {
            const input = document.createElement('input');
            input.value = '4';
            document.querySelector('#model').append(input);
        }""")
        activate('#calculate')
        assert not find('#model').is_visible() and find('#calculator').is_visible()
        page.set_viewport_size({'width': height, 'height': width})
        find("#model").wait_for(state="visible")
        assert find('#model').is_visible() and find('#calculator').is_visible()
        page.set_viewport_size({'width': width, 'height': height})
        find("#model").wait_for(state="hidden")
        assert find('#calculator').is_visible()
        activate('#explore')
        assert find('#model input:not([type=range])').input_value() == '4'
        find('#model input:not([type=range])').evaluate('input => input.remove()')
    for selector, number in [('#forward', 9), ('#previous', 8), ('#contents', 1), ('#previous', 0)]:
        activate(selector)
        verify(number)

    activate('.next')
    for number in range(2, 13):
        activate(f'[data-page="{number}"]', .05)
        verify(number)
        activate('#contents')
    for number in range(2, 13):
        activate('#forward')
        verify(number)
    activate('#previous')
    verify(11)
    assert page.evaluate('document.getAnimations().length') == 0


def keyboard(page):
    press = page.keyboard.press

    def focus(selector):
        assert page.locator(selector).evaluate("""el => el === document.activeElement &&
            el.matches(':focus-visible') && getComputedStyle(el).outlineStyle === 'solid'"""), selector

    for _ in range(6):
        press('Tab')
    focus('.next')
    press('Enter')
    for _ in range(7):
        press('Tab')
    focus('[data-page="8"]')
    press('Space')
    press('Tab')
    focus('#contents')
    press('Tab')
    focus('#explore')
    press('ArrowRight')
    focus('#calculate')
    press('ArrowLeft')
    focus('#explore')
    press('Tab')
    focus('#previous')
    press('Tab')
    focus('#forward')
    press('Enter')
    assert page.locator('#lesson-title').inner_text() == '09 · Systems of Equations'
    press('Tab')
    press('Enter')
    assert page.locator('#index').is_visible()


def check_turns(browser, html, width, height):
    """Compare both directions at matching instants, including the edge-on frame."""
    page = browser.new_page(viewport={'width': width, 'height': height}, offline=True)
    page.set_content(html)
    page.evaluate('document.fonts.ready')
    page.evaluate("document.querySelector('.next').click()")
    page.locator('.turn-layer').wait_for(state='detached')

    def frames(selector, backwards):
        duration = page.evaluate("""selector => {
            document.querySelector(selector).click();
            window.effects = document.getAnimations();
            effects.forEach(effect => effect.pause());
            return Math.max(...effects.map(effect => effect.effect.getComputedTiming().endTime));
        }""", selector)
        faces = page.locator('.turn-sheet .turn-face')
        assert faces.count() == (5 if width < 560 else 10)
        assert faces.evaluate_all("""nodes => nodes.every(node =>
            node.textContent.trim() && node.querySelector('svg'))""")
        assert page.locator('.turn-sheet .folio small:first-child').all_text_contents() == (
            ['Geometry   /   02', 'Geometry   /   03', 'Geometry   /   04'] if width < 560
            else [f'Geometry   /   {i:02}' for i in (2, 2, 3, 3, 4, 4)]
        )
        samples = []
        for fraction in (.12, .35, .5, .68, .89):
            t = round(duration * fraction)
            page.evaluate('t => effects.forEach(a => a.currentTime = t)', duration - t if backwards else t)
            samples.append(faces.evaluate_all("""nodes => nodes.map(node => {
                const style = getComputedStyle(node);
                const rect = node.getBoundingClientRect();
                return [style.zIndex, Math.round(rect.x), Math.round(rect.width)];
            })"""))
        page.evaluate('effects.forEach(a => a.finish())')
        page.locator('.turn-layer').wait_for(state='detached')
        return samples

    forward = frames('[data-page="5"]', False)
    assert page.locator('#lesson-title').inner_text().startswith('05')
    backward = frames('#contents', True)
    assert forward == backward
    assert page.locator('#index').is_visible()
    page.close()
    print('PASS two-way stack', width, flush=True)


with TemporaryDirectory() as tmp, sync_playwright() as playwright:
    export = Path(tmp) / 'Living-Notebook.html'
    run([executable, 'tools/standalone.py', str(export)], check=True)
    browser = playwright.chromium.launch(executable_path=which('chromium'))
    errors = []
    for size in [(414, 896), (896, 414), (1080, 760)]:
        check_turns(browser, export.read_text(), *size)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory='.'))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    for w, h in [(414, 896), (896, 414), (320, 568), (568, 320), (768, 1024), (1440, 900)]:
        offline = w in (414, 896, 568)
        page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w < 1000,
                                is_mobile=w < 1000, offline=offline, reduced_motion='reduce')
        page.on('pageerror', lambda e: errors.append(e))
        page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
        page.on('request', lambda req: errors.append(req.url) if not req.url.startswith(url) else None)
        if offline:
            page.set_content(export.read_text())
        else:
            page.goto(url)
        check(page, w, h)
        page.close()
        print('PASS', w, h, flush=True)
    page = browser.new_page(viewport={'width': 414, 'height': 896})
    page.goto(url)
    keyboard(page)
    print('PASS keyboard')
    # Keyboard navigation can interrupt a running turn. Wait for its final frame.
    page.locator('.turn-layer').wait_for(state='detached')
    for selector, count in [('[data-page="5"]', 5), ('#previous', 1),
                            ('#contents', 4), ('#previous', 1), ('.next', 1)]:
        assert page.evaluate("""s => {
            document.querySelector(s).click();
            return document.querySelectorAll('.turn-sheet').length;
        }""", selector) == count
        page.locator('.turn-layer').wait_for(state='detached')
        assert page.evaluate('!document.body.classList.contains("turning")')
    assert page.locator('#index').is_visible()
    print('PASS animation and cleanup')
    server.shutdown()
    browser.close()
    assert not errors, errors
