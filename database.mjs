import {empty,change} from './rules.mjs'
export let cloud=false,player=null
let origin=performance.timeOrigin
export const clock=()=>origin+performance.now()
const HASH='d8dec83ffa7703b295cba2b6686f98a2d5babe330844d3b6f28b6dcc00451b7e'

async function pbkdf2(passwordBytes,saltBytes,iterations,keyLen){
 const key=await crypto.subtle.importKey('raw',passwordBytes,'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:saltBytes,iterations,hash:'SHA-256'},key,keyLen*8)
 return new Uint8Array(bits)
}
function salsa20_8(B,x){
 for(let i=0;i<16;i++)x[i]=B[i]
 const R=(a,b)=>((a<<b)|(a>>>(32-b)))|0
 for(let i=8;i>0;i-=2){
  x[4]^=R(x[0]+x[12],7);x[8]^=R(x[4]+x[0],9);x[12]^=R(x[8]+x[4],13);x[0]^=R(x[12]+x[8],18)
  x[9]^=R(x[5]+x[1],7);x[13]^=R(x[9]+x[5],9);x[1]^=R(x[13]+x[9],13);x[5]^=R(x[1]+x[13],18)
  x[14]^=R(x[10]+x[6],7);x[2]^=R(x[14]+x[10],9);x[6]^=R(x[2]+x[14],13);x[10]^=R(x[6]+x[2],18)
  x[3]^=R(x[15]+x[11],7);x[7]^=R(x[3]+x[15],9);x[11]^=R(x[7]+x[3],13);x[15]^=R(x[11]+x[7],18)
  x[1]^=R(x[0]+x[3],7);x[2]^=R(x[1]+x[0],9);x[3]^=R(x[2]+x[1],13);x[0]^=R(x[3]+x[2],18)
  x[6]^=R(x[5]+x[4],7);x[7]^=R(x[6]+x[5],9);x[4]^=R(x[7]+x[6],13);x[5]^=R(x[4]+x[7],18)
  x[11]^=R(x[10]+x[9],7);x[8]^=R(x[11]+x[10],9);x[9]^=R(x[8]+x[11],13);x[10]^=R(x[9]+x[8],18)
  x[12]^=R(x[15]+x[14],7);x[13]^=R(x[12]+x[15],9);x[14]^=R(x[13]+x[12],13);x[15]^=R(x[14]+x[13],18)
 }
 for(let i=0;i<16;i++)B[i]=(B[i]+x[i])|0
}
function blockMix(B,Y,r){
 const X=new Int32Array(16),x=new Int32Array(16),len=32*r
 X.set(B.subarray(len-16,len))
 for(let i=0;i<2*r;i++){
  for(let j=0;j<16;j++)X[j]^=B[i*16+j]
  salsa20_8(X,x)
  Y.set(X,(i&1?r+(i>>1):(i>>1))*16)
 }
 B.set(Y)
}
function roMix(B,N,r){
 const len=32*r,V=new Int32Array(N*len),Y=new Int32Array(len)
 for(let i=0;i<N;i++){V.set(B,i*len);blockMix(B,Y,r)}
 for(let i=0;i<N;i++){
  const off=((B[len-16]>>>0)&(N-1))*len
  for(let k=0;k<len;k++)B[k]^=V[off+k]
  blockMix(B,Y,r)
 }
}
async function verifyPassword(input){
 const normalized=String(input).trim()
  .replace(/[۰-۹٠-٩]/g,digit=>digit.charCodeAt(0)%16)
  .replace(/^(\d{4})\/(\d\d)\/(\d\d)$/,'$3$2$1')
  .replace(/^(\d\d)\s+دی\s+(\d{4})$/,'$110$2')
 const enc=new TextEncoder(),pw=enc.encode(normalized),salt=enc.encode('nt-private-arena-v1')
 const Bbytes=await pbkdf2(pw,salt,1,128*8)
 const B=new Int32Array(Bbytes.buffer,Bbytes.byteOffset,Bbytes.byteLength/4)
 roMix(B,16384,8)
 const dk=await pbkdf2(pw,Bbytes,1,32)
 const hex=[...dk].map(b=>b.toString(16).padStart(2,'0')).join('')
 return hex===HASH
}

export async function api(action,params={}){
 if(action==='login'){
  if(!await verifyPassword(params.password))throw Error('This little shooting arena is only for two special players. ❤️')
  player=null
  origin=Date.now()-performance.now()
  return {token:'local',cloud:false,now:Date.now()}
 }
 if(action==='select'){player=params.player;return {}}
 if(action==='logout'){player=null;return {}}
 if(action==='clock'){origin=Date.now()-performance.now();return {now:Date.now()}}
 return {}
}
export async function update(action='read',params={}){
 if(action==='start')await api('clock')
 const local=()=>{
  const state=JSON.parse(localStorage.getItem('nt.matches')||'null')||empty()
  change(state,player??0,{action,...params},Math.floor(clock()))
  localStorage.setItem('nt.matches',JSON.stringify(state))
  return state
 }
 return navigator.locks?navigator.locks.request('nt.match',local):local()
}
