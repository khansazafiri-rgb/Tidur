/* ===== widget: penyusun urutan (mesin syarat) ===== */
WH.urut=b=>`<div class="urt">
 <div class="tools" style="margin-bottom:4px"><b>Orang / benda</b><input type="text" class="u-items" value="Amir, Budi, Chika, Dewa, Eka" style="flex:1;min-width:60%;font-family:inherit"></div>
 <div style="font-size:12.5px;color:var(--mute);margin-bottom:6px">Pisahkan dengan koma (2 sampai 7 nama). Posisi 1 = paling awal / paling kiri.</div>
 <div class="u-cons"></div>
 <div class="tools"><button class="u-add">+ Tambah syarat</button><button class="u-ex">Contoh: konferensi</button><button class="u-clear">Hapus semua</button></div>
 <div class="u-out"></div></div>`;
W.urut=function(el){
  const $q=s=>el.querySelector(s);
  const REL=[['before','sebelum'],['imm','tepat sebelum'],['adj','bersebelahan dengan'],['notadj','TIDAK bersebelahan dengan'],['pos','di posisi'],['notpos','BUKAN di posisi']];
  let cons=[{x:0,r:'before',y:1}];
  const items=()=>$q('.u-items').value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,7);
  const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function drawCons(){
    const N=items();
    $q('.u-cons').innerHTML=cons.map((c,i)=>{
      const isPos=c.r==='pos'||c.r==='notpos';
      const opt=(arr,v)=>arr.map(([k,t])=>`<option value="${k}" ${k==v?'selected':''}>${esc(t)}</option>`).join('');
      const nm=N.map((n,j)=>[j,n]);
      const pos=N.map((n,j)=>[j,String(j+1)]);
      return `<div class="tools" style="margin:3px 0" data-i="${i}"><select class="cx" style="flex:1 1 28%;min-width:0">${opt(nm,c.x)}</select><select class="cr" style="flex:1 1 40%;min-width:0">${opt(REL,c.r)}</select><select class="cy" style="flex:1 1 28%;min-width:0">${opt(isPos?pos:nm,c.y)}</select><button class="cd" aria-label="hapus" style="padding:4px 10px">✕</button></div>`;
    }).join('')||'<div style="color:var(--mute);font-size:13.5px">Belum ada syarat. Semua urutan mungkin.</div>';
  }
  function perms(n){const out=[];const a=[...Array(n).keys()];(function rec(k,cur,used){if(k===n){out.push(cur.slice());return}for(const v of a)if(!used[v]){used[v]=1;cur.push(v);rec(k+1,cur,used);cur.pop();used[v]=0}})(0,[],[]);return out}
  function ok(p,c){ // p[item]=posisi (0..n-1)
    const x=p[c.x],y=p[c.y];
    switch(c.r){case'before':return x<y;case'imm':return y===x+1;case'adj':return Math.abs(x-y)===1;case'notadj':return Math.abs(x-y)!==1;case'pos':return x===c.y;case'notpos':return x!==c.y}
  }
  function run(){
    const N=items();
    if(N.length<2){$q('.u-out').innerHTML='<div class="fb bad">Isi minimal dua nama.</div>';return}
    cons=cons.map(c=>({x:Math.min(c.x,N.length-1),r:c.r,y:Math.min(c.y,N.length-1)}));
    drawCons();
    const all=perms(N.length).filter(p=>cons.every(c=>ok(p,c)));
    const n=N.length;
    if(!all.length){$q('.u-out').innerHTML='<div class="fb bad">Tidak ada urutan yang memenuhi semua syarat. Ada syarat yang saling bertentangan.</div>';return}
    let h=`<div class="fb info"><b>${all.length}</b> urutan yang mungkin${all.length===1?' (hanya satu, jadi semuanya pasti)':''}.</div>`;
    h+='<div class="tbl"><table><thead><tr><th>Nama</th><th>Posisi yang mungkin</th><th>Status</th></tr></thead><tbody>';
    N.forEach((nm,i)=>{
      const s=[...new Set(all.map(p=>p[i]+1))].sort((a,b)=>a-b);
      const st=s.length===1?`<span class="tag y">PASTI posisi ${s[0]}</span>`:`<span class="tag m">belum tentu</span>`;
      h+=`<tr><td><b>${esc(nm)}</b></td><td>${s.join(', ')}</td><td>${st}</td></tr>`;
    });
    h+='</tbody></table></div>';
    const show=all.slice(0,12).map(p=>{const o=Array(n);p.forEach((pos,i)=>o[pos]=N[i]);return o.map(esc).join(' → ')});
    h+=`<details style="margin-top:8px"><summary>Lihat ${Math.min(12,all.length)} urutan pertama${all.length>12?' (dari '+all.length+')':''}</summary><ol class="t">${show.map(s=>`<li>${s}</li>`).join('')}</ol></details>`;
    $q('.u-out').innerHTML=h;
  }
  el.addEventListener('change',e=>{
    const row=e.target.closest('[data-i]');
    if(row){const c=cons[+row.dataset.i];
      if(e.target.classList.contains('cx'))c.x=+e.target.value;
      if(e.target.classList.contains('cr')){c.r=e.target.value;if(c.r==='pos'||c.r==='notpos')c.y=0}
      if(e.target.classList.contains('cy'))c.y=+e.target.value}
    run();
  });
  el.addEventListener('input',e=>{if(e.target.classList.contains('u-items'))run()});
  el.addEventListener('click',e=>{
    if(e.target.closest('.u-add')){cons.push({x:0,r:'before',y:Math.min(1,items().length-1)});run()}
    else if(e.target.closest('.u-clear')){cons=[];run()}
    else if(e.target.closest('.u-ex')){$q('.u-items').value='Amir, Budi, Chika, Dewa, Eka';cons=[{x:4,r:'before',y:0},{x:0,r:'before',y:2},{x:1,r:'pos',y:4},{x:0,r:'imm',y:3}];run()}
    else if(e.target.closest('.cd')){const i=+e.target.closest('[data-i]').dataset.i;cons.splice(i,1);run()}
  });
  run();
};
