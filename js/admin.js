'use strict';
const $=s=>document.querySelector(s);
const status=$('#status');
const setStatus=s=>{status.textContent=s;};
const auth=()=>({Authorization:'Bearer '+$('#password').value});
async function api(path='',options={}){
  const response=await fetch('./api/gallery'+path,{cache:'no-store',...options});
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('El panel requiere el servidor Node.js. Revisa README.md.');
  const data=await response.json();if(!response.ok)throw Error(data.error||'No se pudo completar la operación.');return data;
}
async function refresh(){
  try{
    const items=await api(),container=$('#items');container.replaceChildren();
    if(!items.length){const p=document.createElement('p');p.textContent='Todavía no hay fotos adicionales.';container.append(p);}
    for(const item of items){
      const fig=document.createElement('figure');fig.className='gallery-item';
      const img=document.createElement('img');img.src=item.url;img.alt=item.alt;img.loading='lazy';
      const cap=document.createElement('figcaption');cap.textContent=item.caption||item.alt;
      const button=document.createElement('button');button.type='button';button.className='button secondary';button.textContent='Eliminar';button.setAttribute('aria-label','Eliminar '+(item.caption||item.alt));
      button.addEventListener('click',async()=>{
        if(!$('#password').value){setStatus('Introduce la contraseña para eliminar fotos.');$('#password').focus();return;}
        if(!confirm('¿Eliminar esta foto de la galería?'))return;
        button.disabled=true;
        try{await api('/'+encodeURIComponent(item.id),{method:'DELETE',headers:auth()});setStatus('Foto eliminada.');await refresh();}
        catch(e){setStatus(e.message);button.disabled=false;}
      });
      fig.append(img,cap,button);container.append(fig);
    }
  }catch(e){setStatus(e.message);}
}
$('#refresh').addEventListener('click',refresh);
$('#upload-form').addEventListener('submit',async e=>{
  e.preventDefault();const photo=$('#photo').files[0],button=e.target.querySelector('button');
  if(!photo||!['image/jpeg','image/png','image/webp'].includes(photo.type)||photo.size>5*1024*1024){setStatus('Selecciona una foto JPG, PNG o WebP de máximo 5 MB.');return;}
  button.disabled=true;setStatus('Publicando foto…');
  try{
    const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(photo);});
    await api('',{method:'POST',headers:{...auth(),'Content-Type':'application/json'},body:JSON.stringify({image,alt:$('#alt').value,caption:$('#caption').value})});
    $('#photo').value='';$('#alt').value='';$('#caption').value='';setStatus('Foto publicada correctamente.');await refresh();
  }catch(e){setStatus(e.message||'No se pudo publicar.');}
  finally{button.disabled=false;}
});
refresh();
