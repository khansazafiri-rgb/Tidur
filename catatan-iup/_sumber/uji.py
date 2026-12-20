"""Uji bab di Chrome headless: python3 uji.py N3 [shot]"""
import subprocess, sys, os, re, html as H
R = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(R, '..')
C = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP = '/private/tmp/claude-501/s/568906088617/scratchpad/uji'; os.makedirs(TMP, exist_ok=True)
PROBE = r"""<script>window.__err=[];window.addEventListener('error',e=>__err.push(e.message+' @'+e.lineno));
window.addEventListener('load',()=>{setTimeout(()=>{try{
 const log=[];
 log.push('sections:'+document.querySelectorAll('section.card').length);
 // tebak
 document.querySelectorAll('.tebak').forEach(w=>{const o=w.querySelectorAll('.opt');o[0].click()});
 log.push('tebak:'+document.querySelectorAll('.tebak .fb').length);
 // stepper
 document.querySelectorAll('.stepper').forEach(st=>{for(let i=0;i<12;i++)st.querySelector('.sn').click()});
 // cards & reveal
 document.querySelectorAll('details.pat').forEach(d=>d.open=true);
 document.querySelectorAll('.rv').forEach(b=>b.click());
 // mask
 document.querySelectorAll('.maskbtn').forEach(b=>b.click());
 // quiz cur
 document.querySelector('#f-time').checked=true;
 for(const mode of ['cur','all']){
  document.querySelector('#f-mode').value=mode;document.querySelector('#f-oth').checked=true;document.querySelector('#f-n').value='0';
  document.querySelector('#qz-start').click();
  let n=0,tot=document.querySelectorAll('#qz .opt').length;
  while(document.querySelector('#qz .opt')&&n<4000){const o=document.querySelectorAll('#qz .opt');(o[n%o.length]).click();const nx=document.querySelector('#qnext');nx&&nx.click();n++}
  log.push(mode+':answered='+n+' end='+/Skor \d+\/\d+/.test(document.querySelector('#qz').textContent));
 }
 // widget smoke
 document.querySelectorAll('.widget').forEach(w=>{w.dataset.ok=w.children.length?1:0});
 log.push('widgets:'+[...document.querySelectorAll('.widget')].map(w=>w.dataset.w+'='+w.dataset.ok).join(','));
 let w=document.documentElement.clientWidth,bad=[];
 document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>w+1&&!e.closest('nav.jump')&&!e.closest('.tbl')&&!e.closest('.flash')&&r.width>0)bad.push(e.tagName+'.'+String(e.className).slice(0,20))});
 log.push('overflow:'+bad.slice(0,6).join('|'));
 document.title=log.join(' ## ')+' ## ERR='+__err.join(';');
}catch(e){document.title='EXC '+e.message+' ## ERR='+__err.join(';')}},600)})</script></body>"""
def run(b, shot=False):
    src = open(os.path.join(OUT, 'bab', b + '.html'), encoding='utf-8').read()
    p = os.path.join(TMP, b + '_probe.html'); open(p, 'w', encoding='utf-8').write(src.replace('</body>', PROBE))
    wrap = os.path.join(TMP, 'wrap.html')
    open(wrap, 'w').write(f'<html><body style="margin:0"><iframe id=f src="{b}_probe.html" style="width:390px;height:3000px;border:0"></iframe><script>setTimeout(()=>{{document.title=document.getElementById("f").contentDocument.title}},4500)</script></body></html>')
    r = subprocess.run([C, '--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--window-size=500,3000', '--virtual-time-budget=15000', '--dump-dom', 'file://' + wrap], capture_output=True, text=True, timeout=120)
    t = re.search(r'<title>(.*?)</title>', r.stdout, re.S)
    print(b, '=>', H.unescape(t.group(1)) if t else 'NO TITLE')
    if shot:
        # layar penuh bab (tanpa probe)
        wrap2 = os.path.join(TMP, 'wrap2.html')
        open(wrap2, 'w').write(f'<html><body style="margin:0;background:#888"><iframe src="file://{os.path.join(OUT,"bab",b+".html")}" style="width:390px;height:{shot}px;border:0;background:#fff"></iframe></body></html>')
        out = os.path.join(TMP, b + '.png')
        subprocess.run([C, '--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--hide-scrollbars', f'--window-size=500,{shot}', '--virtual-time-budget=6000', f'--screenshot={out}', 'file://' + wrap2], capture_output=True, timeout=120)
        print('shot', out)
if __name__ == '__main__':
    run(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else False)
