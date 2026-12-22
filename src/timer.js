// Count active play time, excluding hidden tabs and time between visits.
const timer=document.querySelector('#timer')
const display=document.querySelector('#elapsed')
const limit=document.querySelector('#limit')
const caption=document.querySelector('#timerTitle')
let recordKey,limitKey,bound=false,active=false
const searchFee=30000,mistakeFee=7000,penalty=document.querySelector('#penalty')
const mistakesLabel=document.querySelector('#mistakes')
let searches=0,mistakes=0
const fees=()=>searches*searchFee+mistakes*mistakeFee
let accumulated=0,startedAt=null,phase='ready',best=0,eligible=true,record=false
const elapsed=()=>accumulated+(startedAt===null?0:performance.now()-startedAt)

function format(ms){
  const seconds=Math.floor(ms/1000)
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function update(){
  const duration=elapsed(),goal=Number(limit.value)*60000
  const over=goal>0&&duration>goal
  const done=phase==='done'
  const remaining=goal&&!done&&!over
  display.textContent=(over&&!done?'+':'')+format(remaining?Math.ceil((goal-duration)/1000)*1000:over&&!done?duration-goal:duration)
  caption.textContent=done?'Собрано':over?'Сверх цели':goal?'Осталось':'Сборка'
  timer.classList.toggle('over',over)
  timer.classList.toggle('done',done)
  limit.disabled=done
  mistakesLabel.textContent='Ошибки '+mistakes
  penalty.hidden=fees()===0
  if(fees())penalty.textContent='Штраф +'+format(fees())
}
export function suspendTimer(){
  active=false
  accumulated=elapsed()
  startedAt=null
}
export function setupTimer(saved,partial,save,signal,kitchen){
  active=true
  recordKey=kitchen?'cleaner.best.kitchen.64':'cleaner.best.64'
  limitKey=kitchen?'cleaner.limit.kitchen':'cleaner.limit'
  searches=0;mistakes=0;phase='ready';startedAt=null;accumulated=0;best=0;record=false
  limit.value='0'
  if(saved){
    accumulated=saved.ms
    phase=saved.phase
    eligible=saved.eligible
    record=saved.record
    searches=saved.searches||0
    mistakes=saved.mistakes||0
  }else eligible=!partial
  try{
    best=Number(localStorage.getItem(recordKey))||0
    limit.value=localStorage.getItem(limitKey)||'0'
  }catch{}
  if(phase==='running'&&!document.hidden)startedAt=performance.now()
  limit.onchange=()=>{
    try{localStorage.setItem(limitKey,limit.value)}catch{}
    update()
  }
  update()
  if(bound)return
  bound=true
  const pause=()=>{
    if(startedAt===null)return
    accumulated=elapsed()
    startedAt=null
    save()
  }
  const resume=()=>{
    if(active&&phase==='running'&&startedAt===null&&!document.hidden)startedAt=performance.now()
  }
  addEventListener('pagehide',pause)
  addEventListener('pageshow',resume)
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
  setInterval(()=>{
    if(startedAt===null)return
    const wasOver=timer.classList.contains('over')
    update()
    if(!wasOver&&timer.classList.contains('over'))signal()
  },200)
}
export function startTimer(){
  if(phase!=='ready')return
  phase='running'
  startedAt=performance.now()
  update()
}
function charge(signal,kind){
  if(phase==='done')return
  startTimer()
  const wasOver=timer.classList.contains('over')
  if(kind==='search'){searches++;accumulated+=searchFee}
  else{mistakes++;accumulated+=mistakeFee}
  update()
  if(!wasOver&&timer.classList.contains('over'))signal()
}
export const chargeSearch=signal=>charge(signal,'search')
export function chargeMistake(signal){
  charge(signal,'mistake')
  penalty.animate([{background:'#ffbe95',transform:'scale(1.07)'},{background:'transparent',transform:'none'}],{duration:820})
}
export function finishTimer(){
  if(phase==='done')return
  accumulated=elapsed()
  startedAt=null
  phase='done'
  if(eligible&&accumulated>0&&(!best||accumulated<best)){
    best=accumulated
    record=true
    try{localStorage.setItem(recordKey,String(best))}catch{}
  }
  update()
}
export function saveTimer(){
  return {ms:elapsed(),phase,eligible,record,searches,mistakes}
}
export function timerResult(){
  const goal=Number(limit.value)*60000
  const result=goal?(accumulated<=goal?' · В срок':' · Время вышло'):''
  const personal=record?'Новый рекорд!':best?'Лучшее время '+format(best):''
  const breakdown=fees()?'<p>Сборка '+format(accumulated-fees())+' · Штраф +'+format(fees())+'</p>':''
  return '<p>Итоговое время <b>'+format(accumulated)+'</b>'+result+'</p>'+breakdown+
    '<p>Ошибки '+mistakes+' × 7 с · Поиск '+searches+' × 30 с</p>'+(personal?'<p>'+personal+'</p>':'')
}
