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

def client():
    agent = build_opener(HTTPCookieProcessor(CookieJar()))
    data = dict(email=secrets.token_hex(10)+'@example.org', password='Nova!8'+secrets.token_hex(12))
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
    call(a,'POST','/api/logout',200)
    call(a,'GET','/api/me',401)
    print('Smoke tests passed')
