/* ===== widget: dengar (latihan listening dengan suara perangkat; transkrip bisa dibuka) ===== */
WH.dengar=b=>`<div class="dgr" data-j="${encodeURIComponent(JSON.stringify(b.items))}"></div>`;
W.dengar=el=>{
  const box=el.querySelector('.dgr'),items=JSON.parse(decodeURIComponent(box.dataset.j));
  const can='speechSynthesis' in window;
  let i=0,picked=-1,showT=false,playing=false;
  function voices(){try{return speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang))}catch(e){return []}}
  function speak(lines){
    if(!can)return;speechSynthesis.cancel();playing=true;
    const vs=voices();
    lines.forEach((l,k)=>{
      const u2=new SpeechSynthesisUtterance(l[1]);u2.lang='en-US';u2.rate=0.95;
      const male=/^M/i.test(l[0]);u2.pitch=male?0.75:1.25;
      if(vs.length){const pref=vs.filter(v=>male?/male|daniel|alex|fred|david|mark/i.test(v.name)&&!/female/i.test(v.name):/female|samantha|victoria|karen|zira|susan/i.test(v.name));u2.voice=(pref[0]||vs[male?0:Math.min(1,vs.length-1)])}
      if(k===lines.length-1)u2.onend=()=>{playing=false};
      speechSynthesis.speak(u2);
    });
  }
  function draw(){
    const it=items[i];
    box.innerHTML=`<div class="qmeta"><span>${u('Percakapan {0}/{1}',i+1,items.length)}</span></div>
    <div class="tools"><button class="btn-pri dpl">${can?'▶ '+u('Putar suara'):u('Suara tidak tersedia di peramban ini')}</button><button class="dtr">${showT?u('Sembunyikan transkrip'):u('Tampilkan transkrip')}</button></div>
    ${showT?`<div class="pass" style="margin:6px 0">${it.lines.map(l=>`<div><b>${l[0]}:</b> ${esc(l[1])}</div>`).join('')}</div>`:(can?'':'<div class="warn">'+u('Buka transkrip untuk membaca percakapannya.')+'</div>')}
    <div class="stem" style="margin-top:8px"><b>${G(it.q)}</b></div>
    <div class="opts">${it.o.map((t,k)=>`<button class="opt ${picked>=0?(k===it.a?'ok':(k===picked?'bad':'')):''}" ${picked>=0?'disabled':''} data-k="${k}"><b>${'ABCD'[k]}</b><span>${G(t)}</span></button>`).join('')}</div>
    ${picked>=0?`<div class="fb ${picked===it.a?'ok':'bad'}"><b>${picked===it.a?u('Benar!'):u('Belum tepat.')}</b> ${G(it.why||'')}</div><div class="nav2"><span></span><button class="btn-pri dnx">${i<items.length-1?u('Berikutnya →'):u('Ulangi dari awal')}</button></div>`:''}`;
  }
  box.addEventListener('click',e=>{
    if(e.target.closest('.dpl')){if(can)speak(items[i].lines);return}
    if(e.target.closest('.dtr')){showT=!showT;draw();return}
    const o=e.target.closest('.opt');if(o&&picked<0){picked=+o.dataset.k;draw();return}
    if(e.target.closest('.dnx')){try{speechSynthesis.cancel()}catch(x){}i=i<items.length-1?i+1:0;picked=-1;showT=false;draw()}
  });
  draw();
};
