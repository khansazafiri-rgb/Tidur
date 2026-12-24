/* ===== widget: skor (penaksir skor ELPT dari tabel konversi modul ELPT Level 1) ===== */
const ELPT_T=[[50, 68, null, 67], [49, 67, null, 66], [48, 66, null, 65], [47, 65, null, 63], [46, 63, null, 61], [45, 62, null, 60], [44, 61, null, 59], [43, 60, null, 58], [42, 59, null, 57], [41, 58, null, 56], [40, 57, 68, 55], [39, 57, 67, 54], [38, 56, 65, 54], [37, 55, 63, 53], [36, 54, 61, 52], [35, 54, 60, 52], [34, 53, 58, 51], [33, 52, 57, 50], [32, 52, 56, 49], [31, 51, 55, 48], [30, 51, 54, 48], [29, 50, 53, 47], [28, 49, 52, 46], [27, 49, 51, 46], [26, 48, 50, 45], [25, 48, 49, 44], [24, 47, 48, 43], [23, 47, 47, 43], [22, 46, 46, 42], [21, 45, 45, 41], [20, 45, 44, 40], [19, 44, 43, 39], [18, 43, 42, 38], [17, 42, 41, 37], [16, 41, 40, 36], [15, 41, 40, 35], [14, 39, 38, 34], [13, 38, 37, 32], [12, 37, 36, 31], [11, 35, 36, 30], [10, 33, 33, 29], [9, 32, 31, 28], [8, 32, 29, 28], [7, 31, 27, 27], [6, 30, 26, 26], [5, 29, 25, 25], [4, 28, 24, 24], [3, 27, 23, 24], [2, 26, 22, 23], [1, 25, 21, 22], [0, 24, 20, 21]];
WH.skor=b=>`<div class="skr"><div class="tools"><b>${u('Listening (0–50 benar)')}</b><input type="number" class="s1" min="0" max="50" value="27" style="width:80px"></div>
<div class="tools"><b>${u('Structure (0–40 benar)')}</b><input type="number" class="s2" min="0" max="40" value="29" style="width:80px"></div>
<div class="tools"><b>${u('Reading (0–50 benar)')}</b><input type="number" class="s3" min="0" max="50" value="37" style="width:80px"></div><div class="skr-out"></div></div>`;
W.skor=el=>{
  const q=s=>el.querySelector(s);
  function run(){
    const g=(c,mx)=>{let v=parseInt(q(c).value,10);if(isNaN(v))v=0;return Math.max(0,Math.min(mx,v))};
    const a=g('.s1',50),b=g('.s2',40),c=g('.s3',50);
    const row=n=>ELPT_T.find(r=>r[0]===n);
    const x=row(a)[1],y=row(b)[2],z=row(c)[3],tot=Math.round((x+y+z)/3*10);
    q('.skr-out').innerHTML=`<div class="tbl"><table><thead><tr><th>${u('Bagian')}</th><th>${u('Benar')}</th><th>${u('Skor konversi')}</th></tr></thead><tbody><tr><td>Listening</td><td>${a}</td><td><b>${x}</b></td></tr><tr><td>Structure</td><td>${b}</td><td><b>${y}</b></td></tr><tr><td>Reading</td><td>${c}</td><td><b>${z}</b></td></tr></tbody></table></div>
    <div class="fb info">${u('Taksiran skor total')}: (${x} + ${y} + ${z}) ÷ 3 × 10 = <b>${tot}</b></div>`;
  }
  el.addEventListener('input',run);run();
};
