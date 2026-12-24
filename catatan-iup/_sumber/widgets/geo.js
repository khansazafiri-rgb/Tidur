/* ===== widget: skala (panjang-luas-volume) dan jam ===== */
WH.skala=b=>`<div class="skl">
 <div class="tools"><b>Perbesaran panjang (k)</b><input type="range" class="sk" min="0.25" max="4" step="0.25" value="2" style="flex:1"><b class="skv">× 2</b></div>
 <div class="skl-out"></div></div>`;
W.skala=function(el){
  const $q=s=>el.querySelector(s);
  const n=x=>(Math.round(x*10000)/10000).toString().replace('.',',');
  function run(){
    const k=parseFloat($q('.sk').value);$q('.skv').textContent='× '+n(k);
    const s=36*k;
    let svg=`<svg viewBox="0 0 300 160" style="width:100%;max-width:340px;background:#fff;border:1px solid var(--line);border-radius:12px"><rect x="20" y="${140-36}" width="36" height="36" fill="#F6CE8D" stroke="#E8830C" stroke-width="2"/><text x="38" y="${140-36-5}" font-size="10" text-anchor="middle" fill="#555">1</text>`;
    const sw=Math.min(s,150),sh=Math.min(s,130);
    svg+=`<rect x="110" y="${140-sh}" width="${sw}" height="${sh}" fill="#CDEFD9" stroke="#1E9E5A" stroke-width="2"/><text x="${110+sw/2}" y="${140-sh-5}" font-size="10" text-anchor="middle" fill="#555">${n(k)}${s>150?' (digambar terpotong)':''}</text></svg>`;
    $q('.skl-out').innerHTML=svg+`<div class="tbl"><table><thead><tr><th>Besaran</th><th>Berubah menjadi</th><th>Alasan</th></tr></thead><tbody>
    <tr><td>Panjang</td><td><b>× ${n(k)}</b></td><td>k</td></tr>
    <tr><td>Luas</td><td><b>× ${n(k*k)}</b></td><td>k × k</td></tr>
    <tr><td>Volume</td><td><b>× ${n(k*k*k)}</b></td><td>k × k × k</td></tr></tbody></table></div>
    <div class="fb info">Contoh: kubus rusuk 4 cm dipotong jadi kubus 1 cm (k = ¼ per kubus). Jumlah kubus = 4³ = 64, jadi luas permukaan total jadi 64 × 6 = 384 dari 96 (naik 300%).</div>`;
  }
  el.addEventListener('input',run);run();
};
WH.jam=b=>`<div class="jm"><div class="tools"><b>Jam</b><input type="number" class="jh" min="1" max="12" value="4" style="width:70px;font-family:inherit"><b>Menit</b><input type="number" class="jmn" min="0" max="59" value="0" style="width:70px;font-family:inherit"></div><div class="jm-out"></div></div>`;
W.jam=function(el){
  const $q=s=>el.querySelector(s);
  function run(){
    const h=(parseInt($q('.jh').value)||12)%12,m=Math.min(59,Math.max(0,parseInt($q('.jmn').value)||0));
    const ah=h*30+m*0.5,am=m*6;let d=Math.abs(ah-am);if(d>180)d=360-d;
    const P=(deg,len)=>{const r=(deg-90)*Math.PI/180;return [100+len*Math.cos(r),100+len*Math.sin(r)]};
    const [hx,hy]=P(ah,48),[mx,my]=P(am,70);
    let svg=`<svg viewBox="0 0 200 200" style="width:100%;max-width:220px"><circle cx="100" cy="100" r="92" fill="#fff" stroke="#E8830C" stroke-width="3"/>`;
    for(let i=0;i<12;i++){const [x1,y1]=P(i*30,84),[x2,y2]=P(i*30,92);svg+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#555" stroke-width="2"/>`}
    svg+=`<line x1="100" y1="100" x2="${hx}" y2="${hy}" stroke="#2F6FDE" stroke-width="5" stroke-linecap="round"/><line x1="100" y1="100" x2="${mx}" y2="${my}" stroke="#D93A3A" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="100" r="4"/></svg>`;
    $q('.jm-out').innerHTML=svg+`<div class="fb info">Jarum jam (biru) di <b>${ah}°</b> dari angka 12, jarum menit (merah) di <b>${am}°</b>. Sudut terkecil di antara keduanya: <b>${d}°</b>.<br><small>Rumus: |30·jam − 5,5·menit| (ambil yang ≤ 180°). Jarum jam bergerak 0,5° per menit; jarum menit 6° per menit.</small></div>`;
  }
  el.addEventListener('input',run);run();
};
