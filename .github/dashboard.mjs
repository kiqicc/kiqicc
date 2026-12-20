import {readFileSync,writeFileSync} from 'node:fs'
const height=Number(readFileSync('github-metrics.svg','utf8').match(/height="(\d+)"/)[1])
async function api(path){
  const r=await fetch('https://api.github.com/'+path,{headers:process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{}})
  if(!r.ok) throw Error(path+' '+r.status)
  return r.json()
}
let all=[]
for(let i=1;;i++){
  const page=await api('users/kiqicc/repos?type=owner&per_page=100&page='+i)
  all.push(...page.filter(r=>!r.private))
  if(page.length<100) break
}
const own=all.filter(r=>!r.fork && r.name!=='kiqicc').sort((a,b)=>b.pushed_at.localeCompare(a.pushed_at))
const bytes={}
for(const r of own){
  for(const [k,v] of Object.entries(await api('repos/'+r.full_name+'/languages'))) bytes[k]=(bytes[k]||0)+v
}
const total=Object.values(bytes).reduce((a,b)=>a+b,0)
if(!total) throw Error('Missing language data')
const langs=Object.entries(bytes).sort((a,b)=>b[1]-a[1])
const colors={Python:'#3572a5',Java:'#b07219',JavaScript:'#e5c338',HTML:'#e34c26',CSS:'#663399',TypeScript:'#3178c6'}
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="${height}" viewBox="0 0 480 ${height}">
<style>text{font:14px -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;fill:#57606a}.title{font-size:16px;fill:#0969da}.big{font-size:21px;font-weight:600;fill:#24292f}@media(prefers-color-scheme:dark){text{fill:#b1bac4}.title{fill:#58a6ff}.big{fill:#e6edf3}}</style>`
function label(x,y,t,c='',anchor='start'){svg+=`<text x="${x}" y="${y}" class="${c}" text-anchor="${anchor}">${String(t).replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`}
function dot(x,y,c){svg+=`<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`}
label(12,26,'Public repositories','title')
;[[all.length,'Total'],[own.length,'Projects¹'],[all.filter(r=>r.fork).length,'Forks'],[own.reduce((s,r)=>s+r.stargazers_count,0),'Stars earned']].forEach(([n,t],i)=>{label(12+i*117,61,n,'big');label(12+i*117,82,t)})
label(12,123,'Most used languages','title')
let x=12
langs.slice(0,6).forEach(([k,v],i)=>{
 const w=456*v/total,c=colors[k]||['#548ad4','#42b883','#ef8262','#aa80dd','#cf7599','#85a3b8'][i]
 svg+=`<rect x="${x}" y="139" width="${w}" height="10" fill="${c}"/>`
 x+=w
 const a=12+235*(i%2),b=177+26*Math.floor(i/2)
 dot(a+5,b-5,c);label(a+18,b,k);label(a+217,b,(100*v/total).toFixed(1)+'%','','end')
})
label(12,270,'Recently pushed','title')
own.slice(0,5).forEach((r,i)=>{
 const y=270+(height-315)*(i+1)/5
 dot(17,y-5,colors[r.language]||'#8593a5');label(30,y,r.name.slice(0,29));label(286,y,r.language||'—');label(468,y,r.pushed_at.slice(0,10),'','end')
})
label(12,height-9,'¹ Projects exclude forks and this profile. Languages by bytes.')
writeFileSync('repositories.svg',svg+'</svg>')
console.log(height,langs)
