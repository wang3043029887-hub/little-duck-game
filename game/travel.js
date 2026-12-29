import {pic} from './hammer/art.js'
import {icon} from './manor/icons.js'

// Give the farm its own route, leaving the arch available for the meadow and outings.
const atlas = document.querySelector('#town-atlas')
for (const slot of [document.body, atlas.querySelector('.atlas-sheet')]) {
  const link = document.createElement('a')
  link.className = 'farm-trip'
  link.href = 'manor.html?from=town'
  link.title = '前往云朵庄园'
  link.setAttribute('aria-label',link.title)
  link.innerHTML = icon('mill',32) + '<span>庄园</span>'
  slot.append(link)
}
if (parent !== window) document.body.classList.add('in-menu')

const trial=document.createElement('button')
trial.id=trial.className='hammer-trip'
trial.type='button'
trial.title='星锤试炼 · 打怪'
trial.setAttribute('aria-label',trial.title)
trial.innerHTML=pic('hammer',32)+'<span>星锤</span>'
document.body.append(trial)
