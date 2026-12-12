import clientSource from '@ripple/client/source?raw'
import { examples, api } from './examples.js'
import { compileQuery, runIsolated } from './runner.js'

const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const paths = {
  menu:'M3 6h18M3 12h18M3 18h18',moon:'M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
  book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  share:'M8 11l8-4M8 13l8 4M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  users:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-1q0-5 8-5t8 5v1M17 4q6 4 0 8m2 4q3 1 3 5',
  chart:'M4 3v17h17M9 15v-4m5 4V5m5 10V8',
  filter:'M3 4h18l-7 9v6l-4 2v-8Z',
  alert:'M12 3 1.8 21h20.4L12 3ZM12 10v4m0 3v.3',
  table:'M3 5q0-1 1-1h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1ZM3 9h18M3 14.5h18M10 9v11',
  check:'m5 12 4 4L19 6',
  stop:'M5 5h14v14H5Z',
  right:'m9 6 6 6-6 6',
  cart:'M2 3h3l3 13h11l3-10H6M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0m10 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  form:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M7 8h10M7 12h10M7 16h4',
  cloud:'M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8Z',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3',
  undo:'M3 10a9 9 0 1 1 2 8M3 4v6h6',play:'M6 4Q6 2 8 3l13 8q1.5 1 0 2L8 21q-2 1-2-1Z',
  code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
  copy:'M9 8h10q2 0 2 2v9q0 2-2 2H9q-2 0-2-2v-9q0-2 2-2M3 15V5q0-2 2-2h10',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  monitor:'M4 3h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V5q0-2 2-2M12 17v4m-4 0h8',
  refresh:'M20 10a8.5 8.5 0 0 0-15-3L3 10m0-6v6h6m-6 4a8.5 8.5 0 0 0 15 3l3-3m0 6v-6h-6',
  terminal:'m4 5 7 7-7 7m9 0h7',braces:'M9 3H7q-2 0-2 2v4q0 3-3 3 3 0 3 3v4q0 2 2 2h2M15 3h2q2 0 2 2v4q0 3 3 3-3 0-3 3v4q0 2-2 2h-2',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7',
  down:'m6 9 6 6 6-6',up:'m6 15 6-6 6 6',x:'M5 5l14 14M19 5 5 19'
}
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
$$('[data-icon]').forEach(el => {
  el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
  if (el.title) el.setAttribute('aria-label',el.title)
})
function replaceIcon(el,name,title) {
  el.innerHTML=icon(name)
  el.title=title
  el.setAttribute('aria-label',title)
}
function element(tag, str, cls) {
  const node=document.createElement(tag)
  if(cls) node.className=cls
  node.textContent=str
  return node
}
const editor=$('#editor'), sets=$('#sets')
const drafts=new Map()
let current, draft, timer, cancel, runId=0, busy=false, lastRun=null
const downloadUrl=URL.createObjectURL(new Blob([clientSource], {type:'text/plain'}))
$('#download-client').href=downloadUrl
function compilerReady() {
  if(window.ts?.transpileModule) return Promise.resolve(window.ts)
  return new Promise((resolve,reject)=>{
    const start=Date.now()
    const interval=setInterval(()=>{
      if(window.ts?.transpileModule){
        clearInterval(interval)
        resolve(window.ts)
      }else if(Date.now()-start>12000){
        clearInterval(interval)
        reject(Error('TypeScript could not load from the CDN. Check your connection and reload.'))
      }
    },60)
  })
}
function toast(message) {
  clearTimeout(timer)
  $('#toast').textContent=message
  $('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,2200)
}
function setStatus(message, mode=''){
  const bar=$('#status')
  bar.className=mode
  bar.textContent=message
  if (mode==='ok') bar.insertAdjacentHTML('afterbegin',icon('check'))
  if (mode==='error') bar.insertAdjacentHTML('afterbegin',icon('alert'))
}
function clearResults(){
  sets.replaceChildren()
  $('#total').textContent='0'
  lastRun=null
}
function running(value){
  busy=value
  updateRunLabel()
  $('#key').hidden=value
  $('#run svg').outerHTML=icon(value?'stop':'play')
}
function stop(message='Execution stopped'){
  ++runId
  cancel?.()
  cancel=null
  if(busy) setStatus(message)
  running(false)
}
function jump(line){
  $('.results.expanded .expand')?.click()
  const rows=editor.value.split('\n')
  const at=rows.slice(0,line-1).reduce((n,row)=>n+row.length+1,0)
  editor.focus()
  editor.setSelectionRange(at,at)
  editor.scrollTop=Math.max(0,(line-4)*parseFloat(getComputedStyle(editor).lineHeight))
  syncScroll()
}
function jsonMarkup(json){
  return json.replace(/"(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\btrue\b|\bfalse\b|\bnull\b|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|[<>&]/gi,(v,i)=>{
    const color=v.startsWith('"')?(json[i+v.length]===':'?'key':'string'):/[<>&]/.test(v)?'punctuation':isNaN(Number(v))?'boolean':'number'
    return '<span class="token '+color+'">'+escapeText(v)+'</span>'
  })
}
function makeTable(rows){
  if(!rows.length) return element('p','No rows returned.','empty')
  const table=element('table','')
  const objects=rows.map(row=>row!==null && typeof row==='object' && !Array.isArray(row)?row:{value:row})
  const keys=[...new Set(objects.flatMap(obj=>Object.keys(obj)))]
  if(keys.length>100) return element('p','Over 100 columns. Switch to JSON to view all fields.','empty')
  const head=table.createTHead().insertRow()
  head.append(element('th','#'))
  for(const name of keys) head.append(element('th',name))
  const tbody=table.createTBody()
  objects.slice(0,500).forEach((row,i)=>{
    const tr=tbody.insertRow()
    tr.append(element('td',i+1))
    for(const key of keys){
      const value=Object.hasOwn(row,key)?row[key]:undefined
      const text=value===undefined?'—':typeof value==='string'?value:JSON.stringify(value)
      const cell=element('td',text,value===null?'null':typeof value)
      tr.append(cell)
    }
  })
  const box=element('div','','table-wrap')
  box.append(table)
  if(rows.length>500) box.append(element('p','Showing 500 rows. JSON contains all rows.','empty'))
  return box
}
function showResult(result){
  const {index,line,method,error,ms}=result
  const isError=typeof error==='string'
  const data=isError?undefined:JSON.parse(result.json)
  const json=isError?error:JSON.stringify(data,null,2)
  const array=Array.isArray(data)
  const canTable=data!==null && typeof data==='object'
  const section=element('section','','result'+(isError?' failed':''))
  const top=element('div','','result-head')
  const toggle=element('button','Result '+index,'toggle')
  toggle.insertAdjacentHTML('afterbegin',icon('down'))
  toggle.setAttribute('aria-expanded','true')
  const link=element('button','Ln '+line,'line')
  link.title='Go to line '+line
  link.onclick=()=>jump(line)
  top.append(toggle,link,element('div','','grow'))
  const views=element('div','','views')
  const content=element('div','','payload')
  const foot=element('div','','result-meta')
  if(method) foot.append(element('span',method))
  const rows=array?data.length:1
  foot.append(element('span',isError?'Error':array?rows+(rows===1?' row':' rows'):data===null?'null':typeof data))
  if(ms!==undefined) foot.append(element('span',ms+' ms'))
  const draw=mode=>{
    for(const btn of views.children)btn.setAttribute('aria-pressed',btn.textContent===mode)
    if(mode==='Table') content.replaceChildren(makeTable(array?data:[data]))
    else{
      const pre=element('pre',json)
      if(!isError && json.length<100000) pre.innerHTML=jsonMarkup(json)
      content.replaceChildren(pre)
    }
  }
  if(canTable){
    for(const name of ['Table','JSON']){
      const btn=element('button',name)
      btn.onclick=()=>draw(name)
      views.append(btn)
    }
    top.append(views)
  }
  const copyBtn=element('button','','icon')
  replaceIcon(copyBtn,'copy','Copy result '+index)
  copyBtn.onclick=()=>copy(json,'Result copied')
  top.append(copyBtn)
  toggle.onclick=()=>{
    const close=!content.hidden
    toggle.setAttribute('aria-expanded',String(!close))
    content.hidden=foot.hidden=close
  }
  draw(array?'Table':'JSON')
  section.append(top,content,foot)
  sets.append(section)
  $('#total').textContent=sets.children.length
}
async function run(selection=false){
  const selected=selection && editor.selectionStart!==editor.selectionEnd
  const offset=selected?editor.value.slice(0,editor.selectionStart).split('\n').length-1:0
  const input=selected?editor.value.slice(editor.selectionStart,editor.selectionEnd):editor.value
  stop()
  clearResults()
  delete draft.review
  lastRun=editor.value
  const id=runId
  running(true)
  setStatus(window.ts?'Running…':'Loading TypeScript…')
  const fail=(message,line=offset+1)=>{
    if(id!==runId)return
    stop()
    showResult({index:sets.children.length+1,line,error:message})
    setStatus('Execution failed','error')
  }
  try{
    const ts=await compilerReady()
    if(id!==runId)return
    const compiled=compileQuery(ts,clientSource,input,offset)
    setStatus(selected?'Running selection…':'Running…')
    cancel=runIsolated(compiled, event=>{
      if(id!==runId)return
      try{
        if(event.kind==='set') showResult(event)
        if(event.kind==='failure')fail(event.error)
        if(event.kind==='done'){
          stop()
          const title=event.failed?event.failed+(event.failed===1?' error':' errors'):event.count?'Completed':'No values returned'
          setStatus(title+(selected?' · Selection':'')+' · '+event.ms+' ms',event.failed?'error':'ok')
          if(lastRun!==editor.value) setStatus('Code changed. Run to update results.')
        }
      }catch(error){fail(error.message)}
    })
  }catch(error){fail(error.message,error.line)}
}

const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function highlight(value,lang) {
  const grammar=window.Prism?.languages[lang]
  if(grammar && value.length<60000) return Prism.highlight(value,grammar,lang)
  if(lang!=='typescript') return escapeText(value)
  // Basic syntax colors when the CDN is unavailable.
  const re=/(\/\/[^\n]*)|('[^'\n]*'|"[^"\n]*")|\b(const|let|function|return|if|else|async|await|new|true|false|null)\b|(\b\d+\b)|(\b\w+)(?=\()|(\b\w+)(?=:)/g
  let out='', i=0
  for(const m of value.matchAll(re)){
    const cls=['comment','string','keyword','number','function','property'][m.slice(1).findIndex(Boolean)]
    out+=escapeText(value.slice(i,m.index))+'<span class="token '+cls+'">'+escapeText(m[0])+'</span>'
    i=m.index+m[0].length
  }
  return out+escapeText(value.slice(i))
}
function syncScroll() {
  $('.editing pre').scrollTo(editor.scrollLeft,editor.scrollTop)
  $('#lines').scrollTop=editor.scrollTop
}
function updateRunLabel(){
  const selected=editor.selectionStart!==editor.selectionEnd
  $('#run-label').textContent=busy?'Stop':selected && innerWidth>840?'Run selection':'Run'
  $('#run').title=busy?'Stop execution':selected?'Run selected TypeScript':'Run all TypeScript'
}
function position() {
  updateRunLabel()
  const text=editor.value.slice(0,editor.selectionStart)
  $('#position').textContent='Ln '+text.split('\n').length+', Col '+(text.length-text.lastIndexOf('\n'))
}
function changed(){return draft.ts!==current.ts}
function paint() {
  $('#highlight').innerHTML=highlight(editor.value+'\n','typescript')
  $('#lines').textContent=editor.value.split('\n').map((_,i)=>i+1).join('\n')+'\n '
  $('#changed').hidden=!changed()
  if(lastRun!==null && lastRun!==editor.value && !busy) setStatus('Code changed. Run to update results.')
  syncScroll()
  position()
}
function showDraft(){
  editor.value=draft.ts
  editor.setSelectionRange(0,0)
  editor.scrollTo(0,0)
  paint()
}
editor.oninput=()=>{draft.ts=editor.value;paint()}
editor.onscroll=syncScroll
editor.onkeydown=event=>{
  if(event.key==='Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey){
    event.preventDefault()
    editor.setRangeText('  ',editor.selectionStart,editor.selectionEnd,'end')
    editor.oninput()
  }
}
document.addEventListener('selectionchange',position)
editor.onselect=position
editor.onkeyup=position
editor.onclick=position
$('#run').onclick=()=>busy?stop():run(true)
$('#clear').onclick=()=>{stop();clearResults();setStatus('Results cleared')}
$$('.expand').forEach(el=>el.onclick=()=>{
  const panel=el.closest('.panel')
  const full=panel.classList.toggle('expanded')
  const name=panel.classList.contains('source')?'editor':'results'
  replaceIcon(el,full?'shrink':'expand',(full?'Shrink ':'Expand ')+name)
  syncScroll()
})
function toggleMenu(open) {
  document.body.classList.toggle('open',open)
  $('#scrim').hidden=!open
  $('#menu').setAttribute('aria-expanded',open)
}
$('#menu').onclick=()=>toggleMenu(!document.body.classList.contains('open'))
$('#scrim').onclick=()=>toggleMenu(false)
matchMedia('(max-width:1080px)').onchange=()=>toggleMenu(false)
function navigate(example) {
  const url=new URL(location.href)
  url.searchParams.delete('code')
  url.searchParams.set('example',example.id)
  history.pushState(null,'',url)
  loadExample()
}
function loadExample() {
  const params=new URLSearchParams(location.search)
  current=examples.find(ex=>ex.id===params.get('example'))||examples[0]
  draft=drafts.get(current.id)||{...current}
  let shared=false
  if(params.has('code')){
    try{
      const values=JSON.parse(params.get('code'))
      if(typeof values.ts!=='string') throw Error()
      draft={...current,ts:values.ts,review:true}
      shared=true
    }catch{toast('Invalid shared code. Showing example.')}
  }
  drafts.set(current.id,draft)
  $('#title').textContent=current.name
  document.title=current.name+' · Ripple TypeScript Playground'
  $('#description').textContent=current.description
  $$('#examples button').forEach(el=>{
    if(el.dataset.id===current.id) el.setAttribute('aria-current','page')
    else el.removeAttribute('aria-current')
  })
  showDraft()
  toggleMenu(false)
  if(shared || draft.review){
    stop();clearResults();setStatus('Review shared TypeScript before running it.')
  }else run()
}
window.onpopstate=loadExample
function resetExample(){
  delete draft.review
  Object.assign(draft,current)
  if(location.search.includes('code=')) history.replaceState(null,'','?example='+current.id)
  showDraft()
  run()
}
$('#restore').onclick=()=>changed()?$('#confirm').showModal():resetExample()
$('#confirm').onclose=()=>{if($('#confirm').returnValue==='reset') resetExample();$('#confirm').returnValue=''}
for(const ex of examples) {
  const btn=element('button',ex.name)
  btn.dataset.id=ex.id
  btn.insertAdjacentHTML('afterbegin',icon(ex.icon))
  btn.onclick=()=>navigate(ex)
  $('#examples').append(btn)
}
function docs(method) {
  const dialog=$('#manual'), body=$('.doc-body')
  const [signature,details,code]=api[method]||[
    'Running TypeScript',
    'Ripple is a sample client backed by local data. Each top-level expression that produces a JSON value creates a result set. Promises resolve in statement order. Select a block of code to run it separately.',
    'const id: number = 1042\nRipple.getCustomer(id)\nRipple.getOrders(id)'
  ]
  const title=element('h2',signature)
  title.id='doc-title'
  const sample=element('pre',code)
  sample.innerHTML=highlight(code,'typescript')
  body.replaceChildren(title,element('p',details),sample)
  if(!method){
    body.append(element('h3','Execution rules'),element('p','Press Run or Ctrl / ⌘ + Enter. Declarations set up variables. To inspect one, put its name on a separate line. Undefined values are skipped. Use await to work with a promise inside a declaration. An explicit return ends the batch.'),
      element('p','Expression errors appear beside successful results. Setup errors stop the batch. Each run starts with a fresh client and a 15-second timeout. The sandbox blocks network requests. TypeScript is transpiled without type checking.'),
      element('p','Switch between JSON and table views for structured data. Click a line number to jump to its statement. Edits stay in memory until reload.'))
    const link=element('a','Download ripple.ts')
    link.href=downloadUrl
    link.download='ripple.ts'
    body.append(link)
  }
  const links=element('div','','links')
  for(const key of Object.keys(api)) {
    const btn=element('button',key+'()')
    btn.onclick=()=>docs(key)
    links.append(btn)
  }
  body.append(element('h3','API reference'),links)
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
$('.doc-top button').onclick=()=>$('#manual').close()
$('#docs').onclick=()=>docs()
for(const key of Object.keys(api)){
  const btn=element('button',key+'()')
  btn.prepend(element('span','ƒ','fn'))
  btn.onclick=()=>{toggleMenu(false);docs(key)}
  $('#api').append(btn)
}
$('#search').oninput=event=>{
  const term=event.target.value.trim().toLowerCase()
  for(const section of $$('nav section')){
    const buttons=[...section.querySelectorAll('button')]
    buttons.forEach(btn=>btn.hidden=!btn.textContent.toLowerCase().includes(term))
    section.hidden=buttons.every(btn=>btn.hidden)
  }
  $('#no-results').hidden=!!$('nav button:not([hidden])')
}
$('#search').onkeydown=event=>{
  if(event.key==='Enter') $('nav button:not([hidden])')?.click()
}
async function copy(text,message){
  try {
    await navigator.clipboard.writeText(text)
    toast(message)
  }catch{
    const input=element('textarea',text)
    const parent=$('dialog[open]')||document.body
    parent.append(input)
    input.select()
    try{if(!document.execCommand('copy')) throw Error();toast(message)}
    catch{toast('Select the text and copy it manually')}
    input.remove()
  }
}
$('#copy').onclick=()=>copy(editor.value,'Code copied')
$('#share').onclick=()=>{
  const url=new URL(location.pathname,location.origin)
  url.searchParams.set('example',current.id)
  if(changed()) url.searchParams.set('code',JSON.stringify({ts:draft.ts}))
  $('#share-box input').value=url.href
  $('#share-box').showModal()
  $('#share-box input').select()
}
$('#copy-url').onclick=()=>{copy($('#share-box input').value,'Link copied');$('#share-box').close()}
function isDark(){return document.documentElement.classList.contains('dark')}
function setTheme(dark) {
  document.documentElement.classList.toggle('dark',dark)
  replaceIcon($('#theme'),dark?'sun':'moon',dark?'Light theme':'Dark theme')

  try{localStorage.setItem('ripple-theme',dark?'dark':'light')}catch{}
}
$('#theme').onclick=()=>setTheme(!isDark())
if(/Mac|iPhone|iPad/.test(navigator.platform)) $('#key').textContent='⌘ ↵'
document.addEventListener('keydown',event=>{
  if($('dialog[open]'))return
  if(event.key==='Escape'){
    toggleMenu(false)
    $('.expanded .expand')?.click()
    if(document.activeElement===editor) editor.blur()
  }
  if(event.key==='/' && !event.ctrlKey && !event.metaKey && !event.target.matches('input,textarea')){
    event.preventDefault()
    if(matchMedia('(max-width:1080px)').matches) toggleMenu(true)
    $('#search').focus()
  }
  if(event.key==='Enter' && (event.metaKey||event.ctrlKey)){
    event.preventDefault()
    if(!busy) run(true)
  }
})
let dark=false
try{dark=localStorage.getItem('ripple-theme')==='dark'}catch{}
setTheme(dark)
loadExample()
