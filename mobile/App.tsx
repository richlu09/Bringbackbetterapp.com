import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {StatusBar} from 'expo-status-bar';
import {CommunityEvent, SavedEvent, localDay, makePersonal, combineCalendars, readableDate, reminderDate} from './domain';
import bundledCurated from './curated-events.json';

const BASE='https://bringbackbetterapp.com';
const KEY='bbb.native.v1';
const challenges=[
 'Thank someone who helped you.',
 'Listen to someone from another generation.',
 'Make time for a friend or family member.',
 'Help keep a public place clean, or volunteer safely.',
 'Keep a promise or make an honest apology.',
];
const links=[
 ['Visit Macon events','https://visitmacon.org/events/'],
 ['Georgia National Fairgrounds, Perry','https://www.gnfa.com/events'],
 ['Visit Warner Robins events','https://www.visitwarnerrobins.org/events/'],
];
type Tab='Home'|'Events'|'Saved'|'Kindness'|'Help';
type Data={age:boolean;saved:SavedEvent[];done:number[];hidden:string[]};
const initial:Data={age:false,saved:[],done:[],hidden:[]};
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:false,shouldSetBadge:false})});
function open(url:string){Linking.openURL(url).catch(()=>Alert.alert('Could not open this link','Please try again.'))}
function Button({title,onPress,secondary=false,disabled=false}:{title:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.button,secondary&&styles.secondary,disabled&&styles.disabled,pressed&&{opacity:.8}]}><Text style={[styles.buttonText,secondary&&styles.secondaryText]}>{title}</Text></Pressable>;
}
function Card({children}:{children:React.ReactNode}){return <View style={styles.card}>{children}</View>}
function EventDetails({event}:{event:CommunityEvent}){
 return <><Text style={styles.heading}>{event.name}</Text><Text style={styles.meta}>{readableDate(event.date)} · {event.venue}</Text>{!!event.description&&<Text style={styles.body}>{event.description}</Text>}</>;
}
function AppBody(){
 const [tab,setTab]=useState<Tab>('Home'),[data,setData]=useState<Data>(initial),[ready,setReady]=useState(false);
 const [events,setEvents]=useState<CommunityEvent[]>(()=>combineCalendars({events:[]},bundledCurated)),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [name,setName]=useState(''),[date,setDate]=useState(''),[venue,setVenue]=useState(''),[details,setDetails]=useState('');
 const [pendingReminder,setPendingReminder]=useState<string|null>(null);
 const [hideArchived,setHideArchived]=useState(true);
 useEffect(()=>{let live=true;AsyncStorage.getItem(KEY).then(raw=>{if(!live||!raw)return;const read=JSON.parse(raw);if(typeof read.age==='boolean'&&Array.isArray(read.saved)&&Array.isArray(read.done)&&Array.isArray(read.hidden))setData(read);}).catch(()=>{if(live)Alert.alert('Storage unavailable','Your saved items could not be loaded.');}).finally(()=>{if(live)setReady(true);});return()=>{live=false;};},[]);
 useEffect(()=>{if(ready)AsyncStorage.setItem(KEY,JSON.stringify(data)).catch(()=>Alert.alert('Storage unavailable','Changes may not be saved.'));},[data,ready]);
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),15000);
  try{const response=await fetch(BASE+'/api/community-events',{signal:controller.signal,headers:{Accept:'application/json'}});if(!response.ok)throw Error('The calendar is temporarily unavailable.');const submissions=await response.json();
   let curated:unknown=bundledCurated;
   try{const directory=await fetch(BASE+'/curated-events.json',{signal:controller.signal,headers:{Accept:'application/json'}});if(directory.ok){const candidate=await directory.json();combineCalendars({events:[]},candidate);curated=candidate;}}catch{}
   const next=combineCalendars(submissions,curated);setEvents(next);}
  catch{setError('Could not refresh community submissions. Your saved events and official calendars are still available.');}
  finally{clearTimeout(timeout);setLoading(false);}
 },[]);
 useEffect(()=>{if(ready&&data.age&&tab==='Events')load();},[ready,data.age,tab,load]);
 const save=(event:CommunityEvent)=>{setData(d=>d.saved.some(e=>e.id===event.id)?d:{...d,saved:[...d.saved,event]});};
 const remove=async(event:SavedEvent)=>{if(event.reminderId)try{await Notifications.cancelScheduledNotificationAsync(event.reminderId);}catch{Alert.alert('Could not remove reminder','Please try again.');return;}setData(d=>({...d,saved:d.saved.filter(e=>e.id!==event.id)}));};
 const setReminder=async(event:SavedEvent,previousDay:boolean)=>{
  if(pendingReminder)return;
  const when=reminderDate(event.date,previousDay);if(!when){Alert.alert('Date has passed','Choose a later event.');return;}
  setPendingReminder(event.id);
  try{
   if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('event-reminders',{name:'Event reminders',importance:Notifications.AndroidImportance.DEFAULT});
   let permission=await Notifications.getPermissionsAsync();
   if(!permission.granted)permission=await Notifications.requestPermissionsAsync();
   if(!permission.granted){Alert.alert('Notifications are off','Enable notifications in your phone settings to set reminders.');return;}
   const id=await Notifications.scheduleNotificationAsync({content:{title:'Bring Back Better',body:event.name+' · '+event.venue},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:when,channelId:Platform.OS==='android'?'event-reminders':undefined}});
   if(event.reminderId)try{await Notifications.cancelScheduledNotificationAsync(event.reminderId);}catch{await Notifications.cancelScheduledNotificationAsync(id);throw Error('Could not replace reminder');}
   setData(d=>({...d,saved:d.saved.map(e=>e.id===event.id?{...e,reminderId:id,reminderAt:when.toISOString()}:e)}));
   Alert.alert('Reminder scheduled',when.toLocaleString());
  }catch{Alert.alert('Could not set reminder','Try again or check your phone notification settings.');}
  finally{setPendingReminder(null);}
 };
 const cancelReminder=async(event:SavedEvent)=>{if(!event.reminderId)return;try{await Notifications.cancelScheduledNotificationAsync(event.reminderId);setData(d=>({...d,saved:d.saved.map(e=>e.id===event.id?{...e,reminderId:undefined,reminderAt:undefined}:e)}));}catch{Alert.alert('Could not cancel reminder','Please try again.');}};
 const addPersonal=()=>{try{const item=makePersonal(name,date,venue,details);save(item);setName('');setDate('');setVenue('');setDetails('');}catch(e){Alert.alert('Check the event details',e instanceof Error?e.message:'Please check your information.');}};
 if(!ready)return <View style={styles.center}><ActivityIndicator size="large" color={colors.navy}/></View>;
 if(!data.age)return <SafeAreaView style={styles.gate}><Text style={styles.kicker}>BRING BACK BETTER</Text><Text style={styles.heroTitle}>Better starts with all of us.</Text><Text style={styles.heroBody}>This community is for everyone 16 and older, with no upper age limit.</Text><Text style={styles.heroBody}>Respect others, protect private information, and only share events you have permission to share.</Text><Button title="I am 16 or older" onPress={()=>setData(d=>({...d,age:true}))}/><Button title="Read community guidelines" secondary onPress={()=>open(BASE+'/community-guidelines')}/></SafeAreaView>;
 return <SafeAreaView style={styles.safe} edges={['top','bottom']}><StatusBar style="light"/><View style={styles.top}><Text style={styles.brand}>BRING BACK <Text style={{color:'#ff8793'}}>BETTER</Text></Text><Text style={styles.topSubtitle}>Together we can</Text></View>
 <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
 {tab==='Home'&&<><View style={styles.hero}><Text style={styles.kicker}>MIDDLE GEORGIA · LOCAL FIRST</Text><Text style={styles.heroTitle}>Better starts with all of us.</Text><Text style={styles.heroBody}>Build stronger families and communities through kindness, respect, honesty and accountability.</Text><Button title="Find local events" onPress={()=>setTab('Events')}/></View><Card><Text style={styles.heading}>Small actions matter</Text><Text style={styles.body}>{data.done.length} of {challenges.length} kindness acts completed.</Text><Button title="My kindness checklist" secondary onPress={()=>setTab('Kindness')}/></Card><Card><Text style={styles.heading}>My plans</Text><Text style={styles.body}>{data.saved.length} saved event{data.saved.length===1?'':'s'}. Set reminders right on your phone.</Text><Button title="Open saved events" secondary onPress={()=>setTab('Saved')}/></Card><Button title="Share Bring Back Better" secondary onPress={()=>{Share.share({message:'Join Bring Back Better: '+BASE}).catch(()=>Alert.alert('Sharing unavailable'));}}/><Button title="Community guidelines & privacy" secondary onPress={()=>open(BASE+'/community-guidelines')}/></>}
 {tab==='Events'&&<><Text style={styles.pageTitle}>Community events</Text><Text style={styles.body}>Browse approved community listings and independent events, or explore official local calendars. Confirm details with the organizer.</Text><Button title={loading?'Refreshing…':'Refresh community listings'} onPress={load} disabled={loading}/>{loading&&<ActivityIndicator color={colors.navy}/>}
 {error!==''&&<Text accessibilityRole="alert" style={styles.meta}>{error}</Text>}
 {!loading&&!error&&events.filter(e=>!data.hidden.includes(e.id)).length===0&&<Card><Text style={styles.body}>No upcoming listings are currently available. Try one of the official local calendars below.</Text></Card>}
 {events.filter(e=>!data.hidden.includes(e.id)).map(event=><Card key={event.id}><EventDetails event={event}/>{event.sourceUrl&&<Button title="Official event information" secondary onPress={()=>open(event.sourceUrl!)}/>}<Button title={data.saved.some(e=>e.id===event.id)?'Saved':'Save event'} secondary onPress={()=>save(event)} disabled={data.saved.some(e=>e.id===event.id)}/><Button title="Hide this listing on my phone" secondary onPress={()=>setData(d=>({...d,hidden:[...d.hidden,event.id]}))}/></Card>)}
 <Text style={styles.heading}>Official local calendars</Text>{links.map(([label,url])=><Button key={url} title={label} secondary onPress={()=>open(url)}/>)}<Text style={styles.meta}>Independent calendars are not sponsored or hosted by Bring Back Better.</Text>
 <Button title="Submit an event for review on the website" secondary onPress={()=>open(BASE+'/community-events')}/>{data.hidden.length>0&&<Button title="Show hidden listings" secondary onPress={()=>setData(d=>({...d,hidden:[]}))}/>}</>}
 {tab==='Saved'&&<><Text style={styles.pageTitle}>My saved events</Text><Text style={styles.body}>Your personal plans and notification settings stay on this phone.</Text><Button title={hideArchived?'Show past events':'Hide past events'} secondary onPress={()=>setHideArchived(x=>!x)}/>{data.saved.filter(e=>!hideArchived||e.date>=localDay()).sort((a,b)=>a.date.localeCompare(b.date)).map(event=><Card key={event.id}><EventDetails event={event}/><Text style={styles.meta}>{event.personal?'Private plan':'Saved community listing; recheck the organizer before attending.'}</Text>{event.reminderAt&&<><Text style={styles.meta}>Reminder: {new Date(event.reminderAt).toLocaleString()}</Text><Button title="Cancel reminder" secondary onPress={()=>cancelReminder(event)}/></>}
 {event.date>=localDay()&&<><Button title="Remind me the day before, 9 AM" onPress={()=>setReminder(event,true)} disabled={pendingReminder!==null}/><Button title="Remind me on the day, 9 AM" secondary onPress={()=>setReminder(event,false)} disabled={pendingReminder!==null}/></>}
 <Button title="Remove saved event" secondary onPress={()=>Alert.alert('Remove this event?','This only removes it from your phone.',[{text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:()=>remove(event)}])}/></Card>)}
 {!data.saved.length&&<Card><Text style={styles.body}>Save a community event or add your own private plan below.</Text></Card>}
 <Card><Text style={styles.heading}>Make a private plan</Text><Text style={styles.label}>Event name</Text><TextInput accessibilityLabel="Event name" value={name} onChangeText={setName} maxLength={100} style={styles.input} placeholder="Neighborhood cleanup" placeholderTextColor="#65758c"/><Text style={styles.label}>Date (YYYY-MM-DD)</Text><TextInput accessibilityLabel="Date" value={date} onChangeText={setDate} maxLength={10} style={styles.input} placeholder={localDay()} placeholderTextColor="#65758c" autoCorrect={false}/><Text style={styles.label}>Venue / city</Text><TextInput accessibilityLabel="Venue or city" value={venue} onChangeText={setVenue} maxLength={150} style={styles.input} placeholder="Public park, Macon" placeholderTextColor="#65758c"/><Text style={styles.label}>Notes (optional)</Text><TextInput accessibilityLabel="Notes" value={details} onChangeText={setDetails} maxLength={800} style={[styles.input,{minHeight:85}]} multiline placeholder="Don't enter sensitive info" placeholderTextColor="#65758c"/><Button title="Save private plan" onPress={addPersonal}/></Card></>}
 {tab==='Kindness'&&<><Text style={styles.pageTitle}>Make today better</Text><Text style={styles.body}>Simple ways to bring generations and neighborhoods together.</Text><Card><Text style={styles.heading}>{data.done.length} of {challenges.length} acts completed</Text><View style={styles.progress}><View style={[styles.bar,{width:`${data.done.length/challenges.length*100}%`}]}/></View></Card>{challenges.map((challenge,i)=><Pressable key={challenge} accessibilityRole="checkbox" accessibilityState={{checked:data.done.includes(i)}} onPress={()=>setData(d=>({...d,done:d.done.includes(i)?d.done.filter(x=>x!==i):[...d.done,i]}))} style={styles.check}><Text style={styles.checkMark}>{data.done.includes(i)?'✓':'○'}</Text><Text style={styles.checkText}>{challenge}</Text></Pressable>)}<Button title="Reset my checklist" secondary onPress={()=>setData(d=>({...d,done:[]}))}/><Text style={styles.meta}>Your checklist is stored on your phone, not published.</Text></>}
 {tab==='Help'&&<><Text style={styles.pageTitle}>Helping Hands</Text><Card><Text style={styles.heading}>Find existing help today</Text><Text style={styles.body}>For food, housing, essential bills and other available services in your area, start with 211.</Text><Button title="Find help through 211" onPress={()=>open('https://www.211.org/')}/><Button title="Call 211" secondary onPress={()=>open('tel:211')}/></Card><Card><Text style={styles.heading}>Bring Back Better Assistance Fund</Text><Text style={styles.body}>Planned, not yet accepting funds or applications. We intend to work with verified providers and set clear eligibility, privacy and accounting safeguards before launch.</Text></Card><Card><Text style={styles.heading}>Community safety</Text><Text style={styles.body}>This app is intended for ages 16 and older. Avoid sharing sensitive information. For unfamiliar events, especially if you are 16–17, involve a trusted adult.</Text><Button title="Read the community guidelines" secondary onPress={()=>open(BASE+'/community-guidelines')}/></Card><Text style={styles.meta}>There are no paid subscriptions, donations or member accounts in this release.</Text></>}
 </ScrollView>
 <View style={styles.tabs}>{(['Home','Events','Saved','Kindness','Help'] as Tab[]).map(t=><Pressable key={t} accessibilityRole="tab" accessibilityState={{selected:tab===t}} onPress={()=>setTab(t)} style={[styles.tab,tab===t&&styles.selectedTab]}><Text style={[styles.tabText,tab===t&&styles.selectedTabText]}>{t}</Text></Pressable>)}</View></SafeAreaView>;
}
const colors={navy:'#102e60',blue:'#2457a7',red:'#bf283b',bg:'#f4f7fc',text:'#1c2940',line:'#d9e2ef'};
const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:colors.navy},center:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:colors.bg},gate:{flex:1,padding:24,justifyContent:'center',backgroundColor:colors.navy,gap:16},
 top:{paddingHorizontal:18,paddingVertical:12,backgroundColor:colors.navy},brand:{fontSize:19,fontWeight:'900',color:'#fff',letterSpacing:.5},topSubtitle:{fontSize:13,color:'#d7e5fc',marginTop:2},
 content:{padding:16,gap:14,backgroundColor:colors.bg,flexGrow:1},hero:{backgroundColor:colors.navy,padding:22,borderRadius:18,gap:12},kicker:{fontWeight:'800',letterSpacing:1.5,color:'#ffd0d6',fontSize:12},heroTitle:{color:'#fff',fontWeight:'900',fontSize:35,lineHeight:42},heroBody:{color:'#fff',fontSize:17,lineHeight:25},pageTitle:{fontSize:30,fontWeight:'900',color:colors.navy},
 card:{backgroundColor:'#fff',borderRadius:14,padding:16,borderWidth:1,borderColor:colors.line,gap:10},heading:{fontSize:21,fontWeight:'800',color:colors.navy},body:{fontSize:16,lineHeight:24,color:colors.text},meta:{fontSize:14,lineHeight:20,color:'#526178'},label:{fontWeight:'700',color:colors.navy,fontSize:15},
 input:{padding:13,borderRadius:8,borderWidth:1,borderColor:'#8899b0',backgroundColor:'#fff',color:colors.text,fontSize:16},
 button:{borderRadius:9,backgroundColor:colors.red,padding:14,alignItems:'center',justifyContent:'center',minHeight:48},buttonText:{color:'#fff',fontWeight:'800',fontSize:16,textAlign:'center'},secondary:{backgroundColor:'#fff',borderWidth:1,borderColor:colors.navy},secondaryText:{color:colors.navy},disabled:{opacity:.5},
 tabs:{flexDirection:'row',backgroundColor:'#fff',borderTopColor:colors.line,borderTopWidth:1},tab:{flex:1,minHeight:58,alignItems:'center',justifyContent:'center',paddingVertical:7},selectedTab:{backgroundColor:'#e7eefb',borderTopColor:colors.red,borderTopWidth:3},tabText:{fontSize:12,color:colors.navy,fontWeight:'700'},selectedTabText:{fontWeight:'900',color:colors.red},
 check:{flexDirection:'row',alignItems:'center',gap:12,padding:16,backgroundColor:'#fff',borderRadius:10,borderWidth:1,borderColor:colors.line},checkMark:{fontSize:27,color:colors.red,fontWeight:'800'},checkText:{flex:1,color:colors.text,fontSize:16,lineHeight:23},progress:{height:12,backgroundColor:'#e3eaf5',borderRadius:6,overflow:'hidden'},bar:{height:12,backgroundColor:colors.red}
});
export default function App(){return <SafeAreaProvider><AppBody/></SafeAreaProvider>;}
