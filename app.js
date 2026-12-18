function vaultCategory(item){
 const name=item.name.toLowerCase();
 if(/portrait/.test(name))return 'portraits';
 if(/rank_?up|ascensi|awaken|token|_gem/.test(name))return 'items';
 if(/crystal|gatcha/.test(name))return 'crystals';
 if(/background|wallpaper|loading_screen|^bg_/.test(name))return 'backgrounds';
 if(/relic/.test(name))return 'relics';
 if(/emote|emoji/.test(name))return 'emotes';
 if(/currency|gold_icon|units_icon/.test(name))return 'money';
 if(/icon|badge/.test(name))return 'icons';
 return 'others';
}
'use strict';
const REPO='TheShori/mcoc-extractor', API=`https://api.github.com/repos/${REPO}`;
const $=id=>document.getElementById(id), format=n=>new Intl.NumberFormat('es-ES').format(n);
const size=n=>n>=1024**3?`${(n/1024**3).toFixed(2)} GiB`:`${(n/1024**2).toFixed(1)} MiB`;
let token='',catalog=null,version=null,scope='new',page=0,renderEpoch=0,file=null,objectURLs=[];
const thumbnails=new Map(), thumbnailRequests=new Map();
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function notice(text){$('notice').textContent=text;$('notice').hidden=!text;}
function safeGithub(url){try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='github.com'&&u.pathname.startsWith('/'+REPO+'/')?u.href:'#';}catch{return '#';}}
async function api(path,raw=false){
 if(!token)throw Error('Conecta el archivo primero.');
 const r=await fetch(API+path,{headers:{Authorization:`Bearer ${token}`,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'},cache:'no-store'});
 if(!r.ok){const e=new Error(r.status===401?'La clave ha caducado o no es válida.':r.status===404?'No se encuentra el archivo. Comprueba que la clave tenga acceso a mcoc-extractor.':r.status===403?'GitHub ha limitado el acceso. Comprueba los permisos o inténtalo más tarde.':`GitHub respondió ${r.status}. Vuelve a intentarlo.`);e.status=r.status;throw e;}
 return r.json();
}
function content(path){return api('/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref=catalogue',true);}
function view(name){if(!['biblioteca','subir','historial'].includes(name))name='biblioteca';document.querySelectorAll('.view').forEach(e=>e.hidden=e.id!==name);document.querySelectorAll('.nav').forEach(e=>e.classList.toggle('active',e.dataset.view===name));$('sectionName').textContent={biblioteca:'Biblioteca',subir:'Nueva versión',historial:'Historial'}[name];history.replaceState(null,'','#'+name);if(name==='historial')renderHistory();window.scrollTo({top:0,behavior:'smooth'});}
document.querySelectorAll('[data-view]').forEach(e=>e.onclick=()=>view(e.dataset.view));
window.addEventListener('hashchange',()=>view(location.hash.slice(1)));
document.querySelectorAll('[data-close]').forEach(e=>e.onclick=()=>$(e.dataset.close).close());
const connect=()=>{$('connectError').textContent='';$('disconnect').hidden=!token;$('connectDialog').showModal();};
$('connection').onclick=connect;$('emptyConnect').onclick=connect;
$('connectForm').onsubmit=async e=>{e.preventDefault();$('connectError').textContent='';$('connectSubmit').disabled=true;token=$('token').value.trim();$('token').value='';try{await api('');await load();$('connectDialog').close();$('connection').textContent='● Archivo conectado';$('disconnect').hidden=false;}catch(e){token='';$('connectError').textContent=e.message;}finally{$('connectSubmit').disabled=false;}};
$('disconnect').onclick=()=>{token='';catalog=null;version=null;renderEpoch++;thumbnails.clear();thumbnailRequests.clear();$('grid').replaceChildren();$('history').replaceChildren();$('versionSelect').replaceChildren(el('option','','Sin conectar'));$('versionSelect').disabled=true;['statTotal','statNew','statVersions'].forEach(id=>$(id).textContent='—');$('connection').textContent='Conectar archivo';$('connectDialog').close();$('detail').close();$('detailImage').replaceChildren();$('downloads').replaceChildren();$('downloads').hidden=true;$('warning').hidden=true;$('pagination').hidden=true;$('resultsCount').textContent='';$('versionInfo').textContent='Conecta tu archivo para ver las imágenes y vídeos.';notice('');empty('Archivo desconectado','Tus archivos siguen guardados en GitHub.');};
async function load(){notice('Cargando tu archivo…');const next=await content('index.json');if(next.schema!==1||!next.items||!Array.isArray(next.versions))throw Error('El catálogo no tiene un formato compatible.');catalog=next;const selected=version?.id;version=catalog.versions.find(v=>v.id===selected)||catalog.versions[0]||null;$('versionSelect').replaceChildren(...catalog.versions.map(v=>{const o=el('option','',v.label);o.value=v.id;return o;}));$('versionSelect').disabled=!version;if(version)$('versionSelect').value=version.id;notice('');page=0;render();renderHistory();}
$('refresh').onclick=async()=>{if(!token)return connect();$('refresh').disabled=true;try{await load();}catch(e){notice(e.message);}finally{$('refresh').disabled=false;}};
$('versionSelect').onchange=()=>{version=catalog.versions.find(v=>v.id===$('versionSelect').value);page=0;render();};
document.querySelectorAll('[data-scope]').forEach(e=>e.onclick=()=>{scope=e.dataset.scope;page=0;render();});
$('search').oninput=()=>{page=0;render();};$('kind').onchange=()=>{page=0;render();};
$('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
function empty(title,description,connectButton=true){$('empty').hidden=false;$('empty').querySelector('h3').textContent=title;$('empty').querySelector('p').textContent=description;$('emptyConnect').hidden=!connectButton;}
async function thumbnailPage(path){
 if(!/^thumbnails\/[a-f0-9]{20}\/\d{5}\.json$/.test(path))return {};
 if(!thumbnailRequests.has(path)){if(thumbnailRequests.size>50)thumbnailRequests.delete(thumbnailRequests.keys().next().value);thumbnailRequests.set(path,content(path).catch(e=>{thumbnailRequests.delete(path);throw e;}));}
 return thumbnailRequests.get(path);
}
async function render(){
 const epoch=++renderEpoch;$('grid').replaceChildren();$('pagination').hidden=true;document.querySelectorAll('[data-scope]').forEach(e=>e.classList.toggle('selected',scope===e.dataset.scope));
 if(!catalog||!version)return;
 $('statTotal').textContent=format(Object.keys(catalog.items).length);$('statNew').textContent=format(version.new.length);$('statVersions').textContent=format(catalog.versions.length);$('newLabel').textContent=version.baseline?'Recursos de la primera versión':'Novedades de la versión';$('newHint').textContent=version.baseline?'Base para comparar las próximas subidas':'Nunca habían aparecido en el archivo';
 $('versionInfo').textContent=`${version.label} · ${new Date(version.created).toLocaleDateString('es-ES')} · ${format(version.present.length)} recursos únicos${version.baseline?' · Versión inicial':''}`;
 const errors=version.summary?.errores||0;$('warning').hidden=!errors;$('warning').textContent=`Esta extracción tiene ${errors} incidencias. Revisa el informe antes de considerar completa la versión.`;
 $('downloads').replaceChildren();const dl=version.downloads||[];$('downloads').hidden=!dl.length;
 if(dl.length){$('downloads').append(el('span','',version.baseline?'Descargar versión inicial:':'Descargar solo los originales nuevos:'));for(const d of dl){const a=el('a','',`${d.name} (${size(d.bytes)})`);a.href=safeGithub(d.url);a.target='_blank';a.rel='noopener';$('downloads').append(a);}if(dl.length>1)$('downloads').append(el('span','','Guarda todas las partes juntas y abre .001 con 7-Zip.'));}
 let ids=scope==='archive'?Object.keys(catalog.items):scope==='all'?version.present:version.new;
 const query=$('search').value.toLocaleLowerCase().trim(),kind=$('kind').value;
 ids=ids.filter(id=>{const i=catalog.items[id];return i&&(kind==='all'||i.kind===kind||vaultCategory(i)===kind||(kind==='atlas'&&i.origin?.includes('::Atlas:')))&&(!query||`${i.name} ${i.origin}`.toLocaleLowerCase().includes(query));});
 $('resultsCount').textContent=format(ids.length);
 if(!ids.length){empty(scope==='new'&&!query&&kind==='all'?'No hay recursos nuevos':'No hay coincidencias',scope==='new'&&!query&&kind==='all'?'Todos los recursos de esta versión ya estaban en tu archivo.':'Prueba otro nombre o cambia los filtros.',false);return;}
 $('empty').hidden=true;const perPage=36;page=Math.max(0,Math.min(page,Math.ceil(ids.length/perPage)-1));const visible=ids.slice(page*perPage,(page+1)*perPage),newSet=new Set(version.new),cards=new Map();
 for(const id of visible){const item=catalog.items[id];const card=el('button','card');card.type='button';card.setAttribute('aria-label','Ver '+item.name);const image=el('div','card-image');image.append(el('span','placeholder',item.kind==='video'?'▷':'◇'));if(newSet.has(id)&&!version.baseline)image.append(el('span','badge','NUEVO'));const copy=el('div','card-copy');copy.append(el('span','card-name',item.name));const meta=el('div','card-meta');meta.append(el('span','',item.extension.toUpperCase()),el('span','',item.width?`${item.width} × ${item.height}`:size(item.bytes)));copy.append(meta);card.append(image,copy);card.onclick=()=>detail(item);cards.set(id,image);$('grid').append(card);}
 $('pagination').hidden=ids.length<=perPage;$('prev').disabled=page===0;$('next').disabled=(page+1)*perPage>=ids.length;$('pageInfo').textContent=`${page+1} / ${Math.ceil(ids.length/perPage)}`;
 const paths=[...new Set(visible.map(id=>catalog.items[id].thumbnail_page).filter(Boolean))];
 let cursor=0,thumbError=false;async function worker(){while(cursor<paths.length){const path=paths[cursor++];try{const data=await thumbnailPage(path);if(epoch!==renderEpoch||!token)return;for(const id of visible){const url=data[id];if(url&&/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(url)){if(thumbnails.size>1500)thumbnails.clear();thumbnails.set(id,url);const image=cards.get(id);if(image&&!image.querySelector('img')){const im=el('img');im.src=url;im.alt=catalog.items[id].name;im.loading='lazy';image.append(im);}}}}catch{thumbError=true;}}}
 await Promise.all(Array.from({length:Math.min(4,paths.length)},worker));if(thumbError&&epoch===renderEpoch)notice('No se han cargado algunas vistas previas. Pulsa Actualizar para volver a intentarlo.');
}
function detail(item){$('detailImage').replaceChildren();if(thumbnails.has(item.id)){const image=el('img');image.src=thumbnails.get(item.id);image.alt=item.name;$('detailImage').append(image);}else $('detailImage').append(el('span','placeholder',item.kind==='video'?'▷':'◇'));$('detailKind').textContent=item.kind==='video'?'VÍDEO':'IMAGEN';$('detailName').textContent=item.name;$('detailMeta').textContent=`${item.extension.toUpperCase()} · ${size(item.bytes)}${item.width?` · ${item.width} × ${item.height} píxeles`:''}`;const first=catalog.versions.find(v=>v.id===item.first_version);$('detailVersion').textContent='Primera aparición: '+(first?.label||item.first_version);$('detailOrigin').textContent=item.origin;$('detailDownload').href=safeGithub(item.release_url);$('detail').showModal();}
function renderHistory(){if(!catalog)return;$('history').replaceChildren();for(const v of catalog.versions){const row=el('article','history-row'),left=el('div');left.append(el('h3','',v.label),el('p','',`${new Date(v.created).toLocaleString('es-ES')} · ${format(v.present.length)} recursos únicos`),el('span','history-count',v.extra?`ZIP adicional · +${format(v.new.length)} novedades · ${v.summary?.recortes||0} recortes`:v.baseline?`${format(v.new.length)} recursos iniciales`:`+${format(v.new.length)} novedades · ${format(v.removed?.length||0)} ausentes respecto a la versión anterior`));const button=el('button','outline','Ver recursos →');button.onclick=()=>{version=v;scope='new';page=0;$('versionSelect').value=v.id;render();view('biblioteca');};row.append(left,button);$('history').append(row);}}
async function chooseFile(f){objectURLs.forEach(URL.revokeObjectURL);objectURLs=[];$('prepared').hidden=true;$('parts').replaceChildren();file=null;$('prepare').disabled=true;if(!f)return;try{if(!/\.(apk|apkm|xapk|zip)$/i.test(f.name))throw Error('Selecciona un archivo APK, APKM, XAPK o ZIP.');if(f.size>10*1024**3)throw Error('El máximo por subida es 10 GiB.');if(f.size<4)throw Error('El archivo está vacío o incompleto.');const head=new Uint8Array(await f.slice(0,4).arrayBuffer());if(head[0]!==80||head[1]!==75)throw Error('El archivo no parece un paquete ZIP/APK válido.');file=f;$('fileInfo').textContent=`${f.name} · ${size(f.size)}`;$('fileInfo').hidden=false;$('prepare').disabled=false;const match=f.name.match(/(?:_|-)(\d+\.\d+(?:\.\d+)?)/);if(match)$('versionName').value='MCOC '+match[1];notice('');}catch(e){notice(e.message);$('fileInfo').hidden=true;}}
$('apk').onchange=e=>chooseFile(e.target.files[0]);
$('dropzone').ondragover=e=>{e.preventDefault();$('dropzone').classList.add('drag');};$('dropzone').ondragleave=()=>$('dropzone').classList.remove('drag');$('dropzone').ondrop=e=>{e.preventDefault();$('dropzone').classList.remove('drag');chooseFile(e.dataTransfer.files[0]);};
function downloadLink(blob,name){const url=URL.createObjectURL(blob);objectURLs.push(url);const a=el('a','part-link',`↓ ${name} · ${size(blob.size)}`);a.href=url;a.download=name;return a;}
$('prepare').onclick=()=>{if(!file)return;const label=$('versionName').value.trim();if(!label){notice('Escribe un nombre para identificar esta versión.');$('versionName').focus();return;}objectURLs.forEach(URL.revokeObjectURL);objectURLs=[];$('parts').replaceChildren();const parts=[],limit=1024**3,split=file.size>1.9*limit;
 if(split){for(let start=0,n=1;start<file.size;start+=limit,n++){const name=`parte-${String(n).padStart(3,'0')}.bin`,blob=file.slice(start,Math.min(start+limit,file.size));parts.push({name,size:blob.size});$('parts').append(downloadLink(blob,name));}const manifest={name:file.name,size:file.size,parts};$('parts').append(downloadLink(new Blob([JSON.stringify(manifest,null,2)],{type:'application/json'}),'manifest.json'));$('uploadInstructions').textContent=`Descarga las ${parts.length} partes y manifest.json con estos botones. Después adjunta esos ${parts.length+1} archivos juntos en GitHub. No publiques hasta que terminen todas las subidas.`;}else{$('uploadInstructions').textContent=`Tu archivo cabe en una sola subida. En GitHub adjunta directamente «${file.name}» desde tu dispositivo. No necesitas descargar otra copia.`;}
 const tag='upload-'+new Date().toISOString().replace(/[-:.]/g,'').slice(0,15)+'-'+crypto.randomUUID().slice(0,8);
 const body=`Entrada preparada por Archivo MCOC.\n\nVersión: ${label}\nArchivo: ${file.name}\nTamaño: ${file.size} bytes\n${split?`Adjuntos requeridos: ${parts.map(p=>p.name).join(', ')} y manifest.json.`:'Adjunta el APK/APKM original.'}\n\nEspera a que terminen todas las subidas antes de pulsar Publish release.`;
 const url=new URL(`https://github.com/${REPO}/releases/new`);url.search=new URLSearchParams({tag,title:label,body}).toString();$('openRelease').href=url.href;$('prepared').hidden=false;notice('');};
view(location.hash.slice(1)||'biblioteca');

