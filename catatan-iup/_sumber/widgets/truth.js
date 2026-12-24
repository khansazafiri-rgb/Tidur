/* ===== widget: jika-maka dan tabel kebenaran ===== */
WH.truth=b=>`<div class="tr">
 <div class="tools"><input type="text" class="tp" value="hujan deras" style="width:46%;font-family:inherit"><input type="text" class="tq" value="jalan macet" style="width:46%;font-family:inherit"></div>
 <div class="box k-intuisi"><b class="t">Pernyataan</b><div class="tr-st"></div></div>
 <div class="tbl"><table class="tt"><thead><tr><th>P</th><th>Q</th><th>P→Q<br><small>awal</small></th><th>Q→P<br><small>konvers</small></th><th>¬P→¬Q<br><small>invers</small></th><th>¬Q→¬P<br><small>kontra</small></th></tr></thead><tbody class="tr-b"></tbody></table></div>
 <div class="q" style="margin-top:10px">Kalau kita tahu fakta ini, apa yang pasti?</div>
 <div class="tools"><button data-f="P">P benar</button><button data-f="nP">P salah</button><button data-f="Q">Q benar</button><button data-f="nQ">Q salah</button></div>
 <div class="tr-out"></div></div>`;
W.truth=function(el){
  const $q=s=>el.querySelector(s);
  const T=v=>v?'B':'S';
  function paint(){
    const p=$q('.tp').value||'P',q=$q('.tq').value||'Q';
    $q('.tr-st').innerHTML=`<b>Jika ${p}, maka ${q}.</b><br><span style="font-size:13.5px;color:var(--mute)">P = "${p}"  ·  Q = "${q}"</span>`;
    let h='';
    for(const P of [true,false])for(const Q of [true,false]){
      const imp=!P||Q, conv=!Q||P, inv=P||!Q, contra=Q||!P;
      h+=`<tr><td>${T(P)}</td><td>${T(Q)}</td><td style="background:var(--gr2)">${T(imp)}</td><td>${T(conv)}</td><td>${T(inv)}</td><td style="background:var(--gr2)">${T(contra)}</td></tr>`;
    }
    $q('.tr-b').innerHTML=h;
  }
  const MSG={
    P:['ok','P benar → <b>Q pasti benar</b>. Ini menggunakan aturan jika-maka secara langsung (modus ponens).'],
    nQ:['ok','Q salah → <b>P pasti salah</b>. Kalau P benar, Q harus benar; karena Q salah, P tidak mungkin benar (kontraposisi, modus tollens).'],
    Q:['bad','Q benar → <b>P belum tentu</b>. Ini jebakan "mengakui akibat": Q bisa benar karena sebab lain. Hanya konvers yang membuat P pasti, dan konvers tidak setara dengan pernyataan awal.'],
    nP:['bad','P salah → <b>Q belum tentu</b>. Ini jebakan "menyangkal sebab": Q bisa tetap benar karena alasan lain. Hanya invers yang membuat Q salah, dan invers tidak setara dengan pernyataan awal.']};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;const [c,t]=MSG[b.dataset.f];$q('.tr-out').innerHTML=`<div class="fb ${c}">${t}</div>`});
  el.addEventListener('input',paint);paint();
};
