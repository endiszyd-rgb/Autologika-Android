import React,{useEffect,useMemo,useState} from 'react'
import {Alert,Pressable,StyleSheet,Text,View} from 'react-native'
import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import {list} from './db'
import {nativeHistoryProfile,visitGroups,dayLabel,statusLabel,kindLabel,itemQuantity,renderVehicleHistory} from './vehicle-history-report'

const VISITS=5,WORKS=8
export default function NativeVehicleHistory({dossier,Button,onOpen}){
 const [items,setItems]=useState(null),[error,setError]=useState(''),[page,setPage]=useState(0),[expanded,setExpanded]=useState(null),[workPage,setWorkPage]=useState(0),[busy,setBusy]=useState(false),[reload,setReload]=useState(0)
 const id=dossier.vehicle.cloud_id
 useEffect(()=>{let active=true;setItems(null);setError('');setPage(0);setExpanded(null);setWorkPage(0);list('order_items').then(rows=>{if(active)setItems(rows||[])}).catch(e=>{if(active)setError(e.message||'Nie udało się odczytać prac.')});return()=>{active=false}},[id,reload])
 const profile=useMemo(()=>nativeHistoryProfile(dossier,items||[]),[dossier,items])
 const visits=useMemo(()=>visitGroups(profile),[profile])
 const count=visits.reduce((n,g)=>n+g.items.length,0),last=Math.max(0,Math.ceil(visits.length/VISITS)-1),index=Math.min(page,last)
 const exportReport=async(print)=>{if(items===null||busy)return;try{setBusy(true);const html=renderVehicleHistory(profile)
   if(print){await Print.printAsync({html});return}
   if(!(await Sharing.isAvailableAsync()))throw new Error('Telefon nie obsługuje udostępniania plików.')
   const {uri}=await Print.printToFileAsync({html,width:595,height:842})
   if(!uri)throw new Error('Nie udało się przygotować PDF.')
   await Sharing.shareAsync(uri,{mimeType:'application/pdf',dialogTitle:'Historia serwisowa – '+(profile.vehicle.plate||'pojazd')})
 }catch(e){Alert.alert('Historia serwisowa',e.message||'Nie udało się utworzyć wydruku.')}finally{setBusy(false)}}
 const toggle=key=>{setExpanded(old=>old===key?null:key);setWorkPage(0)}
 return <View style={st.root}>
   <Text style={st.title}>Historia serwisowa</Text>
   <Text style={st.muted}>{visits.length} wizyt · {items===null?'wczytywanie prac…':count+' zapisanych pozycji'}</Text>
   {error?<><Text style={st.error}>{error}</Text><Button small onPress={()=>setReload(n=>n+1)}>Ponów</Button></>:null}
   <View style={st.actions}><Button small primary disabled={items===null||busy} onPress={()=>exportReport(false)}>Udostępnij PDF</Button><Button small disabled={items===null||busy} onPress={()=>exportReport(true)}>Drukuj</Button></View>
   {visits.slice(index*VISITS,index*VISITS+VISITS).map(g=>{
     const shown=expanded===g.key,wp=Math.min(workPage,Math.max(0,Math.ceil(g.items.length/WORKS)-1))
     return <View key={g.key} style={st.card}>
       <Pressable accessibilityRole="button" accessibilityState={{expanded:shown}} onPress={()=>toggle(g.key)}><View style={st.head}><Text style={st.date}>{dayLabel(g.openedAt)}</Text><Text style={st.status}>{statusLabel(g.status)}</Text></View><Text style={st.workTitle}>{g.title}</Text><Text style={st.muted}>{g.items.length} pozycji · {shown?'Zwiń':'Rozwiń'}</Text></Pressable>
       {shown&&<View style={st.detail}>{g.status!=='WYDANE'&&g.status!=='GOTOWE'&&<Text style={st.muted}>Zapisany zakres – nie potwierdzenie wykonania.</Text>}{g.items.slice(wp*WORKS,wp*WORKS+WORKS).map((w,n)=><View key={wp*WORKS+n} style={st.line}><Text style={st.work}>{w.name||'Pozycja bez nazwy'}</Text><Text style={st.muted}>{kindLabel(w.kind)} · {itemQuantity(w)}</Text></View>)}{g.items.length>WORKS&&<View style={st.actions}><Button small disabled={wp===0} onPress={()=>setWorkPage(wp-1)}>Wstecz</Button><Text style={st.muted}>{wp*WORKS+1}–{Math.min((wp+1)*WORKS,g.items.length)} z {g.items.length}</Text><Button small disabled={(wp+1)*WORKS>=g.items.length} onPress={()=>setWorkPage(wp+1)}>Dalej</Button></View>}<Button small onPress={()=>onOpen(g.orderId)}>Otwórz zlecenie</Button></View>}
     </View>
   })}
   {!visits.length&&<Text style={st.muted}>Brak zapisanych wizyt.</Text>}
   {visits.length>VISITS&&<View style={st.actions}><Button small disabled={index===0} onPress={()=>{setPage(index-1);setExpanded(null)}}>Wstecz</Button><Text style={st.muted}>{index*VISITS+1}–{Math.min((index+1)*VISITS,visits.length)} z {visits.length}</Text><Button small disabled={index>=last} onPress={()=>{setPage(index+1);setExpanded(null)}}>Dalej</Button></View>}
 </View>
}
const st=StyleSheet.create({root:{marginTop:18,gap:9,minWidth:0},title:{color:'#F7F2F4',fontSize:19,fontWeight:'800'},muted:{color:'#BBAEB3',fontSize:12,flexShrink:1},error:{color:'#FFB3B8'},card:{borderWidth:1,borderColor:'#4A3840',borderRadius:13,backgroundColor:'#171418',padding:12,gap:8,minWidth:0},head:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:6},date:{color:'#F7F2F4',fontWeight:'700'},status:{color:'#A9D97F',fontSize:12,flexShrink:1},workTitle:{color:'#F7F2F4',fontWeight:'700',fontSize:16,marginVertical:6},actions:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},detail:{gap:8,marginTop:3},line:{borderBottomWidth:1,borderBottomColor:'#4A3840',paddingVertical:6,gap:3,minWidth:0},work:{color:'#F7F2F4',fontSize:14,flexShrink:1}})
