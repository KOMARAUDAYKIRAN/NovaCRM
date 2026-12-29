"""Exercise the Compose stack using two temporary local accounts."""
import json
import secrets
import time
from http.cookiejar import CookieJar
from urllib.request import build_opener, HTTPCookieProcessor, Request
from urllib.error import HTTPError, URLError

BASE = 'http://127.0.0.1:8080'

def call(client, method, path, expected, body=None):
    req = Request(BASE + path, method=method, headers={'X-Nova':'1', 'Content-Type':'application/json'},
                  data=None if body is None else json.dumps(body).encode())
    try:
        response = client.open(req, timeout=5)
    except HTTPError as exc:
        response = exc
    with response:
        assert response.status == expected, (path, expected, response.status)
        data = response.read()
        if data and response.status < 300:
            return json.loads(data)

def client(email=None):
    agent = build_opener(HTTPCookieProcessor(CookieJar()))
    data = dict(email=email or secrets.token_hex(10)+'@example.org', password='Nova!8'+secrets.token_hex(12))
    call(agent,'POST','/api/register',204,data)
    call(agent,'POST','/api/login',204,data)
    return agent

if __name__ == '__main__':
    for attempt in range(60):
        try:
            if build_opener().open(BASE+'/health', timeout=2).status == 200:
                break
        except (URLError, OSError):
            time.sleep(1)
    else:
        raise RuntimeError('API did not start')
    call(build_opener(),'GET','/api/leads',401)
    a, b = client(), client()
    for kind in ['accounts','contacts','leads','opportunities']:
        url = '/api/'+kind
        item = dict(name='Sample', stage='Open' if kind=='opportunities' else 'New', amount=10)
        call(a,'POST',url,400,{**item,'name':' '})
        row = call(a,'POST',url,201,item)
        path = url+'/'+row['id']
        assert call(a,'GET',url+'?q=sample',200)['total']==1
        assert call(b,'GET',url,200)['total']==0
        call(b,'GET',path,404)
        call(b,'PUT',path,404,item)
        call(b,'DELETE',path,404)
        call(a,'PUT',path,200,{**item,'name':'Updated'})
        assert call(a,'GET',path,200)['name']=='Updated'
        call(a,'DELETE',path,204)
        call(a,'GET',path,404)
    summary = '/api/dashboard/summary'
    call(build_opener(),'GET',summary,401)
    assert call(a,'GET',summary,200)==[]
    lead = dict(name='Taylor',company='Example',stage='New',amount=0)
    key = call(a,'POST','/api/leads',201,lead)['id']
    path = '/api/leads/'+key
    convert = path+'/convert'
    value = {'amount':12000.50}
    call(a,'POST',convert,409,value)
    call(a,'PUT',path,200,{**lead,'stage':'Qualified'})
    assert call(a,'GET',summary,200)==[dict(kind='leads',stage='Qualified',count=1,amount=0)]
    call(b,'POST',convert,404,value)
    for invalid in [{},{'amount':-1},{'amount':0.001}]:
        call(a,'POST',convert,400,invalid)
    assert call(a,'POST',convert,200,value)['id']==key
    call(a,'POST',convert,404,value)
    call(a,'GET',path,404)
    deal = '/api/opportunities/'+key
    assert call(a,'GET',deal,200)['company']=='Example'
    assert call(a,'GET',summary,200)==[dict(kind='opportunities',stage='Open',count=1,**value)]
    assert call(b,'GET',summary,200)==[]
    call(a,'DELETE',deal,204)
    account = call(a,'POST','/api/accounts',201,dict(name='Parent'))['id']
    contact = dict(name='Sam',accountId=account)
    call(b,'POST','/api/contacts',400,contact)
    cid = call(a,'POST','/api/contacts',201,contact)['id']
    assert call(a,'GET','/api/profile/'+cid,200)['links'][0]['id']==account
    assert call(a,'GET','/api/profile/'+account,200)['links'][0]['id']==cid
    call(b,'GET','/api/profile/'+cid,404)
    call(a,'DELETE','/api/accounts/'+account,409)
    call(b,'POST','/api/history/'+cid,404,dict(text='Denied'))
    call(a,'POST','/api/history/'+cid,204,dict(text='Call completed'))
    assert call(a,'GET','/api/history?recordId='+cid,200)[0]['action']=='Note: Call completed'
    assert call(b,'GET','/api/history',200)==[]
    call(a,'POST','/api/contacts/import',400,[contact,dict(name=' ')])
    assert call(a,'GET','/api/contacts',200)['total']==1
    call(a,'POST','/api/contacts/import',200,[dict(name='Ann'),dict(name='Lee')])
    assert call(a,'GET','/api/contacts',200)['total']==3
    call(a,'DELETE','/api/contacts/'+cid,204)
    call(a,'DELETE','/api/accounts/'+account,204)
    assert call(a,'GET','/api/history?recordId='+cid,200)[0]['action']=='Deleted'
    import os
    if os.getenv('CRM_VIEWERS')=='viewer@example.org':
        viewer=client('viewer@example.org')
        assert call(viewer,'GET','/api/me',200)['canEdit'] is False
        call(viewer,'POST','/api/accounts',403,dict(name='Denied'))
        call(viewer,'POST','/api/contacts/import',403,[contact])
        call(viewer,'PUT','/api/workflows',403,dict(stage='New',hours=8,enabled=False))
        call(viewer,'POST','/api/logout',200)
    member = call(b,'GET','/api/me',200)['memberId']
    prospect = dict(name='Jordan',email='SAM@example.org',company='Demo',stage='Qualified')
    rid = call(a,'POST','/api/leads',201,prospect)['id']
    call(a,'POST','/api/contacts',201,dict(name='Sam',email='sam@example.org'))
    report = call(a,'GET','/api/insights',200)
    assert report['leads'][0]['score']==100 and len(report['duplicates'])==1
    assert call(b,'GET','/api/insights',200)['leads']==[]
    call(b,'POST','/api/advice/'+rid,404)
    if not report['ai']:
        call(a,'POST','/api/advice/'+rid,503)
    grant='/api/shares/'+rid+'/'+member
    note='/api/shared/'+rid+'/comment'
    call(b,'PUT',grant+'?comment=true',404)
    call(a,'PUT',grant+'?comment=false',204)
    assert call(b,'GET','/api/shared',200)[0]['id']==rid
    call(b,'POST',note,404,dict(text='Denied'))
    call(b,'DELETE','/api/leads/'+rid,404)
    call(a,'PUT',grant+'?comment=true',204)
    call(b,'POST',note,204,dict(text='Review requested'))
    assert call(a,'GET','/api/history?recordId='+rid,200)[0]['action'].endswith('Review requested')
    assert call(b,'GET','/api/history?recordId='+rid,200)==[]
    call(a,'DELETE',grant,204)
    assert call(b,'GET','/api/shared',200)==[]
    call(b,'POST',note,404,dict(text='Revoked'))
    call(a,'PUT',grant+'?comment=true',204)
    call(a,'POST','/api/leads/'+rid+'/convert',200,dict(amount=500))
    assert call(b,'GET','/api/shared',200)==[]
    call(a,'GET','/api/dataverse/accounts',404)
    call(build_opener(),'GET','/api/operations',401)
    ticket = dict(name='Support request',stage='New')
    call(a,'POST','/api/tickets',400,dict(name='Invalid',stage='Won'))
    tid = call(a,'POST','/api/tickets',201,ticket)['id']
    ops = call(a,'GET','/api/operations?days=7',200)
    assert any(x['id']==tid and x['action']=='Triage ticket' for x in ops['queue'])
    assert any(x['kind']=='tickets' and x['count']==1 for x in ops['report'])
    assert call(b,'GET','/api/operations',200)['queue']==[]
    call(b,'GET','/api/tickets/'+tid,404)
    rule=dict(stage='New',hours=8,enabled=False)
    call(a,'PUT','/api/workflows',400,{**rule,'hours':0})
    call(a,'PUT','/api/workflows',204,rule)
    assert all(x['id']!=tid for x in call(a,'GET','/api/operations',200)['queue'])
    assert next(x for x in call(b,'GET','/api/workflows',200) if x['stage']=='New')['enabled']
    call(a,'PUT','/api/workflows',204,{**rule,'enabled':True})
    assert any(x['id']==tid for x in call(a,'GET','/api/operations',200)['queue'])
    assert next(x for x in call(a,'GET','/api/workflows',200) if x['stage']=='New')['hours']==8
    call(build_opener(),'GET','/ready',200)
    call(a,'PUT','/api/tickets/'+tid,200,{**ticket,'stage':'Resolved'})
    assert all(x['id']!=tid for x in call(a,'GET','/api/operations',200)['queue'])
    call(a,'POST','/api/logout',200)
    call(a,'GET','/api/me',401)
    print('Smoke tests passed')
