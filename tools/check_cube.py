"""Exercise the offline cube calculator in Chromium. Requires Python Playwright."""
from pathlib import Path
from shutil import which
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


def swipe(page, x, y, dx, dy):
    session = page.context.new_cdp_session(page)
    for i in range(9):
        session.send('Input.dispatchTouchEvent', {
            'type': 'touchMove' if i else 'touchStart',
            'touchPoints': [{'x': x + dx * i / 8, 'y': y + dy * i / 8}],
        })
    session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    session.detach()


def check(page, width, height):
    page.set_default_timeout(4000)
    find = page.locator
    narrow = width < 560
    def go(selector):
        button = find(selector)
        if width < 1000:
            button.tap()
        else:
            button.click()
        find('.turn-layer').wait_for(state='detached')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    def shape():
        return find('#model .projection').inner_html()

    def results(area, volume):
        assert find('.area output').text_content() == area + ' cm²'
        assert find('.volume output').text_content() == volume + ' cm³'
        assert not find('.edge-error').text_content()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    go('[data-label="lesson"]')
    assert find('#lesson-title').inner_text() == '03 · 3D Geometry'
    assert not find('.status').is_visible()
    results('24', '8')
    original = shape()
    assert 'polygon' in original
    scene = find('.cube-scene')
    rect = scene.bounding_box()
    x, y = rect['x'] + rect['width']/2, rect['y'] + rect['height']/2
    if width < 1000:
        swipe(page, x, y, 55, -62)
        assert page.evaluate('scrollY') == 0
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 74, y - 50, steps=10)
        page.mouse.up()
    rotated = shape()
    assert rotated != original
    scene.press('ArrowLeft')
    assert shape() != rotated
    rotated = shape()

    if narrow:
        go('#calculate')
    assert shape() == rotated
    field = find('#edge')
    slider = find('.edge-range')
    assert slider.is_visible() and field.is_visible()
    assert '6 × 2² = 24 cm²' in find('.area .equation').inner_text()
    for value, area, volume in [('4','96','64'), ('2.5','37.5','15.625'),
                                ('2,5','37.5','15.625'), ('.1','0.06','0.001'),
                                ('0.01','0.0006','0.000001'), ('12','864','1728')]:
        field.fill(value)
        results(area, volume)
        assert float(slider.input_value()) == float(value.replace(',', '.'))
        assert shape() != rotated
    for bad in ['', '0', '-1', '-', 'abc', '2.5.1']:
        field.fill(bad)
        assert field.input_value() == bad and find('.edge-error').is_visible()
        assert find('.cube-results output').all_text_contents() == ['—', '—']
        assert 'NaN' not in find('#book').inner_text()
        field.fill('2')
        results('24', '8')
        assert shape() == rotated

    field.fill('2.5')
    changed = shape()
    if narrow:
        go('#explore')
        assert shape() == changed and field.input_value() == '2.5'
        assert find('.edge-reading').inner_text() == 'a = 2.5 cm'
        if width == 414:
            page.set_viewport_size({'width': height, 'height': width})
            field.wait_for(state='visible')
            assert shape() == changed and field.input_value() == '2.5'
            page.set_viewport_size({'width': width, 'height': height})
            field.wait_for(state='hidden')
    if width < 1000:
        slider.tap()
    else:
        slider.click()
    assert 4.9 <= float(field.input_value()) <= 5.2
    assert shape() != changed
    slider.press('End')
    assert field.input_value() == '10'
    results('600','1000')
    if narrow:
        go('#calculate')
    go('.reset-cube')
    results('24', '8')
    assert shape() == original

    go('#contents')
    go('[data-page="3"]')
    results('24', '8')
    if narrow:
        go('#calculate')
    field.fill('4')
    results('96','64')
    go('#forward')
    assert find('.status').is_visible() and not find('.cube-calc').is_visible()
    go('#previous')
    results('96','64')
    go('#contents')
    go('#previous')
    go('[data-label="lesson"]')
    results('24', '8')
    assert shape() == original
    if width == 320:
        # Create extra scroll room without changing the model's touch area.
        page.evaluate("document.body.style.paddingBottom = '600px'")
        swipe(page, 24, 440, 0, -165)
        page.wait_for_function('scrollY > 0')
    print('PASS cube', width, height, flush=True)


with TemporaryDirectory() as tmp, sync_playwright() as p:
    html = Path(tmp) / 'notebook.html'
    run([executable, 'tools/standalone.py', str(html)], check=True)
    browser = p.chromium.launch(executable_path=which('chromium'))
    errors = []
    for w, h in [(414,896), (896,414), (1280,800), (320,568), (568,320)]:
        page = browser.new_page(viewport=dict(width=w, height=h), offline=True,
                                reduced_motion='reduce', is_mobile=w < 1000, has_touch=w < 1000)
        page.on('pageerror', lambda e: errors.append(e))
        page.on('request', lambda req: errors.append(req.url))
        page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
        page.set_content(html.read_text())
        check(page, w, h)
        assert not errors, errors
        page.close()

    page = browser.new_page(offline=True)
    page.set_default_timeout(4000)
    page.on('pageerror', lambda e: errors.append(e))
    page.set_content(html.read_text())
    # Force a failure in the projection, with normal page-turn animation enabled.
    page.evaluate("""() => {
        document.querySelector('.projection').replaceChildren = () => {
            throw new Error('Simulated renderer failure');
        };
    }""")
    page.locator('[data-label="lesson"]').click()
    page.locator('.turn-layer').wait_for(state='detached')
    assert page.locator('.cube-fallback').is_visible()
    page.locator('#edge').fill('2.5')
    assert page.locator('.volume output').inner_text() == '15.625 cm³'
    assert not errors, errors
    print('PASS static diagram and calculation')
    browser.close()
