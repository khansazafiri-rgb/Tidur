/* ===== widget: pemeriksa silogisme ===== */
WH.syllo=b=>{
  const forms=[['all','Semua {X} adalah {Y}'],['none','Tidak ada {X} yang {Y}'],['some','Sebagian {X} adalah {Y}'],['somenot','Sebagian {X} bukan {Y}']];
  const fo=forms.map(([k,t])=>`<option value="${k}">${t.replace('{X}','…').replace('{Y}','…')}</option>`).join('');
  const sel=(cls,v)=>`<select class="${cls}" aria-label="${cls}">${'012'.split('').map(i=>`<option value="${i}" ${+i===v?'selected':''}>${'ABC'[i]}</option>`).join('')}</select>`;
  const prem=(n,f,x,y)=>`<div class="tools" style="margin:4px 0"><b>Premis ${n}</b><select class="pf${n}">${forms.map(([k,t])=>`<option value="${k}" ${k===f?'selected':''}>${t.split('{X}')[0]}</option>`).join('')}</select>${sel('px'+n,x)}<span class="pmid${n}"></span>${sel('py'+n,y)}</div>`;
  return `<div class="syl">
   <div style="font-size:13.5px;color:var(--mute);margin-bottom:6px">Namai tiga kelompok:</div>
   <div class="tools"><input type="text" class="tn0" value="Dokter" style="width:30%;font-family:inherit"><input type="text" class="tn1" value="Pernah kuliah" style="width:30%;font-family:inherit"><input type="text" class="tn2" value="Suka kopi" style="width:30%;font-family:inherit"></div>
   ${prem(1,'all',0,1)}${prem(2,'some',1,2)}
   <label style="display:flex;gap:6px;align-items:center;font-size:14px;margin:6px 0"><input type="checkbox" class="imp" checked> Anggap tiap kelompok pasti ada anggotanya (gaya klasik UNAIR)</label>
   <div class="tools" style="margin:4px 0"><b>Uji kesimpulan</b><select class="cf">${forms.map(([k,t])=>`<option value="${k}">${t.split('{X}')[0]}</option>`).join('')}</select>${sel('cx',0)}<span class="cmid"></span>${sel('cy',2)}</div>
   <div class="syl-out"></div></div>`;
};
W.syllo=function(el){
  const $q=s=>el.querySelector(s);
  const forms={all:['Semua ',' adalah '],none:['Tidak ada ',' yang '],some:['Sebagian ',' adalah '],somenot:['Sebagian ',' bukan ']};
  const names=()=>[0,1,2].map(i=>($q('.tn'+i).value||'ABC'[i]).trim().slice(0,22));
  const stText=(f,x,y,N)=>forms[f][0]+N[x]+forms[f][1]+N[y];
  const ev=(f,x,y,reg)=>{
    if(f==='all')return !reg.some(r=>(r>>x&1)&&!(r>>y&1));
    if(f==='none')return !reg.some(r=>(r>>x&1)&&(r>>y&1));
    if(f==='some')return reg.some(r=>(r>>x&1)&&(r>>y&1));
    return reg.some(r=>(r>>x&1)&&!(r>>y&1));
  };
  const POS=[null,[55,52],[145,52],[100,50],[100,142],[78,102],[122,102],[100,84]];
  function run(){
    const N=names(),imp=$q('.imp').checked;
    [1,2].forEach(n=>{$q('.pmid'+n).textContent=forms[$q('.pf'+n).value][1].trim()});
    $q('.cmid').textContent=forms[$q('.cf').value][1].trim();
    const P=[1,2].map(n=>[$q('.pf'+n).value,+$q('.px'+n).value,+$q('.py'+n).value]);
    [0,1,2].forEach(i=>{el.querySelectorAll('select').forEach(s=>{if(/^p[xy]|^c[xy]/.test(s.className))s.options[i].textContent=N[i]})});
    const models=[];
    for(let mask=0;mask<256;mask++){
      const reg=[];for(let r=0;r<8;r++)if(mask>>r&1)reg.push(r);
      if(imp&&![0,1,2].every(i=>reg.some(r=>r>>i&1)))continue;
      if(P.every(([f,x,y])=>ev(f,x,y,reg)))models.push(reg);
    }
    let h=`<div class="box" style="background:#fff;border:1px solid var(--line)"><b>Premis:</b><br>1. ${stText(...P[0],N)}<br>2. ${stText(...P[1],N)}</div>`;
    if(!models.length){$q('.syl-out').innerHTML=h+'<div class="fb bad">Kedua premis tidak bisa benar bersamaan (saling bertentangan atau melanggar anggapan "pasti ada anggota").</div>';return}
    const cf=$q('.cf').value,cx=+$q('.cx').value,cy=+$q('.cy').value;
    const v=models.map(m=>ev(cf,cx,cy,m));
    const all=v.every(Boolean),none=v.every(x=>!x);
    const tag=all?'<span class="tag y">PASTI BENAR</span>':none?'<span class="tag n">PASTI SALAH</span>':'<span class="tag m">BELUM TENTU</span>';
    const why=all?'Berlaku di semua '+models.length+' kemungkinan gambar Venn.':none?'Tidak berlaku di satu pun dari '+models.length+' kemungkinan gambar.':'Berlaku di '+v.filter(Boolean).length+' dari '+models.length+' kemungkinan gambar, jadi belum bisa dipastikan.';
    h+=`<div class="fb ${all?'ok':none?'bad':'info'}">Kesimpulan: <b>${stText(cf,cx,cy,N)}</b> → ${tag}<br>${why}</div>`;
    // svg
    const mark=r=>{const ne=models.every(m=>!m.includes(r)),pr=models.every(m=>m.includes(r));return ne?['✕','#999']:pr?['●','#1E9E5A']:['?','#E8830C']};
    let svg=`<svg viewBox="0 0 200 175" style="width:100%;max-width:300px"><circle cx="75" cy="70" r="50" fill="rgba(217,58,58,.10)" stroke="#D96A6A" stroke-width="2"/><circle cx="125" cy="70" r="50" fill="rgba(47,111,222,.10)" stroke="#2F6FDE" stroke-width="2"/><circle cx="100" cy="113" r="50" fill="rgba(30,158,90,.10)" stroke="#1E9E5A" stroke-width="2"/>`;
    svg+=`<text x="30" y="22" font-size="9" fill="#A12B2B" font-weight="700">${N[0]}</text><text x="170" y="22" font-size="9" text-anchor="end" fill="#1F4FA8" font-weight="700">${N[1]}</text><text x="100" y="172" font-size="9" text-anchor="middle" fill="#126B3C" font-weight="700">${N[2]}</text>`;
    for(let r=1;r<8;r++){const [t,c]=mark(r);svg+=`<text x="${POS[r][0]}" y="${POS[r][1]+4}" font-size="14" text-anchor="middle" fill="${c}" font-weight="700">${t}</text>`}
    svg+='</svg>';
    h+=`<div class="vennbox">${svg}<div style="font-size:12.5px;color:var(--mute)"><span style="color:#1E9E5A">●</span> pasti ada isinya &nbsp; <span style="color:#999">✕</span> pasti kosong &nbsp; <span style="color:#E8830C">?</span> belum tentu</div></div>`;
    // daftar pasti benar
    const items=[];
    const seen=new Set();
    for(const f of ['all','none','some','somenot'])for(let x=0;x<3;x++)for(let y=0;y<3;y++){
      if(x===y)continue;
      if((f==='none'||f==='some')&&x>y)continue;
      if(models.every(m=>ev(f,x,y,m)))items.push(stText(f,x,y,N));
    }
    h+=`<div class="box k-cek"><b class="t">Semua kesimpulan yang PASTI benar dari kedua premis</b>${items.length?'<ul class="t">'+items.map(i=>`<li>${i}</li>`).join('')+'</ul>':'Tidak ada kesimpulan yang pasti.'}</div>`;
    $q('.syl-out').innerHTML=h;
  }
  el.addEventListener('change',run);el.addEventListener('input',run);
  run();
};
