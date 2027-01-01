// The finished runs of every room, kept in the browser, and the folder that shows them.
const RECORDS={living:'cleaner.best.64',kitchen:'cleaner.best.kitchen.85',bath:'cleaner.best.bath.69',garage:'cleaner.best.garage.120',
  outside:'cleaner.best.outside.46',stable:'cleaner.best.stable.56',poultry:'cleaner.best.poultry.60'}
export const recordKey=room=>RECORDS[room]
export const searchFee=10000,mistakeFee=5000
// The bathroom was built anew, so its runs start over.
const key=room=>'cleaner.history.'+room+(room==='bath'?'.69':'')
// The best time was kept alone, without a date, before the runs were listed.
// That record is put aside: a run that is sorted but never finished would otherwise take its place.
const oldKey=room=>key(room)+'.before'
export function keepOldRecord(room,ms){
  try{if(localStorage.getItem(oldKey(room))===null)localStorage.setItem(oldKey(room),String(ms))}catch{}
}
function oldRecord(room){
  try{return Number(localStorage.getItem(oldKey(room))??localStorage.getItem(RECORDS[room]))||0}catch{return 0}
}

export function readRuns(room){
  try{
    const runs=JSON.parse(localStorage.getItem(key(room)))
    return Array.isArray(runs)?runs.filter(run=>Number.isFinite(run?.at)&&Number.isFinite(run.ms)):[]
  }catch{return []}
}
export function addRun(room,run){
  const runs=readRuns(room)
  if(run.at&&runs.some(other=>other.at===run.at))return
  try{localStorage.setItem(key(room),JSON.stringify([...runs,run]))}catch{}
}
// Rooms finished before their runs were listed are taken from the saved games, once.
export function listSaved(cards){
  try{
    // The poultry house had no key of its own for its record.
    const stray=localStorage.getItem('undefined')
    if(stray&&!localStorage.getItem(RECORDS.poultry))localStorage.setItem(RECORDS.poultry,stray)
  }catch{}
  for(const {id,storage} of cards){
    try{
      const data=JSON.parse(localStorage.getItem(storage)),timer=data?.timer
      // A kitchen with its fridge open is not finished yet.
      if(id==='kitchen'&&data?.opened)continue
      if(timer?.phase!=='done'||!timer.eligible||timer.logged||!data.tasks?.every(t=>t===true))continue
      addRun(id,{at:timer.at||0,ms:timer.ms,mistakes:timer.mistakes||0,searches:timer.searches||0})
      timer.logged=true
      localStorage.setItem(storage,JSON.stringify(data))
    }catch{}
  }
}
const day=(at,locale)=>at?new Date(at).toLocaleDateString(locale,{day:'2-digit',month:'short'}):'—'
const month=(at,locale)=>at?new Date(at).toLocaleDateString(locale,{month:'long'})+' '+new Date(at).getFullYear():''
// The newest runs are on the first page; the record joins them however old it is.
const SHOWN=4
function pageHtml(room,number,format,locale,all){
  const runs=readRuns(room.id).sort((a,b)=>b.at-a.at),record=oldRecord(room.id)
  const best=runs.reduce((a,b)=>b.ms<a.ms?b:a,runs[0])
  const shown=all?runs:runs.filter((run,i)=>i<SHOWN||run===best)
  // A record that is one of the listed runs is not told twice.
  const old=record&&!runs.some(run=>run.ms===record)?'<p class="old"><span>Прежний рекорд</span> <b>'+format(record)+'</b></p>':''
  const time=best?.ms??record,photo=room.photo()
  const rows=shown.map(run=>{
    const fee=(Number(run.searches)||0)*searchFee+(Number(run.mistakes)||0)*mistakeFee
    return '<tr'+(run===best?' class="best"':'')+'><td>'+day(run.at,locale)+'</td><td>'+format(run.ms)+'</td>'+
      '<td>'+(Number(run.mistakes)||0)+'</td><td>'+(fee?'+'+format(fee):'—')+'</td>'+
      '<td>'+(run===best?'<span class="cup">Рекорд</span>':'+'+format(run.ms-best.ms))+'</td></tr>'
  }).join('')
  return '<p class="file">Личное дело / '+number+'</p><h3>'+room.title+'</h3>'+
    (photo?'<figure><img src="'+photo+'" alt=""></figure>':'')+
    '<p class="totals">'+(time?'<span>Лучшее время <b>'+format(time)+'</b></span>':'')+'<span>'+room.items+'</span></p>'+
    (runs.length?'<table><thead><tr><th>Дата</th><th>Время</th><th>Ошибки</th><th>Штраф</th><th>Разница</th></tr></thead><tbody>'+rows+'</tbody></table>':
      old?'':'<p>Пока нет законченных уборок</p>')+old+
    '<div class="foot"><time>'+month(runs[0]?.at,locale)+'</time>'+(shown.length<runs.length?'<button class="more">Подробнее</button>':'')+'</div>'
}
// A tab for every room; without `open` the folder opens on the room cleaned last.
export function showFolder(box,rooms,open,format,locale){
  const number=i=>String(i+1).padStart(2,'0')
  box.innerHTML='<div class="folder"><div class="sheet" role="tabpanel"></div><nav role="tablist">'+
    rooms.map((room,i)=>'<button role="tab"><span>'+number(i)+'</span><span>'+room.title+'</span></button>').join('')+'</nav></div>'
  const sheet=box.querySelector('.sheet'),tabs=[...box.querySelectorAll('[role=tab]')]
  const turn=(i,all)=>{
    tabs.forEach((tab,n)=>tab.setAttribute('aria-selected',n===i))
    sheet.innerHTML=pageHtml(rooms[i],number(i),format,locale,all)
    tabs[i].scrollIntoView({block:'nearest',inline:'nearest'})
    const more=sheet.querySelector('.more')
    if(more)more.onclick=()=>turn(i,true)
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>turn(i))
  let first=rooms.findIndex(room=>room.id===open)
  if(first<0){
    const last=rooms.map(room=>Math.max(0,...readRuns(room.id).map(run=>run.at)))
    first=last.indexOf(Math.max(...last))
  }
  turn(first)
}
