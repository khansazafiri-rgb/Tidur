/* ===== widget: rantai persen (maju dan mundur) ===== */
WH.persen=b=>{
  const row=(i,t,p)=>`<div class="tools" style="margin:3px 0" data-i="${i}"><b style="min-width:70px">Langkah ${i+1}</b><select class="pt" style="flex:1 1 30%;min-width:0"><option value="up" ${t==='up'?'selected':''}>naik</option><option value="down" ${t==='down'?'selected':''}>turun</option></select><input type="number" class="pp" value="${p}" min="0" step="any" style="flex:1 1 20%;min-width:0;font-family:inherit"><span>%</span></div>`;
  return `<div class="pcn">
   <div class="tools"><b>Mode</b><select class="pm" style="flex:1"><option value="f">Maju: dari nilai awal ke nilai akhir</option><option value="r">Mundur: dari nilai akhir ke nilai awal</option></select></div>
   <div class="tools"><b class="plab">Nilai awal</b><input type="number" class="pv" value="800000" step="any" style="flex:1;font-family:inherit"></div>
   ${row(0,'up',25)}${row(1,'down',20)}${row(2,'up',0)}
   <div class="pout"></div></div>`;
};
W.persen=function(el){
  const $q=s=>el.querySelector(s);
  const fmtN=x=>(Math.round(x*100)/100).toLocaleString('id-ID',{maximumFractionDigits:2});
  function run(){
    const mode=$q('.pm').value, v=parseFloat($q('.pv').value)||0;
    $q('.plab').textContent=mode==='f'?'Nilai awal':'Nilai akhir';
    const steps=[0,1,2].map(i=>{const r=el.querySelector(`[data-i="${i}"]`);return {t:r.querySelector('.pt').value,p:parseFloat(r.querySelector('.pp').value)||0}}).filter(s=>s.p>0);
    const fac=s=>s.t==='up'?1+s.p/100:1-s.p/100;
    let rows=[],cur=v,total=1;
    if(mode==='f'){
      rows.push({lab:'Awal',val:cur,note:''});
      steps.forEach((s,i)=>{const f=fac(s);cur*=f;total*=f;rows.push({lab:'Langkah '+(i+1),val:cur,note:`× ${Math.round(f*10000)/10000} (${s.t==='up'?'naik':'turun'} ${s.p}%)`})});
    }else{
      rows.push({lab:'Akhir',val:cur,note:''});
      steps.slice().reverse().forEach((s,i)=>{const f=fac(s);cur/=f;total*=f;rows.push({lab:'Mundur '+(steps.length-i),val:cur,note:`÷ ${Math.round(f*10000)/10000} (kebalikan dari ${s.t==='up'?'naik':'turun'} ${s.p}%)`})});
    }
    const mx=Math.max(...rows.map(r=>r.val),1);
    let h='<div style="margin-top:8px">'+rows.map(r=>`<div style="margin:5px 0"><div style="display:flex;justify-content:space-between;font-size:13.5px"><b>${r.lab}</b><span>${fmtN(r.val)}</span></div><div style="background:#EFE5D2;border-radius:6px;height:12px"><div style="width:${Math.max(2,r.val/mx*100)}%;height:12px;border-radius:6px;background:${r.lab.startsWith('Mundur')?'#2F6FDE':'#E8830C'}"></div></div>${r.note?`<div style="font-size:12.5px;color:var(--mute)">${r.note}</div>`:''}</div>`).join('')+'</div>';
    const net=(total-1)*100;
    h+=`<div class="fb info">Faktor gabungan <b>${Math.round(total*10000)/10000}</b>. ${mode==='f'?`Perubahan bersih: <b>${net>=0?'+':''}${fmtN(net)}%</b> dari nilai awal.`:`Nilai awal = nilai akhir ÷ ${Math.round(total*10000)/10000}.`}</div>`;
    if(mode==='f'&&steps.length>=2&&Math.abs(net)>1e-9)h+='<div class="fb bad" style="margin-top:6px">Perhatikan: naik dan turun dengan persen yang sama tidak mengembalikan nilai awal, karena persen kedua dihitung dari nilai yang <b>sudah berubah</b>.</div>';
    $q('.pout').innerHTML=h;
  }
  el.addEventListener('input',run);el.addEventListener('change',run);run();
};
