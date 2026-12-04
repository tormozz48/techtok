import type { Language } from '@techtok/shared';

export interface ModelUsage {
  calls: number;
  failures: number;
  costUsd: number;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
}

export interface EvalOutput {
  readonly model: string;
  readonly ok: boolean;
  readonly text: string;
}

export interface EvalItem {
  readonly id: string;
  readonly task: 'translate' | 'compact';
  readonly lang: Language;
  readonly postTitle: string;
  readonly url: string;
  readonly source: string;
  readonly outputs: EvalOutput[];
}

const STYLE = `
body{font:15px/1.5 system-ui,sans-serif;max-width:1400px;margin:0 auto;padding:24px;background:#f6f6f4;color:#1b1b1b}
h1{font-size:22px}
.toolbar{position:sticky;top:0;background:#f6f6f4;padding:8px 0;border-bottom:1px solid #ddd;z-index:2;display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.filters label{margin-right:8px}
.item{background:#fff;border:1px solid #ddd;border-radius:8px;padding:16px;margin:16px 0}
.item h2{font-size:16px;margin:0 0 4px}
.meta{color:#666;font-size:13px;margin-bottom:8px}
.source{white-space:pre-wrap;background:#fafafa;border:1px solid #eee;padding:8px;font-size:13px;max-height:220px;overflow:auto}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-top:12px}
.out{border:1px solid #e3e3e3;border-radius:6px;padding:10px;display:flex;flex-direction:column}
.out.failed{background:#fff2f2}
.label{font-weight:700}
.model{display:none;color:#2457c5;font-size:12px}
body.revealed .model{display:inline}
.text{white-space:pre-wrap;flex:1;margin:6px 0}
.compact .text{max-height:420px;overflow:auto}
.rate button{border:1px solid #bbb;background:#fff;border-radius:4px;padding:2px 9px;cursor:pointer;margin-right:3px}
.rate button.on{background:#1b1b1b;color:#fff;border-color:#1b1b1b}
#results{display:none}
body.revealed #results{display:block}
table{border-collapse:collapse;margin:12px 0;background:#fff}
td,th{border:1px solid #ddd;padding:4px 10px;text-align:right}
td:first-child,th:first-child{text-align:left}
.progress{color:#666}
`;

const SCRIPT = `
const data = JSON.parse(document.getElementById('data').textContent);
const storeKey = 'techtok-eval:' + data.reportId;
const ratings = JSON.parse(localStorage.getItem(storeKey) || '{}');
const letters = 'ABCDEFGHIJ';

function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function shuffled(item){
  const order = item.outputs.map((_,i)=>i);
  let seed = hash(item.id);
  for(let i=order.length-1;i>0;i--){seed=(Math.imul(seed,1103515245)+12345)>>>0;const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]];}
  return order;
}
function esc(s){return s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}

function render(){
  const root = document.getElementById('items');
  root.innerHTML = '';
  for(const item of data.items){
    const el = document.createElement('div');
    el.className = 'item ' + item.task;
    el.dataset.task = item.task; el.dataset.lang = item.lang;
    const order = shuffled(item);
    el.innerHTML = '<h2>'+esc(item.postTitle)+'</h2><div class="meta">'+item.task+' → '+item.lang.toUpperCase()+' · <a href="'+esc(item.url)+'" target="_blank" rel="noopener">original</a></div>'
      + '<details'+(item.task==='translate'?' open':'')+'><summary>Source (English)</summary><div class="source">'+esc(item.source)+'</div></details>'
      + '<div class="grid">' + order.map((oi,pos)=>{
          const out = item.outputs[oi];
          const key = item.id+'|'+out.model;
          const cur = ratings[key];
          return '<div class="out'+(out.ok?'':' failed')+'"><div><span class="label">'+letters[pos]+'</span> <span class="model">'+esc(out.model)+'</span></div>'
            + '<div class="text">'+(out.ok?'':'FAILED: ')+esc(out.text)+'</div>'
            + '<div class="rate">'+[1,2,3,4,5].map(n=>'<button data-key="'+esc(key)+'" data-score="'+n+'" class="'+(cur===n?'on':'')+'">'+n+'</button>').join('')+'</div></div>';
        }).join('') + '</div>';
    root.appendChild(el);
  }
  applyFilters(); updateProgress();
}

document.addEventListener('click', e=>{
  const b = e.target.closest('.rate button'); if(!b) return;
  const key = b.dataset.key, score = Number(b.dataset.score);
  if(ratings[key]===score) delete ratings[key]; else ratings[key]=score;
  localStorage.setItem(storeKey, JSON.stringify(ratings));
  for(const sib of b.parentElement.children) sib.classList.toggle('on', ratings[key]===Number(sib.dataset.score));
  updateProgress();
});

function applyFilters(){
  const task = document.getElementById('f-task').value, lang = document.getElementById('f-lang').value;
  for(const el of document.querySelectorAll('.item')){
    el.style.display = (task==='all'||el.dataset.task===task)&&(lang==='all'||el.dataset.lang===lang) ? '' : 'none';
  }
}
function updateProgress(){
  const total = data.items.reduce((n,i)=>n+i.outputs.length,0);
  document.getElementById('progress').textContent = Object.keys(ratings).length + ' / ' + total + ' rated';
}

function results(){
  const groups = {};
  for(const item of data.items){
    for(const out of item.outputs){
      const g = groups[out.model] ||= {all:[], fails:0};
      if(!out.ok) g.fails++;
      const r = ratings[item.id+'|'+out.model];
      if(r===undefined) continue;
      g.all.push(r);
      (g[item.task+'-'+item.lang] ||= []).push(r);
    }
  }
  const cols = [...new Set(data.items.map(i=>i.task+'-'+i.lang))].sort();
  const avg = a => a&&a.length ? (a.reduce((x,y)=>x+y,0)/a.length).toFixed(2)+' ('+a.length+')' : '–';
  let html = '<h2>Average score (n)</h2><table><tr><th>model</th><th>all</th>'+cols.map(c=>'<th>'+c+'</th>').join('')+'<th>schema fails</th></tr>';
  for(const m of data.models){ const g = groups[m]||{all:[],fails:0}; html += '<tr><td>'+esc(m)+'</td><td>'+avg(g.all)+'</td>'+cols.map(c=>'<td>'+avg(g[c])+'</td>').join('')+'<td>'+g.fails+'</td></tr>'; }
  html += '</table><h2>Cost of this run</h2><table><tr><th>model</th><th>calls</th><th>failed calls</th><th>cost $</th><th>prompt tok</th><th>completion tok</th><th>avg latency ms</th></tr>';
  for(const m of data.models){ const u = data.usage[m]; html += '<tr><td>'+esc(m)+'</td><td>'+u.calls+'</td><td>'+u.failures+'</td><td>'+u.costUsd.toFixed(4)+'</td><td>'+u.promptTokens+'</td><td>'+u.completionTokens+'</td><td>'+(u.calls?Math.round(u.latencyMs/u.calls):0)+'</td></tr>'; }
  document.getElementById('results').innerHTML = html + '</table>';
}

document.getElementById('f-task').onchange = applyFilters;
document.getElementById('f-lang').onchange = applyFilters;
document.getElementById('reveal').onclick = ()=>{ results(); document.body.classList.toggle('revealed'); window.scrollTo(0,0); };
document.getElementById('export').onclick = ()=>{
  const blob = new Blob([JSON.stringify({reportId:data.reportId, ratings},null,2)],{type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ratings-'+data.reportId+'.json'; a.click();
};
render();
`;

export function renderEvalReport(
  items: EvalItem[],
  models: string[],
  usage: Record<string, ModelUsage>,
): string {
  const langs = [...new Set(items.map((i) => i.lang))];
  const payload = JSON.stringify({
    reportId: new Date().toISOString(),
    models,
    usage,
    items,
  }).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>TechTok model eval</title><style>${STYLE}</style></head>
<body>
<h1>TechTok model eval — blind comparison</h1>
<p>Rate each output 1–5 (5 = reads like a native editor wrote it, fully faithful). Labels are shuffled per item. Ratings are saved in this browser. Press <b>Reveal</b> only after rating.</p>
<div class="toolbar">
  <span class="filters">
    <label>Task <select id="f-task"><option value="all">all</option><option value="translate">translate</option><option value="compact">compact</option></select></label>
    <label>Lang <select id="f-lang"><option value="all">all</option>${langs
      .map((l) => `<option value="${l}">${l}</option>`)
      .join('')}</select></label>
  </span>
  <span class="progress" id="progress"></span>
  <button id="reveal">Reveal models &amp; results</button>
  <button id="export">Export ratings</button>
</div>
<div id="results"></div>
<div id="items"></div>
<script type="application/json" id="data">${payload}</script>
<script>${SCRIPT}</script>
</body></html>`;
}
