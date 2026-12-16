const vertex=`
precision mediump float;
attribute vec2 uv;
uniform vec4 pose;
uniform vec2 lens;
varying vec2 tex;
varying float depth;
void main(){
 tex=uv;
 vec2 local=uv-lens;
 float dome=exp(-dot(local,local)*170.);
 float ridge=uv.y-.43*uv.x-.36;
 depth=.08*(uv.x-.5)+.047*dome+.028*exp(-ridge*ridge*90.);
 vec2 projected=uv+pose.xy*depth;
 projected=.72+(projected-.72)*(1.+.45*depth);
 gl_Position=vec4(projected*vec2(2.,-2.)+vec2(-1.,1.),-depth,1.);
}`
const fragment=`
precision mediump float;
uniform sampler2D artwork;
uniform vec4 pose;
uniform vec2 lens;
uniform vec3 tint;
varying vec2 tex;
varying float depth;
void main(){
 vec4 paint=texture2D(artwork,tex);
 if(paint.a<.015)discard;
 vec2 local=(tex-lens)*vec2(1.,.94);
 float glass=1.-smoothstep(.034,.042,length(local));
 float sweep=tex.x+.32*tex.y-.91-.34*sin(pose.z*.87+pose.x*3.);
 float polish=exp(-sweep*sweep*380.);
 float highlight=dot(paint.rgb,vec3(.28,.55,.17));
 vec3 color=paint.rgb*(1.+depth*1.3)+tint*polish*(.045+.33*highlight);
 vec2 gleam=local+vec2(.014,.017)+pose.xy*.048;
 color+=glass*(vec3(.35,.64,.95)*(.15+.85*exp(-dot(gleam,gleam)*5600.))+tint*.5*exp(-abs(gleam.y+.28*gleam.x)*290.));
 color+=pose.w*tint*(.08+.24*highlight);
 gl_FragColor=vec4(color*paint.a,paint.a);
}`
export function relief(root,player,quality){
 if(quality==='Low')return
 const canvas=document.createElement('canvas'),image=root.querySelector('img')
 canvas.width=canvas.height=quality==='High'?896:576
 const gl=canvas.getContext('webgl',{antialias:false,depth:false})
 if(!gl)return
 let disposed=false,ready=false
 const program=gl.createProgram(),buffer=gl.createBuffer(),texture=gl.createTexture()
 const cleanup=()=>{
  disposed=true;ready=false
  canvas.remove();root.classList.remove('lit')
  gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program)
 }
 canvas.addEventListener('webglcontextlost',cleanup,{once:true})
 try{
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const coords=[],steps=48
  for(let row=0;row<steps;row++)for(let col=0;col<steps;col++){
   const left=col/steps,right=(col+1)/steps,top=row/steps,bottom=(row+1)/steps
   coords.push(left,top,right,top,left,bottom,right,top,right,bottom,left,bottom)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW)
  const attr=gl.getAttribLocation(program,'uv'),pose=gl.getUniformLocation(program,'pose')
  gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
  gl.uniform2fv(gl.getUniformLocation(program,'lens'),player?[.784,.514]:[.835,.562])
  gl.uniform3fv(gl.getUniformLocation(program,'tint'),player?[1,.63,.9]:[1,.69,.27])
  image.decode().then(()=>{
   if(disposed)return
   gl.bindTexture(gl.TEXTURE_2D,texture)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
   root.append(canvas);ready=true
  }).catch(cleanup)
  return {cleanup,draw(horizontal,vertical,time,flash){
   if(!ready)return
   gl.uniform4f(pose,horizontal,vertical,time/1000,flash)
   gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,coords.length/2)
   root.classList.add('lit')
  }}
 }catch(error){cleanup();console.warn('Using illustrated fallback',error)}
}
