/* ===== widget: simbol (menerjemahkan rantai simbol hubungan keluarga) ===== */
const SYMREL=['ibu dari','ayah dari','saudara laki-laki dari','saudari dari','anak laki-laki dari','anak perempuan dari','istri dari','suami dari'];
WH.simbol=b=>{const defs=b.defs||{'+':0,'-':2,'%':1,'x':3};const sel=(k)=>`<label style="display:flex;gap:6px;align-items:center;margin:3px 0"><b style="width:22px;text-align:center">${k}</b><select class="sy-${k==='x'?'x':k==='-'?'m':k==='%'?'p':'a'}" style="flex:1;font-family:inherit;padding:6px;border-radius:8px;border:1.5px solid var(--line)">${SYMREL.map((r,i)=>`<option value="${i}" ${defs[k]===i?'selected':''}>A ${k} B → A adalah ${r} B</option>`).join('')}</select></label>`;
 return `<div class="syb">${sel('+')}${sel('-')}${sel('%')}${sel('x')}<div class="tools"><b>Rantai</b><input class="sy-c" value="${b.chain||'P - M + N x Q'}" style="flex:1;min-width:150px;font-family:inherit;padding:7px;border:1.5px solid var(--line);border-radius:10px"></div><div class="sy-out"></div></div>`};
W.simbol=function(el){
  const $q=s=>el.querySelector(s);
  function run(){
    const m={'+':+$q('.sy-a').value,'-':+$q('.sy-m').value,'%':+$q('.sy-p').value,'x':+$q('.sy-x').value};
    const tok=$q('.sy-c').value.replace(/×|\*/g,'x').replace(/–|−/g,'-').match(/[A-Za-z]|[+\-%]/g)||[];
    const out=$q('.sy-out');
    if(tok.length<3){out.innerHTML='<div class="fb info">Tulis rantai seperti <b>P - M + N x Q</b> (huruf dan simbol + - % x).</div>';return}
    let li=[],g=[];
    for(let i=0;i+2<tok.length;i+=2){const a=tok[i],op=tok[i+1],b=tok[i+2];
      if(!(m[op]>=0)||!/[A-Za-z]/.test(a)||!/[A-Za-z]/.test(b)){out.innerHTML='<div class="fb bad">Rantai tidak terbaca. Selang-seling: huruf, simbol, huruf.</div>';return}
      li.push(`<li><b>${a}</b> adalah ${SYMREL[m[op]]} <b>${b}</b></li>`)}
    out.innerHTML=`<div class="fb info"><b>Terjemahan:</b><ol style="margin:6px 0 0 18px;padding:0">${li.join('')}</ol><small>Sekarang gabungkan: gambar silsilah dari kiri ke kanan, perhatikan jenis kelamin dan generasi, lalu tentukan hubungan huruf pertama dengan huruf terakhir.</small></div>`;
  }
  el.addEventListener('input',run);run();
};
