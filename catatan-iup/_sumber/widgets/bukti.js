/* ===== widget: tunjuk kalimat bukti ===== */
WH.bukti=b=>{
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  return `<div class="bk" data-n="${b.items.length}">`+b.items.map((it,k)=>`
   <div class="bk-item" data-k="${k}" style="${k?'display:none':''}" data-ev="${it.ev.join(',')}">
    <div class="q">${b.label||u('Soal')} ${k+1} ${u('dari')} ${b.items.length}</div>
    ${it.q?`<div class="box k-intuisi" style="margin:6px 0"><b class="t">${u('Pertanyaan')}</b>${esc(it.q)}${it.a?`<br><b>${u('Jawaban yang diusulkan:')}</b> ${esc(it.a)}`:''}</div>`:''}
    <div style="font-size:13.5px;color:var(--mute);margin:6px 0">${b.ask||u('Ketuk satu kalimat yang menjadi <b>bukti</b> jawaban itu:')}</div>
    <div class="bk-p">${it.s.map((t,i)=>`<span class="bk-s" data-i="${i}" role="button" tabindex="0">${esc(t)}${b.join===''?'':' '}</span>`).join('')}</div>
    <div class="bk-fb"></div>
    <template>${it.why.join('|||')}</template>
   </div>`).join('')+`<div class="tools bk-nav" style="display:none"><button class="bk-next">${u('Berikutnya →')}</button></div></div>`;
};
W.bukti=function(el){
  const style=document.createElement('style');
  style.textContent='.bk-p{line-height:1.9;font-size:15.5px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px}.bk-s{cursor:pointer;border-radius:6px;padding:1px 2px;box-decoration-break:clone}.bk-s:hover{background:var(--yl,#FFF1C7)}.bk-s.ok{background:#CDEFD9}.bk-s.bad{background:#F8D6D6}.bk-s.hint{outline:2px dashed #1E9E5A}';
  if(!document.getElementById('bkcss')){style.id='bkcss';document.head.appendChild(style)}
  let cur=0;
  const items=[...el.querySelectorAll('.bk-item')];
  function pick(sp){
    const it=sp.closest('.bk-item');if(it.dataset.fin)return;
    const ev=it.dataset.ev.split(',').map(Number),i=+sp.dataset.i;
    const why=it.querySelector('template').innerHTML.split('|||');
    const fb=it.querySelector('.bk-fb');
    if(ev.includes(i)){
      it.dataset.fin=1;sp.classList.add('ok');
      fb.innerHTML=`<div class="fb ok"><b>${u('Tepat.')}</b> ${why[0]}</div>`;
      if(cur<items.length-1)el.querySelector('.bk-nav').style.display='';
    }else{
      sp.classList.add('bad');
      fb.innerHTML=`<div class="fb bad"><b>${u('Belum.')}</b> ${why[1]||u('Kalimat ini tidak langsung membuktikan jawaban itu. Cari kalimat yang menyebut hal yang sama dengan jawabannya.')}</div>`;
      it.dataset.miss=(+it.dataset.miss||0)+1;
      if(+it.dataset.miss>=2){ev.forEach(e=>it.querySelector(`.bk-s[data-i="${e}"]`).classList.add('hint'))}
    }
  }
  el.addEventListener('click',e=>{
    const sp=e.target.closest('.bk-s');if(sp)return pick(sp);
    if(e.target.closest('.bk-next')){items[cur].style.display='none';cur++;items[cur].style.display='';el.querySelector('.bk-nav').style.display='none'}
  });
  el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('bk-s')){e.preventDefault();pick(e.target)}});
};
