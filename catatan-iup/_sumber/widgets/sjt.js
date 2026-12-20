/* ===== widget: sjt (latihan SJT dengan skor ala UKFPO) ===== */
WH.sjt=b=>`<div class="sjt-w" data-j="${encodeURIComponent(JSON.stringify(b.items||[]))}">
<div class="tools"><b>Jenis</b><select class="sj-f" style="font-family:inherit;padding:7px;border-radius:10px;border:1.5px solid var(--line)"><option value="a">Semua (urutkan dan pilih tiga)</option><option value="r">Hanya mengurutkan 5 tindakan</option><option value="s">Hanya memilih 3 dari 8</option></select><button type="button" class="sj-sh" style="padding:7px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">Acak urutan soal</button></div>
<div class="sj-sc" style="margin:6px 0;font-weight:700"></div><div class="sj-card"></div></div>`;
W.sjt=function(el){
  const root=el.querySelector('.sjt-w');
  const all=JSON.parse(decodeURIComponent(root.dataset.j));
  const $q=s=>root.querySelector(s);
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let list=[],i=0,pick=[],tot=0,max=0,done={};
  function build(){const f=$q('.sj-f').value;list=all.filter(x=>f==='a'||x.t===f);i=0;pick=[];render()}
  function score(){const x=list[i];const s=$q('.sj-sc');s.textContent=max?`Skor kamu: ${tot} dari ${max} (${Math.round(100*tot/max)}%) · soal ${i+1} dari ${list.length}`:`Soal ${i+1} dari ${list.length}`}
  function render(){
    const x=list[i];if(!x){$q('.sj-card').innerHTML='<div class="fb info">Tidak ada soal.</div>';return}
    score();
    const r=x.t==='r',L=x.keys;
    const ins=r?(x.imp?'Urutkan dari yang PALING penting (1) sampai yang PALING TIDAK penting (5).':'Ketuk tindakan dari yang PALING tepat (1) sampai yang PALING TIDAK tepat (5).'):'Pilih TEPAT TIGA tindakan yang paling tepat, lalu tekan Periksa.';
    const fin=done[i];
    $q('.sj-card').innerHTML=`<div style="border:1.5px solid var(--line);border-radius:14px;padding:12px;background:#fff"><div style="margin-bottom:8px">${esc(x.stem)}</div><div style="font-weight:700;color:var(--mute);margin-bottom:6px">${ins}</div>
    <div class="sj-o">${x.opts.map((o,k)=>`<button type="button" class="sj-b" data-k="${L[k]}" style="display:flex;gap:8px;align-items:flex-start;text-align:left;width:100%;margin:5px 0;padding:9px 11px;border:1.5px solid var(--line);border-radius:12px;background:#FFFBF2;font:inherit;cursor:pointer"><b class="sj-n" style="flex:none;min-width:26px;height:26px;border-radius:8px;background:#FFE8C2;display:grid;place-items:center;font-size:13px">${L[k]}</b><span>${esc(o)}</span></button>`).join('')}</div>
    <div class="tools" style="margin-top:6px"><button type="button" class="sj-ck" style="padding:8px 14px;border-radius:10px;border:0;background:#E8830C;color:#fff;font:inherit;font-weight:700;cursor:pointer;${r?'display:none':''}">Periksa</button><button type="button" class="sj-rs" style="padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">Ulangi soal</button><button type="button" class="sj-pv" style="padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">← Sebelumnya</button><button type="button" class="sj-nx" style="padding:8px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;font:inherit;cursor:pointer">Berikutnya →</button></div><div class="sj-fb"></div></div>`;
    pick=[];if(fin)reveal(true);
  }
  function mark(){const x=list[i];root.querySelectorAll('.sj-b').forEach(b=>{const n=pick.indexOf(b.dataset.k);const bd=b.querySelector('.sj-n');if(n>=0){bd.textContent=x.t==='r'?(n+1):'✓';bd.style.background='#E8830C';bd.style.color='#fff';b.style.borderColor='#E8830C'}else{bd.textContent=b.dataset.k;bd.style.background='#FFE8C2';bd.style.color='';b.style.borderColor=''}})}
  function reveal(again){
    const x=list[i],r=x.t==='r';let pts=0,mx=r?20:12,html='';
    if(again&&done[i]){pick=[...done[i].pick];mark()}
    if(r){
      x.ans.forEach((k,ideal)=>{const ap=pick.indexOf(k);const p=pick.length?4-Math.abs(ideal-ap):0;pts+=p});
      html=`<div class="tbl"><table><thead><tr><th>Urutan kunci</th><th>Tindakan</th><th>Urutanmu</th><th>Poin</th></tr></thead><tbody>${x.ans.map((k,ideal)=>{const ap=pick.indexOf(k);const p=4-Math.abs(ideal-ap);return `<tr><td><b>${ideal+1}. ${k}</b></td><td>${esc(x.opts[x.keys.indexOf(k)])}</td><td>${ap+1}</td><td><b>${p}</b></td></tr>`}).join('')}</tbody></table></div>`;
    }else{
      pick.forEach(k=>{if(x.ans.includes(k))pts+=4});
      html=`<div>Kuncinya: <b>${x.ans.join(', ')}</b>. Pilihanmu: <b>${pick.join(', ')||'(kosong)'}</b>.</div>`;
    }
    if(!again){tot+=pts;max+=mx;done[i]={pts,pick:[...pick]}}
    $q('.sj-fb').innerHTML=`<div class="fb ${pts>=mx*0.75?'ok':'info'}"><b>Skor soal ini: ${pts} dari ${mx}.</b> ${html}<div style="margin-top:6px">${esc(x.e)}</div></div>`;
    score();
  }
  root.addEventListener('click',e=>{
    const x=list[i];if(!x)return;
    if(e.target.closest('.sj-sh')){list=[...list].sort(()=>Math.random()-.5);i=0;render();return}
    if(e.target.closest('.sj-nx')){if(i<list.length-1){i++;render()}return}
    if(e.target.closest('.sj-pv')){if(i>0){i--;render()}return}
    if(e.target.closest('.sj-rs')){if(!done[i]){pick=[];mark();$q('.sj-fb').innerHTML=''}return}
    if(e.target.closest('.sj-ck')){if(done[i])return;if(pick.length!==3){$q('.sj-fb').innerHTML='<div class="fb info">Pilih tepat tiga tindakan dulu.</div>';return}reveal();return}
    const bt=e.target.closest('.sj-b');
    if(bt&&!done[i]){const k=bt.dataset.k;const n=pick.indexOf(k);
      if(x.t==='r'){if(n>=0)return;pick.push(k);mark();if(pick.length===x.opts.length)reveal()}
      else{if(n>=0)pick.splice(n,1);else if(pick.length<3)pick.push(k);mark()}}
  });
  $q('.sj-f').addEventListener('change',build);
  build();
};
