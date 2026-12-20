/* ===== detektif ===== */
function parseSeq(s){
  s=s.replace(/[−–]/g,'-').trim();
  const toks=s.split(/[\s,;]+/).filter(Boolean);
  const nums=toks.map(Number);
  if(toks.length&&nums.every(n=>isFinite(n)))return{type:'num',a:nums};
  if(toks.length&&toks.every(t=>/^[A-Za-z]$/.test(t)))return{type:'let',a:toks.map(t=>t.toUpperCase().charCodeAt(0)-64),raw:toks};
  return null;
}
const diffs=x=>x.slice(1).map((v,i)=>v-x[i]);
const allEq=x=>x.length>0&&x.every(v=>v===x[0]);
const isAP=x=>x.length>=3&&allEq(diffs(x));
const sg=v=>(v>=0?'+':'−')+Math.abs(v);
const fmtn=n=>Number.isInteger(n)?String(n):String(Math.round(n*100)/100);
function rules(a){
  const n=a.length,R=[];
  const d1=diffs(a);
  // jumlah dua suku
  if(n>=5&&a.slice(2).every((v,i)=>v===a[i]+a[i+1]))
    R.push({k:'fib',name:'Jumlah dua suku sebelumnya (Fibonacci)',why:'Setiap suku = dua suku sebelumnya dijumlahkan.',step:x=>x[x.length-1]+x[x.length-2]});
  // selisih tetap
  if(n>=3&&allEq(d1))
    R.push({k:'ap',name:'Selisih tetap '+sg(d1[0]),why:'Semua selisih antar suku sama, jadi ini barisan aritmetika.',step:x=>x[x.length-1]+d1[0]});
  // rasio tetap
  if(n>=3&&a.every(v=>v!==0)&&a.slice(1).every((v,i)=>v*a[0]===a[1]*a[i])&&a[1]!==a[0]){
    const r=a[1]/a[0];R.push({k:'gp',name:'Rasio tetap ×'+fmtn(r),why:'Setiap suku = suku sebelumnya dikali '+fmtn(r)+' (barisan geometri).',step:x=>x[x.length-1]*r});
  }
  // selisih bertingkat
  const d2=diffs(d1);
  if(n>=4&&allEq(d2)&&d2[0]!==0)
    R.push({k:'d2',name:'Selisih bertingkat (selisihnya berubah '+sg(d2[0])+' tiap langkah)',why:'Selisih antar suku membentuk barisan aritmetika.',step:x=>{const dd=diffs(x);return x[x.length-1]+dd[dd.length-1]+d2[0]}});
  // selisih bergantian a,b
  if(d1.length>=4&&d1[0]!==d1[1]&&d1.every((v,i)=>v===d1[i%2]))
    R.push({k:'alt',name:'Selisih bergantian '+sg(d1[0])+' dan '+sg(d1[1]),why:'Selisihnya berulang tiap dua langkah.',step:x=>{const dd=diffs(x);return x[x.length-1]+d1[dd.length%2]}});
  // dua barisan bergantian
  if(n>=6){
    const O=a.filter((_,i)=>i%2===0),E=a.filter((_,i)=>i%2===1);
    if(isAP(O)&&isAP(E))
      R.push({k:'alt2',name:'Dua barisan bergantian',why:'Posisi ganjil: '+O.join(', ')+' (beda '+fmtn(O[1]-O[0])+'). Posisi genap: '+E.join(', ')+' (beda '+fmtn(E[1]-E[0])+').',step:x=>{const i=x.length,s=x.filter((_,j)=>j%2===i%2);return s[s.length-1]+(s[1]-s[0])}});
  }
  // angka tetap tiap 3 suku
  if(n>=7){
    const C=a.filter((_,i)=>i%3===0),Rest=a.filter((_,i)=>i%3!==0);
    if(allEq(C)&&isAP(Rest)&&C.length>=2)
      R.push({k:'tri',name:'Angka '+C[0]+' berulang tiap 3 suku, sisanya barisan tersendiri',why:'Angka di luar '+C[0]+': '+Rest.join(', ')+' (beda '+fmtn(Rest[1]-Rest[0])+').',step:x=>{const i=x.length;if(i%3===0)return C[0];const r=x.filter((_,j)=>j%3!==0);return r[r.length-1]+(r[1]-r[0])}});
  }
  // kali m ± c
  for(let m=2;m<=9;m++){
    const r=a.slice(1).map((v,i)=>v-m*a[i]);
    if(r.length>=3&&allEq(r)&&r[0]!==0)
      R.push({k:'mul',name:'×'+m+' '+sg(r[0])+' tiap langkah',why:'Setiap suku = suku sebelumnya ×'+m+(r[0]>0?' ditambah ':' dikurangi ')+Math.abs(r[0])+'.',step:x=>x[x.length-1]*m+r[0]});
    if(r.length>=3&&r[0]!==0&&r.every((v,i)=>v===(i%2?-r[0]:r[0])))
      R.push({k:'mulalt',name:'×'+m+', lalu + dan − bergantian ('+Math.abs(r[0])+')',why:'Kali '+m+' lalu '+(r[0]>0?'tambah':'kurang')+' '+Math.abs(r[0])+', langkah berikutnya sebaliknya.',step:x=>x[x.length-1]*m+r[0]*((x.length-1)%2?-1:1)});
  }
  // kali (s+i) ± 1
  for(let s=1;s<=5;s++){
    const r=a.slice(1).map((v,i)=>v-(s+i)*a[i]);
    if(r.length>=3&&r[0]!==0&&r.every((v,i)=>v===(i%2?-r[0]:r[0]))&&Math.abs(r[0])<=3)
      R.push({k:'mulinc',name:'Pengali naik: ×'+s+', ×'+(s+1)+', ×'+(s+2)+'… dengan ± bergantian',why:'Pengalinya bertambah 1 tiap langkah, dan penambahnya bergantian + dan −.',step:x=>x[x.length-1]*(s+x.length-1)+r[0]*((x.length-1)%2?-1:1)});
  }
  // pangkat
  for(const p of [2,3])for(let b=1;b<=20;b++){
    const c=a[0]-Math.pow(b,p);
    if(Math.abs(c)<=150&&a.every((v,i)=>v===Math.pow(b+i,p)+c)&&n>=4)
      R.push({k:'pow',name:'Pola n'+(p===2?'²':'³')+(c===0?'':(c>0?' + ':' − ')+Math.abs(c)),why:'Suku ke-i = ('+b+' + i)'+(p===2?'²':'³')+(c===0?'':(c>0?' + ':' − ')+Math.abs(c))+'.',step:x=>Math.pow(b+x.length,p)+c});
    const c2=a[0]+Math.pow(b,p);
    if(Math.abs(c2)<=1000&&n>=4&&a.every((v,i)=>v===c2-Math.pow(b+i,p)))
      R.push({k:'pow2',name:'Pola '+c2+' − n'+(p===2?'²':'³'),why:'Suku ke-i = '+c2+' − ('+b+' + i)'+(p===2?'²':'³')+'.',step:x=>c2-Math.pow(b+x.length,p)});
  }
  // dua selisih bergantian yang masing-masing aritmetika
  if(d1.length>=6){
    const O=d1.filter((_,i)=>i%2===0),E=d1.filter((_,i)=>i%2===1);
    if(isAP(O)&&isAP(E)&&!(allEq(O)&&allEq(E)))
      R.push({k:'altd',name:'Dua deret selisih bergantian (selisih ganjil '+sg(O[1]-O[0])+' tiap kali, selisih genap '+sg(E[1]-E[0])+' tiap kali)',why:'Selisih ke-1, 3, 5… membentuk satu barisan, selisih ke-2, 4, 6… membentuk barisan lain.',step:x=>{const dd=diffs(x),i=dd.length,s=dd.filter((_,j)=>j%2===i%2);return x[x.length-1]+s[s.length-1]+(s[1]-s[0])}});
  }
  return R;
}
function analyze(text){
  const P=parseSeq(text);
  if(!P||P.a.length<4)return'<div class="fb bad">Masukkan minimal 4 angka (atau 4 huruf) dipisah koma atau spasi.</div>';
  const a=P.a,d1=diffs(a),d2=diffs(d1);
  const row=(l,v,cls)=>`<div class="drow"><label>${l}</label><div class="seq">${v.map(x=>`<span class="${cls||''}">${x}</span>`).join('')}</div></div>`;
  let h='<div class="box" style="background:#fff;border:1px solid var(--line)">';
  if(P.type==='let')h+=row('Huruf',P.raw)+row('Posisi',a);else h+=row('Angka',a);
  h+=row('Selisih',d1.map(v=>v>0?'+'+v:String(v).replace('-','−')),'hi');
  if(d1.length>=2)h+=row('Selisih²',d2.map(v=>v>0?'+'+v:String(v).replace('-','−')),'hi');
  if(a.every(v=>v!==0))h+=row('Rasio',a.slice(1).map((v,i)=>fmtn(v/a[i])));
  h+=row('Posisi ganjil',a.filter((_,i)=>i%2===0))+row('Posisi genap',a.filter((_,i)=>i%2===1));
  h+='</div>';
  const R=rules(a);
  if(!R.length){h+='<div class="find"><h4>Belum ketemu aturan otomatis</h4>Coba langkah 4 manual (pisah ganjil dan genap) atau cari pola dua-langkah. Alat ini hanya mengenali pola yang kita pelajari di bab ini.</div>';return h}
  R.slice(0,3).forEach((r,i)=>{
    let x=a.slice(),nx=[];for(let k=0;k<2;k++){const v=r.step(x);nx.push(v);x.push(v)}
    const show=P.type==='let'?nx.map(v=>(v>=1&&v<=26&&Number.isInteger(v))?String.fromCharCode(64+v)+' ('+v+')':String(v)):nx.map(fmtn);
    h+=`<div class="find ${i===0?'top':''}"><h4>${i===0?'Dugaan terkuat: ':'Kemungkinan lain: '}${r.name}</h4>${r.why}<br>Suku berikutnya: <b class="mono">${show[0]}</b>, lalu <b class="mono">${show[1]}</b></div>`;
  });
  return h;
}
W.detective=function(el){
  const pre=[['31, 29, 24, 22, 17'],['-1, 0, 2, 5, 9, 14'],['3, 4, 7, 11, 18, 29, 47'],['21, 9, 21, 11, 21, 13'],['1, 4, 11, 34, 101'],['7, 26, 63, 124, 215, 342'],['A, A, D, E, G, I, J'],['0, 5, 7, 18, 22, 39, 45, 68']];
  el.querySelector('.det-pre').innerHTML=pre.map(([s])=>`<button data-s="${s}">${s}</button>`).join('');
  const go=()=>{el.querySelector('.det-out').innerHTML=analyze(el.querySelector('.det-in').value)};
  el.querySelector('.det-go').onclick=go;
  el.querySelector('.det-in').addEventListener('keydown',e=>{if(e.key==='Enter')go()});
  el.querySelector('.det-pre').onclick=e=>{const b=e.target.closest('button');if(!b)return;el.querySelector('.det-in').value=b.dataset.s;go()};
  go();
};


WH.detective=b=>`<input type="text" class="det-in" value="31, 29, 24, 22, 17" autocomplete="off" aria-label="Deret angka atau huruf"><div class="tools"><button class="btn-pri det-go">Bedah!</button><span style="color:var(--mute);font-size:13px">atau coba soal asli:</span></div><div class="presets det-pre"></div><div class="det-out"></div>`;
