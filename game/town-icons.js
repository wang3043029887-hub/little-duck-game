// Shared silhouettes keep the painted map, street signs and craft trays related.
const drawings={
  suitcase:'<path d="M11 10V6q0-2 2-2h6q2 0 2 2v4" stroke-width="2.4"/><rect x="2" y="9" width="28" height="18" rx="4" fill="#df9b62"/><rect x="4" y="11" width="24" height="13" rx="3" fill="#f6c684" stroke="none"/><path d="M8 9h3v18H8zm13 0h3v18h-3Z" fill="#986243"/><path d="M7 16h5v4H7zm13 0h5v4h-5Z" fill="#ffe598"/><path d="M13 14h6v6h-6Z" fill="#87cebd" transform="rotate(12 16 17)"/>',
  upload:'<path d="M16 21V4m-7 7 7-7 7 7M4 20v6q0 2 3 2h18q3 0 3-2v-6"/>',
  lantern:'<path d="M16 6a2.3 2.3 0 1 0-.1 0M9 23v3m7-3v5m7-5v3"/><path d="M7 11h18v11H7Z" fill="#fff0ae"/><path d="M6 12q-2-2 2-3l8-4 8 4q4 1 2 3Zm1 8h18q3 2 0 3H7q-3-1 0-3Z" fill="#7fc5b8"/><path d="m16 10.5 1.7 3.1 3.7.6-2.7 2.7.6 3.6-3.3-1.7-3.3 1.7.6-3.6-2.7-2.7 3.7-.6Z" fill="#f6b342" stroke-width="1.25"/><path d="M8 27h2m5 2h2m5-2h2" stroke="#c86e36" stroke-width="2.7"/>',
  grain:'<path d="M9 29 21 7" stroke-width="2.5"/><g transform="rotate(26 16 16)" fill="#ffc868"><path d="M16 10q-6-4 0-9 6 5 0 9ZM16 16q-9 0-8-9 8 0 8 9Zm0 0q9 0 8-9-8 0-8 9ZM16 23q-9 0-8-9 8 0 8 9Zm0 0q9 0 8-9-8 0-8 9Z"/><path d="M16 28Q6 27 6 20q9 1 10 8Zm0 0q10-1 10-8-9 1-10 8Z" fill="#91bb79"/></g>',
  kite:'<path d="M12 21q-2 4 2 5t6 4"/><path d="m8 9 12-7 6 12-14 8Z" fill="#f59274"/><path d="m8 9 18 5-14 8Z" fill="#ffd472"/><path d="m20 2-8 20"/><path d="m6 19 11 8 1-6-12 5Z" fill="#ab91cb"/>',
  layers:'<path d="m3 21 13 6 13-6M3 16l13 6 13-6" stroke-width="2.7"/><path d="M3 10l13-6 13 6-13 6Z" fill="#fcbd6a"/>',
  bagtip:'<path d="M5 24 16 5Q26 4 28 15L9 27Z" fill="#fff3db"/><path d="m9 17 6 6-6 4-4-3Z" fill="#fa9ba1"/><path d="M5 24 2 30l7-3Z" fill="#9ebdc8"/><path d="m22 6 3-4 5 5-4 3" fill="#ffeab1"/><path d="m10 19 9-11" stroke="#fff" stroke-width="2"/>',
  redo:'<path d="m23 6 6 6-6 6m6-6H14a8 8 0 0 0 0 16h6"/>',
  topview:'<ellipse cx="16" cy="19" rx="13" ry="8" fill="#fff3ce"/><ellipse cx="16" cy="19" rx="8" ry="4" fill="#fbb255"/><path d="M16 2v13m-5-5 5 5 5-5" stroke-width="2.4"/>',
  erase:'<path d="M3 20 18 4q2-2 4 0l6 6q2 2 0 4L15 27H9Z" fill="#fa938a"/><path d="m3 20 7-7 11 8-6 6H9Z" fill="#fff7d4"/><path d="M9 27h20"/>',
  wreath:'<g fill="#fff8df">'+Array.from({length:10},(_,i)=>'<circle cx="16" cy="5" r="3.5" transform="rotate('+i*36+' 16 16)"/>').join('')+'</g><circle cx="16" cy="16" r="4" fill="#ffba54"/>',
  rosette:'<g fill="var(--cream,#fff5db)">'+Array.from({length:7},(_,i)=>'<path d="M14 18C-5 7 14-1 16 5Q15 13 22 16Z" transform="rotate('+i*360/7+' 16 16)"/>').join('')+'<circle cx="16" cy="16" r="3"/></g>',
  shell:'<path d="M16 29 4 15q-4-6 2-7-1-6 6-4 4-5 8 0 7-2 6 4 6 1 2 7Z" fill="var(--cream,#fff8df)"/><path d="M6 9 16 28 26 9M12 4l4 23 4-23" opacity=".7"/>',
  rose:'<path d="M16 3q8-1 10 6 8 5 1 13-1 9-12 7-8 2-10-6-6-4-1-12Q5 3 16 3Z" fill="var(--cream,#ffa5a5)"/><path d="M6 22C6 1 30 6 24 19 21 26 10 24 12 16 13 12 20 12 19 17Q18 20 16 18M15 9 15 4M12 17Q7 15 5 10M17 23Q11 26 10 27M25 15l4-2"/>',
  matcha:'<path fill="#9cc66c" d="M5 26Q-3 5 28 3 28 30 5 26Z"/><path d="M3 29 22 10m-8 8 7-1m-10 4 1-8"/>',
  bag:'<path d="M5 10h22l2 17q0 2-3 2H6q-3 0-3-2Z" fill="#f7b35a"/><path d="M10 12V8a6 6 0 0 1 12 0v4" stroke-width="2.4"/><path d="M16 24q-11-6-5-9 3-1 5 2 2-3 5-2 6 3-5 9Z" fill="#fff5d3"/>',
  spectacles:'<path d="M2 15 6 9m24 6-4-6M12 16q4-4 8 0" stroke-width="2.2"/><g fill="#fff8de" stroke="var(--frames,#663839)" stroke-width="2.5"><circle cx="8" cy="17" r="6"/><circle cx="24" cy="17" r="6"/></g><path d="M5 17q0-3 3-3m13 3q0-3 3-3" stroke="#fff" stroke-width="2.4"/>',
  bowl:'<path d="m16 18 9-14q2-3 4 0L18 20Z" fill="#e8995c"/><ellipse cx="15" cy="15" rx="13" ry="4" fill="#ffdf8a"/><path d="M2 15q2 14 13 14t13-14q-13 5-26 0Z" fill="#76c9bd"/><path d="M6 19q2 4 5 5" stroke="#fffad1" stroke-width="2"/>',
  oven:'<rect x="3" y="4" width="26" height="24" rx="5" fill="#ff9176"/><path d="M4 11h24M9 8h4m7 0v.1m4-.1v.1" stroke-width="2.5"/><rect x="7" y="14" width="18" height="10" rx="2" fill="#814544"/><path d="M9 22q1-8 7-5 6-3 7 5Z" fill="#ffd471" stroke="none"/>',
  cake:'<path d="M3 25h26M5 24V13q0-5 11-5t11 5v11Z" fill="#ffca78"/><path d="M5 20h22" stroke="#dd715b" stroke-width="2"/><path d="M5 15c-5-6 4-8 11-8s15 1 11 8q-3 4-7 0-4 6-8 0-4 4-7 0Z" fill="#fff6d9"/><path d="M12 7c0-7 8-7 8 0q-4 6-8 0Z" fill="#ff7465"/><path d="M9 27h14" stroke-width="2"/>',
  mat:'<g transform="rotate(-9 16 16)"><rect x="3" y="6" width="26" height="21" rx="4" fill="#fff9da"/><path d="M10 7v19M22 7v19M4 12h24M4 21h24" stroke="#ec9a36" opacity=".68" stroke-width="5" stroke-linecap="butt"/></g>',
  help:'<path d="M9 11q0-7 7-7c9 0 10 8 4 11q-4 2-4 5" stroke-width="3.5"/><circle cx="16" cy="26" r="1.3" fill="currentColor"/>',
  dropper:'<path d="m5 27 17-17 4 4L9 30Z" fill="#e48060"/><path d="m16 16 4 4"/><path d="m9 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM25 18l2 4 4 2-4 2-2 4-2-4-4-2 4-2ZM22 2l1 2 3 2-3 1-1 2-1-2-3-1 3-2Z" fill="#ffd059"/>',
  replay:'<path d="M6 10a11 11 0 1 1-1 10M5 4v8h8" stroke-width="3"/>',
  left:'<path d="m20 7-9 9 9 9"/>',
  send:'<path d="M2 13 30 3l-9 26-7-8-5 5 1-8Z" fill="#fff7e3"/><path d="M10 18 30 3 14 21l-5 5 1-8Z" fill="#6bbfb6"/>',
  walk:'<g transform="rotate(-16 10 11)" fill="#ffbd51"><path d="M8 15 5 9Q5 3 10 3t4 8l-1 4ZM8 19l5-1v2q-1 4-5 1Z"/></g><g transform="rotate(14 23 19)" fill="#ffbd51"><path d="M21 22 19 16Q19 10 24 10t4 8l-1 4ZM21 26l5-1v2q-1 4-5 1Z"/></g>',
  pause:'<path d="M11 7v18M21 7v18" stroke-width="6"/>',
  play:'<path d="M9 5v22l17-11Z" fill="currentColor"/>',
  ear:'<path d="M6 13a10 10 0 1 1 17 7q-3 2-4 6a5 5 0 0 1-9-1M11 13a5 5 0 1 1 7 5q-4 1-4 4"/>',
  hand:'<path d="M9 20V5a2.4 2.4 0 0 1 5 0v10-3a2.2 2.2 0 0 1 4.5 0v3-2a2.2 2.2 0 0 1 4.5 0v3-1a2.2 2.2 0 0 1 4.4 0v5q0 10-10 10-6 0-9-5l-5-7q0-5 6 2Z" fill="#fff6de"/>',
  rod:'<path d="M4 28Q11 9 25 4v15M4 28l4-7" stroke-width="2.5"/><circle cx="12" cy="23" r="3" fill="#eeb855"/><ellipse cx="25" cy="20" rx="3" ry="5" fill="#fff7dc"/><path d="M22 20h6q-2 9-6 0Z" fill="#db6257"/>',
  mountain:'<path d="M2 26 13 5l5 10 4-5 8 16Z" fill="#70b8a4"/><path d="M8 15 13 5l5 10-5-2Z" fill="#fff9e6"/>',
  lock:'<path d="M9 14v-4a7 7 0 0 1 14 0v4"/><rect x="5" y="13" width="22" height="15" rx="4" fill="#f6d49b"/><path d="M16 19v4" stroke-width="3"/>',
  heart:'<path d="M16 28C-10 13 8-4 16 9 24-4 42 13 16 28Z" fill="#f88276"/><path d="M7 13q0-4 4-4" stroke="#ffe3bd"/>',
  camera:'<path d="M7 9h2l2-4h10l2 4h3q4 0 4 4v10q0 4-4 4H6q-4 0-4-4V13q0-4 5-4" fill="#ffd36e"/><circle cx="16" cy="17" r="6" fill="#68b2a8"/><path d="M13 17q0-3 3-3M25 13h1" stroke="#fffbd5"/>',
  pin:'<path d="M16 30Q5 18 5 12a11 10 0 0 1 22 0q0 7-11 18Z" fill="#f48c6d"/><circle cx="16" cy="12" r="4" fill="#fff4d4"/>',
  book:'<path d="M5 6q0-3 4-3h15q3 0 3 3v21H9q-4 0-4-4Z" fill="#59a891"/><path d="M8 23q-3 0-3 3t4 3h18v-6Z" fill="#fff2ba"/><path d="M10 4v18" stroke="#2e715e"/><path d="m17 25 5 0v6l-2.5-2-2.5 2Z" stroke-width="1" fill="#fe8763"/><path fill="#ffdb63" d="M23 11q1 6-5 6c-6 0-6-5-6-5l3 1q-1-8 7-5l2 2Z"/><circle cx="20" cy="10.5" r=".6"/>',
  peach:'<g fill="#ffaea8">'+Array.from({length:5},(_,i)=>'<path d="M16 16C3 5 14 1 16 5 19 1 29 5 16 16Z" transform="rotate('+i*72+' 16 16)"/>').join('')+'</g><circle cx="16" cy="16" r="4" fill="#ffdb60"/>',
  drop:'<path fill="#7ad6eb" d="M16 2S5 14 5 20a11 10 0 0 0 22 0C27 14 16 2 16 2Z"/><path stroke="#fffce2" stroke-width="3" d="M10 20q0-2 3-6"/>',
  chime:'<path d="M16 2v21"/><path d="M5 15a11 11 0 1 1 22 0q0 5-22 0Z" fill="var(--bell,#72c8bf)"/><path d="M5 15q11-3 22 0" fill="#ffdf78"/><path d="M16 21l8-1q-1 6-9 10l-4-3Z" fill="#ffe398"/><path d="m10 11 2-3" stroke="#fff7d6" stroke-width="2.7"/>',
  boat:'<path d="M9 19q-5-4-4-9a6 6 0 1 1 11 4q6 0 12-4 4 17-13 16Q0 26 5 17Z" fill="#ffd047"/><path d="m5 10-4 2 5 2" fill="#ff8d3e"/><circle cx="9" cy="10" r="1.3" fill="#6f321c"/><path d="m16 21 6-5m-20 11q3-3 7 0t7 0 7 0 7 0" stroke="#3d9db7" stroke-width="2.3"/>',
  swing:'<path d="m2 28 6-23m17 0 5 23M3 5h25M11 6v16m10 0V6" stroke-width="2.3"/><rect x="7" y="20" width="18" height="5" rx="2.5" fill="#ff966c"/><circle cx="7" cy="6" r="4" fill="#f99781"/><circle cx="24" cy="7" r="3" fill="#ffd757"/>',
  fish:'<path fill="#ffa566" d="M22 13q4-5 8-5l-1 9 1 7q-3 0-8-5c-8 11-20 4-20-3s12-13 20-3Z"/><path fill="#ffcfa0" d="M11 17q6-5 6 0t-6 0Z"/><circle cx="7" cy="15" r="1.4" fill="currentColor"/><path d="m15 11 1 1m2 1 1 1" stroke="#fff0ba" stroke-width="2.5"/>',
  lake:'<path d="M3 23q6-5 13 0t13 0M3 28q6-5 13 0t13 0" stroke="#408ea5" stroke-width="2"/><path fill="#98c771" d="M2 18 10 4l7 12L22 8l8 12Z"/><circle cx="22" cy="5" r="3" fill="#ffcb4f"/>',
  star:'<path d="M16 2 21 11 30 13 23 20 24 29 16 25 8 29 9 20 2 13 11 11Z" fill="#ffcd52"/>',
  download:'<path d="M16 4v16m-6-6 6 6 6-6M5 20v6h22v-6"/>',
  boutique:'<path d="M13 10a3.5 3.5 0 1 1 5 3l-2 1v2L4 23q-2 2 1 2h22q3 0 1-2l-12-7"/>',
  gate:'<path d="M16 26q-1-13 10-18M16 21Q3 21 4 11q11 0 12 10ZM17 17Q16 5 28 5q1 11-11 12Z"/>',
  home:'<path d="M3 15 16 4l13 11M7 13v12q0 2 2 2h14q2 0 2-2V13M13 27v-7a3 3 0 1 1 6 0v7"/>',
  bakery:'<path d="M5 25V12l13-5 9 5v13H5ZM5 13h22M5 17q3 4 6 0 3 4 6 0 3 4 5 0 3 4 5 0M3 26h26"/><circle cx="14" cy="8" r="3.7" fill="currentColor"/>',
  bench:'<path d="M6 8h20v8H6ZM4 21h24M4 15v6M28 15v6M8 21v5M24 21v5M9 16v5M23 16v5"/>',
  post:'<rect x="3" y="7" width="26" height="19" rx="4"/><path d="m5 10 11 8 11-8"/>',
  florist:'<path d="M12 10C5 1 0 15 8 16c-9 7 3 14 5 6 2 9 15 4 10-4 10 0 7-13-2-8 2-9-12-9-9 0Z"/><circle cx="15.5" cy="15.5" r="3"/>',
  back:'<path d="M27 16H5l10-10M5 16l10 10"/>',
  undo:'<path d="M9 6 3 12l6 6M3 12h15a8 8 0 0 1 0 16h-6"/>',
  right:'<path d="m12 7 9 9-9 9"/>',
  tick:'<path d="M5 16l7 7L27 8"/>',
  close:'<path d="m8 8 16 16M24 8 8 24"/>',
  letter:'<rect x="2" y="6" width="28" height="21" rx="4" fill="#ffedb7"/><path d="M4 9l12 9L28 9"/><path d="M16 23c-11-6-4-12 0-8 4-4 11 2 0 8Z" fill="#ed6558"/>',
  honey:'<rect x="6" y="9" width="20" height="19" rx="6" fill="#ffb532"/><path d="M7 12q2-4 5 0t5 1 5 0 4-2l-2-5H8Z" fill="#fff6d7"/><rect x="7" y="4" width="18" height="5" rx="2" fill="#eb8850"/><path d="M11 18h10v6H11z" fill="#fff6cf"/>',
  berry:'<path fill="#f3665e" d="M4 13c0-11 24-11 24 0 0 6-8 16-12 16S4 19 4 13Z"/><path fill="#72af63" d="M16 6C12 1 4 3 6 5l4 4-2 3q5 0 8-3 4 4 8 3l-2-3 4-4c2-2-6-4-10 1Z"/><path d="M10 16v1m5-3v1m6 1v1m-5 3v1" stroke="#fff6c4" stroke-width="2.5"/>',
  cocoa:'<g transform="rotate(24 16 16)"><rect x="7" y="3" width="18" height="26" rx="2" fill="#9e553c"/><path d="M16 3v15M8 10h16M8 16h16"/><path fill="#ffbe7d" d="M6 17h20v12H6Z"/><path d="M7 17h18" stroke="#fffad7" stroke-width="3"/></g>',
  blueberry:'<circle cx="11" cy="19" r="8" fill="#7484c7"/><circle cx="21" cy="19" r="8" fill="#525ba5"/><circle cx="16" cy="11" r="8" fill="#a4a8df"/><path d="m13 9 2 2 3-2M9 18l-1 2 3 1m9-2 2 2 2-2" stroke="#42356a"/>',
  cream:'<path fill="#fffae8" d="M12 5c7 0 12 4 10 8 4 0 6 4 4 6 11 13-28 13-21 1-1-5 3-6 4-7 1-4 6-3 3-8Z"/><path d="M6 20q11 2 16-7M10 13q6-1 7-3m-1 14q7-1 10-5" stroke="#dca873"/>',
  daisy:'<g fill="#fffef1">'+Array.from({length:6},(_,i)=>'<ellipse cx="16" cy="8" rx="5" ry="6" transform="rotate('+i*60+' 16 16)"/>').join('')+'</g><circle cx="16" cy="16" r="6" fill="#ffbc30"/>',
  duck:'<path fill="#ffcd42" d="M26 14q0 3-2 5c2 1 3 1 5-1 1 12-24 15-24 2l3-3C3 0 26 0 26 14Z"/><circle cx="12" cy="12" r="1.5" fill="#4f2e21"/><ellipse cx="7" cy="16" rx="5" ry="2.7" fill="#ff8734"/><path d="M14 21q4 5 9-1" stroke="#d98432"/>',
  tulip:'<path fill="#76b56d" d="M16 29Q5 28 5 18q7 1 11 8 2-8 11-9-2 11-11 12Z"/><path d="M16 27V13"/><path fill="#ff8b8c" d="M6 5q4 0 6 3l4-6 4 6 6-3q0 15-10 15T6 5Z"/><path d="M6 5q10 5 11 13m8-12-9 9" fill="#ffbead"/>',
  violet:'<path stroke="#538e45" d="M13 28Q8 4 21 5"/><path fill="#8fbc71" d="M13 25q-9 0-10-9 9 1 10 9Z"/><circle cx="21" cy="22" r="4" fill="#ffb92c"/><path fill="#ada2e7" d="M13 18C15 3 26 1 28 16l2 4q-3 3-5 1-4 3-7-1-6 2-5-2Z"/>',
  bow:'<path d="M16 15 9 29l-2-4-4 1 9-13M16 15l7 14 2-4 4 1-9-13" fill="var(--ribbon)"/><path d="M16 11Q1-3 2 12T16 16Q30 27 30 12T16 11Z" fill="var(--ribbon)"/><circle cx="16" cy="14" r="4" fill="#ffdc86"/>'
}
export function icon(key,color=false){
  return '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(color?1.5:2.35)+'">'+drawings[key]+'</svg>'
}
export function portrait(index){
  const base=['#fff3db','#d48d5d','#f6b35e'][index],inner=['#fba599','#89502d','#ef8363'][index]
  let ears=''
  for(const s of [-1,1]){
    const x=24+s*12
    if(index===0)ears+='<ellipse cx="'+(24+s*7)+'" cy="15" rx="5" ry="13" fill="'+base+'"/><ellipse cx="'+(24+s*7)+'" cy="14" rx="2.4" ry="7.5" stroke="none" fill="'+inner+'"/>'
    if(index===1)ears+='<circle cx="'+x+'" cy="19" r="8" fill="'+base+'"/><circle cx="'+x+'" cy="19" r="4" fill="'+inner+'" stroke="none"/>'
    if(index===2)ears+='<path d="M'+(24+s*4)+' 18l'+s*11+'-9 2 18Z" fill="'+base+'"/>'
  }
  return '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#693d2a" stroke-width="1.7" stroke-linejoin="round">'+ears+
    '<ellipse cx="24" cy="29" rx="18" ry="14" fill="'+base+'"/><g fill="#503026"><circle cx="17" cy="28" r="1.45"/><circle cx="31" cy="28" r="1.45"/></g><g fill="#fa9381" stroke="none"><ellipse cx="12" cy="32" rx="3.6" ry="2.3"/><ellipse cx="36" cy="32" rx="3.6" ry="2.3"/></g><path d="M22 30h4l-2 2Z" fill="'+inner+'"/><path d="M19 33q2 3 5-1 3 4 5 1" fill="none" stroke-linecap="round"/></svg>'
}
