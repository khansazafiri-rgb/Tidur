/* ===== widget: transform (putar dan cerminkan bentuk) ===== */
WH.transform=b=>`<div class="trf"><div class="tools"><button type="button" class="tf" data-a="r90" style="padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">↻ Putar 90° kanan</button><button type="button" class="tf" data-a="l90" style="padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">↺ Putar 90° kiri</button><button type="button" class="tf" data-a="fh" style="padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">⇋ Cermin kiri–kanan</button><button type="button" class="tf" data-a="fv" style="padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">⇅ Cermin atas–bawah</button><button type="button" class="tf" data-a="rs" style="padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">Ulang</button></div><div class="trf-out"></div></div>`;
W.transform=function(el){
  const $q=s=>el.querySelector(s);
  let rot=0,fx=1,fy=1,log=[];
  const F='M18,10 H44 V19 H27 V28 H40 V37 H27 V52 H18 Z';
  const draw=(r,x,y,lab)=>`<div style="text-align:center"><svg viewBox="0 0 60 62" width="96" height="98" style="background:#fff;border:1.5px solid #E7DAC0;border-radius:12px"><g transform="translate(30 31) rotate(${r}) scale(${x} ${y}) translate(-30 -31)"><path d="${F}" fill="#F6CE8D" stroke="#E8830C" stroke-width="2.5" stroke-linejoin="round"/><circle cx="21" cy="14" r="2.2" fill="#D93A3A"/></g></svg><div style="font-size:12px;color:#8A7B63">${lab}</div></div>`;
  function run(){
    const mir=(fx*fy)<0;
    $q('.trf-out').innerHTML=`<div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap;margin:10px 0">${draw(0,1,1,'Awal')}<div style="font-size:26px">→</div>${draw(rot,fx,fy,'Sekarang')}</div>
    <div class="fb info"><b>Riwayat:</b> ${log.length?log.join(' → '):'belum ada langkah'}.<br>Bentuk sekarang adalah <b>${mir?'bayangan cermin dari':'putaran dari'}</b> bentuk awal.${mir?'<br><small>Bayangan cermin <b>tidak pernah</b> bisa diperoleh hanya dengan memutar. Inilah dasar soal "mana yang berbeda".</small>':'<br><small>Putaran saja tidak mengubah "kidal" atau "kanan" bentuknya.</small>'}</div>`;
  }
  el.addEventListener('click',e=>{
    const b=e.target.closest('.tf');if(!b)return;const a=b.dataset.a;
    if(a==='rs'){rot=0;fx=1;fy=1;log=[]}
    else if(a==='r90'){rot=(rot+90)%360;log.push('putar 90° kanan')}
    else if(a==='l90'){rot=(rot+270)%360;log.push('putar 90° kiri')}
    else if(a==='fh'){fx*=-1;log.push('cermin kiri–kanan')}
    else if(a==='fv'){fy*=-1;log.push('cermin atas–bawah')}
    run();
  });
  run();
};
