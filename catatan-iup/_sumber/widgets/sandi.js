/* ===== widget: sandi (cari pola geser huruf, lalu terapkan ke kata baru) ===== */
WH.sandi=b=>`<div class="sdi"><div class="tools"><b>Kata asli</b><input class="s1" value="${b.a||'COMPUTER'}" style="flex:1;min-width:110px;font-family:inherit;padding:7px;border:1.5px solid var(--line);border-radius:10px;text-transform:uppercase"><b>Kata sandi</b><input class="s2" value="${b.b||'FQPRXVHT'}" style="flex:1;min-width:110px;font-family:inherit;padding:7px;border:1.5px solid var(--line);border-radius:10px;text-transform:uppercase"></div><div class="tools"><b>Terapkan ke</b><input class="s3" value="${b.c||'LANGUAGE'}" style="flex:1;min-width:110px;font-family:inherit;padding:7px;border:1.5px solid var(--line);border-radius:10px;text-transform:uppercase"></div><div class="sdi-out"></div></div>`;
W.sandi=function(el){
  const $q=s=>el.querySelector(s);
  const L=s=>s.toUpperCase().replace(/[^A-Z]/g,'');
  const A=c=>c.charCodeAt(0)-65, C=n=>String.fromCharCode(((n%26)+26)%26+65);
  const sg=d=>{d=((d%26)+26)%26;return d<=13?'+'+d:'−'+(26-d)};
  function run(){
    const a=L($q('.s1').value),b=L($q('.s2').value),c=L($q('.s3').value),out=$q('.sdi-out');
    if(!a||a.length!==b.length){out.innerHTML='<div class="fb info">Kata asli dan kata sandi harus sama panjang.</div>';return}
    const d=[...a].map((x,i)=>(A(b[i])-A(x)+26)%26);
    const rev=[...a].every((x,i)=>b[i]===a[a.length-1-i]);
    const atb=[...a].every((x,i)=>b[i]===C(25-A(x)));
    const atbrev=[...a].every((x,i)=>b[a.length-1-i]===C(25-A(x)));
    let hint='';
    if(rev)hint='Pola: <b>kata dibalik</b>.';else if(atb)hint='Pola: <b>cermin alfabet</b> (A↔Z, B↔Y, …).';else if(atbrev)hint='Pola: <b>cermin alfabet lalu dibalik</b>.';
    else{const u=[...new Set(d)];if(u.length===1)hint='Pola: <b>geser tetap '+sg(d[0])+'</b> di setiap huruf.';else if(a.length>=4&&d.every((x,i)=>x===d[i%2]))hint='Pola: <b>bergantian '+sg(d[0])+' dan '+sg(d[1])+'</b>.';else hint='Pola: geser berbeda per huruf. Lihat tabel di bawah dan cari aturan naik atau turunnya.'}
    let t=`<div class="tbl"><table><thead><tr><th>Huruf</th>${[...a].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody><tr><td>Nomor</td>${[...a].map(x=>`<td>${A(x)+1}</td>`).join('')}</tr><tr><td>Sandi</td>${[...b].map(x=>`<td>${x}</td>`).join('')}</tr><tr><td>Geser</td>${d.map(x=>`<td><b>${sg(x)}</b></td>`).join('')}</tr></tbody></table></div><div class="fb info">${hint}</div>`;
    if(c){const r=[...c].map((x,i)=>C(A(x)+d[i%d.length])).join('');t+=`<div class="fb ok">Memakai geser yang sama pada <b>${c}</b> → <b>${r}</b>${c.length!==a.length?'<br><small>(pola diulang karena panjang kata berbeda)</small>':''}</div>`}
    out.innerHTML=t;
  }
  el.addEventListener('input',run);run();
};
