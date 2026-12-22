// All times are in game seconds. The face pauses with its scene and never
// schedules a callback that could outlive a ride, fitting or greeting.
function smooth(t,a,b){
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const pulse=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d))

export function createFaceMotion(random=Math.random){
  const pose={blink:0,joy:0,smile:0,laugh:0,gleam:0,focus:0}
  let time,nextBlink,cheer,bonus,startJoy,startLaugh
  function reset(){
    time=0
    nextBlink=1.8+random()*1.4
    cheer=Infinity
    startJoy=startLaugh=0
    bonus=false
    for(const key of Object.keys(pose))pose[key]=0
  }
  reset()

  function celebrate(streak=1){
    // A kick can change speed right at the crest of a gentle swing.
    // Start at the current expression so the eyes don't flash open.
    startJoy=pose.joy
    startLaugh=pose.laugh
    cheer=0
    bonus=streak>=3
  }
  function update(dt,{swing,mode,clip=0,second=false,bite=false,photo=false,
    joy=0,blink=0,gleam=0,laugh=0,focus=0}={}){
    time+=dt
    cheer+=dt
    // A small, slow lift at the corners of the bill between actions.
    const breath=.5+.5*Math.sin(time*2.3)
    let smile=.035+.075*breath
    if(swing?.active){
      // Facing the viewer, the seat travels towards us at negative angles.
      // Normalise by the current amplitude so even the first gentle arc counts.
      const amplitude=Math.hypot(swing.angle,swing.speed/1.92)
      const energy=smooth(amplitude,.055,.145)
      const reach=-swing.angle/Math.max(.055,amplitude)
      const crest=energy*smooth(reach,.60,.94)
      joy=Math.max(joy,crest)
      smile+=energy*(.24+.11*reach)+.20*crest
      laugh=Math.max(laugh,crest*(.31+.34*smooth(amplitude,.15,.74)))
      gleam=Math.max(gleam,energy*.42*(1-crest))
    }
    // Use the original jump clip clock. The second impulse rewinds to frame 6.
    if(mode==='long')focus=pulse(clip,.29,.41,.59,.80)
    if(second)joy=pulse(clip,.29,.43,.66,.82)
    else if(mode==='double')gleam=pulse(clip,.29,.42,.55,.66)
    if(bite){focus=.78;gleam=.25}

    // An accurate kick gets a quicker, fuller laugh than coasting. Keep a
    // little colour in the cheeks and a catchlight as the eyes open again.
    const rise=smooth(cheer,0,.115)
    const burst=rise*(1-smooth(cheer,bonus?.54:.36,bonus?.79:.62))
    const after=pulse(cheer,.06,.25,.60,1.04)
    joy=1-(1-joy)*(1-burst-startJoy*(1-rise))
    smile=Math.max(smile,.78*joy,.65*after)
    laugh=Math.max(laugh,burst*(bonus?1:.86)+startLaugh*(1-rise))
    gleam=Math.max(gleam,.66*after)

    // A voluntary expression owns the eyelids. Skip incidental blinks in
    // the photo studio, and avoid an extra blink immediately after a laugh.
    const busy=joy>0||blink>0||focus>0||photo
    if(busy)nextBlink=Math.max(nextBlink,time+1.15)
    else if(time>=nextBlink+.245)nextBlink=time+2.55+random()*2.75
    else blink=pulse(time-nextBlink,0,.075,.15,.245)
    pose.blink=blink
    pose.joy=joy
    pose.focus=focus
    pose.smile=Math.max(smile,laugh)
    pose.laugh=laugh
    pose.gleam=gleam
    return pose
  }
  return {update,reset,celebrate,pose}
}
