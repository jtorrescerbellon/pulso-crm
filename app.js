const $=s=>document.querySelector(s), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'), fmt=n=>n==null?'—':n.toLocaleString('es-CL'), pct=(x,y)=>y?+(x*100/y).toFixed(2):null
const paths=['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 7 M18 15q4 0 4 6','M16 21v-2q0-4-5-4H6q-4 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 10h7 M19.5 6.5v7','M16 21v-2q0-4-5-4H6q-4 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 10h7','M12 2L3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6','M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2q-9 10 0 20 9-10 0-20','M2 5h20v14H2z M2 6l10 7L22 6','M4 21V3h12v18 M2 21h20V9h-6 M8 7h4 M8 11h4 M8 15h4','M4 20V9 M10 20V3 M16 20V7 M22 20V12','M12 3L2 21h20z M12 10v4 M12 17v.2','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M6 6l12 12','M9 5l7 7-7 7','M3 12a9 9 0 1 0 3-7L3 8 M3 3v5h5']
const icon=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>', colors=['#009784','#4777ec','#e18a26','#8860d6','#d84855'],box=(i,c)=>'<span class=ico style="--c:'+colors[c]+';--bg:'+colors[c]+'17">'+icon(i)+'</span>'
const day=(d,i)=>new Date(Date.parse(d)+86400000*i).toISOString().slice(0,10),today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'}),short=d=>new Date(d+'T12:00').toLocaleDateString('es-CL',{day:'numeric',month:'short'}),tabs=['Resumen','Contactos','Envíos','Alertas','Bitácora','Journeys','Automatizaciones'],names=['Contactos totales','Nuevos contactos','Depurados','Calidad de datos','Envíos','Aperturas','Clics','Bajas','Rebotes','Bloqueos','Cumplimiento 3/7','Entregados'],defs=['Contactos únicos al cierre. Cada contacto se asigna a un único segmento principal.','Altas registradas durante el período.','Contactos eliminados o depurados durante el período.','Contactos válidos según las reglas de origen / contactos al cierre.','Mensajes enviados, incluidos los rebotes.','Aperturas únicas por envío / entregados.','Clics únicos por envío / entregados.','Eventos de desuscripción.','Rebotes / enviados. Incluyen los bloqueos.','Rebotes clasificados como bloqueo.','Contactos con hasta 3 correos comerciales en los últimos 7 días / contactos evaluados al cierre. Se consolidan las unidades antes de contar.','Enviados menos rebotes.']
let data=[],live=false,tab=0,end=today,start=day(end,-13),cmp=true,filters=['','',''],cur,old,series,prev,alerts,rows,notes=JSON.parse(localStorage.pulsoNotes||'[]'),stamp=''
const dims=['country','channel','bu'],options=(a,v)=>a.map(([k,n])=>'<option value="'+esc(k)+'" '+(v==k?'selected':'')+'>'+esc(n)+'</option>').join(''),field=(a,v,i,fn,l)=>'<div class=field>'+icon(i)+'<select aria-label="'+l+'" onchange="'+fn+'">'+options(a,v)+'</select></div>'
function period(v){if(v=='x')return modal('Rango de fechas','<form onsubmit="event.preventDefault();if(this.a.value>this.b.value)return;start=this.a.value;end=this.b.value;closeBox();render()"><label>Desde<input name=a type=date required value="'+start+'"></label><label>Hasta<input name=b type=date required value="'+end+'"></label><button class=primary>Aplicar</button></form>');end=data.at(-1)?.date||today;start=day(end,1-v);render()}
function calc(a,d){
let s=a.filter(r=>!r.job&&r.date==d),j=a.filter(r=>r.job),m=a.filter(r=>!r.job),sum=(k,b=j)=>b.length&&b.every(r=>r[k]!=null)?b.reduce((n,r)=>n+r[k],0):null,c=sum('contacts',s),sent=sum('sent'),b=sum('bounce'),del=sent==null||b==null?null:sent-b,ratio=(x,y)=>x==null?null:pct(x,y),checked=sum('checked',s),over=sum('over',s)
return [c,sum('added',m),sum('removed',m),ratio(sum('valid',s),c),sent,ratio(sum('opens'),del),ratio(sum('clicks'),del),sum('unsub'),ratio(b,sent),sum('blocked'),ratio(over==null?null:checked-over,checked),del,sum('opens'),sum('clicks'),b,over,checked,sum('valid',s)]}
const value=(i,v)=>v==null?'Sin datos':fmt(v)+([3,5,6,8,10].includes(i)?' %':''),diff=(i,a,b)=>{if(a==null||b==null)return '<small>Sin comparación</small>';let n=+(a-b).toFixed(2);return '<span class="delta '+(n*([7,8,9].includes(i)?-1:1)<0&&i!=2?'bad':'')+'">'+(n>0?'+':'')+fmt(n)+([3,5,6,8,10].includes(i)?' pp':'')+'</span>'}
function line(a,w,h,min,max,c,id,prev=false){
let pts=a.map((v,i)=>v==null?null:[a.length==1?w/2:w*i/(a.length-1),h-4-(v-min)/(max-min||1)*(h-8)]),out='',last
pts.forEach((p,i)=>{if(!p){last=null;return}let [x,y]=p;if(last){let [u,v]=last,k=(u+x)/2,path='M'+u+' '+v+' C'+k+' '+v+' '+k+' '+y+' '+x+' '+y;out+=(prev?'':'<path d="'+path+' V'+h+' H'+u+'Z" fill="url(#g'+id+')"/>')+'<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="'+(prev?2:2.6)+'" '+(prev?'stroke-dasharray="5 5"':'')+'/>'}if(!last&&!pts[i+1]||id=='big'&&!prev&&i==a.length-1)out+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c+'"/>';last=p})
return '<defs><linearGradient id="g'+id+'" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".21"/><stop offset="1" stop-color="'+c+'" stop-opacity=".01"/></linearGradient></defs>'+out}
function cards(ids){return '<div class=grid>'+ids.map((i,k)=>{let a=series.slice(-14).map(r=>r[i]),b=a.filter(x=>x!=null),v=i==0?calc(rows,day(end,-1))[0]:old[i];return '<button class=card onclick="detail('+i+')"><div class=row>'+box(i<4?i:[6,8,8,2][k],k)+names[i]+'</div><strong>'+value(i,cur[i])+'</strong>'+(cmp||!i?diff(i,cur[i],v)+' <small>vs. '+(i?'anterior':'ayer')+'</small>':'<small>Período actual</small>')+'<svg class=spark viewBox="0 0 115 50">'+line(a,115,50,Math.min(...b),Math.max(...b),colors[k],i)+'</svg></button>'}).join('')+'</div>'}
function graph(i){let svg=$('.chart');if(!svg)return;let w=svg.clientWidth-79,h=svg.clientHeight-40,a=series.map(r=>r[i]),b=prev.map(r=>r[i]),v=a.concat(cmp?b:[]).filter(n=>n!=null);if(!v.length){svg.innerHTML='<text x="10" y="80">Sin datos para este período</text>';return}
let lo=Math.min(...v),hi=Math.max(...v),step=Math.max(1,Math.ceil((hi-lo)/4)),base=Math.max(0,lo-Math.ceil(step*.3)),top=base+step*5
let g='';for(let j=0;j<=5;j++){let y=h-4-j*(h-8)/5;g+='<text x="-10" y="'+(y+4)+'" text-anchor="end">'+fmt(base+step*j)+'</text><path d="M0 '+y+'h'+w+'" stroke="#e3e9f0" stroke-dasharray="4 4"/>'}
let n=Math.min(a.length,Math.max(2,Math.floor(w/70)));for(let j=0;j<n;j++){let p=n==1?.5:j/(n-1);g+='<text text-anchor="middle" x="'+(p*w)+'" y="'+(h+23)+'">'+short(day(start,Math.round(p*(a.length-1))))+'</text>'}
svg.innerHTML='<g transform="translate(59 10)">'+g+(cmp?line(b,w,h,base,top,'#97a8c0','before',true):'')+line(a,w,h,base,top,colors[0],'big')+'</g>'
svg.onpointermove=e=>{let j=Math.max(0,Math.min(a.length-1,Math.round((e.clientX-svg.getBoundingClientRect().left-59)/w*(a.length-1)))),t=$('#tip');t.hidden=false;t.style.left=Math.min(innerWidth-215,e.clientX)+'px';t.style.top=e.clientY-50+'px';t.textContent=short(day(start,j))+' · '+fmt(a[j])+(cmp?' vs. '+fmt(b[j]):'')};svg.onpointerleave=()=>$('#tip').hidden=true}
function modal(title,html){let d=$('dialog');d.innerHTML='<div class=row><h2>'+esc(title)+'</h2><button class="right link" aria-label="Cerrar" onclick="closeBox()">✕</button></div>'+html;d.showModal()}
function closeBox(){$('dialog').close();render()}
function table(head,body){return '<div class=scroll><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function detail(i){let j=({3:17,5:12,6:13,8:14,10:15})[i],k=({3:0,5:11,6:11,8:4,10:16})[i];modal(names[i],'<p>'+defs[i]+'</p><b>'+value(i,cur[i])+'</b> '+(cmp?diff(i,cur[i],old[i]):'')+(j?'<p>'+(i==10?'Fuera de política · ':'')+fmt(cur[j])+' de '+fmt(cur[k])+'</p>':'')+table(['Fecha','Actual',...(cmp?['Fecha previa','Anterior']:[])],series.map((r,t)=>[day(start,t),value(i,r[i]),...(cmp?[day(start,t-series.length),value(i,prev[t][i])]:[])]).reverse())+'<button class=primary onclick="note('+i+')">＋ Registrar acción</button>')}
function note(i){modal('Nuevo registro','<form onsubmit="saveNote(event)"><label>Tipo<select name=kind><option>Acción pendiente</option><option>Observación</option></select></label><label>Tema<select name=topic>'+options(['General',...names].map(x=>[x,x]),names[i])+'</select></label><label>Descripción<textarea name=msg required maxlength=1200></textarea></label><label>Fecha de seguimiento<input type=date name=due value="'+today+'"></label><small>Se guarda en este navegador. Evita incluir datos personales.</small><p><button class=primary>Guardar registro</button></p></form>')}
function saveNote(e){e.preventDefault();let obj=Object.fromEntries(new FormData(e.target));if(!obj.msg.trim())return;notes.unshift({...obj,live,scope:[start,end,...filters.filter(Boolean)].join(' · '),date:today});persist();tab=4;closeBox()}
function persist(){localStorage.pulsoNotes=JSON.stringify(notes);render()}
let jobs=[]
function job(i){let r=jobs[i];modal(r.name,'<p>'+esc([r.date,r.country,r.channel,r.bu,'ID '+r.job].join(' · '))+'</p>'+table(['Métrica','Cantidad','Tasa'],[4,11,5,6,7,8,9].map(k=>{let a=calc([r],r.date),j=({5:12,6:13,8:14})[k];return [names[k],fmt(a[j||k]),j?value(k,a[k]):'—']})))}
function go(n){tab=n;render()}
function render(){
document.body.classList.toggle('locked',!live)
if(!live){
  $('#status').textContent='Sin conexión'
  $('nav').innerHTML=''
  $('#filters').innerHTML=''
  $('#body').innerHTML='<section class="panel login"><div class="row">'+box(3,0)+'<h2>Implementos Chile</h2></div><h1>Acceder al panel</h1><p>Ingresa la clave del panel para consultar envíos, journeys y automatizaciones.</p>'+loginForm()+'<small>La sesión termina al recargar o cerrar la aplicación.</small></section>'
  return
}
let n=1+(Date.parse(end)-Date.parse(start))/86400000
if(n<1||n>366||!n){alert('Selecciona entre 1 y 366 días.');start=day(end,-13);n=14}
rows=data.filter(r=>dims.every((d,i)=>!filters[i]||filters[i]==r[d]))
let range=(a,b)=>rows.filter(r=>r.date>=a&&r.date<=b),now=range(start,end),p=day(start,-1)
cur=calc(now,end);old=calc(range(day(start,-n),p),p)
let daily=new Map;for(let r of rows){if(!daily.has(r.date))daily.set(r.date,[]);daily.get(r.date).push(r)}
let seq=x=>Array.from({length:n},(_,i)=>{let d=day(x,i);return calc(daily.get(d)||[],d)})
series=seq(start);prev=seq(day(start,-n))
jobs=now.filter(r=>r.job).reverse()
alerts=[]
if(cur[8]>2)alerts.push([8,9,4,'Rebotes elevados',value(8,cur[8])+' · Umbral del 2 %'])
if(cur[8]<=2&&series.at(-1)[8]>2)alerts.push([8,9,4,"Rebotes del último día",value(8,series.at(-1)[8])+" · Umbral del 2 %"]);if(cur[9]>0)alerts.push([9,10,2,'Bloqueos de entrega',fmt(cur[9])+' mensajes bloqueados'])
if(cur[15]>0)alerts.push([10,3,3,'Política de contacto 3/7',fmt(cur[15])+' contactos exceden el límite'])
if(cur[3]!=null&&cur[3]<97)alerts.push([3,9,2,'Calidad inferior al 97 %',value(3,cur[3])+' de registros válidos'])
if(cur[0]==null||cur[4]==null||cur[9]==null||(!cur[16]&&filters[1]!='WhatsApp'))alerts.push([cur[0]==null?0:cur[4]==null?4:cur[9]==null?9:10,9,2,'Cobertura incompleta','Faltan indicadores para este filtro'])
$('nav').innerHTML=tabs.map((v,i)=>'<button class="'+(tab==i?'on':'')+'" onclick="go('+i+')">'+v+'</button>').join('')
if(tab>=5)return showMonitor()
$('h1').textContent=['Resumen diario','Contactos','Envíos y resultados','Alertas prioritarias','Bitácora'][tab]
$('#sub').textContent=tab==4?'Registros locales de este dispositivo':('Salesforce y Marketing Cloud  ·  '+short(start)+' – '+short(end)+' '+end.slice(0,4)+(live?' · '+stamp:''))
$('#compare').innerHTML=icon(8)+(cmp?'Comparando períodos':'Comparar períodos');$('#compare').style.display=tab==4?'none':'';$('#compare').style.color=cmp?'#007e73':''
$('#status').textContent='SFMC Chile · '+short(data.at(-1)?.date||today)
let periods=[[1,'Último día'],[7,'Últimos 7 días'],[14,'Últimos 14 días'],[30,'Últimos 30 días'],['x','Personalizar…']],v=end==data.at(-1)?.date&&[1,7,14,30].includes(n)?n:'custom';if(v=='custom')periods.unshift([v,short(start)+' – '+short(end)])
$('#filters').innerHTML=tab==4?'':field(periods,v,4,'period(this.value)','Fecha')+dims.map((d,i)=>field([['',['Todos los países','Todos los canales','Todas las unidades'][i]],...[...new Set(data.map(r=>r[d]))].map(v=>[v,v])],filters[i],5+i,'filters['+i+']=this.value;render()',['País','Canal','Unidad de negocio'][i])).join('')+'<button class="link right" onclick="filters.fill(\'\');period(14)">'+icon(12)+' Limpiar filtros</button>'
let al='<section class=panel><div class=row><h2>Alertas prioritarias</h2><span class=count>'+alerts.length+'</span>'+(tab==3?'':'<button class="link right" onclick="go(3)">Ver todas</button>')+'</div>'+((tab==3?alerts:alerts.slice(0,3)).map(([k,i,c,h,t])=>'<button class="alert row" onclick="detail('+k+')">'+box(i,c)+'<span>'+h+'<small>'+t+'</small></span><span class=right>'+icon(11)+'</span></button>').join('')||'<p class=empty>Sin alertas detectadas.</p>')+'</section>'
let idx=tab==2?4:0
let chart='<section class=panel><div class=row><h2>Evolución de '+(idx?'envíos':'contactos')+'</h2><button class="right link" onclick="detail('+idx+')">Ver detalle</button></div><div class="row legend"><span class=line></span>Período actual'+(cmp?'<span class="line prev"></span>Anterior · '+short(day(start,-n))+' – '+short(p):'')+'</div><svg role=img aria-label="Tendencia diaria" class=chart></svg></section>'
let sends='<section class=panel><div class=row><h2>Envíos recientes</h2>'+(tab==2?'':'<button class="right link" onclick="go(2)">Ver todos</button>')+'</div>'+(jobs.length?table(['Campaña','Fecha','Canal','Enviados','Aperturas','Clics','Rebotes','Bajas'],jobs.slice(0,tab==2?jobs.length:5).map((r,i)=>['<button class=link onclick="job('+i+')">'+esc(r.name)+'</button>',short(r.date),esc(r.channel),...[4,5,6,8,7].map(k=>value(k,calc([r],r.date)[k]))])):'<p class=empty>Sin envíos disponibles.</p>')+'</section>'
let metrics='<section class=panel><h2>Control de indicadores</h2>'+table(['Indicador','Actual',...(cmp?['Anterior','Variación']:[])],names.map((h,i)=>['<button class=link onclick="detail('+i+')">'+h+'</button>',value(i,cur[i]),...(cmp?[value(i,old[i]),diff(i,cur[i],old[i])]:[])]))+'</section>'
$('#body').innerHTML=tab==4?(notes.map((o,i)=>o.live!=live?'':'<section class="panel note"><div class=row><b>'+esc(o.topic)+'</b><small>'+esc(o.done?'Completada':o.kind)+'</small>'+(o.kind=='Observación'?'':'<button class="link right" onclick="notes['+i+'].done=!notes['+i+'].done;persist()">'+(o.done?'Reabrir':'Completar')+'</button>')+'</div><p>'+esc(o.msg)+'</p><small>'+esc(o.scope)+' · Seguimiento '+esc(o.due||'sin fecha')+'</small></section>').join('')||'<div class=panel>Aún no hay registros. Usa «Registrar acción» para agregar una tarea u observación.</div>'):tab==3?al+metrics:cards(tab==2?[4,5,6,7]:[0,1,2,3])+'<div class="grid split">'+chart+al+'</div>'+(tab==1?'':sends)+metrics
graph(idx)}
function loginForm(){
return '<form onsubmit="sync(event)" method="post"><input name=url type=hidden value="'+esc(panelEndpoint)+'"><label>Clave del panel<input name=key type=password required autocomplete="current-password" placeholder="PANEL_KEY"></label><button class=primary>Abrir panel</button><p role=status aria-live=polite></p></form>'
}
function connect(){
 if(!live){$('#body input[name=key]').focus();return}
 modal('Conexión con Salesforce','<p>Implementos Chile · Email</p><p>Última actualización · '+esc(stamp)+'</p>'+loginForm()+'<button onclick="location.reload()">Cerrar sesión</button>')
}
const panelEndpoint='https://sfmc-command-center-api.j-torrescerbellon.workers.dev/resumen'
const errorsSF={
  unauthorized:'La clave del panel no coincide con PANEL_KEY. Usa la clave del panel, no el secreto de Salesforce.',
  origin:'El origen de esta página no está habilitado en el Worker.',
  panel_config:'PANEL_KEY falta o tiene menos de 32 caracteres en Production. Configura una clave aleatoria de 40 caracteres.',
  sfmc_config:'El Worker no tiene todas las variables de SFMC válidas en Production.',
  oauth:'Falló la autenticación OAuth de Salesforce. Verifica las credenciales, los permisos y el acceso al MID de Chile.',
  soap:'Falló la consulta SOAP de envíos después de autenticar. Revisa los campos y permisos de lectura.',
  format:'Salesforce devolvió un envío sin fecha o identificador reconocible.',
  volume:'La consulta excedió el límite de páginas del Worker. Reduce el rango de días en el servidor.',
  upstream:'El Worker no pudo completar la comunicación con Salesforce o procesar su respuesta.',
  retry:'Hubo un cambio de configuración. Vuelve a consultar.',
  not_found:'La ruta de la API debe terminar en /resumen.'
}
async function sync(e){
 e.preventDefault()
 const f=e.target,msg=f.querySelector('p'),button=f.querySelector('button')
 const loginKey=f.key.value
 const fail=t=>{msg.textContent=t}
 if(f.url.value.trim()!==panelEndpoint)return fail('Usa la dirección del Worker configurado para este panel.')
 if(/[^\x21-\x7e]/.test(f.key.value))return fail('La clave contiene espacios o caracteres incompatibles. Revisa PANEL_KEY y usa una clave sin espacios, tildes ni emojis.')
 button.disabled=true
 fail('Consultando…')
 let phase='request'
 try{
   const r=await fetch(panelEndpoint,{headers:{Authorization:'Bearer '+f.key.value},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)})
   phase='response'
   const a=await r.json().catch(()=>null)
   if(!r.ok){
     const reason=Object.hasOwn(errorsSF,a?.status)?errorsSF[a.status]:'El servidor rechazó la solicitud. Revisa el estado del Worker.'
     return fail('HTTP '+r.status+' · '+reason)
   }
   if(!Array.isArray(a?.rows))return fail('La API respondió sin la lista de envíos. Verifica la versión del Worker.')
   if(!a.rows.every(x=>x&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&dims.every(d=>typeof x[d]=='string')))return fail('El resumen no contiene fechas o dimensiones válidas.')
   phase='render'
   data=a.rows.sort((a,b)=>a.date.localeCompare(b.date))
   stamp=new Date(a.updated).toLocaleString('es-CL')
   setMonitorKey(loginKey);f.reset();live=true;filters.fill('');tab=2;period(14);$('dialog').close()
 }catch(err){
   fail(err.name==='TimeoutError'?'La consulta superó los 30 segundos. Vuelve a intentar.':phase==='request'?'El navegador no recibió respuesta. Revisa la red y que PANEL_ORIGIN coincida con '+location.origin+' sin barra final.':'No se pudo mostrar el resultado de la API. Revisa el formato de los datos.')
 }finally{button.disabled=false}
}

const automationStates={'-1':'Fallida',0:'Error de creación',1:'En creación',2:'Lista',3:'En ejecución',4:'Pausada',5:'Detenida',6:'Programada',7:'En espera',8:'Disparador inactivo'}
const journeyStates={Published:'Publicada',Draft:'Borrador',Paused:'Pausada',Stopped:'Detenida',Unpublished:'Sin publicar',ScheduledToPublish:'Publicación programada',Running:'En ejecución',Finishing:'Finalizando',Deleted:'Eliminada',Sent:'Enviada'}
let monitorCache={},monitorAuth
function setMonitorKey(key){
  monitorCache={}
  monitorAuth=path=>fetch(new URL(path,panelEndpoint),{headers:{Authorization:'Bearer '+key},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)})
}
async function loadMonitor(id){
  const slot=monitorCache[id]={loading:true}
  showMonitor()
  try{
    const r=await monitorAuth(id===5?'/journeys':'/automations')
    const d=await r.json().catch(()=>null)
    if(!r.ok||!Array.isArray(d?.items)){
      slot.error=r.status===403||d?.status==='oauth'?'Revisa el permiso de lectura '+(id===5?'journeys_read':'automations_read')+' en el paquete de SFMC.':r.status===401?'Vuelve a ingresar la clave del panel.':'No se pudo consultar Salesforce. HTTP '+r.status
    }else{
      const labels=id===5?journeyStates:automationStates
      slot.items=d.items.map(x=>({...x,label:Object.hasOwn(labels,x.status)?labels[x.status]:String(x.status)}))
        .sort((a,b)=>a.name.localeCompare(b.name,'es')||(b.version||0)-(a.version||0))
      slot.partial=!d.complete
      slot.time=new Date(d.updated).toLocaleString('es-CL',{timeZone:'America/Santiago'})
    }
  }catch{slot.error='No se pudo recibir la lista. Revisa la conexión y vuelve a intentar.'}
  slot.loading=false
  if(tab===id&&monitorCache[id]===slot)showMonitor()
}
function showMonitor(){
  const j=tab===5,s=monitorCache[tab]
  if(!s)return loadMonitor(tab)
  $('h1').textContent=tabs[tab]
  $('#compare').style.display='none'
  $('#status').textContent='SFMC Chile'
  $('#sub').textContent=(j?'Journey Builder · Una fila por versión':'Automation Studio · Estado actual')+(s.time?' · '+s.time+' (Chile)':'')
  $('#filters').innerHTML='<button class="right" onclick="loadMonitor(tab)" '+(s.loading?'disabled':'')+'>'+icon(12)+' Actualizar</button>'
  if(s.loading||s.error){
    $('#body').innerHTML='<section class=panel role=status>'+esc(s.error||'Consultando Salesforce…')+'</section>'
    return
  }
  const a=s.items,groups=j?[['Versiones',''],['Publicadas','Publicada'],['Pausadas','Pausada'],['Borradores','Borrador']]:[['Total',''],['Programadas','Programada'],['En ejecución','En ejecución'],['Con errores','!']]
  const match=(x,k)=>!k||(k==='!'?['-1','0'].includes(String(x.status)):x.label===k)
  const keys=[...new Set(a.map(x=>x.label))].sort()
  $('#filters').insertAdjacentHTML('afterbegin','<input id=searchOps type=search placeholder="Buscar por nombre" aria-label="Buscar por nombre">'+field([['','Todos los estados'],...(j?[]:[['!','Con errores']]),...[...new Set([...keys,...groups.map(g=>g[1]).filter(k=>k&&k!=='!')])].map(k=>[k,k])],s.filter||'',8,'filterOps(this.value)','Estado'))
  $('#body').innerHTML=(s.partial?'<p class="panel bad">Listado parcial. Los totales consideran solo los registros recibidos.</p>':'')+
    '<div class=grid>'+groups.map(([label,k],i)=>'<button class=card onclick="filterOps('+i+')"><span class=row>'+box([8,4,12,9][i],i)+label+'</span><strong>'+fmt(a.filter(x=>match(x,k)).length)+'</strong></button>').join('')+'</div><section class=panel><div id=opsList></div><p class=muted>Consulta de solo lectura · Caché de hasta 5 minutos. Las fechas sin zona horaria se muestran tal como las entrega SFMC.</p></section>'
  const input=$('#searchOps')
  input.value=s.query||''
  input.oninput=()=>{s.query=input.value;draw()}
  function draw(){
    const list=a.filter(x=>match(x,s.filter)&&x.name.toLowerCase().includes(input.value.trim().toLowerCase()))
    $('#opsList').innerHTML='<h2>'+fmt(list.length)+' de '+fmt(a.length)+' registros</h2>'+(list.length?table(['Nombre',...(j?['Versión']:[]),'Estado','Modificación'],list.map(x=>[esc(x.name),...(j?[esc(x.version??'—')]:[]),'<span class="delta '+(match(x,'!')?'bad':/Publicada|Programada|En ejecución/.test(x.label)?'':'neutral')+'">'+esc(x.label)+'</span>',esc(x.modified?.replace('T',' ')||'—')])):'<p class=empty>'+(a.length?'Sin coincidencias.':'Salesforce devolvió la lista vacía.')+'</p>')
  }
  window.filterOps=k=>{s.filter=typeof k==='number'?groups[k][1]:k;showMonitor()}
  draw()
}
render();onresize=()=>graph(tab==2?4:0)
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
