/* ===== widget: stat (kalkulator statistik data tunggal) ===== */
WH.stat=b=>`<div class="stt"><div class="tools"><b>Data</b><input type="text" class="sd" value="${(b.def||'85, 90, 75, 90, 70, 85, 75, 70')}" style="flex:1;min-width:200px;font-family:inherit;padding:8px;border:1.5px solid var(--line);border-radius:10px"></div><div class="stt-out"></div></div>`;
W.stat=function(el){
  const $q=s=>el.querySelector(s);
  const n=x=>(Math.round(x*1000)/1000).toString().replace('.',',');
  const med=a=>{const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
  function run(){
    const raw=$q('.sd').value.replace(/,/g,' ').split(/\s+/).filter(Boolean).map(x=>parseFloat(x.replace(',','.'))).filter(x=>!isNaN(x));
    const out=$q('.stt-out');
    if(raw.length<2){out.innerHTML='<div class="fb info">Isi minimal dua angka, pisahkan dengan koma atau spasi.</div>';return}
    const a=[...raw].sort((x,y)=>x-y),N=a.length,sum=a.reduce((s,x)=>s+x,0),mean=sum/N;
    const cnt={};a.forEach(x=>cnt[x]=(cnt[x]||0)+1);const mx=Math.max(...Object.values(cnt));
    const modes=mx>1?Object.keys(cnt).filter(k=>cnt[k]===mx).map(Number):[];
    const h=N>>1,lower=a.slice(0,h),upper=a.slice(N%2?h+1:h);
    const q1=med(lower),q2=med(a),q3=med(upper);
    const mi=N%2?[h]:[h-1,h];
    const chips=a.map((x,i)=>`<span style="display:inline-block;padding:3px 8px;margin:2px;border-radius:8px;border:1.5px solid ${mi.includes(i)?'#E8830C':'var(--line)'};background:${mi.includes(i)?'#FFE8C2':'#fff'};font-weight:${mi.includes(i)?'700':'500'}">${n(x)}</span>`).join('');
    out.innerHTML=`<div style="margin:6px 0">Data terurut (yang tengah ditandai):<br>${chips}</div>
    <div class="tbl"><table><thead><tr><th>Ukuran</th><th>Nilai</th><th>Cara</th></tr></thead><tbody>
    <tr><td>Banyak data</td><td><b>${N}</b></td><td></td></tr>
    <tr><td>Jumlah</td><td><b>${n(sum)}</b></td><td></td></tr>
    <tr><td>Rata-rata</td><td><b>${n(mean)}</b></td><td>jumlah ÷ banyak</td></tr>
    <tr><td>Median</td><td><b>${n(q2)}</b></td><td>${N%2?'data tengah':'rata-rata dua data tengah'}</td></tr>
    <tr><td>Modus</td><td><b>${modes.length?modes.map(n).join(', '):'tidak ada'}</b></td><td>paling sering muncul</td></tr>
    <tr><td>Jangkauan</td><td><b>${n(a[N-1]-a[0])}</b></td><td>terbesar − terkecil</td></tr>
    <tr><td>Kuartil bawah Q1</td><td><b>${n(q1)}</b></td><td>median separuh bawah</td></tr>
    <tr><td>Kuartil atas Q3</td><td><b>${n(q3)}</b></td><td>median separuh atas</td></tr>
    <tr><td>Jangkauan antar kuartil</td><td><b>${n(q3-q1)}</b></td><td>Q3 − Q1</td></tr></tbody></table></div>`;
  }
  el.addEventListener('input',run);run();
};
