// Both activities advance only with simulated time and can be paused safely.
export const lanes=[-1.46,0,1.46]
export function petalGame(random=Math.random,slow=false,start=0,tier=-1){
  const full=[5,8,12][tier]??5
  let place=1,which=1,elapsed=0,gathered=Math.min(full-1,Math.max(0,start))
  let x=0,landed=false,sparkle=0,changed=false,facing=0
  let duration
  function next(){
    elapsed=0
    landed=false
    const pace=tier<0?2.35:[2.55,2.19,1.96][tier]-.055*gathered
    duration=slow?Math.max(2.15,pace*1.51):pace
    // Waiting in a single lane never completes the game. Misses cost nothing.
    const options=[0,1,2].filter(i=>i!==place && i!==which)
    which=options[Math.floor(random()*options.length)]
  }
  function aim(lane){
    if(gathered===full || !Number.isInteger(lane))return
    place=Math.max(0,Math.min(2,lane))
  }
  function tick(dt){
    if(gathered===full)return
    elapsed+=dt
    sparkle=Math.max(0,sparkle-dt)
    const delta=lanes[place]-x
    x+=Math.sign(delta)*Math.min(Math.abs(delta),dt*5.2)
    changed=Math.abs(delta)>.039
    facing+=((changed?Math.sign(delta):0)-facing)*(1-Math.exp(-12*dt))
    if(!landed&&elapsed>=duration){
      landed=true
      if(Math.abs(lanes[which]-x)<=.68){
        sparkle=.55
        gathered++
        return 'caught'
      }
      return 'miss'
    }
    if(elapsed>=duration+.38)next()
  }
  next()
  return {aim,tick,get x(){return x},get face(){return facing},get place(){return place},
    get lane(){return which},get t(){return Math.min(1,elapsed/duration)},
    get landed(){return landed},get moving(){return changed},get sparkle(){return sparkle},
    get count(){return gathered},get full(){return full},get done(){return gathered===full}}
}

export const notes=['桃红','湖绿','蜜黄']
export function melodyGame(random=Math.random,slow=false,tier=-1){
  const interval=(slow?1.09:.796)*(1-.067*Math.max(0,tier))
  const songs=[]
  for(const length of [ [3,4],[4,5,6],[5,6,7,8] ][tier]||[3,4]){
    const sequence=[]
    for(let j=0;j<length;j++){
      let value=Math.floor(random()*3)
      if(j && value===sequence.at(-1))value=(value+(random()<.5?1:2))%3
      sequence.push(value)
    }
    if(new Set(sequence).size<3)sequence[length-1]=3-sequence[0]-sequence[1]
    if(sequence[length-1]===sequence[length-2])sequence[length-1]=(sequence.at(-1)+1)%3
    songs.push(sequence)
  }
  let round=0,elapsed=0,position=0,manual=false,lit=-1,light=0,wrong=0,hint=false,done=false
  function listen(){
    if(done)return
    manual=false
    elapsed=-.37
    position=0
    light=wrong=0
    lit=-1
    hint=false
  }
  function flash(index){
    lit=index
    light=.47
  }
  function tap(index){
    if(!manual||done||!Number.isInteger(index)||index<0||index>2)return
    const sequence=songs[round]
    flash(index)
    if(index!==sequence[position]){
      wrong=.51
      hint=true
      return 'hint'
    }
    wrong=0
    position++
    if(position<sequence.length)return 'right'
    if(round<songs.length-1){
      round++
      listen()
      elapsed=-.98
      return 'again'
    }
    done=true
    return 'win'
  }
  function tick(dt){
    light=Math.max(0,light-dt)
    wrong=Math.max(0,wrong-dt)
    if(!light)lit=-1
    if(manual||done)return
    elapsed+=dt
    if(elapsed<position*interval)return
    const sequence=songs[round]
    if(position>=sequence.length){
      manual=true
      position=0
      return 'play'
    }
    const note=sequence[position++]
    flash(note)
    return note
  }
  listen()
  return {tick,tap,listen,assist(){hint=true},
    get lit(){return lit},get light(){return light},get manual(){return manual},get wrong(){return wrong>0},
    get round(){return round},get rounds(){return songs.length},get done(){return done},get position(){return position},
    get sequence(){return songs[round].slice()},get next(){return hint&&manual?songs[round][position]:-1}}
}
