"""Servicio WSGI de lectura para SFMC Command Center. Ejecutar detrás de HTTPS."""
import os, json, time, threading, secrets, re
from datetime import datetime, timedelta, timezone, date
from urllib.request import urlopen, Request
from xml.etree import ElementTree as ET
from xml.sax.saxutils import escape
from zoneinfo import ZoneInfo

env = os.environ
fields = 'date country bu channel job name contacts added removed valid checked over sent bounce blocked opens clicks unsub'.split()
send_fields = 'ID SentDate EmailName NumberSent NumberDelivered UniqueOpens UniqueClicks Unsubscribes'.split()
lock = threading.Lock()
cache = None
expires = 0

def post(url, body, mime):
    req = Request(url, body.encode(), {'Content-Type': mime})
    with urlopen(req, timeout=12) as res:
        return res.read()

def retrieve():
    tenant = env['SFMC_SUBDOMAIN']
    if not re.fullmatch('[a-zA-Z0-9-]+', tenant):
        raise ValueError('Subdominio incorrecto')
    args = dict(client_id=env['SFMC_CLIENT_ID'], client_secret=env['SFMC_CLIENT_SECRET'],
                grant_type='client_credentials', account_id=int(env['SFMC_MID']))
    token = json.loads(post(f'https://{tenant}.auth.marketingcloudapis.com/v2/token',
                           json.dumps(args),'application/json'))
    url = token['soap_instance_url'].rstrip('/')+'/Service.asmx'
    if not re.fullmatch(r'https://[a-zA-Z0-9-]+\.soap\.marketingcloudapis\.com/Service.asmx',url):
        raise ValueError('Endpoint SOAP no reconocido')
    de = env.get('SFMC_DE_KEY')
    obj = 'DataExtensionObject['+de+']' if de else 'Send'
    query = '<ObjectType>'+escape(obj)+'</ObjectType>'
    query += ''.join('<Properties>'+k+'</Properties>' for k in (fields if de else send_fields))
    if not de:
        since = (datetime.now(timezone.utc)-timedelta(days=61)).strftime('%Y-%m-%dT%H:%M:%SZ')
        query += f'<Filter xsi:type="SimpleFilterPart"><Property>SentDate</Property><SimpleOperator>greaterThan</SimpleOperator><DateValue>{since}</DateValue></Filter>'
    for _ in range(32):
        body = f'''<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope" xmlns:a="http://www.w3.org/2005/08/addressing" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
        <s:Header><a:Action s:mustUnderstand="1">Retrieve</a:Action><a:To s:mustUnderstand="1">{url}</a:To>
        <fueloauth xmlns="http://exacttarget.com">{escape(token["access_token"])}</fueloauth></s:Header>
        <s:Body><RetrieveRequestMsg xmlns="http://exacttarget.com/wsdl/partnerAPI"><RetrieveRequest>{query}</RetrieveRequest></RetrieveRequestMsg></s:Body></s:Envelope>'''
        root=ET.fromstring(post(url,body,'application/soap+xml; charset=utf-8'))
        for tag in root.iter():
            tag.tag=tag.tag.split('}')[-1]
        status=root.findtext('.//OverallStatus')
        if status not in ('OK','MoreDataAvailable'):
            raise RuntimeError('Error en Retrieve')
        for row in root.findall('.//Results'):
            if de:
                yield {p.findtext('Name'):p.findtext('Value') for p in row.findall('Properties/Property')}
            else:
                yield send_row({k:row.findtext(k) for k in send_fields})
        if status=='OK':
            return
        query='<ContinueRequest>'+escape(root.findtext('.//RequestID'))+'</ContinueRequest>'
    raise RuntimeError('Demasiadas páginas. Acotar el histórico de la DE.')

def send_row(r):
    dt=datetime.fromisoformat(r['SentDate'].replace('Z','+00:00'))
    if not dt.tzinfo:
        dt=dt.replace(tzinfo=timezone(timedelta(hours=-6)))
    sent=int(r['NumberSent'])
    return dict(date=dt.astimezone(ZoneInfo(env.get('TZ_PANEL','America/Santiago'))).date().isoformat(),
                country=env['SFMC_COUNTRY'],bu=env['SFMC_BU'],channel='Email',
                job=r['ID'],name=r['EmailName'] or 'Envío '+r['ID'],sent=sent,
                bounce=sent-int(r['NumberDelivered']) if r['NumberDelivered'] else None,
                opens=r['UniqueOpens'],clicks=r['UniqueClicks'],unsub=r['Unsubscribes'])

def normalize(source):
    records={}
    for row in source:
        r={k:str(row.get(k) or '').strip() for k in fields[:6]}
        date.fromisoformat(r['date'])
        if not all(r[k] for k in fields[:4]):
            raise ValueError('Faltan dimensiones')
        for k in fields[6:]:
            r[k]=None if row.get(k) in (None,'') else int(row[k])
            if r[k] is not None and r[k]<0:
                raise ValueError(k)
        for a,b in [('valid','contacts'),('over','checked'),('bounce','sent'),('blocked','bounce')]:
            if None not in (r[a],r[b]) and r[a]>r[b]:
                raise ValueError(a)
        key=tuple(r[k] for k in fields[:5])
        if key in records and r!=records[key]:
            raise ValueError('Clave duplicada con valores distintos')
        records[key]=r
    return list(records.values())

def summary():
    global cache,expires
    with lock:
        if time.monotonic()>=expires:
            rows=normalize(retrieve())
            if not rows:
                raise ValueError('Sin datos')
            cache=json.dumps(dict(rows=rows,updated=datetime.now(timezone.utc).isoformat())).encode()
            expires=time.monotonic()+max(60,int(env.get('CACHE_SECONDS','1800')))
        return cache

def application(e,start):
    headers=[('Content-Type','application/json'),('Cache-Control','no-store'),('Vary','Origin')]
    def finish(status,result=b'{}'):
        start(status,headers)
        return [result]
    origin=e.get('HTTP_ORIGIN','')
    if not origin or origin!=env.get('PANEL_ORIGIN') or e.get('PATH_INFO')!='/resumen':
        return finish('403 Forbidden')
    headers.extend([('Access-Control-Allow-Origin',origin),('Access-Control-Allow-Methods','GET, OPTIONS'),
                    ('Access-Control-Allow-Headers','Authorization')])
    if e['REQUEST_METHOD']=='OPTIONS':
        return finish('204 No Content',b'')
    key=env.get('PANEL_KEY','')
    if len(key)<32 or not secrets.compare_digest(e.get('HTTP_AUTHORIZATION','').encode(),('Bearer '+key).encode()):
        return finish('401 Unauthorized')
    if e['REQUEST_METHOD']!='GET':
        return finish('405 Method Not Allowed')
    try:
        result=summary()
    except Exception:
        return finish('502 Bad Gateway')
    return finish('200 OK',result)
