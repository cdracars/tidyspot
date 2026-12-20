const $=id=>document.getElementById(id)
const open=indexedDB.open('tidyspot',1)
open.onupgradeneeded=()=>open.result.createObjectStore('session')
const result=req=>new Promise((resolve,reject)=>{
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
})
const db=await result(open)
const store=()=>db.transaction('session','readwrite').objectStore('session')
let state=await result(store().get(1))||{rooms:[],at:0}
let writes=0,controller,manualOnly=false
let history=[],moving=false,busy=false
const room=()=>state.rooms[state.at]
const pending=r=>r.tasks.filter(t=>!t.done)
const say=msg=>$('notice').textContent=msg
function change(fn){
  history.push(structuredClone(state))
  if(history.length>15)history.shift()
  fn()
  save()
}
function save(){
  const req=store().put(state,1)
  const token=String(++writes)
  document.body.dataset.saving=token
  req.transaction.oncomplete=()=>{
    if(document.body.dataset.saving===token)delete document.body.dataset.saving
  }
  req.transaction.onabort=()=>say('Browser storage full. Changes may be lost on reload.')
  moving=false
  say('')
  draw()
}
let sampleArt
async function showPhoto(img,r){
  if(r.src!=='/room.svg')return img.src=r.src
  try{
    sampleArt??=fetch(r.src).then(response=>response.text())
    const svg=new DOMParser().parseFromString(await sampleArt,'image/svg+xml')
    const objects=['mug','shirt','books']
    for(const task of r.tasks){
      if(task.done && objects[task.n-1])svg.getElementById(objects[task.n-1])?.remove()
    }
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
  }catch{
    sampleArt=null
    img.src=r.src
  }
}
function draw(){
  const r=room(), v=$('view')
  $('clear').hidden=!r
  if(!r){
    v.innerHTML=`<div class="photo"><img src="/room.svg" alt="A living room with a mug, shirt and books"><div class="mark" style="left:18%;top:28%;width:18%;height:17%"><span>1</span></div></div>
    <h1>One spot at a time.</h1><p>Choose a few room photos. Start with one small thing you can put away.</p>
    <button class="primary wide" id="add">Choose photos</button><button class="wide" id="demo">Try the sample room</button>
    <button class="plain wide" id="offline">Choose photos to mark myself</button><p><small>Photos stay in this browser and go to your own computer for analysis. Clear the session to remove the saved copy.</small></p>`
    $('offline').onclick=()=>{manualOnly=true;$('files').click()}
    $('demo').onclick=()=>change(()=>state.rooms.push({src:'/room.svg',tasks:[
      ['Take the red mug to the sink.',[180,280,360,450]],['Put the blue shirt in the hamper.',[170,680,420,940]],['Return the books to the shelf.',[590,660,850,875]]
    ].map(([action,box],i)=>({action,box,n:i+1}))}))
  }else{
    const list=pending(r), t=list[0], done=r.tasks.length-list.length
    const hasNext=state.rooms.some(other=>other!==r && pending(other).length>0)
    const [x,y,a,b]=t?.box||[0,0,0,0]
    v.innerHTML=`<nav><select id="which" aria-label="Current photo">${state.rooms.map((s,i)=>'<option value="'+i+'">Photo '+(i+1)+' · '+pending(s).length+' left</option>').join('')}</select><button class="plain" id="add">Add photos</button></nav>
    <div class="photo" id="frame"><img id="pic" alt="Current room">${t?'<div class="mark"><span>'+t.n+'</span></div>':''}</div>
    <nav><small>${done} of ${r.tasks.length} done</small><button class="plain" id="move" ${t?'':'hidden'}>${moving?'Cancel move':'Move marker'}</button></nav>
    <progress value="${done}" max="${r.tasks.length||1}"></progress>
    <h1 id="action"></h1>
    <div class="row"><button id="undo" ${history.length?'':'disabled'}>Undo</button>${t?'<button id="skip">Skip</button><button class="primary" id="done">✓ Done</button>':hasNext?'<button class="primary" id="next">Next photo</button>':''}</div>
    <footer><div class="row"><button id="manual" class="plain">Add a task</button><button id="update" ${!t||r.src.startsWith('/')?'hidden':''}>Update photo</button></div></footer>`
    showPhoto($('pic'),r)
    $('which').value=state.at
    $('which').onchange=e=>{state.at=+e.target.value;save()}
    $('action').textContent=moving?'Tap the object in the photo.':t?.action||(!done?'No tasks yet.':hasNext?'This photo is finished.':'All tasks done!')
    $('undo').onclick=()=>{state=history.pop();save()}
    $('manual').onclick=()=>{
      const action=prompt('What needs doing?')?.trim()
      if(action){change(()=>r.tasks.unshift({action,n:r.tasks.length+1,box:[400,400,600,600]}));moving=true;draw()}
    }
    if(t){
      Object.assign(v.querySelector('.mark').style,{left:x/10+'%',top:y/10+'%',width:(a-x)/10+'%',height:(b-y)/10+'%'})
      $('move').onclick=()=>{moving=!moving;draw()}
      $('pic').onclick=e=>{
        if(!moving)return
        const rect=e.target.getBoundingClientRect()
        const l=Math.max(0,Math.min(1000-a+x,1000*(e.clientX-rect.left)/rect.width-(a-x)/2))
        const u=Math.max(0,Math.min(1000-b+y,1000*(e.clientY-rect.top)/rect.height-(b-y)/2))
        change(()=>t.box=[l,u,l+a-x,u+b-y])
      }
      $('done').onclick=()=>change(()=>t.done=true)
      $('skip').onclick=()=>change(()=>{
        r.tasks.splice(r.tasks.indexOf(t),1)
        r.tasks.push(t)
        if(list.length===1)advance()
      })
      $('update').onclick=()=>$('after').click()
    }else if(hasNext) $('next').onclick=advance
  }
  $('add').onclick=()=>{manualOnly=false;$('files').click()}
  $('view').inert=busy
  $('clear').disabled=busy
}
function advance(){
  for(let i=1;i<state.rooms.length;i++){
    const j=(state.at+i)%state.rooms.length
    if(pending(state.rooms[j]).length){state.at=j;save();return}
  }
  say(room().tasks.some(t=>!t.done)?'Only one task left. You can come back to it later.':'No more photos with tasks.')
  draw()
}
$('clear').onclick=()=>{
  if(!confirm('Remove all photos and progress from this browser?'))return
  history=[]
  state={rooms:[],at:0}
  store().delete(1)
  say('')
  draw()
}
async function resize(file){
  const img=new Image()
  img.src=URL.createObjectURL(file)
  try{
    await img.decode()
    const c=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(img.width,img.height))
    c.width=img.width*scale;c.height=img.height*scale
    c.getContext('2d').drawImage(img,0,0,c.width,c.height)
    return c.toDataURL('image/jpeg',.82)
  }finally{URL.revokeObjectURL(img.src)}
}
async function load(input,update){
  const files=Array.from(input.files)
  input.value=''
  if(!files.length)return
  controller=new AbortController()
  $('cancel').hidden=manualOnly&&!update
  $('cancel').onclick=()=>controller.abort()
  busy=true;draw()
  const errors=[]
  for(const [i,file] of files.entries()){
    say('Looking at photo '+(i+1)+' of '+files.length+'… This can take a minute.')
    let src
    try{src=await resize(file)}catch{errors.push('Could not open photo '+(i+1)+'. Try JPEG.');continue}
    const r=room(), list=update?pending(r):[]
    try{
      const spots=[]
      if((manualOnly&&!update)||controller.signal.aborted)throw Error()
      for(let j=0;j<Math.max(1,list.length);j+=8){
        const response=await fetch('/plan',{signal:controller.signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
          images:[src.split(',')[1]],tasks:list.slice(j,j+8).map(t=>t.action)
        })})
        if(!response.ok)throw Error()
        for(const s of await response.json())spots.push({...s,index:s.index+j})
      }
      if(update){
        const tasks=structuredClone(r.tasks)
        for(const [index,t] of list.entries()){
          const dest=tasks.find(q=>q.n===t.n),match=spots.find(s=>s.index===index)
          if(match)dest.box=match.box
          else if(confirm('I couldn’t find this in the new photo. Mark it done?\n\n'+t.action+'\n\nCancel keeps it on your list.'))dest.done=true
        }
        change(()=>Object.assign(r,{src,tasks}))
      }else change(()=>{
        state.rooms.push({src,tasks:spots.map(({action,box},k)=>({action,box,n:k+1}))})
        if(!i)state.at=state.rooms.length-1
      })
    }catch{
      if(!update)change(()=>{state.rooms.push({src,tasks:[]});if(!i)state.at=state.rooms.length-1})
      if(!controller.signal.aborted&&(!manualOnly||update))errors.push(update?'Comparison failed. Your previous photo and tasks are safe.':'Couldn’t analyze photo '+(i+1)+'. Use Add a task to mark a spot.')
    }
  }
  $('cancel').hidden=true;manualOnly=false;busy=false;say(errors.join(' '));draw()
}
$('files').onchange=e=>load(e.target,false)
$('after').onchange=e=>load(e.target,true)
draw()
