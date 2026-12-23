import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeHistoryProfile,visitGroups,renderVehicleHistory,itemQuantity} from '../src/vehicle-history-report.js'
test('historia Android: pełny zakres 42 pozycji, prywatność, właściwy pojazd i daty',()=>{
 const dossier={vehicle:{payload:{plate:'ZPL TEST',make:'VW',model:'Golf',vin:'VIN-TEST',owner:'PRYWATNE'}},owner:{payload:{name:'PRIVATE-NAME',phone:'777777777'}},visits:[{cloud_id:'a',payload:{title:'Naprawa',status:'WYDANE',opened_at:'2026-12-10',total:99999}},{cloud_id:'b',payload:{title:'Przegląd',status:'PRZYJETE',opened_at:'2026-12-20'}},{cloud_id:'removed',deleted_at:'2026-12-21',payload:{title:'DELETED'}}]}
 const items=Array.from({length:42},(_,i)=>({cloud_id:String(i),payload:{order_cloud_id:'a',name:'Praca '+(i+1),kind:'ROBOCIZNA',qty:1,price:200}}))
 items.push({payload:{order_cloud_id:'foreign',name:'FOREIGN'}},{deleted_at:'2026-12-21',payload:{order_cloud_id:'a',name:'DELETED'}},{payload:{order_cloud_id:'b',name:'<script>test</script>',kind:'CZESC',qty:2}})
 const p=nativeHistoryProfile(dossier,items),groups=visitGroups(p),html=renderVehicleHistory(p)
 assert.equal(groups.length,2);assert.equal(groups[1].items.length,42)
 assert.match(html,/Praca 42/);assert.match(html,/10\.12\.2026/);assert.match(html,/20\.12\.2026/);assert.match(html,/nie stanowi potwierdzenia wykonania/)
 assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/PRIVATE-NAME|PRYWATNE|777777777|99999|FOREIGN|DELETED|<script>/)
})

test('materiały bez wymyślonej jednostki',()=>{
 assert.equal(itemQuantity({kind:'MATERIAL',qty:4.5}),'4,5');assert.equal(itemQuantity({kind:'ROBOCIZNA',qty:1}),'1 h');assert.equal(itemQuantity({kind:'CZESC',qty:2}),'2 szt.')
})
