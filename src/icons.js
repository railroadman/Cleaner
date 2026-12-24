const draw=(content)=>'<svg viewBox="0 0 64 64" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5">'+content+'</svg>'
export const tools=[
 ['Рука','Зажмите вещь и перетащите её в подсвеченную секцию',draw(`
 <g stroke="#985132" transform="rotate(-20 32 32)">
 <path fill="#ffc080" d="M22 53 9 37Q4 29 12 28L21 34V10a4.5 4.5 0 0 1 9 0v15-4a4.5 4.5 0 0 1 9 0v5-2a4.5 4.5 0 0 1 9 0v5-1a4 4 0 0 1 8 0v9q0 7-8 16Z"/>
 <path stroke="#ffdfae" d="M25 11v16m9-6v5m9-2v4"/>
 <path fill="none" stroke="#d78850" d="M22 35q7-3 12 4"/>
 <rect x="20" y="49" width="31" height="11" rx="4" fill="#45bcae"/><path stroke="#99f3da" d="M24 52h18"/>
 <circle cx="45" cy="55" r="1.6" fill="#fff5c4" stroke="none"/></g>`)],
 ['Швабра','Проведите шваброй по пятнам на полу',draw(`
 <g stroke="#245864" stroke-width="2.2">
 <path d="M3 46 49 43 61 51v6L15 61 3 53Z" fill="#91cfed"/>
 <path d="M3 46 49 43 61 51 15 55Z" fill="#edffff"/>
 <path d="M7 43 49 40 58 46v5l-42 3-9-6Z" fill="#279792"/>
 <path d="M7 43 49 40l9 6-42 3Z" fill="#61e4c4"/>
 <path stroke="#effffd" stroke-width="1.5" d="M19 57l37-3"/>
 <g class="handle"><path d="M31 44 48 6" stroke-width="6.8"/><path d="M31 44 48 6" stroke="#e7f3f7" stroke-width="3.1"/>
 <rect x="42" y="1" width="7" height="17" rx="3" fill="#38b6ac" transform="rotate(24 45 10)"/></g>
 <path fill="#ffbc4b" d="M24 45a7 7 0 0 1 14-1Z"/><circle cx="31" cy="42" r="1.4" fill="#245864" stroke="none"/></g>`)],
 ['Тряпка','Протрите пятна на столе и на стекле',draw(`
 <g stroke="#a45936"><path fill="#f29362" d="M5 47L18 16l31 1 10 27q-21 16-54 3Z"/>
 <path fill="#ffcb6c" d="M4 44Q15 24 15 12Q34 18 49 12Q50 26 60 43L47 49l-5-5Q18 52 4 44Z"/>
 <path fill="none" d="M44 22q-1 16 3 25m-36-7q15 4 25 0"/><path stroke="#fff1cb" d="M22 19l-3 12"/></g>
 <path class="glint" fill="#fff2af" stroke="#e89931" d="M49 1q0 10 10 11-10 1-10 11-2-10-11-11Q48 11 49 1Z"/>`)],
 ['Пылесос','Соберите пылесосом крошки с ковра',draw(`
 <path fill="none" stroke="#40556c" stroke-width="6" d="M43 37Q57 9 40 8 26 7 19 43"/>
 <g stroke="#40556c"><rect x="28" y="29" width="32" height="24" rx="10" fill="#7489d0"/><path d="M29 42h30" fill="none"/>
 <g class="wheel"><circle cx="49" cy="48" r="9" fill="#435674"/><circle cx="49" cy="48" r="5" fill="#dae0ee"/><path d="M45 46l8 4" stroke="#677ba2"/></g>
 <path d="M20 25l6 2-5 19-6-2Z" fill="#acc4d8"/><path fill="#9daee9" d="M9 41l23 7 1 10-30-9Z"/></g>
 <path d="M37 35h6" stroke="#fff"/>`)],
 ['Лейка','Нажмите на каждое растение, чтобы полить его',draw(`
 <g stroke="#267677"><circle cx="49" cy="30" r="12" fill="none" stroke-width="5"/>
 <path fill="#63cdbc" d="M17 22h32v27q-16 6-31 0l-1-10L4 18l6-3 10 10Z"/>
 <ellipse cx="33" cy="22" rx="16" ry="4" fill="#3ca398"/><path fill="#fcca55" d="M2 19 11 9l4 6-9 8Z"/>
 <path fill="#d6fff8" stroke="none" d="M34 28q-15 17 0 18 14-2 0-18"/></g>`)],
 ['Пылесос','Соберите промышленным пылесосом мусор и пыль',draw(`
 <g stroke="#27434d">
 <path fill="#f2a22c" d="M29 25q0-13 14-13t14 13Z"/>
 <path fill="none" d="M37 13q6-7 12 0"/>
 <rect x="29" y="24" width="28" height="28" rx="6" fill="#b9c7cf"/>
 <path fill="#eef4f6" stroke="none" d="M35 29h4v18h-4z"/>
 <circle cx="36" cy="55" r="5" fill="#353f49"/><circle cx="50" cy="55" r="5" fill="#353f49"/>
 <g class="handle"><path fill="none" d="M31 34C13 22 8 34 13 51" stroke-width="9"/><path fill="none" stroke="#64747e" d="M31 34C13 22 8 34 13 51" stroke-width="4"/></g>
 <path fill="#353f49" d="M3 59l5-9h10l5 9Z"/></g>`)],
 ['Губка','Намыльте грязные части машины губкой',draw(`
 <g stroke="#a46d12"><path fill="#ffd447" d="M8 30Q8 24 15 24l34-2q8 0 8 7l-1 19q0 6-7 7l-33 2q-8 0-8-7Z"/>
 <path fill="#ffe88a" d="M11 30q21-7 43-2-20 10-43 2Z"/>
 <g fill="#e0a81c" stroke="none"><circle cx="20" cy="42" r="3"/><circle cx="31" cy="49" r="2"/><circle cx="38" cy="39" r="2.6"/><circle cx="48" cy="45" r="3.2"/></g></g>
 <g class="glint" fill="#e6fbff" stroke="#4fa9d2"><circle cx="46" cy="14" r="7"/><circle cx="32" cy="11" r="4.5"/><circle cx="57" cy="24" r="4"/></g>`)],
 ['Раство\u00adритель','Брызните растворителем на масло',draw(`
 <g stroke="#6b4a10">
 <path fill="#f6c945" d="M27 30h18q9 6 9 15v11q0 4-4 4H26q-4 0-4-4V45q0-9 5-15Z"/>
 <rect x="30" y="22" width="12" height="8" fill="#e7eef2"/>
 <path fill="#d9503f" d="M21 11h22q7 0 7 6v5H30l-3-3h-6Z"/>
 <path fill="#353f49" d="M29 22q-1 9-8 11l-3-4q6-2 6-7Z"/>
 <rect x="27" y="39" width="22" height="15" rx="2" fill="#fff8e6"/>
 <path fill="#3d9c9a" stroke="none" d="M38 41q7 8 0 11-7-3 0-11Z"/></g>
 <g class="glint" fill="#bff0ff" stroke="#4fa9d2"><circle cx="12" cy="13" r="3"/><circle cx="7" cy="22" r="2.4"/><circle cx="14" cy="24" r="2"/></g>`)],
 ['Мойка','Смойте грязь мойкой высокого давления',draw(`
 <g stroke="#27434d">
 <path fill="none" stroke-width="8" d="M51 35q12 9 4 25"/><path fill="none" stroke="#45bcae" stroke-width="3.5" d="M51 35q12 9 4 25"/>
 <g class="handle"><path d="M32 26 15 42" stroke-width="8"/><path d="M32 26 15 42" stroke="#cfd9df" stroke-width="3.5"/></g>
 <path fill="#f2c230" d="M31 16l23 6q7 3 5 11l-4 12-9-3 3-9-6-2-6 6-10-9Z"/>
 <path fill="#353f49" d="M10 37l10 10-7 5-8-8Z"/></g>
 <g class="glint" fill="none" stroke="#4fa9d2"><path d="M7 51 2 59M12 54l-1 8M4 48 0 51"/></g>`)]
]
// Work gloves, worn in the garage.
export const glove=draw(`
 <g class="glove" stroke="#27434d" transform="rotate(-20 32 32)">
 <path fill="#f2a22c" d="M22 53 9 37Q4 29 12 28L21 34V10a4.5 4.5 0 0 1 9 0v15-4a4.5 4.5 0 0 1 9 0v5-2a4.5 4.5 0 0 1 9 0v5-1a4 4 0 0 1 8 0v9q0 7-8 16Z"/>
 <path fill="#4a5a66" d="M21 12a4.500 4.500 0 0 1 9 0v3h-9Zm9 11a4.500 4.500 0 0 1 9 0v3h-9Zm9 1a4.500 4.500 0 0 1 9 0v3h-9Zm9 4a4 4 0 0 1 8 0v3h-8Z"/>
 <path fill="#4a5a66" d="M22 37q11-7 24-1 0 10-9 14H27Z"/>
 <rect x="18" y="48" width="35" height="13" rx="3" fill="#353f49"/><path fill="none" stroke="#8fa1ac" d="M24 51v7m8-7v7m8-7v7m7-7v7"/></g>`)
export const gloveGrip=draw(`
 <g class="glove" stroke="#27434d">
 <path fill="#f2a22c" d="M20 49C13 43 6 34 4 23Q2 15 8 14Q13 13 15 20Q18 30 25 31Q32 33 39 29Q45 24 47 15Q49 8 55 9Q61 11 60 19Q59 37 46 49Z"/>
 <path fill="#4a5a66" d="M20 40q13 2 24-6-1 9-8 14H26Z"/>
 <path fill="#f2a22c" d="M47 22q2-7 9-5 6 3 3 10-3 6-9 4M43 31q4-5 10-2 5 4 1 10-4 5-9 2"/>
 <rect x="16" y="46" width="35" height="14" rx="3" fill="#353f49"/><path fill="none" stroke="#8fa1ac" d="M22 49v8m8-8v8m8-8v8m7-8v8"/></g>`)
export const grip=draw(`
 <g stroke="#985132">
 <path fill="#ffc080" d="M20 49C13 43 6 34 4 23Q2 15 8 14Q13 13 15 20Q18 30 25 31Q32 33 39 29Q45 24 47 15Q49 8 55 9Q61 11 60 19Q59 37 46 49Z"/>
 <path fill="#ffcb93" d="M47 22q2-7 9-5 6 3 3 10-3 6-9 4M43 31q4-5 10-2 5 4 1 10-4 5-9 2"/>
 <path fill="none" stroke="#d78850" d="M15 37q9 2 14-5"/>
 <path stroke="#ffdfae" d="M9 19q1 7 4 12m41-17q2 1 2 4"/>
 <rect x="17" y="47" width="32" height="12" rx="4" fill="#45bcae"/><path stroke="#99f3da" d="M21 51h19"/>
 <circle cx="43" cy="54" r="1.6" fill="#fff5c4" stroke="none"/>
 </g>`)
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'
export const icons={
  help:icon('<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 116 0c0 2-3 2-3 4m0 3.5v.1"/>'),
  sound:icon('<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>'),
  mute:icon('<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>'),
  reset:icon('<path d="M4 10a8.5 8.5 0 1 1 1.5 7M4 4v6h6"/>'),
  plus:icon('<path d="M5 12h14m-7-7v14"/>'),
  minus:icon('<path d="M5 12h14"/>'),
  fit:icon('<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/><circle cx="12" cy="12" r="2"/>'),
  left:icon('<path d="M7 5 2 10l5 5m-4-5h13a5 5 0 0 1 0 10h-3"/>'),
  right:icon('<path d="m17 5 5 5-5 5m4-5H8a5 5 0 0 0 0 10h3"/>')
}
