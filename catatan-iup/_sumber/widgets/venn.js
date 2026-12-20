/* ===== widget: kalkulator diagram Venn (2 dan 3 himpunan) ===== */
WH.venn=b=>{
  const inp=(c,l,v)=>`<label style="display:flex;gap:4px;align-items:center;flex:1 1 30%;min-width:0"><b style="min-width:34px">${l}</b><input type="number" class="${c}" value="${v}" step="1" style="width:100%;min-width:0;font-family:inherit"></label>`;
  return `<div class="vn">
   <div class="tools"><b>Jumlah himpunan</b><select class="vk" style="flex:1"><option value="2">2 himpunan (A, B)</option><option value="3" selected>3 himpunan (A, B, C)</option></select></div>
   <div class="tools">${inp('vT','Total',60)}${inp('vA','n(A)',30)}${inp('vB','n(B)',25)}<span class="vcw">${inp('vC','n(C)',20)}</span></div>
   <div class="tools">${inp('vAB','A∩B',10)}<span class="vcw2" style="display:contents">${inp('vAC','A∩C',8)}${inp('vBC','B∩C',6)}${inp('vABC','A∩B∩C',3)}</span></div>
   <div style="font-size:12.5px;color:var(--mute);margin:2px 0 6px">Isi irisan lengkap (termasuk bagian yang juga masuk himpunan lain). Kosongkan Total kalau tidak diketahui.</div>
   <div class="vn-out"></div></div>`;
};
W.venn=function(el){
  const $q=s=>el.querySelector(s);const v=c=>parseFloat($q('.'+c).value);const val=c=>isNaN(v(c))?0:v(c);
  function run(){
    const k=$q('.vk').value;
    el.querySelectorAll('.vcw').forEach(x=>x.style.display=k==='3'?'':'none');
    el.querySelectorAll('.vcw2').forEach(x=>{x.style.display=k==='3'?'contents':'none'});
    const T=$q('.vT').value===''?null:val('vT');
    let h='',reg={};
    if(k==='2'){
      const A=val('vA'),B=val('vB'),AB=val('vAB');
      reg={a:A-AB,ab:AB,b:B-AB};const uni=A+B-AB;const none=T===null?null:T-uni;
      const bad=Object.values(reg).some(x=>x<0)||(none!==null&&none<0);
      let svg=`<svg viewBox="0 0 220 130" style="width:100%;max-width:300px"><rect x="2" y="2" width="216" height="126" rx="8" fill="#fff" stroke="#ccc"/><circle cx="85" cy="65" r="45" fill="rgba(217,58,58,.12)" stroke="#D96A6A" stroke-width="2"/><circle cx="135" cy="65" r="45" fill="rgba(47,111,222,.12)" stroke="#2F6FDE" stroke-width="2"/><text x="60" y="68" text-anchor="middle" font-size="14" font-weight="700">${reg.a}</text><text x="110" y="68" text-anchor="middle" font-size="14" font-weight="700">${reg.ab}</text><text x="160" y="68" text-anchor="middle" font-size="14" font-weight="700">${reg.b}</text><text x="40" y="20" font-size="11" fill="#A12B2B" font-weight="700">A</text><text x="185" y="20" font-size="11" fill="#1F4FA8" font-weight="700">B</text>${none!==null?`<text x="205" y="120" text-anchor="end" font-size="12" font-weight="700">di luar: ${none}</text>`:''}</svg>`;
      h=svg+(bad?'<div class="fb bad">Data tidak konsisten: ada daerah dengan jumlah negatif.</div>':`<div class="fb info">A ∪ B = n(A) + n(B) − n(A∩B) = <b>${uni}</b>.${none!==null?` Di luar keduanya: <b>${none}</b>.`:''}<br>A saja = <b>${reg.a}</b>, B saja = <b>${reg.b}</b>, keduanya = <b>${reg.ab}</b>.</div>`);
    }else{
      const A=val('vA'),B=val('vB'),C=val('vC'),AB=val('vAB'),AC=val('vAC'),BC=val('vBC'),ABC=val('vABC');
      reg={abc:ABC,ab:AB-ABC,ac:AC-ABC,bc:BC-ABC};
      reg.a=A-reg.ab-reg.ac-ABC;reg.b=B-reg.ab-reg.bc-ABC;reg.c=C-reg.ac-reg.bc-ABC;
      const uni=A+B+C-AB-AC-BC+ABC;const none=T===null?null:T-uni;
      const bad=Object.values(reg).some(x=>x<0)||(none!==null&&none<0);
      const pos={a:[52,52],b:[148,52],c:[100,140],ab:[100,48],ac:[76,98],bc:[124,98],abc:[100,82]};
      let svg=`<svg viewBox="0 0 220 190" style="width:100%;max-width:300px"><rect x="2" y="2" width="216" height="186" rx="8" fill="#fff" stroke="#ccc"/><circle cx="75" cy="68" r="50" fill="rgba(217,58,58,.10)" stroke="#D96A6A" stroke-width="2"/><circle cx="125" cy="68" r="50" fill="rgba(47,111,222,.10)" stroke="#2F6FDE" stroke-width="2"/><circle cx="100" cy="111" r="50" fill="rgba(30,158,90,.10)" stroke="#1E9E5A" stroke-width="2"/>`;
      Object.entries(pos).forEach(([r,[x,y]])=>svg+=`<text x="${x+ (r==='a'?-8:r==='b'?8:0)}" y="${y+5}" text-anchor="middle" font-size="13" font-weight="700">${reg[r]}</text>`);
      svg+=`<text x="22" y="20" font-size="11" fill="#A12B2B" font-weight="700">A</text><text x="198" y="20" font-size="11" fill="#1F4FA8" font-weight="700">B</text><text x="100" y="184" font-size="11" text-anchor="middle" fill="#126B3C" font-weight="700">C</text>${none!==null?`<text x="212" y="180" text-anchor="end" font-size="11" font-weight="700">di luar: ${none}</text>`:''}</svg>`;
      const only=reg.a+reg.b+reg.c,two=reg.ab+reg.ac+reg.bc;
      h=svg+(bad?'<div class="fb bad">Data tidak konsisten: ada daerah dengan jumlah negatif. Periksa irisan.</div>':`<div class="fb info">A ∪ B ∪ C = A + B + C − A∩B − A∩C − B∩C + A∩B∩C = <b>${uni}</b>.${none!==null?` Di luar semuanya: <b>${none}</b>.`:''}<br>Tepat satu himpunan: <b>${only}</b>. Tepat dua himpunan: <b>${two}</b>. Ketiganya: <b>${ABC}</b>.</div>`);
    }
    $q('.vn-out').innerHTML=h;
  }
  el.addEventListener('input',run);el.addEventListener('change',run);run();
};
