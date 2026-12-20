/* ===== widget: persamaan kuadrat ax²+bx+c ===== */
WH.kuadrat=b=>`<div class="kd">
 <div class="tools"><span><b>a</b></span><input type="number" class="ka" value="1" step="any" style="flex:1;min-width:0;font-family:inherit"><span><b>b</b></span><input type="number" class="kb" value="-3" step="any" style="flex:1;min-width:0;font-family:inherit"><span><b>c</b></span><input type="number" class="kc" value="-6" step="any" style="flex:1;min-width:0;font-family:inherit"></div>
 <div class="kd-out"></div></div>`;
W.kuadrat=function(el){
  const $q=s=>el.querySelector(s);
  const n=x=>{const r=Math.round(x*10000)/10000;return String(r).replace('.',',')};
  const sg=(x,first)=>{const a=Math.abs(x);return (first?(x<0?'−':''):(x<0?' − ':' + '))+(a===1?'':n(a))};
  function run(){
    const a=parseFloat($q('.ka').value)||0,b=parseFloat($q('.kb').value)||0,c=parseFloat($q('.kc').value)||0;
    if(a===0){$q('.kd-out').innerHTML='<div class="fb bad">Kalau a = 0 persamaannya bukan kuadrat lagi (linear).</div>';return}
    const D=b*b-4*a*c;
    let h=`<div class="box k-intuisi"><b class="t">Persamaan</b>${sg(a,1)}x² ${b<0?'−':'+'} ${n(Math.abs(b))}x ${c<0?'−':'+'} ${n(Math.abs(c))} = 0</div>`;
    h+=`<div class="tbl"><table><tbody><tr><td>Diskriminan D = b² − 4ac</td><td><b>${n(D)}</b></td></tr>`;
    h+=`<tr><td>Jumlah akar (−b/a)</td><td><b>${n(-b/a)}</b></td></tr><tr><td>Hasil kali akar (c/a)</td><td><b>${n(c/a)}</b></td></tr>`;
    const vx=-b/a/2,vy=a*vx*vx+b*vx+c;
    h+=`<tr><td>Titik puncak</td><td><b>(${n(vx)} ; ${n(vy)})</b></td></tr></tbody></table></div>`;
    let r1,r2;
    if(D>0){r1=(-b-Math.sqrt(D))/(2*a);r2=(-b+Math.sqrt(D))/(2*a);h+=`<div class="fb ok">D &gt; 0: <b>dua akar real berbeda</b>: x = ${n(r1)} dan x = ${n(r2)}.</div>`}
    else if(D===0){r1=r2=-b/(2*a);h+=`<div class="fb info">D = 0: <b>satu akar kembar</b>: x = ${n(r1)}. Parabola menyentuh sumbu x.</div>`}
    else h+=`<div class="fb bad">D &lt; 0: <b>tidak ada akar real</b>. Parabola tidak memotong sumbu x.</div>`;
    h+=`<div class="fb info" style="margin-top:6px">Parabola terbuka ke <b>${a>0?'atas (nilai minimum)':'bawah (nilai maksimum)'}</b>.</div>`;
    // svg
    const lo=Math.min(vx,r1??vx,r2??vx)-2,hi=Math.max(vx,r1??vx,r2??vx)+2;
    const pts=[];for(let i=0;i<=60;i++){const x=lo+(hi-lo)*i/60;pts.push([x,a*x*x+b*x+c])}
    const ys=pts.map(p=>p[1]);let y0=Math.min(0,...ys),y1=Math.max(0,...ys);const pad=(y1-y0)*0.08||1;y0-=pad;y1+=pad;
    const X=x=>10+(x-lo)/(hi-lo)*280,Y=y=>130-(y-y0)/(y1-y0)*120;
    let d=pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(' ');
    let svg=`<svg viewBox="0 0 300 140" style="width:100%;max-width:340px;background:#fff;border:1px solid var(--line);border-radius:12px">`;
    if(lo<0&&hi>0)svg+=`<line x1="${X(0)}" y1="4" x2="${X(0)}" y2="136" stroke="#ccc"/>`;
    svg+=`<line x1="4" y1="${Y(0)}" x2="296" y2="${Y(0)}" stroke="#999"/><path d="${d}" fill="none" stroke="#E8830C" stroke-width="2.5"/>`;
    [r1,r2].forEach(r=>{if(r!==undefined)svg+=`<circle cx="${X(r)}" cy="${Y(0)}" r="4" fill="#2F6FDE"/>`});
    svg+=`<circle cx="${X(vx)}" cy="${Y(vy)}" r="4" fill="#1E9E5A"/></svg><div style="font-size:12.5px;color:var(--mute)"><span style="color:#2F6FDE">●</span> akar &nbsp; <span style="color:#1E9E5A">●</span> puncak</div>`;
    $q('.kd-out').innerHTML=h+svg;
  }
  el.addEventListener('input',run);run();
};
