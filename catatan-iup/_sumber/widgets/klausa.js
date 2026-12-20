/* ===== widget: klausa (ketuk subjek dan kata kerja) ===== */
WH.klausa=b=>`<div class="kls" data-j="${encodeURIComponent(JSON.stringify(b.items))}"></div>`;
W.klausa=el=>{
  const box=el.querySelector('.kls'),items=JSON.parse(decodeURIComponent(box.dataset.j));
  let i=0,phase='s',sel=new Set(),res={};
  const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
  function draw(fb){
    const it=items[i];
    const q=phase==='s'?u('Ketuk SUBJEK kalimat (boleh lebih dari satu kata).'):phase==='v'?u('Sekarang ketuk KATA KERJA utama (boleh lebih dari satu kata).'):u('Hasil');
    box.innerHTML=`<div class="qmeta"><span>${u('Kalimat {0}/{1}',i+1,items.length)}</span></div><div class="q">${q}</div>
     <div class="seats" style="gap:5px">${it.w.map((w,k)=>`<span class="sent ${sel.has(k)?'sel':''} ${phase==='d'&&it.s.includes(k)?'ev':''} ${phase==='d'&&it.v.includes(k)?'ev':''}" data-k="${k}" style="padding:5px 7px;font-size:16px;border:1px solid var(--line);background:#fff">${esc(w)}</span>`).join('')}</div>
     ${phase!=='d'?`<div class="tools"><button class="btn-pri kck">${u('Periksa')}</button><button class="kcl">${u('Hapus pilihan')}</button></div>`:''}
     <div class="kfb">${fb||''}</div>${phase==='d'?`<div class="nav2"><span></span><button class="btn-pri knx">${i<items.length-1?u('Kalimat berikutnya →'):u('Ulangi dari awal')}</button></div>`:''}`;
  }
  box.addEventListener('click',e=>{
    const t=e.target.closest('.sent');
    if(t&&phase!=='d'){const k=+t.dataset.k;sel.has(k)?sel.delete(k):sel.add(k);t.classList.toggle('sel');return}
    if(e.target.closest('.kcl')){sel.clear();draw();return}
    if(e.target.closest('.knx')){if(i<items.length-1)i++;else i=0;phase='s';sel=new Set();draw();return}
    if(e.target.closest('.kck')){
      const it=items[i],want=phase==='s'?it.s:it.v,got=[...sel].sort((a,b)=>a-b);
      const words=ix=>ix.map(k=>'<b>'+esc(it.w[k])+'</b>').join(' ');
      if(same(got,want)){
        if(phase==='s'){phase='v';sel=new Set();draw('<div class="fb ok">'+u('Tepat. Subjeknya')+' '+words(it.s)+'.</div>')}
        else{phase='d';draw('<div class="fb ok">'+u('Tepat. Kata kerjanya')+' '+words(it.v)+'.</div>'+(it.note?'<div class="fb info" style="margin-top:6px">'+G(it.note)+'</div>':''))}
      }else{
        draw('<div class="fb bad">'+u('Belum tepat.')+' '+(got.length?u('Pilihanmu')+': '+words(got)+'. ':'')+u('Coba lagi, atau lihat jawabannya.')+' <button class="ksh" style="min-height:34px;padding:3px 10px;font-size:13px">'+u('Tampilkan jawaban')+'</button></div>');
      }
    }
    if(e.target.closest('.ksh')){const it=items[i];phase='d';sel=new Set();draw('<div class="fb info">'+u('Subjek')+': '+it.s.map(k=>'<b>'+esc(it.w[k])+'</b>').join(' ')+' · '+u('Kata kerja')+': '+it.v.map(k=>'<b>'+esc(it.w[k])+'</b>').join(' ')+'.</div>'+(it.note?'<div class="fb info" style="margin-top:6px">'+G(it.note)+'</div>':''))}
  });
  draw();
};
