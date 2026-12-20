import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge'})
try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:3918/room.svg')
 const jpg=await page.locator('svg').screenshot({type:'jpeg'})
 const images=[jpg.toString('base64')]
 async function plan(tasks=[]){
 const start=Date.now()
 const res=await fetch('http://127.0.0.1:3918/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({images:images.slice(-1),tasks})})
 const body=await res.text()
 console.log(Date.now()-start,res.status,body)
 if(!res.ok)throw Error('Vision service failed')
 return JSON.parse(body)
 }
 const spots=await plan()
 if(process.env.COMPARE && spots.length){
   // Remove the books from the original illustration.
   await page.evaluate(()=>[...document.querySelectorAll('path')].slice(-4).forEach(node=>node.remove()))
   images.push((await page.locator('svg').screenshot({type:'jpeg'})).toString('base64'))
   await plan(spots.map(s=>s.action))
 }
}finally{await browser.close()}
