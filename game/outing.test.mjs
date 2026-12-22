import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readLife,finishGift,deliver,places,validGift,toppings} from './town-life.mjs'
import {readBook,chapterDone,allDone,stamp,record,hasTopping,matChoices,tasks,taskPage,taskFor,nextPage} from './outing.mjs'
import {stops} from './wild-trails.mjs'
import {petalGame,melodyGame} from './wild-festival.mjs'
import {fishTypes} from './wild-play.mjs'
const book=()=>readBook(null)
const fish=(index,extra)=>({...fishTypes[index],length:fishTypes[index].size+extra})
test('手帐的九枚印章分别连接有效的门或山野路标',()=>{
  assert.equal(new Set(tasks.map(t=>t.id)).size,9)
  for(const t of tasks){
    assert.equal(t,taskFor(t.id))
    assert.ok(taskPage(t.id)===0?places.some(p=>p.id===t.place):stops[t.place])
  }
  assert.equal(taskFor('constructor'),undefined)
})
test('首次打开手帐也会认出已送出的礼物和旧作品',()=>{
  const life=readLife(null)
  finishGift(life,{type:'cake',flavor:0,placed:[]})
  finishGift(life,{type:'flowers',stems:[0],ribbon:0})
  deliver(life,'flowers',1,1)
  const data=readBook(null,life)
  assert.deepEqual(data.stamps,['cake','flowers','mail'])
  assert.ok(chapterDone(data,0))
  assert.equal(matChoices(data),4)
  assert.equal(nextPage(data),1)
})
test('手帐保留有效记录，丢弃异常数字、未知章和重复章',()=>{
  assert.deepEqual(readBook('{'),book())
  const data=readBook(JSON.stringify({stamps:['bells','other','bells'],fish:[{best:-5,count:99}],
    petals:NaN,swings:1.7,star:true}))
  assert.deepEqual(data.stamps,['bells'])
  assert.equal(data.fish[0].count,0)
  assert.equal(data.petals,0)
  assert.equal(data.swings,0)
  assert.ok(!data.star)
})
test('九枚印章不限制游玩顺序，重复盖章不会重复发奖',()=>{
  const data=book()
  for(const t of tasks.toReversed()){
    assert.equal(stamp(data,t.id).entry,t)
    assert.equal(stamp(data,t.id),null)
  }
  assert.equal(data.stamps.length,9)
  assert.ok(allDone(data))
  data.star=true
  assert.equal(readBook(JSON.stringify(data)).star,true)
  assert.equal(stamp(data,'missing'),null)
  assert.equal(data.stamps.length,9)
})
test('河边与山泉的鱼分开记录，长度只保留个人最佳',()=>{
  const data=book()
  assert.equal(record(data,'fish',fish(1,13)),null)
  assert.equal(record(data,'fish',fish(3,4)).prize,'晴空蓝丝带')
  assert.equal(record(data,'fish',fish(0,1)).entry.id,'fish')
  assert.equal(record(data,'fish',fish(3,9)),null)
  assert.equal(record(data,'fish',fish(3,6)),null)
  const copy=readBook(JSON.stringify(data))
  assert.deepEqual(copy.fish[3],{best:40,count:3})
  assert.deepEqual(copy.fish[0],{best:17,count:1})
  assert.ok(validGift({type:'flowers',stems:[1],ribbon:3}))
})
test('小鱼糖需要荡秋千、划船和河钓，三次成功蹬腿允许分次完成',()=>{
  const data=book()
  for(let i=0;i<5;i++)assert.ok(hasTopping(data,i))
  assert.equal(record(data,'swing',{streak:1}),null)
  assert.equal(record(data,'swing',{streak:2}),null)
  assert.equal(record(data,'swing',{streak:1}).entry.id,'swing')
  record(data,'boat')
  assert.ok(!hasTopping(data,7))
  assert.equal(record(data,'fish',fish(1,0)).prize,'小鱼糖')
  assert.ok(hasTopping(data,7))
  assert.equal(data.bestStreak,2)
})
test('桃花、风铃和小鱼三种糖可以带回家，寄出后位置保持不变',()=>{
  const data=book(),life=readLife(null)
  assert.ok(!hasTopping(data,5)&&!hasTopping(data,6))
  for(let i=0;i<4;i++)assert.equal(record(data,'peach'),null)
  assert.equal(record(data,'peach').prize,'桃花糖')
  record(data,'bells')
  assert.ok(hasTopping(data,5)&&hasTopping(data,6))
  const cake={type:'cake',flavor:2,placed:toppings.slice(5).map((_,i)=>({kind:5+i,x:i*.48-.48,z:0}))}
  assert.ok(finishGift(life,cake))
  deliver(life,'cake',2,1)
  assert.deepEqual(readLife(JSON.stringify(life)).letters[0].gift,cake)
})
test('一直站着不会接满，漏接不扣掉先前的桃花',()=>{
  for(const r of [.01,.51,.95]){
    const game=petalGame(()=>r,false,2)
    for(let i=0;i<8000;i++)game.tick(1/60)
    assert.equal(game.count,2)
    assert.ok(!game.done)
  }
})
test('低帧率、普通和减慢落花速度下，都能靠主动移动完成五次接花',()=>{
  for(const dt of [.08,1/30,1/120])for(const slow of [false,true]){
    const game=petalGame(()=>.732,slow)
    let collected=0
    for(let i=0;i<30/dt;i++){
      if(game.t>.48)game.aim(game.lane)
      if(game.tick(dt)==='caught')collected++
    }
    assert.ok(game.done)
    assert.equal(collected,5)
  }
})
test('风铃演奏时不能抢答，点错不丢进度，重听只重置本轮',()=>{
  const game=melodyGame(()=>.21)
  assert.equal(game.tap(0),undefined)
  for(let round=0;round<2;round++){
    const notes=[]
    for(let i=0;i<500&&!game.manual;i++){
      const n=game.tick(.05)
      if(typeof n==='number')notes.push(n)
    }
    assert.deepEqual(notes,game.sequence)
    assert.equal(notes.length,round+3)
    assert.equal(game.next,-1)
    game.tap(notes[0])
    assert.equal(game.tap((notes[1]+1)%3),'hint')
    assert.equal(game.position,1)
    assert.equal(game.next,notes[1])
    game.listen()
    assert.equal(game.position,0)
    assert.equal(game.round,round)
    for(let i=0;i<500&&!game.manual;i++)game.tick(.03)
    game.assist()
    assert.equal(game.next,notes[0])
    for(const n of notes)game.tap(n)
  }
  assert.ok(game.done)
  assert.equal(game.tap(1),undefined)
})
