/* ===== widget: susun (menyusun kalimat acak P Q R S) ===== */
WH.susun=b=>`<div class="sus-w" data-j="${encodeURIComponent(JSON.stringify(b.items||[]))}">${(b.items||[]).map((it,n)=>{
  const ks=Object.keys(it.parts);
  return `<div class="sus" data-n="${n}" style="border:1.5px solid var(--line);border-radius:14px;padding:12px;margin:10px 0;background:#fff">
  ${it.head?`<div style="margin-bottom:6px"><span style="color:var(--mute);font-weight:700">${it.headlab||'Awal'}</span> ${it.head}</div>`:''}
  <div class="sus-p">${ks.map(k=>`<button type="button" class="sus-b" data-k="${k}" style="display:flex;gap:8px;align-items:flex-start;text-align:left;width:100%;margin:5px 0;padding:9px 11px;border:1.5px solid var(--line);border-radius:12px;background:#FFFBF2;font:inherit;cursor:pointer"><b style="flex:none;width:24px;height:24px;border-radius:7px;background:#FFE8C2;display:grid;place-items:center;font-size:13px">${k}</b><span>${it.parts[k]}</span></button>`).join('')}</div>
  ${it.tail?`<div style="margin-top:6px"><span style="color:var(--mute);font-weight:700">${it.taillab||'Akhir'}</span> ${it.tail}</div>`:''}
  <div class="sus-o" style="margin:8px 0;padding:8px 10px;border-radius:10px;background:#FFF3DC;min-height:20px;font-weight:700;letter-spacing:.06em">Urutanmu: <span class="sus-s">–</span></div>
  <div class="sus-fb"></div>
  <button type="button" class="sus-r" style="margin-top:6px;padding:7px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">Ulangi</button></div>`}).join('')}</div>`;
W.susun=function(el){
  const items=JSON.parse(decodeURIComponent(el.querySelector('.sus-w').dataset.j));
  el.addEventListener('click',e=>{
    const box=e.target.closest('.sus');if(!box)return;
    const it=items[+box.dataset.n];if(!it)return;
    const seq=box._seq=box._seq||[];
    if(e.target.closest('.sus-r')){box._seq=[];box.querySelectorAll('.sus-b').forEach(x=>{x.disabled=false;x.style.opacity=1});box.querySelector('.sus-s').textContent='–';box.querySelector('.sus-fb').innerHTML='';return}
    const bt=e.target.closest('.sus-b');if(!bt||bt.disabled)return;
    seq.push(bt.dataset.k);bt.disabled=true;bt.style.opacity=.45;
    box.querySelector('.sus-s').textContent=seq.join(' ');
    const n=Object.keys(it.parts).length;
    if(seq.length===n){const ok=seq.join('')===it.ans;
      box.querySelector('.sus-fb').innerHTML=`<div class="fb ${ok?'ok':'bad'}"><b>${ok?'Tepat.':'Belum tepat.'}</b> Urutan yang benar: <b>${it.ans.split('').join(' ')}</b>.<br>${it.why}</div>`}
  });
};
