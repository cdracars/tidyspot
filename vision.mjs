import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge'})
try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:3918/room.svg')
 const jpg=await page.locator('svg').screenshot({type:'jpeg'})
 const start=Date.now()
 const res=await fetch('http://127.0.0.1:3918/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({images:[jpg.toString('base64')],tasks:[]})})
 console.log(Date.now()-start,res.status,await res.text())
}finally{await browser.close()}
