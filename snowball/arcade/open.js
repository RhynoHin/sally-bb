'use strict';
(async()=>{
  const box=document.querySelector('#welcome'),button=box.querySelector('button');
  const label=(title,text,retry=false)=>{
    box.querySelector('h1').textContent=title;
    box.querySelector('p').textContent=text;
    box.querySelector('.track').hidden=true;
    button.hidden=!retry;
    button.onclick=()=>location.reload();
  };
  addEventListener('hashchange',()=>location.reload());
  const incomplete=()=>label('要用完整連結先開到','請撳返收到嗰條完整連結，記得保留 # 同後面嘅字串。');
  const fragment=location.hash.slice(1);
  if(!/^[A-Za-z0-9_-]{43}$/.test(fragment))return incomplete();
  if(!globalThis.crypto?.subtle)return label('呢個瀏覽器未能開啟','請用 Safari 或 Chrome 打開原本嘅 HTTPS 連結。');
  try{
    const bytes=Uint8Array.from(atob(fragment.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
    bytes.fill(0);
    const count=14,chunks=new Array(count);
    let next=0,done=0;
    async function load(){
      while(next<count){
        const i=next++;
        const r=await fetch('./9fca483d0560-'+i+'.bin',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
        if(!r.ok)throw Error('Unavailable');
        chunks[i]=await r.arrayBuffer();
        box.querySelector('#fill').style.width=(7+83*(++done/count))+'%';
      }
    }
    await Promise.all(Array.from({length:Math.min(4,count)},load));
    const payload=await new Blob(chunks).arrayBuffer();
    chunks.length=0;
    let data;
    try{
      data=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(payload,0,12)},key,new Uint8Array(payload,12));
    }catch{return label('呢條連結開唔到禮物','請確認條連結完整，或者請寄件人再傳一次。',true)}
    const d=new TextDecoder(),length=new DataView(data).getUint32(0);
    const {items,body,title,css,icon,entry}=JSON.parse(d.decode(new Uint8Array(data,4,length)));
    const urls=[];
    let offset=4+length;
    function resolve(text){
      return text.replace(/@@asset(\d+)@@/g,(_,n)=>{
        if(!urls[n])throw Error('Missing asset');
        return urls[n];
      });
    }
    for(const [type,size,replace] of items){
      const part=new Uint8Array(data,offset,size);offset+=size;
      const blob=new Blob([replace?resolve(d.decode(part)):part],{type});
      urls.push(URL.createObjectURL(blob));
    }
    box.querySelector('#fill').style.width='100%';
    const sheet=Object.assign(document.createElement('link'),{rel:'stylesheet',href:urls[css]});
    await new Promise((ok,fail)=>{sheet.onload=ok;sheet.onerror=fail;document.head.append(sheet)});
    document.title=title;
    document.querySelector('link[rel=icon]').href=urls[icon];
    document.querySelector('#welcomeStyle').remove();
    document.body.innerHTML=resolve(body);
    await import(urls[entry]);
  }catch{
    if(!box.isConnected)document.body.replaceChildren(box);
    label('暫時開唔到','請檢查網絡，再撳一次。',true);
  }
})();
