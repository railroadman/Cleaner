// The code speaks Russian; a dictionary from src/lang puts what the player sees into the chosen language.
const dictionaries=typeof LANGS==='undefined'?{}:LANGS
const storageKey='cleaner.lang'
export const languages=[['ru','Русский'],...Object.entries(dictionaries).map(([code,d])=>[code,d.name])]
const known=code=>languages.some(([c])=>c===code)
function choose(){
  try{const saved=localStorage.getItem(storageKey);if(known(saved))return saved}catch{}
  return (navigator.languages||[]).map(tag=>tag.slice(0,2).toLowerCase()).find(known)||(known('en')?'en':'ru')
}
export const lang=choose()
// What a language still lacks is shown in English.
const words=lang==='ru'?null:{...dictionaries.en?.words,...dictionaries[lang]?.words}

const russian=/[А-Яа-яЁё]/
const tidy=text=>text.replace(/\u00ad/g,'').replace(/\s+/g,' ').trim()
// A key with {} fits any text in that place; the one with the most letters of its own is tried first.
const patterns=Object.entries(words||{}).filter(([from])=>from.includes('{}'))
  .sort(([a],[b])=>b.length-a.length)
  .map(([from,to])=>[new RegExp('^'+from.split('{}').map(part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('(.+?)')+'$'),to])
function find(text){
  if(words[text]!==undefined)return words[text]
  for(const [pattern,to] of patterns){
    const found=text.match(pattern)
    // {} takes the captured parts in turn, {0} and {1} let a translation change their order.
    if(found){let next=0;return to.replace(/\{(\d?)\}/g,(_,n)=>tr(found[n?Number(n)+1:++next]))}
  }
  const parts=text.split(' · ')
  return parts.length>1?parts.map(tr).join(' · '):text
}
const cache=new Map()
export function tr(text){
  if(!words||typeof text!=='string'||!russian.test(text))return text
  let out=cache.get(text)
  if(out===undefined){
    out=text.match(/^\s*/)[0]+find(tidy(text))+text.match(/\s*$/)[0]
    cache.set(text,out)
  }
  return out
}

const attributes=['title','aria-label','alt']
const skipped=node=>node.nodeType===1&&(node.tagName==='SCRIPT'||node.tagName==='STYLE'||node.getAttribute('translate')==='no')
function attribute(node,name){
  const value=node.getAttribute(name)
  if(value&&tr(value)!==value)node.setAttribute(name,tr(value))
}
function walk(node){
  if(node.nodeType===3){
    if(tr(node.nodeValue)!==node.nodeValue)node.nodeValue=tr(node.nodeValue)
  }else if(node.nodeType===1&&!skipped(node)){
    attributes.forEach(name=>attribute(node,name))
    node.childNodes.forEach(walk)
  }
}
// Translates the page and everything written to it later, and fills the list of languages.
export function startLanguage(select){
  document.documentElement.lang=lang
  for(const [code,name] of languages)select.append(new Option(name,code,false,code===lang))
  select.onchange=()=>{
    try{localStorage.setItem(storageKey,select.value)}catch{}
    location.reload()
  }
  if(!words)return
  walk(document.documentElement)
  new MutationObserver(changes=>{
    for(const change of changes){
      if(change.type==='childList')change.addedNodes.forEach(walk)
      else if(change.type==='characterData')walk(change.target)
      else if(!skipped(change.target))attribute(change.target,change.attributeName)
    }
  }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes})
}
