// The finished runs of every room, kept in the browser, and the tables that show them.
const RECORDS={living:'cleaner.best.64',kitchen:'cleaner.best.kitchen.85',bath:'cleaner.best.bath.69',garage:'cleaner.best.garage.120',
  outside:'cleaner.best.outside.46',stable:'cleaner.best.stable.56',poultry:'cleaner.best.poultry.60'}
export const recordKey=room=>RECORDS[room]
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
const dated=(at,locale)=>at?new Date(at).toLocaleString(locale,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—'
// The fastest run comes first.
export function runsHtml(room,format,locale){
  const runs=readRuns(room).sort((a,b)=>a.ms-b.ms||b.at-a.at),record=oldRecord(room)
  // A record that is one of the listed runs is not told twice.
  const old=record&&!runs.some(run=>run.ms===record)?'<p class="old"><span>Прежний рекорд</span> <b>'+format(record)+'</b></p>':''
  if(!runs.length)return old||'<p>Пока нет законченных уборок</p>'
  const best=runs[0]
  const rows=runs.map(run=>'<tr'+(run===best?' class="best"':'')+'>'+
    '<td>'+dated(run.at,locale)+(run===best?' ★':'')+'</td><td>'+format(run.ms)+'</td>'+
    '<td>'+(Number(run.mistakes)||0)+'</td><td>'+(Number(run.searches)||0)+'</td>'+
    '<td>'+(run===best?'—':'+'+format(run.ms-best.ms))+'</td></tr>').join('')
  return '<p class="totals"><span>Лучшее '+format(best.ms)+(best.at?' · '+dated(best.at,locale):'')+'</span><span>Уборок: '+runs.length+'</span>'+
    '<span>Меньше всего ошибок: '+Math.min(...runs.map(run=>Number(run.mistakes)||0))+'</span></p>'+
    '<table><thead><tr><th>Когда</th><th>Время</th><th>Ошибки</th><th>Поиски</th><th>До лучшего</th></tr></thead><tbody>'+rows+'</tbody></table>'+old
}
// Every room that was ever finished, with its best time; a tap opens its runs.
export function boardHtml(rooms,format,locale){
  const rows=rooms.map(({id,title})=>{
    const runs=readRuns(id),ms=runs.length?Math.min(...runs.map(run=>run.ms)):oldRecord(id)
    if(!ms)return ''
    return '<details><summary><span>'+title+'</span><small>'+(runs.length?'Уборок: '+runs.length:'')+'</small><b>'+format(ms)+'</b></summary>'+
      runsHtml(id,format,locale)+'</details>'
  }).join('')
  return rows||'<p>Пока нет законченных уборок</p>'
}
