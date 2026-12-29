import {icon} from '../manor/icons.js'
const logo='<path d="m27 18-4 34q-.3 6 5 6h6q4.8 0 4-6l-2-34Z" fill="#bf7847"/><path d="M26 38l9 2m-9 4 9 2m-10 4 11 2" stroke="#ffdaa5"/><rect x="21" y="28" width="19" height="6" rx="2" fill="#56d7a8"/><rect x="8" y="9" width="46" height="23" rx="6" fill="#ffbd41"/><path d="M14 13h33" stroke="#fff1a6"/><rect x="6" y="6" width="10" height="29" rx="4" fill="#ef6552"/><rect x="46" y="6" width="10" height="29" rx="4" fill="#ef6552"/><path d="m31 10 3.1 6.6 7.4 1-5.5 5 1.6 7-6.6-3.5-6.6 3.5 1.6-7-5.5-5 7.4-1Z" fill="#fff4c6" stroke-width="2"/>'
const strokes={
 cabinet:'<path fill="#f9d894" d="M11 26 32 8l21 18v29H11Z"/><path fill="#dc7153" d="m4 27 28-23 28 23-5 6-23-18L9 33Z"/><path fill="#fff3bc" d="m32 25 4.5 8 9.5 2-7 7 .9 9-7.9-4.5-8 4.5 1-9-7-7 10-2Z"/>',
 copy:'<rect x="8" y="6" width="34" height="42" rx="7" fill="#8ecdc0"/><rect x="20" y="16" width="34" height="42" rx="7" fill="#fff2bd"/><path d="M28 29h18m-18 9h14" stroke-width="4"/>',
 window:'<rect x="3" y="11" width="58" height="42" rx="7" fill="#fbedc5"/><path d="M32 11v42M3 21h58"/><circle cx="17" cy="36" r="7" fill="#74c9b1"/><circle cx="47" cy="36" r="7" fill="#f29b75"/>',
 elite:'<path d="M32 3Q42 10 56 12L54 35Q51 47 32 60 13 49 10 35L8 12Q21 11 32 3Z" fill="#61999a"/><path d="m32 12 5.8 11 12 2.3-8.4 8.5 1.7 12-11.1-5.6-11.1 5.6 1.7-12-8.4-8.5 12-2.3Z" fill="#ffdf8f" stroke-width="3"/>',
 relay:'<path d="m4 23 14 9 14-21 14 21 14-9-7 27H11Z" fill="#ffbb34"/><path d="M13 53h38" stroke-width="7"/><circle cx="32" cy="36" r="7" fill="#7de1d0"/><g fill="#fff1ac"><circle cx="6" cy="20" r="5"/><circle cx="58" cy="20" r="5"/><circle cx="32" cy="10" r="5"/></g>',
 directions:'<path d="M32 3 43 15h-6v12h12v-6l12 11-12 11v-6H37v12h6L32 61 21 49h6V37H15v6L3 32l12-11v6h12V15h-6Z" fill="#9dd9d3"/>',
 keyboard:'<rect x="3" y="13" width="58" height="39" rx="8" fill="#bde7d5"/><g stroke-width="5" stroke-dasharray="2 8"><path d="M12 23h42M12 32h42"/></g><path d="M22 42h20" stroke-width="6"/>',
 hammer:'<g transform="translate(31 32) rotate(33) translate(-31 -32)">'+logo+'</g>',
 smash:logo+'<path d="M5 49l6 7 6-7m29-1 6 7 6-7" stroke="#994022" stroke-width="5" fill="none"/>',
 dash:'<path d="m7 15 18 17L7 49h15l19-17-19-17Z" fill="#fff0b4"/><path d="m27 9 19 23-19 23h13l19-23L40 9Z" fill="#66ddda"/>',
 feather:'<path d="M9 53Q1 30 28 12 44 3 57 6q-1 14-8 26L33 34l8 4Q28 49 9 53Z" fill="#6fdbd3"/><path d="M6 58 38 22" fill="none"/>',
 counter:'<path d="M37 4 9 36l18-1-4 24 34-38-21 4Z" fill="#fff6aa"/>',
 crack:'<path d="m32 4 23 8-1 23Q50 51 32 60 8 48 9 29V12Z" fill="#9edbe7"/><path d="m39 6-13 23 12-1-16 24" fill="none" stroke-width="5"/>',
 pause:'<rect x="14" y="11" width="13" height="42" rx="5" fill="#875439"/><rect x="37" y="11" width="13" height="42" rx="5" fill="#875439"/>',
 help:'<path d="M16 21c0-21 35-21 33-1-1 10-16 10-16 19" fill="none" stroke-width="9"/><circle cx="33" cy="53" r="4" fill="#6f452d"/>',
 prev:'<path d="m40 12-20 20 20 20" stroke-width="9" fill="none"/>',
 next:'<path d="m24 12 20 20-20 20" stroke-width="9" fill="none"/>',
 play:'<path d="M16 10q0-4 6-2l32 21q4 3 0 6L22 56q-6 3-6-3Z" fill="#fff5d2"/>',
 replay:'<path d="M15 20C27 2 56 13 54 34S26 63 12 44" fill="none" stroke-width="8"/><path d="M9 6 7 29l22-1Z" fill="#ffcc4b"/>',
 practice:'<circle cx="32" cy="30" r="25" fill="#e87955"/><circle cx="32" cy="30" r="16" fill="#fff6b1"/><circle cx="32" cy="30" r="7" fill="#ef6860"/>'
}
export const pic=(key,n=28)=>strokes[key]?'<svg aria-hidden="true" viewBox="0 0 64 64" width="'+n+'" height="'+n+'" stroke="#5f3329" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.5">'+strokes[key]+'</svg>':icon(key,n)
export const button=(cmd,title,inside,css='',attr='')=>'<button type="button" class="'+css+'" data-cmd="'+cmd+'" title="'+title+'" aria-label="'+title+'" '+attr+'>'+inside+'</button>'
export const disc=(cmd,title,glyph)=>button(cmd,title,pic(glyph,26),'round')
export const medallions=n=>'<span class="awards" aria-label="'+n+' 星">'+[1,2,3].map(i=>'<i class="'+(i<=n?'lit':'')+'">'+pic('star',20)+'</i>').join('')+'</span>'

export const shelfButton=cmd=>button(cmd,'去小窝摆放纪念品',pic('cabinet',23)+'去小窝','shelf-shortcut')
