import test from 'node:test'
import assert from 'node:assert/strict'
import {previousKey,maxFileBytes,saveJourney,parseJourney,reviewJourney,describeJourney} from './journey-file.mjs'
import {walletKey} from './wallet.mjs'
import {readBook,bookKey,tasks} from './outing.mjs'
import {lifeKey,readLife} from './town-life.mjs'
import {draftKey} from './town-drafts.mjs'
import {freshCake} from './cake-design.mjs'
import {slot,fresh} from './manor/rules.mjs'
import {fairKey,scoreRound,readFair} from './fair/rules.mjs'
import {trialKey,readLog,record} from './hammer/trials.mjs'
import {shelfKey,readShelf,arrange} from './home-shelf.mjs'
import {pairKey,readPair,ownedSouvenirs,awardPair} from './souvenirs.mjs'
import {lanternKey} from './star-lantern.mjs'
import {butterflyKey} from './butterfly-photos.mjs'
import {visitors,photoKey} from './fair/visitors.mjs'

const at=1900000000000
function memory(){
 const data=new Map()
 return {data,getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),
  get:k=>JSON.parse(data.get(k)??'null'),put:(k,v)=>data.set(k,JSON.stringify(v))}
}
function filled(){
 const db=memory(),m=fresh(at),log=readLog(null),fair=readFair(null),b=readBook(null),life=readLife(null)
 const cake=freshCake()
 cake.placed.push({kind:0,x:0,z:0})
 cake.piping.push({kind:2,cream:0,turn:0,face:'foot',a:.25})
 life.cake=cake;life.letters.push({to:2,msg:0,gift:{type:'flowers',stems:[1,2,0],ribbon:3}})
 b.stamps=tasks.map(t=>t.id);b.star=true
 m.harvest=24;m.air.trips=4;m.starLight=true
 record(log,{stage:0,level:0,mode:'journey',won:true,seconds:99})
 scoreRound(fair,'pairs',0,66)
 db.put(walletKey,{coins:85,found:[3,2],owned:true,wearing:true,looks:[['specs','star'],[],null]})
 db.put(bookKey,b);db.put(lifeKey,life);db.put(lanternKey,{pick:'hammer',seen:['bloom']})
 db.put(draftKey('bakery'),{work:cake,step:'cake',mix:1,kind:3,tools:{mode:'pipe',shade:0,tip:2,top:false,face:'foot',before:freshCake()}})
 db.put(draftKey('florist'),{work:life.letters[0].gift,step:'tie'})
 db.put(fairKey,fair);db.put(trialKey,log);db.put(slot,m)
 const jpg='data:image/jpeg;base64,/9j/AABB/9k='
 db.put(photoKey(visitors[1]),{stars:3,jpg});db.setItem(butterflyKey(3),jpg)
 db.setItem('heya.profile.1','localSecret');db.put('heya.friends.1',{name:'bestBuddy'})
 db.setItem('other-app','irrelevant');db.setItem('duck-muted','yes')
 return db
}
test('Portable journey carries both workbenches, exact icing, looks, lantern, combat, crops and photos only',()=>{
 const source=filled(),target=memory(),session=memory(),file=saveJourney(source,at)
 const prior=new Map(target.data)
 assert(!/localSecret|bestBuddy|irrelevant|duck-muted/.test(file))
 const preview=reviewJourney(file,target,session)
 assert.deepEqual(target.data,prior)
 assert.deepEqual(preview.incoming,{coins:85,closet:2,stamps:9,harvest:24,letters:1,tickets:1,wins:1,photos:2,pins:6,pairs:0,keepsakes:0,placed:1})
 preview.apply()
 for(const key of [walletKey,bookKey,lifeKey,trialKey,fairKey,lanternKey,photoKey(visitors[1]),draftKey('bakery'),draftKey('florist')]){
  assert.deepEqual(target.get(key),source.get(key),key)
 }
 assert.equal(target.getItem(butterflyKey(3)),source.getItem(butterflyKey(3)))
 assert.equal(target.get(slot).air.trips,4)
 assert.equal(target.get(slot).starLight,true)
 assert.deepEqual(target.get(slot).plots,source.get(slot).plots)
 assert.equal(saveJourney(target,at),file)
})
test('Replacing and undoing clean up missing progress without changing friends or device settings',()=>{
 const db=filled(),next=memory(),session=memory(),before=describeJourney(parseJourney(saveJourney(db)))
 next.put(walletKey,{coins:8})
 reviewJourney(saveJourney(next),db,session).apply()
 assert(!db.getItem(lifeKey));assert(!db.getItem(butterflyKey(3)));assert(!db.getItem(slot))
 assert.equal(db.getItem('heya.profile.1'),'localSecret')
 assert.equal(db.getItem('duck-muted'),'yes')
 reviewJourney(session.getItem(previousKey),db,session).apply()
 assert.deepEqual(describeJourney(parseJourney(saveJourney(db))),before)
 assert.equal(db.get('heya.friends.1').name,'bestBuddy')
})
test('Invalid files, arbitrary keys, damaged photos, missing core data and oversized documents never reach storage',()=>{
 const db=filled(),file=saveJourney(db),last=new Map(db.data)
 for(const f of ['','{','[]','{}',' '.repeat(maxFileBytes+1)])assert.throws(()=>reviewJourney(f,db,memory()))
 for(const change of [
  d=>d.version++,d=>delete d.data[bookKey],d=>d.data['heya.profile.1']='steal',
  d=>d.data[slot].bag.coin=-1,d=>d.data[lifeKey].cake.placed[0].kind=10000,
  d=>d.data[lifeKey].cake.piping[0].v={other:'unrelated'},
  d=>d.data[lifeKey].cake.extra='<script>',d=>d.data[walletKey].looks=[['other']],
  d=>d.data[butterflyKey(3)]='https://example.invalid/photo',
  d=>d.data[photoKey(visitors[1])].jpg='data:image/svg+xml,<svg/>',
  d=>d.data[lanternKey].pick='x'
 ]){
  const d=JSON.parse(file);change(d)
  assert.throws(()=>reviewJourney(JSON.stringify(d),db,memory()))
 }
 assert.deepEqual(db.data,last)
})
test('Failed writes and a full backup area leave original entries and previous undo in place',()=>{
 const source=filled(),file=saveJourney(source),target=memory(),session=memory()
 target.put(walletKey,{coins:7});target.setItem('other','local')
 session.setItem(previousKey,'earlier')
 const before=new Map(target.data),set=target.setItem
 target.setItem=(k,v)=>{if(k===slot)throw Error('quota');set(k,v)}
 assert.throws(()=>reviewJourney(file,target,session).apply(),/保留/)
 assert.deepEqual(target.data,before);assert.equal(session.getItem(previousKey),'earlier')
 session.setItem=()=>{throw Error('quota')}
 assert.throws(()=>reviewJourney(file,target,session).apply(),/备份/)
 assert.deepEqual(target.data,before)
})
test('Progress made in another tab after preview wins over a stale import',()=>{
 const db=memory(),session=memory(),r=reviewJourney(saveJourney(filled()),db,session)
 db.put(walletKey,{coins:2})
 assert.throws(()=>r.apply(),/变化/)
 assert.equal(db.get(walletKey).coins,2)
 assert(!session.getItem(previousKey))
})
test('Legacy gift and outfit records are migrated and arbitrary fields are never exported',()=>{
 const db=memory()
 db.put(walletKey,{coins:12,owned:true,wearing:true,hiddenNote:'private'})
 db.put(lifeKey,{cake:{type:'cake',flavor:0,placed:[{kind:1,x:.1,z:.2,raw:'private'}]}})
 const file=saveJourney(db)
 assert(!file.includes('private'))
 assert.deepEqual(parseJourney(file).data[bookKey].stamps,['cake'])
})

test('Different elite victories, favourite amber paint and the matching street charm survive a round trip',()=>{
 const source=filled(),target=memory(),session=memory(),log=readLog(null)
 for(let i=0;i<3;i++)record(log,{stage:i,level:i,mode:'elite',won:true,seconds:12+i,chain:12,perfect:3})
 log.paint=5
 source.put(trialKey,log)
 const file=saveJourney(source,at)
 const review=reviewJourney(file,target,session)
 assert.equal(review.incoming.wins,3)
 assert.equal(review.incoming.pins,6)
 review.apply()
 assert.deepEqual(target.get(trialKey),log)
 assert.equal(target.get(lanternKey).pick,'hammer')
 assert.equal(saveJourney(target,at),file)
 reviewJourney(session.getItem(previousKey),target,session).apply()
 assert.equal(target.getItem(trialKey),null)
 assert.equal(target.getItem(lanternKey),null)
})
test('A cake saved with the original band positions stays editable beside new side, top and foot icing',()=>{
 const source=filled(),target=memory(),gift=source.get(lifeKey)
 const pipe={kind:0,cream:0,turn:0}
 gift.cake.piping=[{...pipe,band:-1,x:.65,z:0,offset:0},{...pipe,band:0,x:0,z:1.079,offset:0},
  {...pipe,band:1,x:-.993,z:0,offset:.022},{...pipe,face:2,a:0,v:.6},
  {...pipe,face:'top',x:0,z:-.6},{...pipe,face:'foot',a:-1.6}]
 source.put(lifeKey,gift)
 reviewJourney(saveJourney(source,at),target,memory()).apply()
 assert.deepEqual(target.get(lifeKey).cake,gift.cake)
})

test('A favourite shelf and shared best times travel without carrying room details or graphics settings',()=>{
 const source=filled(),target=memory(),session=memory()
 const id='aabbccddff123456'
 const layout=arrange(arrange(arrange(readShelf(null),'tide','move',3),'tide','turn',-2),'cake','hide')
 source.put(shelfKey,layout)
 source.put('little-duck-hammer-session-v1',{token:'private-token',code:'209831'})
 source.setItem('little-duck-quality-v1','eco')
 target.setItem('little-duck-quality-v1','clear')
 assert(awardPair({id,stage:1,level:2,seconds:12.38},source).ok)
 const text=saveJourney(source,at)
 for(const value of [id,'private-token','209831','little-duck-quality-v1','recent'])assert(!text.includes(value))
 const review=reviewJourney(text,target,session)
 assert.equal(review.incoming.wins,1)
 assert.equal(review.incoming.pairs,1)
 assert.equal(review.incoming.keepsakes,1)
 assert.equal(review.incoming.placed,1)
 assert.deepEqual(ownedSouvenirs(target),[])
 review.apply()
 assert.deepEqual(ownedSouvenirs(target),['tide'])
 assert.equal(target.getItem('little-duck-quality-v1'),'clear')
 assert.equal(target.getItem('little-duck-hammer-session-v1'),null)
 assert.deepEqual(target.get(shelfKey),layout)
 assert.equal(readPair(target.getItem(pairKey)).bests['tide-2'],124)
 assert.equal(saveJourney(target,at),text)
 reviewJourney(session.getItem(previousKey),target,session).apply()
 assert(!target.getItem(shelfKey)&&!target.getItem(pairKey))
 assert.deepEqual(ownedSouvenirs(target),[])
})
test('A co-op pin alone survives transfer and a malformed display cannot replace a good save',()=>{
 const db=memory(),copy=memory(),session=memory()
 awardPair({id:'ff4433221100ccaa',stage:2,level:0,seconds:5.1},db)
 db.put(shelfKey,readShelf(null))
 db.put(lanternKey,{pick:'hammer',seen:['hammer']})
 const text=saveJourney(db,at)
 reviewJourney(text,copy,session).apply()
 assert.deepEqual(copy.get(lanternKey),db.get(lanternKey))
 assert.equal(describeJourney(parseJourney(text)).pins,1)
 assert.equal(copy.getItem(trialKey),null)
 for(const change of [data=>data[shelfKey].tide.slot=0,data=>data[shelfKey].aries.size=200,
  data=>data[pairKey].bests['lily-1']=-1,data=>data[pairKey].token='injected']){
  const doc=JSON.parse(text)
  change(doc.data)
  assert.throws(()=>reviewJourney(JSON.stringify(doc),copy,session))
 }
 assert.equal(saveJourney(copy,at),text)
})
