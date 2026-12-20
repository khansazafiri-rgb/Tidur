/* ===== widget: banding (uji dua besaran A dan B untuk banyak nilai x) ===== */
WH.banding=b=>`<div class="bdg"><div class="tools"><b>A =</b><input class="ba" value="${b.a||'1/x + x'}" style="flex:1;min-width:110px;font-family:inherit;padding:7px;border:1.5px solid var(--line);border-radius:10px"><b>B =</b><input class="bb" value="${b.b||'2'}" style="flex:1;min-width:80px;font-family:inherit;padding:7px;border:1.5px solid var(--line);border-radius:10px"></div>
<div class="tools"><b>x dari</b><input type="number" class="bl" value="${b.lo!=null?b.lo:0.1}" step="any" style="width:80px;font-family:inherit;padding:7px;border:1.5px solid var(--line);border-radius:10px"><b>sampai</b><input type="number" class="bh" value="${b.hi!=null?b.hi:5}" step="any" style="width:80px;font-family:inherit;padding:7px;border:1.5px solid var(--line);border-radius:10px"></div><div class="bdg-out"></div></div>`;
W.banding=function(el){
  const $q=s=>el.querySelector(s);
  const ok=s=>/^[0-9x+\-*\/().^ ]+$/.test(s);
  const mk=s=>{if(!ok(s))return null;try{return new Function('x','return ('+s.replace(/\^/g,'**').replace(/(\d)\s*x/g,'$1*x')+')')}catch(e){return null}};
  function run(){
    const fa=mk($q('.ba').value),fb=mk($q('.bb').value),lo=parseFloat($q('.bl').value),hi=parseFloat($q('.bh').value),out=$q('.bdg-out');
    if(!fa||!fb||isNaN(lo)||isNaN(hi)||lo>=hi){out.innerHTML='<div class="fb info">Tulis rumus dengan x, misalnya <b>x^2</b>, <b>1/x + x</b>, <b>2x + 3</b>. Pastikan "dari" lebih kecil dari "sampai".</div>';return}
    let gt=0,lt=0,eq=0,ex=[],N=60;
    for(let i=0;i<=N;i++){const x=lo+(hi-lo)*i/N;let A,B;try{A=fa(x);B=fb(x)}catch(e){continue}
      if(!isFinite(A)||!isFinite(B))continue;
      const d=A-B;if(Math.abs(d)<1e-9){eq++;if(ex.length<9&&!ex.some(e=>e[2]==='='))ex.push([x,A,'=',B])}
      else if(d>0){gt++;if(!ex.some(e=>e[2]==='>'))ex.push([x,A,'>',B])}
      else{lt++;if(!ex.some(e=>e[2]==='<'))ex.push([x,A,'<',B])}}
    const kinds=(gt>0)+(lt>0)+(eq>0);
    let v;
    if(kinds>1)v='<b>Tidak dapat ditentukan.</b> Hubungannya berubah tergantung nilai x.';
    else if(gt)v='<b>A &gt; B</b> untuk semua x yang diuji.';
    else if(lt)v='<b>A &lt; B</b> untuk semua x yang diuji.';
    else v='<b>A = B</b> untuk semua x yang diuji.';
    const f=x=>(Math.round(x*1000)/1000).toString().replace('.',',');
    out.innerHTML=`<div class="fb ${kinds>1?'bad':'ok'}">${v}<br><small>Dari 61 titik uji: A &gt; B di ${gt}, A &lt; B di ${lt}, sama di ${eq}.</small></div>`+(ex.length?`<div class="tbl"><table><thead><tr><th>x</th><th>A</th><th></th><th>B</th></tr></thead><tbody>${ex.map(e=>`<tr><td>${f(e[0])}</td><td>${f(e[1])}</td><td><b>${e[2]}</b></td><td>${f(e[3])}</td></tr>`).join('')}</tbody></table></div>`:'')+`<div class="fb info"><small>Ini hanya pengujian contoh. Kalau semua titik searah, kamu tetap harus <b>membuktikan</b> dengan aljabar. Kalau ada satu saja yang berbeda arah, jawabannya pasti "tidak dapat ditentukan".</small></div>`;
  }
  el.addEventListener('input',run);run();
};
