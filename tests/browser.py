import secrets
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    page.set_default_timeout(8000)
    page.goto('http://127.0.0.1:8080')
    def click(name):
        page.get_by_role('button',name=name,exact=True).first.click()
    click('Create account')
    page.get_by_label('Email').fill(secrets.token_hex(8)+'@example.org')
    page.get_by_label('Password').fill('Test!8'+secrets.token_hex(12))
    click('Register')
    expect(page.get_by_text('Sales overview')).to_be_visible()
    page.locator('nav button').filter(has_text='contacts').click()
    page.on('dialog',lambda d: d.accept())
    page.locator('input[type=file]').set_input_files(dict(name='sample.csv',mimeType='text/csv',
        buffer=b'name,email\nTaylor,taylor@example.org\n'))
    expect(page.get_by_text('Taylor',exact=True)).to_be_visible()
    with page.expect_download() as event:
        click('Export CSV')
    assert 'taylor@example.org' in event.value.path().read_text()
    click('History')
    page.get_by_label('Activity note').fill('Met customer')
    click('Save note')
    expect(page.get_by_text('Note: Met customer')).to_be_visible()
    page.locator('nav button').filter(has_text='opportunities').click()
    click('+ Add record')
    page.get_by_label('Name',exact=True).fill('Pilot')
    click('Save record')
    expect(page.get_by_text('Pilot',exact=True)).to_be_visible()
    page.locator('nav button').filter(has_text='pipeline').click()
    page.get_by_label('Move Pilot').select_option('Won')
    expect(page.locator('.board > div').filter(has_text='Won · 1').get_by_text('Pilot',exact=True)).to_be_visible()
    page.locator('nav button').filter(has_text='insights').click()
    expect(page.get_by_text('Follow-up priorities')).to_be_visible()
    page.locator('nav button').filter(has_text='team').click()
    expect(page.get_by_text('Shared with me',exact=True)).to_be_visible()
    assert len(page.locator('code').inner_text())==36
    browser.close()
