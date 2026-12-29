import {elites,stages} from './trials.mjs'
import {pic,button,disc,shelfButton} from './art.js'
import {bestKey,difficulty} from './pair-match.mjs'
import {pairKey,readPair} from '../souvenirs.mjs'

export const action=(name,text,icon,css='',title=text)=>
 button('pair-'+name,title,pic(icon,22)+text,css)
export const primary=(name,text,icon='play')=>action(name,text,icon,'primary')
export const exitRoom=host=>action('leave',host?'解散':'离开','back')
const back=action('back','返回','back')
const help=disc('pair-guide','双人玩法','help')
const bestAt=w=>{
 try{return readPair(localStorage.getItem(pairKey)).bests[bestKey(w)]}catch{return 0}
}
function ribbon(w){
 const time=bestAt(w)
 return '<div class="pair-rival">'+pic('elite',23)+'<b>'+elites[w.stage].boss+'</b><span>'+difficulty(w)+'</span>'+
 (time?'<small title="双人最快">'+pic('trophy',16)+(time/10).toFixed(1)+'s</small>':'')+'</div>'
}
export function entry(opts){
 const keys=matchMedia('(any-pointer:fine)').matches||!matchMedia('(pointer:coarse)').matches
 const extra=keys?action('screen','同屏','keyboard','screen-door','共用一副键盘，同屏双人'):''
 const note=keys?'共用键盘选「同屏」。联机请打开同一地址。':'两人打开同一地址，一人建房，另一人输入房间码。'
 return ['pair-entry','双人精英',ribbon(opts)+
  '<div class="pair-doors"><div>'+button('pair-create','创建双人房间',pic('friends',56)+'建房','pair-create')+'</div>'+
  '<form id="pair-form"><label for="pair-code">六位房间码</label>'+
  '<input id="pair-code" type="text" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000" aria-label="六位房间码" spellcheck="false">'+
  primary('join','加入')+'</form></div>'+
  '<p id="pair-error" role="status" hidden></p><p class="pair-tip">'+note+'</p>',
  back+extra+help,'pair-create']
}
const keyMoves=[
 ['WASD','方向键','directions','移动'],['F','J','hammer','连击'],['G','K','smash','重击'],
 ['空格','回车','dash','闪避'],['H','L','star','大招']
]
function keysTable(ready){
 const cap=slot=>{
  const key=slot?'J':'F',name=(slot+1)+'P',on=ready?.[slot]
  const label=name+' '+(on?'取消准备':'准备')+' · '+key
  const badge='<b>'+name+'</b>'
  return ready?button('pair-seat'+slot,label,badge+(on?pic('check',19)+'就绪':'<kbd>'+key+'</kbd> 准备'),
   'screen-seat','data-slot="'+(slot+1)+'" aria-pressed="'+on+'" aria-keyshortcuts="'+key+'"'):badge
 }
 return '<div class="screen-keys"><div>'+cap(0)+'</div><span>'+pic('keyboard',31)+'</span><div>'+cap(1)+'</div>'+
  keyMoves.map(([a,b,icon,label])=>'<div><kbd>'+a+'</kbd></div><span>'+pic(icon,20)+label+'</span><div><kbd>'+b+'</kbd></div>').join('')+'</div>'
}
export function sharedDeck(w,ready,focus='pair-seat0',error=''){
 return ['pair-shared','同屏双人','<div class="pair-select">'+disc('pair-sleft','上一座岛','prev')+ribbon(w)+disc('pair-sright','下一座岛','next')+'</div>'+
  keysTable(ready)+'<p role="status" class="pair-tip">'+(error||'两人分别按 F、J 准备。两秒内先后重击命中即可合击。')+'</p>',
  back+action('slevel','难度','elite','','切换难度 · '+difficulty(w)),focus]
}
export function guide(){
 const row=(ic,title,content)=>'<li>'+pic(ic,31)+'<div><b>'+title+'</b><p>'+content+'</p></div></li>'
 return ['pair-guide','双人玩法','<ul class="moves">'+
  row('friends','一起出发','一人建房，另一人输入六位房间码。房主选岛和难度，双方点准备。星锤的房间码只用于双人精英。')+
  (matchMedia('(any-pointer:fine)').matches?row('keyboard','共用键盘','点「同屏」，分别按 F 和 J 准备。1P 用 WASD，2P 用方向键。G 和 K 接力重击。'):'')+
  row('window','同一局域网','电脑双击「启动手机试玩.cmd」，同一 Wi-Fi 下的手机扫码。两人都选「双人精英」。本机试玩可用「双窗」加入。')+
  row('smash','双星合击','一人重击命中，另一人在两秒内按 K 或点重锤命中。追加伤害和破甲，两人一起获得星能。攒满可按 L 放彗星锤。')+
  row('heart','救援','队友倒下时，走到身边停留片刻，让队友带着三颗心重新站起来。两人都倒下才算失败。')+
  row('pause','暂停与重连','按 Esc 或点暂停，两边一起停。短暂断网或切去别的标签时会等伙伴回来。退出请点「离开」或「解散」。')+
  row('house','小窝收藏','赢下精英战可在小窝摆放对应岛的纪念品。双人最快时间单独记录，不计入单人星级和锤色。')+'</ul>',back,'pair-back']
}
function seat(slot,person,present,ready,own){
 return '<div class="pair-seat" data-slot="'+slot+'" data-ready="'+ready+'">'+
  '<div class="pair-avatar">'+(present?'<img src="manor/xiaoya.png" alt="">':pic('plus',22))+'<b>'+slot+'P</b></div>'+
  '<span>'+person+(own?' · 我':'')+'</span><strong>'+(ready?pic('check',19)+'就绪':present?'待准备':'待加入')+'</strong></div>'
}
export function deck(game,code){
 const w=game.world,host=game.host,other=game.peerHere
 const mode=host?disc('pair-prev','上一座岛','prev')+ribbon(w)+disc('pair-next','下一座岛','next'):ribbon(w)
 const note=game.notice||(!other?'让伙伴输入房间码，或点双窗在本机加入。':'两秒内先后用重锤命中，触发双星合击。')
 return ['pair-room','双人精英','<div class="pair-select">'+mode+'</div>'+
  '<div class="pair-share"><span id="pair-pin" aria-label="房间码 '+code+'">'+code+'</span>'+disc('pair-copy','复制房间码','copy')+
   (host&&!game.peerId?action('window','双窗','window','','在本机另开窗口加入'):'')+'</div>'+
  '<div class="pair-line">'+seat(1,'房主',host||other,host?game.ready:game.peerReady,host)+
   pic('hammer',33)+seat(2,'队友',!host||other,host?game.peerReady:game.ready,!host)+'</div>'+
  '<p class="pair-tip" id="pair-message" role="status">'+note+'</p>',
  exitRoom(host)+(host?action('level','难度','elite','','切换难度 · '+difficulty(w)):'')+
   (game.ready?action('ready','取消准备','replay'):primary('ready','准备','check')),game.ready?'':'pair-ready']
}
export function stopped(game){
 if(game.local)return ['pair-pause','同屏暂停',keysTable()+'<p class="pair-tip">G 和 K 接力重击，靠近倒地的同伴可以救援。</p>',
  action('leave','选关','back')+primary('resume','继续'),'pair-resume']
 const why=game.waiting
 const descriptions={
  offline:['正在重连','战斗已停，网络恢复后会自动继续。'],
  peer:['等待队友重连','战斗已停，队友恢复连接后会自动继续。'],
  hidden:['队友暂离','等队友回到游戏窗口。'],
  away:['暂离','回到游戏窗口即可继续。'],
  paused:['队友暂停','等队友点继续，两人一起出发。'],
  pause:['暂停','重锤接力可以合击，靠近倒下的队友可救援。'],
  joining:['正在集合','等待双方进入场地。']
 }
 const [title,note]=descriptions[why]
 return ['pair-pause',title,'<p role="status">'+note+'</p>',exitRoom(game.host)+
  (game.paused?primary('resume','继续'):''),game.paused?'pair-resume':'']
}
export function closedRoom(message,stage){
 const award=elites[stage]
 const info=award?'<div class="shelf-award"><p class="record">已收藏 · '+award.boss+'</p>'+shelfButton('pair-follow')+'</div>':
  '<p>可回到选关，或重新组队。</p>'
 return ['pair-ended',message,info,action('leave','选关','back')+primary('new','组队','friends'),award?'pair-follow':'pair-new']
}
export function result(game,reward){
 const w=game.world,s=game.view(),win=s.phase==='win'
 const stat=(n,v)=>'<div><b>'+v+'</b><small>'+n+'</small></div>'
 const row=(q,role)=>'<div class="pair-person" data-slot="'+(1+q.slot)+'"><b>'+(1+q.slot)+'P '+role+'</b>'+
  '<span>'+q.hits+' 命中</span><span>'+q.peak+' 连击</span><span>'+q.perfect+' 完闪</span></div>'
 const prize=!win?'<p>'+elites[w.stage].tip+'</p>':reward?.ok?
  '<div class="shelf-award"><p class="record">'+(reward.duplicate?'已领取':'已收藏')+' · '+elites[w.stage].boss+'</p>'+
   (game.needsDelivery||game.again?'':shelfButton('pair-collect'))+'</div>':
  '<p class="pair-tip">纪念品未保存，请检查浏览器存储后重试。</p>'
 const done=!win||reward?.ok
 const foot=game.local?action('leave','选关','back')+(done?primary('again','再来','replay'):primary('retry','重试保存','check')):
  exitRoom(game.host)+(done?(game.again?'':primary('again','回房','replay')):primary('retry','重试保存','check'))
 const waiting=game.needsDelivery?'正在把纪念品送给队友…':game.again?'等队友回房':game.next?'队友已回房':''
 return ['pair-result',win?(game.local?'同屏挑战成功':'双人挑战成功'):'再试一次',ribbon(w)+
  '<div class="stat">'+stat('用时',s.elapsed.toFixed(1)+'s')+stat('合击',s.links)+stat('救援',s.p.rescues+s.mate.rescues)+stat('失衡',s.broken)+'</div>'+
  '<div class="pair-results">'+row(s.p,game.local?'绿锤':'我')+row(s.mate,game.local?'桃锤':'队友')+'</div>'+prize+
  (waiting?'<p role="status">'+waiting+'</p>':''),
  foot,done?game.again?'':'pair-again':'pair-retry']
}
