'use strict'
const $=id=>document.getElementById(id), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const example=['CSV export fails on mobile','Mobile CSV download is broken','Cannot export CSV on my phone','Password reset email never arrives','No reset email for my password','Search loses filters after refresh','Please add dark mode']
let state={groups:[],demo:true,next:1},sel,done=false,undo=null
const key='fixfirst-v1'
const generic=new Set(['broken','absent','mobile','button','page','app','error','issue','bug'])
const lines=()=>$('notes').value.split(/\r\n|[\n\r\u2028\u2029]/).map(s=>s.trim()).filter(Boolean)
function words(s){
 let clean=s.toLowerCase().replace(/sign[ -]?in|log[ -]?in/g,'login').replace(/not working|doesn.t work|won.t work|does nothing|do nothing|nothing happens|crash\w*/g,'broken')
 let tokens=clean.match(/[\p{L}\p{N}]+/gu)||[]
 return new Set(tokens.filter(t=>!('a an and for on the is i to of my please after with when in at it does can you this would like'.split(' ').includes(t))).map(t=>({download:'export',phone:'mobile',iphone:'mobile',android:'mobile',fails:'broken',failed:'broken',cannot:'broken',crashes:'broken',emails:'email',filters:'filter',missing:'absent',never:'absent',no:'absent'})[t]||t).map(t=>t.length>5&&t.endsWith('ing')?t.slice(0,-3):t.length>3&&t.endsWith('s')&&!t.endsWith('ss')?t.slice(0,-1):t))
}
function similar(a,b){
 if(a.toLowerCase()===b.toLowerCase())return true
 let x=words(a),y=words(b),shared=[...x].filter(t=>y.has(t)),n=shared.length
 return n>=2 && shared.some(t=>!generic.has(t)) && n/Math.min(x.size,y.size)>=.6
}
function related(a,b){let x=words(a),y=words(b);return [...x].some(t=>!generic.has(t)&&y.has(t))}
function group(note){return {id:state.next++,notes:[note],impact:3,effort:2,shipped:''}}
function add(lines){for(const note of lines){let g=state.groups.find(g=>!g.shipped&&similar(g.notes[0],note));if(g)g.notes.push(note);else state.groups.push(group(note))}}
function demo(){state={groups:[],next:1,demo:true};add(example);state.groups[0].impact=5;state.groups[1].impact=4;state.groups[3].effort=4}
try{let saved=JSON.parse(localStorage.getItem(key));if(saved?.groups)state=saved;else demo()}catch{demo()}
const score=g=>g.notes.length*g.impact/g.effort,fmt=x=>+x.toFixed(2)
function remember(){undo=JSON.stringify({state,sel,done})}
function render(){
 let all=state.groups,open=all.filter(g=>!g.shipped),list=all.filter(g=>!!g.shipped===done)
 list.sort((a,b)=>done?b.shipped.localeCompare(a.shipped):score(b)-score(a)||a.id-b.id)
 let g=list.find(x=>x.id===sel)||list[0];sel=g?.id
 $('summary').textContent=all.reduce((n,x)=>n+x.notes.length,0)+' reports · '+open.length+' open issues · '+(all.length-open.length)+' shipped'
 $('mode').innerHTML=state.demo?'<span class=pill>Example data</span>':'Your notes'
 $('sample').hidden=state.demo
 $('export').disabled=!all.length
 try{localStorage.setItem(key,JSON.stringify(state));$('notice').textContent=''}catch{$('notice').textContent='Browser storage unavailable. Export before closing.'}
 let html='<div class=tabs><button data-act="open" class="'+(!done?'on':'')+'">Ranked fixes ('+open.length+')</button><button data-act="done" class="'+(done?'on':'')+'">Shipped ('+(all.length-open.length)+')</button><button class="plain push" data-act="undo" '+(undo?'':'disabled')+'>↶ Undo</button></div>'
 if(!g){$('board').innerHTML=html+'<div class=empty>'+(done?'Mark a fix shipped to start your changelog.':all.length?'All caught up. See Shipped for your changelog.':'Add feedback above or view the example below.')+'</div>';return}
 html+='<div class=grid><div>'+list.map((x,i)=>'<button data-act="select" data-id="'+x.id+'" class="item '+(g===x?'selected':'')+'" aria-pressed="'+(g===x)+'"><span class=num>'+(done?'✓':i+1)+'</span><span><span class=title>'+esc(x.notes[0].slice(0,120))+'</span><span class=meta>'+x.notes.length+' report'+(x.notes.length===1?'':'s')+(done?' · '+x.shipped.slice(0,10):' × impact '+x.impact+' ÷ effort '+x.effort)+'</span>'+(done?'':'<span class=bar><i style="width:'+score(x)/score(list[0])*100+'%"></i></span>')+'</span><span class=score>'+fmt(score(x))+'<small>SCORE</small></span></button>').join('')+'</div>'
 let fields=['impact','effort'].map(k=>'<label>'+k[0].toUpperCase()+k.slice(1)+'<select id="'+k+'">'+[1,2,3,4,5].map(n=>'<option value="'+n+'" '+(n===g[k]?'selected':'')+'>'+n+' · '+['Low','Small','Medium','High','Very high'][n-1]+'</option>').join('')+'</select></label>').join('')
 html+='<article id=detail tabindex="-1"><div class=tag>'+(done?'Shipped · '+g.shipped.slice(0,10):'Priority #'+(list.indexOf(g)+1))+'</div><h2>'+esc(g.notes[0])+'</h2><div class=formula>'+g.notes.length+' × '+g.impact+' ÷ '+g.effort+' = <b>'+fmt(score(g))+'</b><br><small>Reports × impact ÷ effort. Earlier issues win ties.</small></div>'+(done?'':'<div class=fields>'+fields+'</div>')+'<h3>Original feedback</h3>'
 html+=g.notes.map((n,i)=>'<div class=quote><div class=line><small>Report '+(i+1)+'</small>'+(!done&&g.notes.length>1?'<button data-act="split" data-id="'+i+'">Split out</button>':'')+'</div><p>'+esc(n)+'</p></div>').join('')
 let near=done?[]:list.filter(x=>x!==g&&related(g.notes[0],x.notes[0]))
 if(near.length)html+='<h3>Looks related</h3>'+near.map(x=>'<div class=quote><div class=line><p>'+esc(x.notes[0])+'</p><button data-act="join" data-id="'+x.id+'">Merge</button></div></div>').join('')
 if(!done&&list.length>1)html+='<select id=merge aria-label="Merge with another issue"><option value="">Merge with another issue…</option>'+list.filter(x=>x!==g).map(x=>'<option value="'+x.id+'">'+esc(x.notes[0].slice(0,48))+'</option>').join('')+'</select>'
 $('board').innerHTML=html+'<div class=actions><button class=primary data-act="ship">'+(done?'Reopen issue':'✓ Mark shipped')+'</button><button data-act="delete">Delete issue</button></div></article></div>'
}
const current=()=>state.groups.find(x=>x.id===sel)
$('board').onclick=e=>{
 let b=e.target.closest('button');if(!b)return
 let a=b.dataset.act,id=+b.dataset.id,g=current()
 if(a==='select')sel=id
 else if(a==='undo'&&undo){let old=JSON.parse(undo);state=old.state;done=old.done;sel=old.sel;undo=null}
 else if(a==='open'||a==='done'){done=a==='done';sel=null}
 else if(a==='ship'){remember();g.shipped=done?'':new Date().toISOString()}
 else if(a==='delete'&&confirm('Delete this issue and its reports?')){remember();state.groups=state.groups.filter(x=>x!==g)}
 else if(a==='join'){remember();g.notes.push(...state.groups.find(x=>x.id===id).notes);state.groups=state.groups.filter(x=>x.id!==id)}
 else if(a==='split'){remember();state.groups.push(group(g.notes.splice(id,1)[0]))}
 render();if(a==='select'&&innerWidth<=770)$('detail').focus()
}
$('board').onchange=e=>{
 let k=e.target.id,v=+e.target.value,g=current();if(!v)return
 remember()
 if(k==='merge'){g.notes.push(...state.groups.find(x=>x.id===v).notes);state.groups=state.groups.filter(x=>x.id!==v)}
 else g[k]=v
 render();$(k)?.focus({preventScroll:true})
}
$('add').onclick=()=>{$('error').textContent='';$('help').textContent=state.demo?'Your notes will replace the example.':'New notes will join your open issues.';$('box').showModal();$('notes').focus()}
$('cancel').onclick=()=>$('box').close()
$('notes').oninput=()=>{let n=lines().length;$('rank').textContent=n?'Rank '+n+' report'+(n===1?'':'s'):'Rank feedback'}
$('form').onsubmit=e=>{
 e.preventDefault();let notes=lines()
 if(!notes.length||notes.length+(state.demo?0:state.groups.flatMap(x=>x.notes).length)>250){$('error').textContent='Enter at least one note and keep the workspace under 251 reports.';return}
 remember();if(state.demo)state={groups:[],next:1,demo:false};add(notes);done=false;sel=null;$('notes').value='';$('notes').oninput();$('box').close();render()
}
$('reset').onclick=()=>{if(confirm('Clear all local reports and undo history?')){state={groups:[],next:1,demo:false};undo=null;sel=null;done=false;render()}}
$('sample').onclick=()=>{if(!state.groups.length||confirm('Replace your notes with the example? Export first to keep a copy.')){remember();demo();done=false;sel=null;render()}}
$('export').onclick=()=>{
 let lines=['FixFirst '+(state.demo?'(example) ':'')+'— '+new Date().toISOString()]
 for(let closed of [false,true]){lines.push('',closed?'Shipped changelog':'Open fixes')
 for(let x of state.groups.filter(g=>!!g.shipped===closed).sort((a,b)=>score(b)-score(a)))lines.push('',(x.shipped||'Open')+' | '+x.notes.length+' reports × '+x.impact+' impact ÷ '+x.effort+' effort = '+fmt(score(x)),...x.notes.map(s=>'  • '+s))}
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}));a.download='FixFirst.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
render()
