import {icon,portrait} from '../town-icons.js'
export {portrait}
const gold='<path d="m24 4 6 12 13 2-9.5 9.5 2 13L24 34 12 41l2-13L5 18l13-2Z" fill="#ffce51"/><path d="m17 21 5-1 3-6" stroke="#fff6b9" stroke-width="3"/>'
const blossom=Array.from({length:5},(_,i)=>'<ellipse cx="24" cy="13" rx="8" ry="11" fill="#ff9799" transform="rotate('+72*i+' 24 24)"/>').join('')+'<circle cx="24" cy="24" r="8" fill="#ffd972"/>'
const sun='<path d="M24 2v5m0 34v5M2 24h5m34 0h5M8 8l4 4m24 24 4 4M8 40l4-4m24-24 4-4"/><circle cx="24" cy="24" r="13" fill="#ffca57"/><path d="M17 22q1-4 6-5" stroke="#fff6c8" stroke-width="3"/>'
const moon='<path d="M34 39A19 19 0 0 1 19 4q-5 23 24 23-2 8-9 12Z" fill="#ffe880"/><path d="m33 5 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#fffbbc"/>'
const egg='<path d="M8 27C8 17 16 4 24 4s16 13 16 23a16 16 0 1 1-32 0Z" fill="var(--egg,#f4a0a7)"/><path d="m10 18 7 4 7-5 7 5 7-4 2 10-9 5-7-5-7 5-9-5Z" fill="#ffe198"/><path d="m17 14 4-4" stroke="white" stroke-width="3"/>'
const bunting='<path d="M3 7q12 9 42 0"/><path d="m6 9 11 2-8 16Z" fill="#ff8578"/><path d="M18 12h13l-6 18Z" fill="#ffce57"/><path d="m32 11 12-3-2 17Z" fill="#58cdb3"/><path d="m19 37 3 5 9-8"/>'
const drawings={
 visitor:'<path d="M6 19 11 6h8l3 21m20-8L37 6h-8l-3 21" fill="#568c80"/><path d="M14 14h20v14H14Z" fill="#f2b75e"/><circle cx="12" cy="30" r="10" fill="#9ee3e2"/><circle cx="36" cy="30" r="10" fill="#9ee3e2"/><path d="m8 29 3-3m21 3 3-3" stroke="#fff6db" stroke-width="3"/>',
 pip:'<path d="M12 35q-7-5-8-15l7 2C10 5 39 4 39 22q3 22-22 15Z" fill="#71c2ed"/><path d="M16 23q-6 12 8 8m-6 6v6m10-6v6M18 10l-3-7m8 6 1-6"/><circle cx="31" cy="18" r="2" fill="#432820"/><path d="m39 19 7 4-7 2Z" fill="#fbb23e"/>',
 nut:'<path d="M18 40Q-1 36 3 19C7 2 26 9 19 20q-4 8-8 0m7 19Q8 26 26 22L22 6q6 0 10 6 11-6 10-6l-2 11q7 9-5 13l-1 10Z" fill="#e98b56"/><circle cx="34" cy="19" r="2" fill="#3e261c"/><ellipse cx="37" cy="35" rx="6" ry="8" fill="#f6c571"/><path d="M30 32h13"/>',
 muffin:'<path d="M7 20 8 4l11 8h10l11-8 1 16q9 23-17 23T7 20Z" fill="#ffdfac"/><path d="M17 22v3m14-3v3m-11 5q4 3 8 0m-16 0L3 29m33 1 9-1"/><path d="M13 17Q22 9 24 19" stroke="#e9924b" stroke-width="5"/>',
 buzz:'<path d="M21 23Q-4 15 9 6 20 0 21 23m4 0Q27 1 37 7q13 8-12 16" fill="#b9eff5"/><ellipse cx="21" cy="28" rx="17" ry="12" fill="#ffca49"/><path d="M14 18v20m7-20v20" stroke-width="4"/><circle cx="34" cy="26" r="11" fill="#ffda70"/><path d="M35 23v2m6 2v1"/>',
 chestnut:'<path d="m5 35-3-7 3-4-1-10 7 1 4-10 7 5 7-6 2 9 10 2-2 17-16 9Z" fill="#ab6345"/><path d="M9 35c10-2 12-19 24-15 5 1 6 8 12 10-4 13-30 15-36 5Z" fill="#ffdfb4"/><circle cx="33" cy="27" r="2" fill="#3e261c"/><circle cx="43" cy="30" r="3" fill="#432820"/>',
 hoot:'<path d="M7 4 19 10h10L41 4l-2 15q5 25-15 25T9 19Z" fill="#b87245"/><g fill="#ffeac2"><circle cx="16" cy="22" r="9"/><circle cx="32" cy="22" r="9"/></g><path d="M16 21v2m16-2v2" stroke-width="5"/><path d="m20 28 4 6 4-6Z" fill="#ffb044"/>',
 album:'<path d="M14 14 38 5l6 28-27 9Z" fill="#73cbba"/><rect x="3" y="9" width="32" height="34" rx="4" fill="#fffbec"/><path d="M8 14h22v21H8Z" fill="#ffdf8d"/><g transform="translate(10 15) scale(.38)">'+gold+'</g><path d="M13 39h12"/>',
 group:'<circle cx="12" cy="19" r="7" fill="#f9ad68"/><circle cx="36" cy="19" r="7" fill="#f9ad68"/><path d="M2 35q2-17 17-7h10q15-10 17 7Z" fill="#78ccb7"/><path d="M10 41q1-17 14-17t14 17Z" fill="#f9967e"/><circle cx="24" cy="16" r="11" fill="#ffce55"/><path d="M20 14v1m8-1v1m-7 5h6" stroke-width="3"/>',
 plus:'<circle cx="20" cy="20" r="14" fill="#94d8dd"/><path d="M31 31 43 43m-31-23h16m-8-8v16" stroke-width="4"/>',
 minus:'<circle cx="20" cy="20" r="14" fill="#94d8dd"/><path d="M31 31 43 43m-31-23h16" stroke-width="4"/>',
 noframe:'<path d="M4 8h40v32H4Z" fill="#9cd8e5"/><path d="M4 38l10-15 9 9 9-13 12 17v4H4Z" fill="#6dc19b"/><circle cx="16" cy="17" r="5" fill="#fff09f"/>',
 whirl:'<path d="M24 23v22" stroke-width="4"/>'+['#ee7a69','#ffce67','#5dc2a5','#8cb8f0'].map((c,i)=>'<path d="M24 21Q9 15 8 3q16-3 16 18Z" fill="'+c+'" transform="rotate('+i*90+' 24 21)"/>').join('')+'<circle cx="24" cy="21" r="5" fill="#ffd459"/>',
 tea:'<path d="M34 19q13-4 10 6-2 7-10 7Z" fill="#f2b064"/><path d="M6 18Q7 40 21 40t15-22Z" fill="#74d8bb"/><ellipse cx="21" cy="17" rx="15" ry="5" fill="#b15e34"/><path d="M6 41h32M15 9q-5-4 0-7m9 7q-5-4 0-7" stroke-width="3"/>',
 float:'<path d="m11 24 12 21 14-21m-14 21V17"/><ellipse cx="24" cy="14" rx="10" ry="12" fill="#ffbc45"/><ellipse cx="11" cy="22" rx="9" ry="11" fill="#fd8174"/><ellipse cx="36" cy="22" rx="9" ry="11" fill="#67caba"/><path d="m7 21 2-4m23 4 2-4M20 11l2-4" stroke="#fff6d5" stroke-width="3"/>',
 books:'<path d="M8 43V18L24 7l16 11v25Z" fill="#78cca8"/><path d="m3 19 21-15 21 15-4 5-17-12L7 24Z" fill="#ed8469"/><path d="M13 22h7v16h-7Z" fill="#ffda7f"/><path d="m20 26 7-2 5 13-7 2Z" fill="#ff8e90"/>',
 soda:'<path d="M7 19h30l-5 25H12Z" fill="#ffaf34"/><path d="m23 19 4-14h11" stroke-width="4"/><path d="M5 16h34v6H5Z" fill="#fff3bd"/><circle cx="35" cy="30" r="11" fill="#ff9553"/><path d="M26 30h18m-9-9v18m-6-15 12 12m-12 0 12-12" stroke="#fff2c5"/>',
 spring:'<path d="M4 33q21-12 40 0l-4 10H8Z" fill="#62d6de"/><path d="M21 22C6 12 8 26 8 28m19-6q14-9 13 6" stroke="#6994cb" stroke-width="3.5"/><circle cx="24" cy="13" r="11" fill="#ffcf47"/><path d="M18 17q6-6 12 0-6 6-12 0Z" fill="#ff9a4c"/><path d="M20 11h1m6 0h1" stroke-width="3"/>',
 luna:moon,
 round:'<path d="M7 41h34v4H7ZM10 20v19m14-19v19m14-19v19" fill="#80cbaf"/><path d="m2 16 22-13 22 13v3q-5 8-11 0-6 8-11 0-5 8-11 0-5 8-11 0Z" fill="#f88072"/><path d="M12 30h12l6-6 5 6-6 7H15Z" fill="#ffda70"/>',
 ferris:'<path d="m12 45 12-24 12 24" fill="#74ceb7"/><circle cx="24" cy="21" r="16" stroke-width="3"/>'+
  ['#ffc23a','#5fc7b5','#ff8876','#9e9bea','#6ed2a4','#fb9b68'].map((c,i)=>'<g transform="rotate('+i*60+' 24 21)"><path d="M24 5v16"/><circle cx="24" cy="5" r="4.5" fill="'+c+'"/></g>').join('')+'<circle cx="24" cy="21" r="5" fill="#ffca68"/>',
 tools:'<path d="m7 39 20-26 7 5-18 26Z" fill="#d79354"/><path d="m17 8 5-6q15 6 22 19l-7 5-5-7-9-7Z" fill="#78ceb8"/><path d="m5 5 1 16 18 17 6-7L14 14Z" fill="#ffca57"/>',
 rightway:'<path d="M10 19a15 15 0 1 1-1 13M3 8l6 12 12-6" stroke-width="5"/>',
 clearspot:'<path d="M6 16h36l-4 27H10Z" fill="#f6bc71"/><path d="M3 13 24 4l21 9-21 11Z" fill="#fff6e7"/><path d="M18 33h12" stroke-width="4"/>',
 swap:'<path d="M5 15h36L30 4m13 29H7l11 11" stroke-width="5"/>',
 flower:blossom,crown:'<path d="m5 10 10 11 9-14 9 14 10-11-5 27H10Z" fill="#ffcc59"/><path d="M10 32h28"/><circle cx="24" cy="25" r="4" fill="#f98477"/><g fill="#fff0ac"><circle cx="5" cy="10" r="3"/><circle cx="24" cy="7" r="3"/><circle cx="43" cy="10" r="3"/></g>',
 cherry:'<path d="M14 30q10-12 11-24 8 12 9 24M25 7Q7 3 6 15q12 4 19-8" fill="#89cb7c"/><g fill="#fa6e6a"><circle cx="14" cy="31" r="10"/><circle cx="34" cy="32" r="10"/></g><path d="m9 29 3-3m17 4 3-3" stroke="#ffebdb" stroke-width="3"/>',
 ticket:'<path d="M3 9h42v9a6 6 0 0 0 0 12v9H3v-9a6 6 0 0 0 0-12Z" fill="#ffba55"/><path d="M12 14h24v20H12Z" fill="#fff2bf" stroke="#e3893a"/><g transform="translate(11 11)scale(.54)">'+gold+'</g>',
 fair:'<path d="M24 5v9m0-11 11 3-11 4Z" fill="#ffb941"/><path d="M6 43V23h36v20Z" fill="#fff3cc"/><path d="M17 43q6-7 7-18 1 11 7 18Z" fill="#775343"/><path d="m3 22 21-11 21 11v4q-3 6-8 0-5 6-9 0-4 6-8 0-4 6-9 0-5 6-8 0Z" fill="#fc7f74"/><path d="m11 22 13-11-4 11v4q-4 6-9 0Zm26 0L24 11l4 11v4q4 6 9 0Z" fill="#fff4c8"/><path d="M3 43h42" stroke-width="3"/>',
 pairs:'<rect x="5" y="6" width="24" height="32" rx="4" fill="#f68883" transform="rotate(-9 17 22)"/><g transform="rotate(9 30 25)"><rect x="16" y="8" width="26" height="34" rx="4" fill="#fff2d3"/><path d="M29 34q-14-11-9-15 5-4 9 2 4-6 9-2 5 4-9 15Z" fill="#fa877d"/></g>',
 drawer:'<path d="M4 7h40v33H4Z" fill="#f9bb71"/><path d="M9 12h30v9H9Z" fill="#ffe6ae"/><path d="M8 26h32l5 8v9H3v-9Z" fill="#ffdda3"/><path d="M3 34h42M20 16h8m-8 22h8"/><circle cx="15" cy="27" r="6" fill="#88d2b9"/><path d="m20 31 3-9 10 2-2 7Z" fill="#fc8878"/>',
 toss:'<rect x="8" y="36" width="32" height="7" rx="3" fill="#ffc161"/><rect x="20" y="6" width="8" height="32" rx="4" fill="#ff8582"/><ellipse cx="24" cy="22" rx="21" ry="8" stroke-width="6" transform="rotate(-13 24 22)"/><ellipse cx="24" cy="22" rx="21" ry="8" stroke="#6ddbc5" stroke-width="2.5" transform="rotate(-13 24 22)"/><rect x="20" y="6" width="8" height="15" rx="3" fill="#ff8582" stroke="none"/>',
 stove:'<ellipse cx="24" cy="36" rx="22" ry="8" fill="#d4f0f3"/>'+[31,24,17].map(y=>'<rect x="6" y="'+(y-5)+'" width="36" height="12" rx="6" fill="#dc843b"/><ellipse cx="24" cy="'+(y-3)+'" rx="17" ry="7" fill="#ffcd73"/>').join('')+'<path d="M9 14q4-6 15-5 20 0 16 8-1 9-6 4-4-4-6 2v5a3 3 0 0 1-6 0v-8Q9 20 9 14" fill="#f79230"/><path d="m15 12 7-6 11 4-6 6Z" fill="#fff3a4"/>',
 pipes:'<path d="M7 40V16Q7 8 15 8h17q8 0 8 8v7H29v-4H18v21Z" fill="#ffc16a"/><rect x="4" y="35" width="17" height="8" rx="2" fill="#f0a25e"/><rect x="26" y="18" width="17" height="8" rx="2" fill="#f0a25e"/><path d="M35 29q-13 16 0 16 12 0 0-16Z" fill="#62d8ea"/>',
 seek:egg,targets:'<circle cx="24" cy="24" r="21" fill="#ff897c"/><circle cx="24" cy="24" r="15" fill="#fff2cc"/><g transform="translate(11 12)scale(.54)">'+gold+'</g>',
 harvest:'<path d="M6 43 32 17M15 34Q2 31 5 17q12 4 10 17m5-3q11-2 16 9-13 4-16-9" fill="#8fca74"/><path d="M32 17Q29 6 44 4q1 14-12 13Zm-10 9q-8-9 1-20 8 10-1 20Zm4 1q6-11 17-5-7 11-17 5" fill="#ffce58"/>',
 flags:bunting,day:sun,night:moon,auto:'<circle cx="24" cy="24" r="20" fill="#fff0be"/><path d="M24 10v14l10 6" stroke-width="4"/><circle cx="24" cy="24" r="2" fill="#ff8878"/>',
 evening:'<circle cx="24" cy="28" r="14" fill="#ff955e"/><path d="M3 29h42L34 42H11Z" fill="#7dd3d5"/><path d="M17 35h15M24 4v5M5 11l5 5m33-5-5 5"/>',
 snow:Array.from({length:6},(_,i)=>'<path d="M24 3v21m-6-16 6 7 6-7" transform="rotate('+i*60+' 24 24)" stroke-width="3" stroke="#34748a"/>').join(''),
 glow:'<path d="M21 14Q7 8 10 4M27 14q13-6 11-10"/><ellipse cx="24" cy="31" rx="10" ry="13" fill="#ffe562"/><circle cx="24" cy="15" r="7" fill="#715551"/><path d="M20 20Q-1 17 5 35q11 2 15-15m8 0q21-3 15 15-11 2-15-15Z" fill="#a6efe4"/>',
 stars:'<path d="M3 42Q6 20 24 12L36 24Q18 20 3 42Z" fill="#aebcff"/><g transform="translate(16 1) scale(.68)">'+gold+'</g>',
 aim:'<circle cx="24" cy="24" r="16"/><path d="M24 2v13m0 18v13M2 24h13m18 0h13" stroke-width="3"/><circle cx="24" cy="24" r="3" fill="currentColor"/>',
 idea:'<path d="M18 33q0-4-4-8C4 13 13 3 24 3s20 10 10 22q-4 4-4 8Z" fill="#ffdb67"/><path d="M18 38h12m-10 5h8m-5-11-2-13 4 2 4-3-3 14"/>'
}
const alias={angler:'fish',slalom:'boat',petals:'daisy',echo:'chime',mail:'letter',town:'home',wild:'mountain',farm:'harvest',classic:'bench',bloom:'flower'}
export function pic(name){
 const id=alias[name]||name
 if(!drawings[id])return icon(id,true)
 return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#653d2b" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2">'+drawings[id]+'</svg>'
}
export const keyTitle=(name,key)=>key?name+' ('+key+')':name
export function btn(action,label,inside,cls='',key=''){
 return '<button type="button" data-do="'+action+'" title="'+keyTitle(label,key)+'" aria-label="'+label+'" class="'+cls+'">'+inside+'</button>'
}
export const disc=(action,label,icon,key)=>btn(action,label,pic(icon),'f-disc',key)
export const names={bow:'蝴蝶结',spectacles:'眼镜',wreath:'花环',shell:'贝壳',heart:'爱心',flower:'桃花',crown:'皇冠',star:'星星',berry:'草莓',cherry:'樱桃'}
