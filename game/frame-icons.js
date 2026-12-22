// The same insignia appears in the rail and on the face, even at mobile sizes.
const accents={
  kitten:'<path d="M4 21Q3 6 7 6Q12 7 16 13M44 13Q48 7 53 6Q57 6 56 21" fill="#ffefa5" stroke-width="1.7"/><path d="M7 15V9l5 4m36 0 5-4v6" fill="#fc9597" stroke="none"/><g transform="translate(47 13) rotate(21)" stroke-width="1.5"><path d="M0 0Q-9-10-9-1T0 0Q10 10 9 0T0 0" fill="#dc2543"/><path d="M0-4 1-1 4 0 1 1 0 4-1 1-4 0-1-1Z" fill="#ffe060" stroke-width="1"/></g>',
  whisker:'<path d="M30 25q-9-9 0-7q9-2 0 7Z" fill="#ffcb4a" stroke-width="1.4"/><path d="M2 22h5m-5 6 5-1m46-5h5m-5 5 5 1"/><g transform="translate(43 12) rotate(18)" stroke-width="1.6"><path d="M0 0Q-10-9-9 0T0 0Q9 10 9 0T0 0" fill="#ef5577"/><circle r="2" fill="#dc2656"/></g>',
  tabby:'<g transform="translate(12 10) rotate(-10)" stroke-width="1.6"><path d="M-9 1V-7L-4-5Q0-7 4-5L9-7V1Q9 7 0 6Q-9 7-9 1Z" fill="#ffac57"/><path d="M-6 1q2-3 4 0m4 0q2-3 4 0M-1-5v2m3-2v2"/><path d="M-1 2h2" /><g fill="#fff5d5"><circle cx="-6" cy="5" r="2.4"/><circle cx="6" cy="5" r="2.4"/></g></g>',
  milk:'<g transform="translate(46 9) rotate(18)" stroke-width="1.5"><path d="M0 0Q-12-12-11-1T0 0Q12 12 11 0T0 0" fill="#ea3545"/><circle r="3" fill="#ffc851"/></g>',
  peach:'<g transform="translate(12 11)" stroke-width="1.3"><path d="M-6 3Q-13 6-13 0Q-10-4-6 3M6-2Q14 0 13-7Q6-8 6-2" fill="#83ad69"/>'+
    Array.from({length:5},(_,i)=>'<ellipse transform="rotate('+i*72+')" cy="-5" rx="3.8" ry="5.5" fill="#fffcdf"/>').join('')+'<circle r="3.3" fill="#ffae39"/></g>',
  duckpin:'<g transform="translate(45 8)" stroke-width="1.5"><path d="M-4 3a5 5 0 1 1 6-1q4 2 7-1q1 10-8 10Q-8 11-4 3Z" fill="#ffdb44"/><path d="M-6-1l-4 2 5 1" fill="#ff9037"/><circle cx="-2.1" cy="-1" r="1.3" stroke="none" fill="#352117"/></g>'
}
export function frameIcon(id,color){
  const art=parts=>'<svg viewBox="0 0 60 42" stroke="#6d3827" fill="none" aria-hidden="true" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">'+parts+'</svg>'
  if(id==='prism')return art('<path d="M3 17Q6 9 20 13Q30 16 40 13Q56 9 57 19Q56 30 46 33Q37 35 33 28Q30 24 27 28Q19 39 8 30Q3 26 3 17" fill="#2a2734" stroke="#201c26"/><path d="M9 16L24 20" stroke="#59f7f5"/><path d="M24 20L35 23" stroke="#cae791"/><path d="M35 23L49 27" stroke="#ff9184"/>')
  const wings=id==='wings',brown=id==='amber'
  const lens=id==='kitten'||id==='whisker'?'<rect x="4" y="13" width="22" height="21" rx="8" fill="#fffcf0" stroke="#945432" stroke-width="4.8"/><rect x="4" y="13" width="22" height="21" rx="8" stroke="'+color+'" stroke-width="3.1"/>':
    wings?'<path d="M3 10q5 4 14 4q12 1 10 11q-3 11-14 7Q4 28 3 10Z" fill="#35203a" stroke="#902e69"/><path d="M4 19l6 3m-5 2l5 2" stroke="#ffedd5"/>':
    brown?'<rect x="3" y="13" width="23" height="20" rx="9" stroke="#c07233" stroke-width="3.3" fill="#412531"/><path d="M8 26Q5 18 11 17" stroke="#ffc262"/>':
      '<ellipse cx="15" cy="24" rx="11" ry="'+(id==='peach'?9.4:11)+'" fill="#fffdf8" stroke="#8b5538" stroke-width="4.8"/><ellipse cx="15" cy="24" rx="11" ry="'+(id==='peach'?9.4:11)+'" stroke="'+color+'" stroke-width="3"/>'
  return art('<path d="M25 22q5-6 10 0" stroke="#a26037"/>'+lens+
    '<g transform="translate(60) scale(-1 1)">'+lens+'</g><path d="M11 19l3-1m27 2 3-1" stroke="'+(wings||brown?'#ba9193':'#ecd6b7')+'"/>'+(accents[id]||''))
}
