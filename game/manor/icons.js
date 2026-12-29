// 小牙庄园 · 64 × 64 手绘图标。光从左上方来，轮廓色随材质变化。
const ink = '#633844', bark = '#713a2e', plum = '#443050', navy = '#29365d'
const pine = '#20584e', white = '#fffdf1', cream = '#fff3bd'
const paints = {
  sun:   ['fffdb7','ffe442','ffac1b','f47819'],
  gold:  ['fff9a4','ffcf39','ff9221','c85c20'],
  amber: ['ffbd44','ef8c22','c25b25'],
  peach: ['ffde80','ff9343','f34e2e'],
  red:   ['ffb394','ff5b52','cf2855'],
  pink:  ['ffdfed','ff7eaa','d53c81'],
  grape: ['e2bcff','9c79ff','6236b5'],
  leaf:  ['edff95','93df43','25a658','147568'],
  jade:  ['a8ffca','39dbad','198b8b'],
  sky:   ['c6ffff','51dffc','3687f3','434dc4'],
  sea:   ['a9f6ff','549bf9','4651be'],
  ice:   ['ffffff','dffaff','91b9f0'],
  steel: ['fffefa','acd6e1','6381ab'],
  night: ['59647c','343445','171826'],
  wood:  ['ffce74','ce7842','834131'],
  sand:  ['fffbd4','ffdb88','e99553'],
  milk:  ['fffef6','fff2d2','ffc790'],
  glass: ['edffff','b4faff','6dddfc','9778ff'],
  magic: ['fff2fc','f3b7ff','aa79ff','5365ea']
}

const paint = (fill, stroke, width=3) => ' fill="'+fill+'"'+(stroke ? ' stroke="'+stroke+'" stroke-width="'+width+'"' : '')
const p = (d, fill, stroke, width=3) => '<path d="'+d+'"'+paint(fill,stroke,width)+'/>'
const line = (d, color, width=2) => p(d,'none',color,width)
const glint = (d, width=2.4) => line(d,white,width)
const e = (x,y,rx,ry,fill,stroke,w=3) => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"'+paint(fill,stroke,w)+'/>'
const c = (x,y,r,...colors) => e(x,y,r,r,...colors)
const rect = (x,y,w,h,r,...colors) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"'+paint(...colors)+'/>'
const group = (transform, body) => '<g transform="'+transform+'">'+body+'</g>'
const at = (x,y,s,body) => group('translate('+x+' '+y+') scale('+s+')',body)
const tilt = (a,body,x=32,y=32) => group('rotate('+a+' '+x+' '+y+')',body)
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
const mirror = body => body + group('translate(64 0) scale(-1 1)',body)
const spark = (x,y,s=1,color=white,edge) => at(x,y,s,p('M0-9Q1-1 8 0Q1 1 0 9Q-1 1-8 0Q-1-1 0-9Z',color,edge,2))
const leaf = (x,y,angle,s=1,color='@leaf') => at(x,y,s,tilt(angle,
  p('M0 0Q-14-7-6-21Q8-14 0 0Z',color,pine,2.5)+line('M-1-3L-4-12','#248754',1.8),0,0))
const star = (x,y,s=1,fill='@sun',stroke=bark) => at(x,y,s,
  p('M-3-12Q0-19 3-12L6-6 13-5Q19-4 14 1L9 6 10 13Q11 18 5 15L0 12-6 15Q-12 18-10 11L-9 6-14 1Q-19-5-12-5L-6-6Z',fill,stroke,2.3)+glint('M-8-2L-4-3-1-9',2.2))
const flower = (x,y,s,color) => at(x,y,s,
  p('M-4-5C-5-13 6-13 5-5C13-7 14 4 6 4C10 11 0 14 0 7C-4 14-12 8-7 3C-15 1-10-9-4-5Z',color,ink,2)+c(0,0,3.6,'@gold',bark,1.4))

// 只嵌入当前图案使用的渐变，复用图案时重新分配片段标识。
const templates = new Map()
const scope = 'xy'+Math.random().toString(36).slice(2,10)+'-'
let serial = 0
function template(body) {
  const used = new Set()
  const art = body.replace(/@([a-z]+)/g, (_,key) => {
    used.add(key)
    return 'url(#~'+key+')'
  })
  let defs = ''
  for (const key of used) {
    const stops = paints[key]
    defs += '<radialGradient id="~'+key+'" cx="33%" cy="18%" r="88%">'+
      stops.map((color,i) => '<stop offset="'+Math.round(100*i/(stops.length-1))+'%" stop-color="#'+color+'"/>').join('')+
      '</radialGradient>'
  }
  return '<defs>'+defs+'</defs>'+art
}

export function icon(id, size=32) {
  if (typeof id !== 'string' || !Object.hasOwn(drawings,id)) return ''
  if (!templates.has(id)) templates.set(id,template(drawings[id]()))
  const value = typeof size === 'string' ? Number(size) : size
  const px = Number.isFinite(value) && value > 0 ? value : 32
  const body = templates.get(id).replaceAll('~',scope+(++serial).toString(36)+'-')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+px+'" height="'+px+'" viewBox="0 0 64 64" aria-hidden="true" focusable="false" fill="none" stroke="none" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>'
}

// 保留小牙原有的双翘毛、扁嘴和黑卫衣。
function portrait() {
  const hoodie = p('M12 40C0 45 9 61 32 61S64 45 52 40Z','@night','#242035')+
    line('M10 46Q11 52 18 54M46 54Q53 52 54 46','#697388',2.7)+
    mirror(line('M26 49L25 56',cream,2.7)+c(25,57,1.8,'@gold'))
  const feathers = p('M26 15C22 5 37-2 37 8C45-1 54 11 38 16Z','@sun',bark)+
    line('M37 8L33 12','#e88824',2.2)+glint('M29 9L32 6',2)
  const head = p('M6 34C6 21 16 11 32 11S58 21 58 34C58 46 47 52 32 52S6 46 6 34Z','@sun',bark)+
    p('M9 39Q31 55 55 39Q51 50 32 50Q14 50 9 39','#ffab29')+
    mirror(e(14.8,39,4.7,2.9,'#ff9270'))
  const eyes = mirror(e(20,32.5,4.6,5.8,'#301e29')+c(18.7,30.6,1.9,white)+c(21.6,35,0.9,'#ffce88'))
  const beak = p('M24 41Q32 53 40 41Z','#ff7550',bark,2)+
    p('M22 40Q27 38 29 36Q32 34 35 36Q38 38 42 40C46 46 36 42 32 42S18 46 22 40Z','@peach',bark,2.2)+
    line('M29 39L32 37.8',cream,1.7)
  const top = glint('M14 24Q17 19 23 18',3.4)+c(27,17,1.3,white)
  return hoodie+feathers+head+eyes+top+beak
}

// A skill badge identifies an ability. The duck portrait is always the original.
const drawings = {
  duck: () => portrait(),
  air: () => line('M14 29L24 54M50 29L40 54',bark,3)+
    rect(21,46,22,14,4,'@wood',bark,2.6)+rect(19,45,26,6,3,'@jade',pine,2.3)+line('M27 52v6M37 52v6',cream,2)+
    e(32,23,22.5,19.5,'@sun',bark,2.6)+mirror(e(12,28,6,7,'@gold',bark,2)+e(24,21,2.8,4,plum)+c(23.6,20,1,white)+e(20,27,3.8,2,'#ff8c4a'))+
    e(32,27.5,7.4,3.6,'@peach','#a64922',1.8)+glint('M17 16Q19 10 26 9')+spark(53,11,.66,'@milk',bark),
  egg: () => tilt(-19,p('M27 12C14 12 6 33 6 43C6 65 45 65 45 43C45 31 39 12 27 12Z','@sand',bark))+
    tilt(14,p('M40 4C31 4 20 26 20 38C20 64 60 64 60 38C60 27 51 4 40 4Z','@milk',bark)+glint('M27 29Q30 18 36 14',4))+
    spark(50,47,.63,'@gold',bark),
  coop: () => e(31,41,24,17,'@milk',bark)+e(28,40,11,8,'@sand',bark,2)+
    p('M14 27Q1 29 4 17Q10 7 15 13Q21 3 27 12Q36 5 34 19Z','@red',bark,2.7)+
    e(23,28,15,13,'@milk',bark)+e(11,40,4,6,'@red',bark,2.5)+p('M13 26L2 31L13 34Z','@gold',bark,2.4)+
    c(19,26,3,plum)+c(18.6,25,1,white)+glint('M27 20L29 22')+
    at(33,30,.48,drawings.egg()),
  lantern: () => line('M26 14V9Q31-1 38 9V14M32 47v12',bark,4)+
    rect(21,12,22,38,4,'@wood',bark)+e(32,30,22,16,'@red',ink)+e(32,30,12,16,'@peach',bark,2)+star(32,30,.53,'@milk')+
    line('M29 53l-2 7M35 53l2 7','#ec5634',3),
  flags: () => line('M6 57V8Q32 27 58 8V57',bark,4)+mirror(c(6,7,4,'@gold',bark,2)+p('M10 13L22 18L12 34Z','@red',ink,2.4))+
    p('M24 18Q33 20 40 18L32 39Z','@jade',pine,2.4)+spark(32,49,.68,'@gold',bark),
  blossom: () => leaf(29,51,-58,1.3)+leaf(39,53,51,1.1)+flower(32,28,2.02,'@pink')+spark(51,10,.73,'@milk',bark),
  day: () => repeat(8,i=>tilt(i*45,line('M32 4V10','#e5831e',4.6)))+c(32,32,17,'@sun',bark)+glint('M22 28Q23 24 29 22',3),
  sunset: () => c(32,31,19,'@peach',bark)+glint('M21 25Q23 21 29 20',3)+
    line('M5 39H59M11 47H53M21 55H43',pine,5)+line('M5 38H59M11 46H53M21 54H43','#58ccc7',2.4),
  night: () => p('M34 5C-2 5-1 60 33 57Q52 57 58 38C32 51 15 23 34 5Z','@sun',navy)+star(45,19,.78,'@magic',navy)+spark(31,43,.5),
  auto: () => c(32,32,25,'@ice',navy)+c(32,32,20,white,navy,2)+line('M32 18V32L44 39',navy,5)+c(32,32,3,'@red',bark,1.7),
  camera: () => rect(41,9,10,10,3,'@red',navy,2)+rect(13,7,18,14,4,'@gold',navy,3)+
    rect(4,15,56,40,10,'@sky',navy,3)+rect(6,20,52,9,2,'@ice')+
    c(29,35,16,'@gold',navy,3)+c(29,35,10,'@sea',navy,2.6)+c(26,31,3,white)+c(49,23,3,'@red',navy,1.4),
  clear: () => leaf(33,31,-32,1.25)+line('M7 34H46C61 34 60 15 48 15Q40 15 40 23',pine,5)+
    line('M13 45H33C45 45 46 57 33 57',navy,5)+line('M49 44H56',pine,5),
  pin: () => tilt(38,line('M32 34V59',navy,6)+line('M32 35V56','#e0ffff',2)+
    p('M14 34L24 25V12H40V25L50 34V39H14Z','@red',ink,3)+rect(19,5,26,12,6,'@peach',ink,3)+glint('M22 31L28 26',3)),
  rain: () => p('M14 38C-1 36 0 16 16 17C21-1 45-1 48 17C63 15 66 36 50 38Z','@ice',navy,3.2)+
    glint('M22 17Q24 12 30 12',4)+repeat(3,i=>at(20+i*14,46,1,line('M0-2L-6 10',navy,7)+line('M0-2L-6 10','#4bd7ff',3.4))),
  snow: () => repeat(6,i=>tilt(i*60,line('M32 32V6M24 13L32 20L40 13',navy,6)))+
    repeat(6,i=>tilt(i*60,line('M32 32V6M24 13L32 20L40 13','#adf9ff',2.4)))+c(32,32,7,'@ice',navy,2.2),
  friends: () => at(19,2,.68,portrait())+at(0,15,.74,portrait())+
    p('M51 56C47 53 40 49 40 44C40 38 47 37 51 42C54 37 62 38 62 44C62 49 55 54 51 56Z','@pink',ink,2.3),
  lens: () => tilt(-42,rect(26,31,12,31,5,'@wood',bark,3)+rect(24,43,16,7,2,'@gold',bark),32,26)+
    c(25,25,21,'@gold',bark,3.2)+c(25,25,16.4,'@glass',navy,2.5)+
    glint('M13 22Q15 14 23 13',3.1)+line('M20 26H32M26 20V32',navy,3.2),
  clock: () => rect(25,3,14,7,2,'@gold',bark,2.5)+
    c(32,35,25,'@sea',navy,3.5)+c(32,35,19,'@ice',navy,2.1)+
    line('M32 21V35L43 41',navy,4.2)+c(32,35,3.2,'@gold',bark,1.6),
  dash: () => line('M4 26H19 M9 34H18 M5 42H14','#b85027',4)+
    p('M14 47Q18 25 36 20Q50 17 59 6Q62 19 50 28L55 27Q54 36 41 41L46 41Q40 55 14 50Z','@sun',bark,3.4)+
    line('M15 50Q28 35 42 29M27 39L28 31M31 36H40','#d36919',3)+
    glint('M23 33Q29 24 43 21',3)+star(16,49,.7,'@milk'),
  bloom: () => p('M32 56C28 54 4 39 4 23C4 7 23 3 32 17C41 3 60 7 60 23C60 39 36 54 32 56Z','@jade',pine,3.3)+
    glint('M10 23Q11 12 21 14',3.5)+at(14,12,.56,cross('@milk',pine,'#e9c386'))+spark(51,48,.95,'@sun',bark),
  frost: () => c(32,32,24,'@sky',navy,3.3)+
    repeat(6,i=>tilt(60*i,line('M32 32V5M23 11L32 18L41 11',navy,6.7)))+
    repeat(6,i=>tilt(60*i,glint('M32 32V5M23 11L32 18L41 11',3.1)))+
    c(32,32,6,'@ice',navy,2.6),

  coin: () => tilt(12,
    e(33,34,26,26,'@amber',bark)+line('M51 49L54 51M44 54L46 57M35 56L36 59M55 42L57 43',bark)+
    c(30,30,26,'@sun',bark)+c(30,30,20,'@amber','#c66922',2.2)+
    line('M14 42Q29 59 46 42',cream,1.9)+
    p('M16 30Q15 26 19 29Q22 32 28 29C20 19 36 11 40 22Q49 22 41 28L38 29C44 44 17 48 16 30Z','@sun','#ac521f',2.1)+
    c(34.5,22.5,2,bark)+glint('M11 21Q15 12 24 9',3.2)+spark(49,12,.86)),
  gem: () => p('M5 30Q2 26 5 22L16 9Q18 7 22 7H42Q46 7 48 10L59 22Q62 26 59 30L35 55Q32 58 29 55Z','@sea',navy,3.4)+
    p('M5 25L18 9L21 25Z','#67effa')+p('M18 9H46L32 24Z','#89c7ff')+
    p('M20 25L32 9L44 25Z','@ice')+p('M45 25L46 9L59 25Z','#63faee')+
    p('M6 27L20 26L31 55Z','#3793ee')+p('M20 26H44L32 55Z','@sky')+p('M44 26H59L33 54Z','#6359e3')+
    line('M6 25H58M20 25L32 10 44 25','#beffff',2)+glint('M10 21L18 12',3)+spark(45,19,1.18),

  // 田园资源
  wood: () => p('M8 32L35 9C44 3 60 15 59 31Q59 36 55 39L27 58Z','@wood',bark)+
    p('M26 18L25 10L34 6L37 14Q33 19 26 18Z','@wood',bark,2.5)+
    e(29,8,5.2,3,'@sand',bark,2)+
    line('M22 32L34 22M29 37Q35 35 41 28L49 22M34 47Q44 36 53 34M46 43L51 40','#914330',2.6)+
    line('M15 30L24 23M31 31L43 20M39 41L46 35','#ffbd68',2.6)+
    tilt(-30,e(20,44,14,16,'@sand',bark)+e(20,44,9,11,'none','#ce7940',2)+
      line('M17 41Q23 37 24 44Q24 51 19 49Q16 48 19 44M9 54L14 50M23 28L22 32','#ae5b34',2.1),20,44)+
    glint('M9 41Q9 35 15 32'),
  wheat: () => tilt(32,
    line('M31 61Q32 38 32 16',bark,7)+line('M31 61Q32 38 32 16','#ffbf30',3)+
    p('M32 53Q13 53 11 35Q28 38 32 53Z','@leaf',pine,2.5)+
    p('M32 20Q20 11 32 0Q44 11 32 20Z','@sun',bark,2.7)+
    repeat(3,i=>group('translate(0 '+11*i+')',mirror(
      p('M32 24Q17 25 17 10Q32 10 32 24Z','@gold',bark,2.5)+glint('M21 14L24 16',2))))),
  carrot: () => leaf(42,23,13,.88,'@jade')+leaf(42,24,75,.96)+leaf(41,23,43,1.01)+
    p('M6 52Q12 30 24 19C36 7 59 28 46 41Q34 53 11 58Q4 60 6 52Z','@peach',bark)+
    p('M10 56Q39 42 47 28Q52 37 39 44Q25 53 10 56','#ff6724')+
    line('M20 25L26 31M32 48L28 43M12 41L16 44M42 43L38 38','#be4626',2.5)+
    glint('M26 22Q31 17 36 21',3.6)+c(21,34,2,cream),
  berry: () => tilt(17,
    p('M32 14C4 10 2 32 21 53Q32 65 43 53C62 32 60 10 32 14Z','@red',ink)+
    p('M14 36Q32 55 54 26Q53 42 39 55Q29 64 14 36Z','#e82f52')+
    p('M28 16Q16 17 13 9Q22 6 30 11Q31 5 38 3L40 7L36 12Q44 7 52 12L42 17Q48 19 49 25Q40 26 33 21Q32 28 26 29L25 21Q17 25 11 21Q15 15 28 16Z','@leaf',pine,2.7)+
    mirror(e(21,34,1.8,2.5,cream)+e(26,43,1.7,2.5,cream))+e(32,34,1.8,2.6,cream)+e(32,51,1.7,2.1,cream)+
    glint('M15 32Q14 28 18 26',3.7)),
  corn: () => tilt(31,
    rect(17,2,30,49,15,'@gold',bark,3)+
    line('M18 18Q31 15 46 18M18 27Q31 24 46 27M18 36Q31 33 46 36M27 6Q25 19 27 36M37 6Q39 19 37 36','#ce7121',2.2)+
    glint('M21 14L23 10M30 10L32 8M30 21H33M21 22L22 22',2.7)+
    rect(26,49,12,13,4,'@jade',pine,2.4)+
    p('M31 54Q12 50 10 23Q28 27 36 47Z','@jade',pine)+
    p('M25 55Q26 30 54 20Q52 56 25 55Z','@leaf',pine)+
    line('M32 47L44 33','#e6ff86',2.8)),
  seed: () => p('M28 40Q8 29 6 13Q28 9 33 33Z','@leaf',pine)+
    p('M31 34Q33 5 58 5Q59 29 31 34Z','@leaf',pine)+
    line('M31 45Q30 30 47 16M31 34L18 22',pine,3.6)+glint('M42 13L49 10',2.6)+
    p('M13 53Q9 43 24 39L44 34Q54 51 36 58Q21 64 13 53Z','@wood',bark)+
    p('M15 49Q15 41 42 37L31 45Q24 51 15 49Z','@sand')+glint('M19 45L25 43'),

  // 背包和农具
  bag: () => line('M23 16Q20 5 32 5Q44 5 41 16',bark,7)+line('M23 15Q20 5 32 5Q44 5 41 15','#e89252',2.8)+
    rect(4,32,56,21,7,'@wood',bark,3)+rect(10,13,44,46,11,'@jade',navy,3)+
    rect(16,37,32,18,6,'@leaf',pine,2.4)+line('M17 43H47',pine,2.1)+line('M40 44V48',cream,3)+
    p('M8 23Q8 11 20 11H44Q56 11 56 23L54 29Q32 41 10 29Z','@leaf',pine)+
    line('M11 26Q32 37 53 26','#edffb8',1.9)+
    rect(26,23,12,16,4,'@wood',bark,2.4)+c(32,31,4,'@gold',bark,1.8)+glint('M14 21Q14 16 21 16',3),
  sickle: () => p('M8 21C15-2 52-1 57 24Q60 38 45 46L34 34C50 20 33 6 8 21Z','@steel',navy)+
    p('M15 15C35 3 60 22 41 38L36 34C51 19 30 9 15 15Z','@ice')+
    glint('M21 10Q37 4 48 16',3)+
    tilt(44,rect(30,30,14,38,6,'@wood',bark,3)+rect(29,30,16,10,3,'@gold',bark,2.5)+
      line('M31 50L43 47M31 57L43 54','#914433',2.2)+c(37,62,2.1,bark),37,34),
  hoe: () => tilt(37,rect(25,0,11,66,5,'@wood',bark)+line('M28 20V56','#ffcb81',2.2)+
    p('M33 6H42Q47 6 49 11L64 29Q52 36 39 33L40 17H33Z','@steel',navy)+
    p('M41 27Q49 28 58 24L62 29Q53 34 41 32Z','@ice')+
    line('M47 17L50 23','#6386a8',2.6)+glint('M42 11L44 13')+
    rect(23,6,15,12,3,'@gold',bark,2.4)+glint('M27 10H32',1.9)),
  water: () => p('M29 6Q32 1 36 7C42 18 55 27 55 39C55 67 9 67 9 39C9 27 22 17 29 6Z','@sky',navy,3.4)+
    p('M14 41Q27 59 51 34C52 59 19 64 14 41Z','@sea')+
    line('M30 54Q45 55 49 42','#8effff',2.7)+glint('M18 34Q20 28 27 22',4.8)+c(18,41,2.3,white)+spark(42,35,.71),

  // 建筑的屋顶和门窗与庄园模型呼应。
  barn: () => p('M8 28L18 14L32 8L46 14L56 28V54Q56 58 52 58H12Q8 58 8 54Z','@red',bark)+
    line('M13 30V54M51 30V54',cream,4)+line('M18 29V55M46 29V55','#ba343c',2)+
    p('M4 27L13 12Q31 2 34 5L50 12L60 27Q62 32 54 32L44 19L32 13L20 19L10 32Q2 32 4 27Z','@night',plum)+
    line('M7 26L16 14L31 7','#a8beda',2.3)+
    rect(27,19,10,8,1,'@sky',cream,2)+rect(19,32,26,25,2,'#ab3740',bark,3)+
    line('M32 34V55',bark)+line('M20 55L44 33M20 33L44 55',cream,3.5)+
    rect(19,32,26,25,1,'none',white,2.7)+line('M9 58H55',bark,3),
  house: () => rect(43,8,10,20,2,'@red',bark)+rect(41,7,14,6,2,'@sand',bark,2.4)+
    p('M9 26L32 10L55 26V52Q55 57 50 57H14Q9 57 9 52Z','@milk',bark)+
    p('M10 30L32 13L54 30V36L32 22L10 36Z','#ffb556')+
    p('M5 24L27 6Q32 2 37 6L59 24C65 30 56 36 51 31L32 16L13 31C7 36-1 30 5 24Z','@peach',bark)+
    glint('M10 24L28 10',3.3)+
    p('M24 57V43C24 31 40 31 40 43V57Z','@jade',pine,2.5)+c(35,48,2,'@sun',bark,1.4)+
    mirror(rect(13,37,7,10,2,'@sky',pine,2)+line('M12 48H21',bark,2.8))+
    c(32,27,4,'@gold',bark,2)+line('M8 57H56',bark,3.5),
  mill: () => p('M19 25H45L52 56Q52 60 46 60H18Q12 60 12 56Z','@sand',bark)+
    rect(26,43,12,17,5,'@wood',bark,2.4)+line('M16 39H48',bark,3)+
    p('M13 29Q15 15 30 7Q32 5 35 7Q49 14 51 29Z','@red',bark)+
    tilt(34,repeat(4,i=>tilt(90*i,
      line('M32 30V3',bark,3.7)+p('M32 3L42 3Q45 3 43 8L39 21H32Z','@milk',bark,2.6)+
      line('M34 10H40M34 15H38','#d39455',1.7),32,30)),32,30)+
    c(32,30,6.4,'@gold',bark)+c(31,29,2.1,cream),
  workshop: () => rect(40,13,12,21,3,'@grape',plum)+rect(37,12,18,6,2,'@gold',bark,2.5)+
    c(39,6,3.5,'@glass',navy,1.9)+c(53,7,4.6,'@glass',navy,2)+
    rect(8,28,48,29,5,'@sand',plum)+
    p('M5 26L13 17Q17 13 24 13H33L59 26V31Q53 38 46 32Q39 39 32 32Q25 39 18 32Q11 38 5 31Z','@grape',plum)+
    line('M10 25L18 18L29 18','#f3c9ff',2.7)+
    rect(14,38,14,19,6,'@sea',plum,2.6)+c(24,49,1.9,cream)+
    at(46,45,.53,gear('@jade',pine))+c(46,45,5,'@glass',pine,2)+glint('M44 44L45 43',1.7),
  cart: () => line('M5 38L11 38L18 46H57',bark,6)+
    rect(15,16,39,30,5,'@wood',bark)+rect(20,21,29,16,1,'#914738',bark,2)+
    c(26,33,6,'@red',ink,1.7)+c(36,32,6,'@leaf',pine,1.7)+c(46,34,6,'@gold',bark,1.7)+
    rect(13,35,43,11,2,'@sand',bark,2.7)+line('M20 40H40','#e0984c')+
    repeat(2,i=>c(23+i*23,51,8.5,'@wood',bark)+c(23+i*23,51,3.7,'@gold',bark,2))+
    p('M9 20L16 8Q17 6 21 6H49Q52 6 53 8L60 20Q60 29 50 24Q45 29 40 24Q35 29 30 24Q25 29 20 24Q9 28 9 20Z','@red',bark)+
    p('M20 23L25 8H31L30 23Q25 27 20 23M40 23L39 8H45L50 23Q45 27 40 23','@milk')+glint('M15 17L19 10',2.3),
  bread: () => tilt(-25,
    p('M4 36C4 5 60 5 60 36Q60 51 42 51H22Q4 51 4 36Z','@gold',bark,3.2)+
    p('M6 37Q28 48 58 34Q59 49 42 49H21Q7 49 6 37Z','@wood')+
    repeat(3,i=>group('translate('+i*12+' '+[2,-1,1][i]+')',
      p('M16 18Q16 26 24 30Q22 23 22 15Z','#c65f26')+
      line('M17 18Q16 23 22 28',cream,3)))+
    glint('M10 32L13 26',3.4)+c(15,36,1.7,cream)+c(33,34,1.6,cream)),
  jam: () => p('M15 14H49V20Q55 24 55 32V49Q55 59 44 59H20Q9 59 9 49V32Q9 24 15 20Z','@pink',ink)+
    p('M11 31Q23 35 33 30T53 31V48Q53 57 44 57H20Q11 57 11 48Z','@red')+
    line('M16 28V46','#ffb9ce',3.1)+glint('M16 29V35',3.4)+
    p('M9 19L15 10H49L55 19Q54 26 47 23Q41 28 35 23Q30 28 23 23Q18 27 9 23Z','@milk',ink,2.6)+
    rect(11,5,42,11,4,'@red',ink)+glint('M17 9H32')+
    e(33,40,14,12,'@milk',bark,2.1)+
    p('M33 36C20 30 27 46 33 47C39 46 46 30 33 36Z','@red',ink,1.4)+line('M29 33L33 36L37 33',pine,2.4),

  // 地图与成长
  portal: () => p('M8 51V30C8-4 56-4 56 30V51Z','@grape',plum)+
    p('M15 51V31C15 4 49 4 49 31V51Z','@magic',plum,2.4)+
    p('M17 49Q23 24 36 25C50 25 44 41 34 38Q42 33 36 31Q27 30 26 47L45 42L47 50Z','@sky')+
    line('M14 18Q18 11 25 10','#efddff',3)+line('M9 33H15M49 33H55',plum,2.6)+
    rect(5,47,54,10,4,'@sea',plum)+e(32,49,17,3.8,'@glass',navy,1.6)+
    star(32,12,.63)+spark(21,28,.6)+spark(51,25,.81)+spark(37,43,.54),
  town: () => rect(23,13,19,36,3,'@milk',bark)+
    p('M20 17L30 5Q33 2 35 5L45 17Z','@sea',navy)+
    c(32,24,6.4,'@milk',bark,2.2)+line('M32 20V24L35 25',bark,1.9)+
    mirror(rect(7,36,22,20,3,'@sand',bark)+rect(14,43,8,13,3,'@wood',bark,2))+
    p('M3 38L15 24Q18 21 21 24L33 38Q34 41 30 41H6Q2 41 3 38Z','@red',bark)+
    p('M31 38L43 24Q46 21 49 24L61 38Q62 41 58 41H34Q30 41 31 38Z','@jade',pine)+
    mirror(c(18,34,2.5,cream))+line('M5 56H59',bark,3.4),
  map: () => tilt(-8,
    p('M5 15L22 8L42 15L57 9Q59 8 59 12V49L42 56L22 49L6 56Q4 56 4 53Z','@milk',bark)+
    p('M22 10L42 17V54L22 47Z','@sand')+
    p('M6 35Q17 38 22 32V47L6 54Z','@leaf')+p('M42 41L57 33V48L42 54Z','@sky')+
    line('M22 10V47M42 17V53','#b97842',1.7)+
    line('M10 43L15 39M20 34L25 33M30 36L33 40M39 41L43 37',ink,2.9)+
    p('M44 34Q32 22 32 16C32 1 56 1 56 16Q56 22 44 34Z','@red',ink)+c(44,16,4.7,white,ink,2)),
  build: () => at(3,6.5,.89,tilt(40,
    rect(26,18,13,48,5,'@wood',bark)+line('M30 28V58','#ffca7e',2.4)+
    rect(24,26,17,8,2,'@gold',bark,2.5)+
    p('M8 7H21L24 10H38Q49 10 57 23Q46 18 38 25H23L20 28H8Z','@steel',navy)+
    rect(6,6,12,23,3,'@ice',navy,2.6)+line('M22 13V23','#526791',2.1)+glint('M27 14H37'))),
  trophy: () => mirror(p('M21 15H6Q2 35 24 35L22 29Q12 29 12 21H22Z','@gold',bark,2.7))+
    p('M28 35H36Q35 48 43 51H21Q29 48 28 35Z','@gold',bark)+
    rect(15,50,34,9,3,'@wood',bark)+rect(23,51,18,6,2,'@sun',bark,1.8)+
    p('M15 12H49Q49 41 32 41Q15 41 15 12Z','@gold',bark)+
    rect(12,6,40,9,4,'@sun',bark)+glint('M18 10H35')+glint('M20 20L22 27',2.6)+star(33,26,.61,cream,'#ba5a20'),

  // 操作符号保留较大的负空间。
  sound: () => speaker()+
    line('M42 21Q52 32 42 43M51 13Q67 32 51 51',navy,7)+
    line('M42 21Q52 32 42 43M51 13Q67 32 51 51','#66e2ff',3.2),
  mute: () => speaker()+
    line('M42 23L58 41M58 23L42 41',ink,9.5)+line('M42 23L58 41M58 23L42 41','#ff5d69',5),
  settings: () => at(32,32,1,gear('@steel',navy)),
  close: () => tilt(45,cross('@red',ink,'#c32a49')),
  plus: () => cross('@leaf',pine,'#299658'),
  check: () => p('M6 33Q2 29 6 25L10 21Q14 17 18 21L26 29L46 9Q49 6 53 9L59 15Q62 18 59 22L30 54Q26 58 21 53Z','@leaf',pine,3.5)+
    p('M7 32L25 47L58 18L28 53Q26 55 23 52Z','#21ae64')+
    glint('M9 28L14 23L22 31M31 30L48 13',3),
  back: () => p('M6 28L25 10Q30 6 32 12V21C48 21 60 30 59 51Q59 57 55 53Q45 37 32 39V48Q31 54 25 50L6 34Q3 31 6 28Z','@sky',navy,3.4)+
    p('M8 33L28 43L30 35Q46 33 56 50Q41 34 30 38L29 49Z','#3277cb')+glint('M12 28L26 15M37 26L42 27',3),
  arrow: () => p('M9 23H32V12Q32 6 38 10L59 29Q62 32 59 35L38 54Q32 58 32 52V41H9Q4 41 4 36V28Q4 23 9 23Z','@gold',bark,3.3)+
    p('M6 35H37L35 51L58 32L35 53L34 39H9Z','#f77323')+glint('M11 28H34M38 17L48 26',3),
  move: () => p('M29 5Q32 2 35 5L44 15Q46 19 42 19H38V26H45V22Q45 18 49 20L59 29Q62 32 59 35L49 44Q45 46 45 42V38H38V45H42Q46 45 44 49L35 59Q32 62 29 59L20 49Q18 45 22 45H26V38H19V42Q19 46 15 44L5 35Q2 32 5 29L15 20Q19 18 19 22V26H26V19H22Q18 19 20 15Z','@sky',navy)+
    glint('M26 14L32 8M9 32L15 27',2.4)+c(32,32,4,white),
  rotate: () => p('M46 12L52 6Q56 3 57 8L59 28Q59 31 56 31L36 29Q31 28 34 24L38 21C21 12 10 35 24 44Q36 52 45 38Q48 34 53 38Q59 41 55 47C40 70 3 59 5 31Q6 12 25 6Q37 3 46 12Z','@jade',pine,3.3)+
    line('M16 48Q35 64 52 44','#158a7b',3)+glint('M10 30Q13 12 30 10M51 14L52 21',3.4),
  heart: () => p('M32 57C23 52 4 38 4 23C4 6 23 3 32 16C41 3 60 6 60 23C60 38 41 52 32 57Z','@red',ink,3.4)+
    p('M11 34Q32 54 57 22Q57 36 32 55Q17 44 11 34Z','#da2853')+
    glint('M12 23Q13 16 20 16',4.6)+c(14,30,1.85,white)+line('M37 47L43 42','#ff98a3',2.6),

  // 奇幻泡泡与奖励
  pop: () => bubble('@glass',navy),
  soda: () => tilt(26,
    p('M20 17H33V26Q42 32 42 39V52Q42 57 36 57H17Q11 57 11 52V39Q11 32 20 26Z','@glass',navy)+
    p('M13 36Q18 32 25 35Q32 38 39 34L40 52Q40 55 35 55H18Q13 55 13 52Z','@gold')+
    rect(16,15,21,8,3,'@red',ink,2.6)+glint('M21 18H27')+
    line('M17 39V50','#fff5b1',2.8)+c(28,44,9,'@milk',bark,2)+
    p('M31 37L22 45H27L25 51L35 42H30Z','#ff9233',bark,1.5),26,36)+
    c(34,10,3.1,'@glass',navy,1.9)+c(45,8,5.3,'@glass',navy,2.1)+c(53,21,7.4,'@glass',navy,2.4)+
    glint('M42 8L44 6M49 20L52 17',1.9),
  star: () => bubble('@magic',plum)+tilt(11,star(32,31,1.12))+
    spark(53,14,1.03,cream,plum)+spark(10,49,.84,white,plum),
  paw: () => tilt(-14,
    p('M32 30C23 30 21 36 14 43C6 54 17 62 26 57Q32 54 38 57C47 62 58 54 50 43C43 36 41 30 32 30Z','@pink',ink)+
    mirror(tilt(-20,e(11,30,6.7,9,'@peach',bark)+c(9,27,1.9,white),11,30)+
      tilt(-8,e(24,16,7,10,'@peach',bark)+c(22,13,2,white),24,16))+
    glint('M22 44L28 37',3)),
  gift: () => mirror(p('M32 20C2 24 11-12 29 12L32 18Z','@red',ink)+
    p('M27 17Q18 8 18 15Q20 18 27 17Z','#aa2642')+glint('M15 12Q17 8 21 9',2.2))+
    rect(9,25,46,33,5,'@gold',bark)+rect(25,28,14,30,1,'@red',ink,2.5)+
    rect(5,18,54,14,4,'@sun',bark)+rect(24,18,16,14,1,'@red',ink,2.5)+
    rect(26,12,12,9,4,'@pink',ink,2.4)+glint('M10 23H19M13 38V49',2.8),
  party: () => p('M5 54L16 22L43 48L10 59Q3 61 5 54Z','@sun',bark)+
    p('M10 44L14 32Q18 44 32 50L20 54Q15 52 10 44Z','@red',ink,1.9)+
    tilt(45,e(29,35,18,8,'@peach',bark)+e(29,35,14,4,'#913444'),29,35)+
    line('M27 32Q36 21 26 15Q21 9 30 6',plum,5.2)+line('M27 32Q36 21 26 15Q21 9 30 6','#ca8bff',2.6)+
    line('M34 36Q42 31 47 35Q53 38 58 30',pine,5.4)+line('M34 36Q42 31 47 35Q53 38 58 30','#56ebbe',2.8)+
    tilt(17,star(48,15,.72),48,15)+c(12,12,4,'@red',ink,2)+c(53,47,4,'@sky',navy,2)+glint('M9 53L11 48')
}

function speaker() {
  return p('M6 22Q4 22 4 27V37Q4 42 9 42H16L30 53Q35 56 35 50V14Q35 8 30 11L16 22Z','@gold',bark)+
    p('M15 22L15 42H9Q4 42 4 37V27Q4 22 9 22Z','@steel',navy,2.5)+
    glint('M9 27V34M20 25L30 17',2.5)+line('M30 34V45','#cc6325',2.7)
}

function cross(fill,edge,shade) {
  return p('M24 12Q24 6 30 6H34Q40 6 40 12V24H52Q58 24 58 30V34Q58 40 52 40H40V52Q40 58 34 58H30Q24 58 24 52V40H12Q6 40 6 34V30Q6 24 12 24H24Z',fill,edge,3.6)+
    line('M10 35H28M29 53H35M37 36H53',shade,3.1)+
    glint('M12 29H26Q29 29 29 26V13M41 29H51',3.2)
}

function gear(fill,edge) {
  // 各齿沿八个方向对称，齿轮的轴孔保留透明。
  const teeth = repeat(8,i=>[[-5,-28],[5,-28],[7,-22],[11,-20]].map(([x,y])=>{
    const a=i*Math.PI/4
    return Math.round(x*Math.cos(a)-y*Math.sin(a))+' '+Math.round(x*Math.sin(a)+y*Math.cos(a))
  }).join(' ')+' ')
  return '<path fill-rule="evenodd" d="M'+teeth+'Z M0-10A10 10 0 1 0 0 10A10 10 0 1 0 0-10Z"'+paint(fill,edge,3.1)+'/>'+
    c(0,0,13,'none',edge,2.4)+glint('M-17-5Q-14-15-5-17M-2-24H2',3)
}

function bubble(fill,edge) {
  return c(32,32,27,fill,edge,3.2)+
    p('M9 33C18 57 51 46 55 20C65 55 15 73 9 33Z',fill==='@glass'?'#5acef8':'#9665ee')+
    line('M21 52Q37 61 50 45','#c0ffff',3.4)+
    glint('M13 28Q15 17 25 14',5.2)+c(33,12,2.4,white)+e(48,40,2.5,3.2,white)
}
