export const walletKey = 'little-duck-v1'
export function wallet(raw){
  let state
  try{state=JSON.parse(raw)}catch{}
  if(!state||Array.isArray(state)||typeof state!=='object')state={}
  if(!Number.isSafeInteger(state.coins)||state.coins<0)state.coins=1
  if(!Array.isArray(state.found))state.found=[]
  return state
}
