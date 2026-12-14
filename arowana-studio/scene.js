import * as GLSL from './optics.js?v=20261214d';
import {createOcean} from './ocean.js?v=20261214d';
import {createWake} from './wake.js?v=20261214d';
import {createInk} from './ink.js';
import {createSparks} from './sparks.js?v=20261214d';

const canvas = document.querySelector('canvas');
const toggle = document.querySelector('button');
const replay = document.querySelector('#replay');
const status = document.querySelector('output');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const withInk=new URLSearchParams(location.search).get('hero')==='1';
const embedded=window.parent!==window && new URLSearchParams(location.search).has('embed');
let held=embedded;
function send(type,fields={}){
  if(embedded)window.parent.postMessage({type:'arowana:'+type,...fields},location.origin);
}
if(embedded)document.documentElement.classList.add('embedded');
let paused = reduced.matches;
let request = 0;
let stopped = false;
const TAU = Math.PI * 2;

// Cinematic foreground flyby circuit: diagonal full-screen sweeps across upper/lower
// foreground showing breathing scales & tail swish, exiting completely off-screen
// with lingering foreground bubbles before arcing back from the opposite side.
// Each row stores seconds, screen x/y, width, heading (in turns), pitch and bank.
const course = [
  [0,    .620,.365,.935, .006, .048, .01],
  [2.6,  .160,.405,.960, .014, .036, .03],
  [5.0, -.320,.455,.905, .032, .024, .06],
  [6.8, -.740,.505,.740, .145, .038, .10],
  [8.6, -.380,.575,.485, .365, .045, .04],
  [10.8, .120,.545,.685, .482, -.028,-.03],
  [13.2, .680,.475,.920, .506, -.042,-.04],
  [15.6, 1.280,.385,.900, .524, -.032,-.06],
  [17.4, 1.660,.355,.740, .660, .065,-.09],
  [19.2, 1.420,.365,.620, .885, .055,-.06],
  [21.4, 1.020,.345,.875, .982, .046,-.02],
  [24,   .620,.365,.935,1.006, .048, .01],
];

function cameraAt(seconds) {
  const t = seconds % 24;
  const i = course.findIndex(row => row[0] > t) - 1;
  const a = course[i], b = course[i+1];
  const before = i === 0 ? course[course.length-2] : course[i-1];
  const after = i === course.length-2 ? course[1] : course[i+2];
  const previousTime = before[0] - (i === 0 ? 24 : 0);
  const followingTime = after[0] + (i === course.length-2 ? 24 : 0);
  const duration = b[0]-a[0], f = (t-a[0])/duration;
  const result = [];
  for (let k=1; k<a.length; ++k) {
    const prev = before[k] - (i === 0 && k===4 ? 1 : 0);
    const next = after[k] + (i === course.length-2 && k===4 ? 1 : 0);
    const m0 = (b[k]-prev)*duration/(b[0]-previousTime);
    const m1 = (next-a[k])*duration/(followingTime-a[0]);
    result.push(a[k]+(b[k]-a[k])*f*f*(3-2*f) + f*(1-f)*((1-f)*m0-f*m1));
  }
  return result;
}

function smooth(a,b,t){
  const f=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return f*f*(3-2*f);
}

// Compose the automatic shot before steering. Everything downstream uses
// projected coordinates (origin at bottom left), including touch targets.
function framedCourse(now,aspect){
  const [x,y,width,turn,pitch,bank]=cameraAt(now);
  const portrait=smooth(0,.82,1.38-aspect);
  const narrow=smooth(.86,.50,aspect);
  // Preserve full-width sweeping travel so the fish genuinely enters, glides across
  // the close foreground, and exits completely off-screen on both desktop and phones.
  const side=.96+.28*narrow;
  const centerY=y+.032;
  const portraitY=.429+.54*(y-.47)-.044*narrow;
  const closeWidth=width+(0.88-width)*.30*narrow;
  const zoom=1.001-.028*portrait+.64*narrow+.55*portrait*Math.sin(turn*TAU)**2;
  const maxZoom=(1.75+.62*narrow)/aspect;
  return [.5+(x-.5)*side,centerY+(portraitY-centerY)*portrait,
    closeWidth*Math.min(zoom,maxZoom),turn,
    pitch-.16*portrait*Math.cos(now*TAU/24+.2),bank,closeWidth];
}

// A hand-off captures the current camera pose even when already following a
// click. All durations use the fish clock, preserving pause and tab visibility.
function createSteering(){
  let route=0,view=null,trip=null;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const arc=(a,b)=>b-a-Math.round(b-a);
  function halfSpan(turn){
    const s=Math.abs(Math.sin(TAU*turn));
    return .596+.105*s-.34*s*s*s;
  }
  function seek(x,y,now,aspect){
    if(!view || !Number.isFinite(x) || !Number.isFinite(y) ||
       x<0 || y<0 || x>1 || y>1) return;
    const sourceX=view[0];
    const goalY=1-y;
    const narrow=smooth(.86,.50,aspect);
    const pitch=clamp((.58-goalY)*.94,-.145,.44);
    const depth=.47+.20*smooth(.12,.52,goalY)+.14*narrow;
    const size=Math.min((1.14+.95*narrow)/aspect,depth*(1+.19*smooth(1.14,.52,aspect)+.92*narrow));
    // Solve for the projected snout, including the neck bend in animalVertex.
    // Near the body, turn towards the viewer instead of swimming backwards.
    const lead=clamp((x-sourceX)*.74/size,-.44,.44);
    let lo=-2.91,hi=-.26,dx,dy;
    for(let i=0;i<11;i++){
      const a=(lo+hi)*.5, bend=1.73*Math.abs(Math.sin(a))**2.1;
      const r=bend*.302;
      const l=-Math.sin(r)/bend-.17*Math.cos(r);
      const z=(Math.cos(r)-1)/bend-.17*Math.sin(r);
      const h=l*Math.cos(pitch)-.114*Math.sin(pitch);
      const w=1-.41*(h*Math.sin(a)+z*Math.cos(a));
      dx=(h*Math.cos(a)-z*Math.sin(a))/w;
      dy=(l*Math.sin(pitch)+.114*Math.cos(pitch))/w;
      if(dx>lead)lo=a;else hi=a;
    }
    const heading=(lo+hi)*.5/TAU;
    // Allow a little more distance if the tail needs room behind the snout.
    // On narrow portrait phones, allow the tail to sweep past the edges for close-up presence.
    const span=halfSpan(heading);
    const margin=narrow?-.38:.029;
    const fit=Math.min((x-margin)/(span+dx),(1-margin-x)/(span-dx));
    const reach=Math.min(size,Math.max(.45+.75*narrow,fit));
    const center=x-reach*dx;
    const dest=[center,goalY,reach,heading,pitch,0,depth];
    const duration=1.02+1.9*Math.abs(arc(view[3],heading))
                  +.74*Math.hypot(x-sourceX,goalY-view[1]);
    const leg=center<.5?10.6:21.2;
    const winding=Math.round(cameraAt(leg+1.2)[3]-heading);
    trip={from:view,dest,start:now,duration,winding,x,goalY,dx,dy,reach};
    // Resume on the incoming leg of the circuit for this side of the tank.
    route=leg-(now+duration+.72);
  }
  function sample(now,aspect){
    const cruise=framedCourse((now+route)%24,aspect);
    if(!trip)return view=cruise;
    const {from,dest,start,duration,x,goalY,dx,dy,reach}=trip;
    const back=now-start-duration-.72;
    if(back>=2.55){trip=null;return view=cruise;}
    const narrow=smooth(.86,.50,aspect);
    // A rotation can change the projected snout offset during the approach.
    // Keep the destination tied to the same fraction of the viewport.
    dest[2]=Math.min(reach,(1.14+.95*narrow)/aspect);
    dest[0]=x-dest[2]*dx;
    dest[1]=clamp(goalY,.11,.74)-dest[2]*aspect*dy;
    const a=back>0?dest:from, b=back>0?cruise:dest;
    const f=back>0?back/2.55:(now-start)/duration;
    const turn=back>0?b[3]-a[3]-trip.winding:arc(a[3],b[3]);
    const move=smooth(.52*Math.abs(turn),1,f);
    const yaw=smooth(0,.87,f);
    const out=a.map((n,i)=>n+(b[i]-n)*(i===3||i===4?yaw:move));
    out[3]=a[3]+turn*yaw;
    out[5]-=.12*Math.sin(yaw*Math.PI)*Math.sin(turn*Math.PI);
    // Keep whiskers, spreading rays and the keel inside the camera during
    // heading changes. The waterline limits how high the head can reach.
    out[2]=Math.min(out[2],(1.5+.75*narrow)/aspect);
    const p=out[4],w=out[2];
    const edge=Math.min(.5,.029+w*halfSpan(out[3])*(1-.65*narrow));
    const space=w*aspect;
    const minY=.021+space*(.274-.13*p);
    const maxY=.78-space*Math.max(.194-.52*p,.117+.56*p);
    const avoid=back>0?1-smooth(.58,1,f):smooth(0,.42,f);
    out[0]+=(clamp(out[0],edge,1-edge)-out[0])*avoid;
    out[1]+=(clamp(out[1],minY,maxY)-out[1])*avoid;
    return view=out;
  }
  return {seek,sample,reset(){route=0;view=trip=null;}};
}

// Follow a point at the trailing edge of the fin, including the same body
// bend, bank and camera projection as the skinning shader.
function trailingEdge(pose,tip,clock,stroke,yaw,pitch,bank,scale,x0,y0,aspect){
  // Track an actual outer ray, including its weights and membrane motion.
  // The formulas below mirror material 10 in the vertex program.
  const {x:rx,y:ry,z:rz,b0,b1,mix,fin}=tip;
  const dx=rx-.261,dy=ry+.068;
  const span=Math.max(0,dx*3.4);
  const ray=Math.sqrt(dx*dx+.52*dy*dy)*3.22;
  const fan=dy*7.55;
  const flex=span*smooth(0,.26,span);
  const bendPhase=stroke+1.61-2.48*ray-.38*fan;
  const roll=flex*(.077*Math.sin(bendPhase)+.014*Math.sin(2*bendPhase-.45*ray)
                   +.017*Math.cos(clock*1.55-4.2*ray));
  const c=Math.cos(roll),s=Math.sin(roll);
  const fringe=smooth(.44,.565,rx)*smooth(-.02,.066,ry);
  const lift=.009*fringe*Math.sin(bendPhase-1.55+.57*Math.sin(clock*1.44-4.33*ray));
  const drift=stroke+1.16-1.32*ray-.72*fan;
  const tx=.261+dx*c-dy*s;
  const ty=-.068+dx*s+dy*c+lift;
  const tz=rz+flex*ray*(.029*Math.sin(drift)+.003*Math.sin(2*drift+.3*fan));
  function coord(b,r){
    const j=16*b+r;
    return pose[j]*tx+pose[j+4]*ty+pose[j+8]*tz+pose[j+12];
  }
  function axis(r){
    return (coord(b0,r)*(1-mix)+coord(b1,r)*mix)*(1-fin)+coord(23,r)*fin;
  }
  const axial=smooth(-.39,.49,rx);
  let x=axis(0),y=axis(1)+axial*(.014*Math.sin(stroke-5.7*axial+.57)+.010*Math.sin(clock*1.5-3.7*axial)),z=axis(2)+bank*.46*axial*axial;
  const bend=1.73*Math.abs(Math.sin(yaw))**2.1;
  if(bend>.0001){
    const u=Math.max(-.302,Math.min(x,.43)),a=-bend*u;
    const s=Math.sin(a),c=Math.cos(a);
    const q=x-u;
    x=-s/bend+c*q-s*z;
    z=(c-1)/bend+s*q+c*z;
  }
  const h=y*Math.cos(bank)-z*Math.sin(bank);
  const d=y*Math.sin(bank)+z*Math.cos(bank);
  const l=x*Math.cos(pitch)-h*Math.sin(pitch);
  const w=1.-.41*(l*Math.sin(yaw)+d*Math.cos(yaw));
  return {x:x0+scale*(l*Math.cos(yaw)-d*Math.sin(yaw))/w,
    y:y0+scale*aspect*(x*Math.sin(pitch)+h*Math.cos(pitch))/w,
    scale,yaw,stroke};
}

function shaderProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const uniforms = {};
  const count = gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<count;i++) {
    const {name} = gl.getActiveUniform(program,i);
    uniforms[name.replace('[0]','')] = gl.getUniformLocation(program,name);
  }
  return {program, ...uniforms};
}

function uploadTexture(gl,source,mipmaps) {
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mipmaps?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  if(mipmaps){
    gl.generateMipmap(gl.TEXTURE_2D);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if(ext) gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  return tex;
}

function readModel(gl,bytes) {
  const [count,indices,bones,frames] = new Uint32Array(bytes,0,4);
  const endVertices = 16+count*24;
  const animationStart = endVertices+indices*2;
  if(bones!==24 || bytes.byteLength !== animationStart+64*bones*(frames+1)) throw Error('Unexpected rig data');
  const matrices = new Float32Array(bytes,animationStart);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bytes,16,count*24),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  // Reuse a sparse set of real crest vertices as water glints, so they follow the armature.
  const tips=[];
  let tip=null;
  const coords=new DataView(bytes,16,count*24);
  const data=new Uint8Array(bytes,16,count*24);
  for(let i=0;i<count;i++){
    const start=i*24, material=data[start+19];
    const along=data[start+20], across=data[start+21];
    if(material===10 && across===255 && (!tip || Math.abs(along/255-.628)<Math.abs(tip.u-.628))){
      tip={u:along/255,x:coords.getInt16(start,true)/32767,y:coords.getInt16(start+2,true)/32767,
        z:coords.getInt16(start+4,true)/32767,b0:data[start+16],b1:data[start+17],
        mix:data[start+18]/255,fin:data[start+23]/255};
    }
    if(material===0 && across===191 && i%7===0 && along>16 && along<223) tips.push(i);
    if((material===1||material===2||material===10) && (across===255||across===0) && i%9===0 && along>25 && along<219) tips.push(i);
    if(material===6 && across===255 && along===153) tips.push(i);
  }
  const elements=new Uint16Array(indices+tips.length);
  elements.set(new Uint16Array(bytes,endVertices,indices));
  elements.set(tips,indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,elements,gl.STATIC_DRAW);
  const layouts = [[3,gl.SHORT,true,0],[3,gl.SHORT,true,6],[2,gl.UNSIGNED_SHORT,true,12],
                   [4,gl.UNSIGNED_BYTE,false,16],[4,gl.UNSIGNED_BYTE,true,20]];
  layouts.forEach(([size,type,normalized,offset],index)=>{
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,size,type,normalized,24,offset);
  });
  gl.bindVertexArray(null);
  const pose = new Float32Array(16*bones);
  function evaluate(stroke) {
    const at = stroke/TAU%1*frames, f=at%1;
    const start = Math.floor(at)*pose.length;
    for(let i=0;i<pose.length;i++) pose[i]=matrices[start+i]*(1-f)+matrices[start+pose.length+i]*f;
    return pose;
  }
  return {vao,indices,evaluate,glints:tips.length,tip};
}

async function fetchBinary(url,retries=2,timeoutMs=15000){
  let lastError;
  for(let attempt=0;attempt<=retries;attempt++){
    const target=attempt?url+(url.includes('?')?'&':'?')+'retry='+attempt:url;
    const controller=typeof AbortController==='function'?new AbortController():null;
    const timer=controller?setTimeout(()=>controller.abort(),timeoutMs):0;
    try{
      const opts={credentials:'same-origin',priority:'high'};
      if(controller)opts.signal=controller.signal;
      const response=await fetch(target,opts);
      if(!response.ok)throw Error('Missing rig ('+response.status+')');
      return await response.arrayBuffer();
    }catch(error){
      lastError=error;
    }finally{
      clearTimeout(timer);
    }
  }
  throw lastError||Error('Missing rig');
}

async function loadImage(url,retries=2,timeoutMs=15000){
  let lastError;
  for(let attempt=0;attempt<=retries;attempt++){
    const target=attempt?url+(url.includes('?')?'&':'?')+'retry='+attempt:url;
    try{
      const img=new Image();
      img.decoding='async';
      img.fetchPriority='high';
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Image timeout')),timeoutMs);
        const done=()=>{clearTimeout(timer);resolve();};
        const fail=()=>{clearTimeout(timer);reject(Error('Image failed'));};
        img.addEventListener('load',done,{once:true});
        img.addEventListener('error',fail,{once:true});
        img.src=target;
        if(img.complete&&img.naturalWidth>0)done();
      });
      // iPadOS WebKit can hang on detached Image.decode(); bound it once onload succeeded.
      if(typeof img.decode==='function'){
        await Promise.race([img.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1200))]);
      }
      if(!img.naturalWidth)throw Error('Empty texture');
      return img;
    }catch(error){
      lastError=error;
    }
  }
  throw lastError||Error('Missing texture');
}

async function start(){
  const coarse=matchMedia('(pointer: coarse)');
  const isTouchOrIPad=()=>coarse.matches||/iPad|iPhone|iPod|Android/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const touchBoot=isTouchOrIPad();
  const gl = canvas.getContext('webgl2',{alpha:false,antialias:!touchBoot,powerPreference:touchBoot?'default':'high-performance'});
  if(!gl) throw Error('WebGL 2 unavailable');
  let completed=0;
  const loaded=(weight,value)=>{
    completed+=weight;
    send('progress',{value:completed});
    return value;
  };
  // Start the brush and fish rig in parallel at high priority with retry so iPad Safari never stalls at t=3.78s.
  const painting=withInk?createInk(gl,shaderProgram,uploadTexture).then(v=>loaded(43,v)):null;
  let rig, pigment, prepareEntrance=false;
  const swimmer=Promise.all([
    fetchBinary('./swimmer.bin?v=57b1b84cf4d2').then(v=>loaded(31,v)),
    loadImage('./lacquer.webp?v=d5421de4852a').then(v=>loaded(20,v))
  ]).then(([bytes,texture])=>{
    const rig=readModel(gl,bytes);
    gl.activeTexture(gl.TEXTURE0);
    pigment=uploadTexture(gl,texture,true);
    return rig;
  });
  if(embedded)swimmer.catch(fallback);
  const ink=await painting;
  if(!embedded)rig=await swimmer;
  const ocean=createOcean(gl,shaderProgram,touchBoot);
  const field=shaderProgram(gl,GLSL.fieldVertex,GLSL.fieldFragment);
  const fish=shaderProgram(gl,GLSL.animalVertex,GLSL.animalFragment);
  const plankton=shaderProgram(gl,GLSL.moteVertex,GLSL.moteFragment);
  const wake=createWake(gl,shaderProgram);
  const sparks=ink?createSparks(gl,shaderProgram,ink.image,touchBoot):null;
  let elapsed=ink&&paused?3.78:0,previous=0,lastFrame=0,offscreen=false,releaseTimer=0;
  const helm=createSteering();
  function seek(x,y){
    if(paused||held||stopped||document.hidden||(ink&&elapsed<5.97))return;
    helm.seek(x,y,ink?elapsed+17.55:elapsed,canvas.width/canvas.height);
  }
  canvas.addEventListener('click',event=>{
    const box=canvas.getBoundingClientRect();
    seek((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
  });
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==window.parent)return;
    if(event.data?.type==='arowana:swim')seek(event.data.x,event.data.y);
    if(!embedded)return;
    if(event.data?.type==='arowana:hold'){
      const next=!!event.data.value;
      const nextOff=!!event.data.offscreen;
      if(touchBoot&&nextOff!==offscreen){
        offscreen=nextOff;
        clearTimeout(releaseTimer);
        if(offscreen){
          releaseTimer=setTimeout(()=>{
            if(offscreen&&held&&!stopped){canvas.width=1;canvas.height=1;resizePending=true;}
          },650);
        }else if(canvas.width<=1||canvas.height<=1){
          resizePending=true;
        }
      }
      if(next!==held){held=next;update();}
    }
    if(event.data?.type==='arowana:replay')replay.click();
    if(event.data?.type==='arowana:toggle')toggle.click();
  });
  if(ink){
    canvas.setAttribute('aria-label','水中逐笔浮现原图书法，金龙鱼穿过笔触，带起细碎的光点和丝线');
    replay.addEventListener('click',()=>{helm.reset();elapsed=0;paused=false;update();});
  }
  let resolution=1,slowFrames=0,lastStage='',density=1,resizePending=false;
  const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const bufferSize=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  prepareEntrance=!!ink && !!rig;
  function resize(){
    resizePending=false;
    density=window.devicePixelRatio||1;
    const touch=isTouchOrIPad();
    const pixelBudget=touch?1350000:8400000;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const ratio=Math.min(density,touch?1.5:2,Math.sqrt(pixelBudget/(w*h)),
      Math.min(viewport[0],bufferSize)/w,Math.min(viewport[1],bufferSize)/h)*resolution;
    const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio));
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    gl.viewport(0,0,canvas.width,canvas.height);
  }
  function draw() {
    const aspect=canvas.width/canvas.height;
    const t=ink?elapsed:20;
    if(embedded){
      const stage=t<4.18?'ink':t<5.97?'impact':'swim';
      if(stage!==lastStage){lastStage=stage;send('stage',{stage});}
    }
    const swim=ink?elapsed+17.55:elapsed;
    const [x,y,width,turn,pitch,bank,depth]=helm.sample(swim,aspect);
    const dart=smooth(4.07,5.81,t);
    const spread=smooth(4.32,5.96,t);
    const daylight=smooth(4.22,5.97,t);
    const phase=swim*TAU/24;
    // Approach head-on and resolve the heading on the shortest arc at the
    // 24 s loop seam. A raw interpolation in turns would spin a full circle.
    // Open the fan towards the lens before the scale-up. Otherwise the
    // returning tail is edge-on for the whole instant that the ink breaks.
    const reveal=smooth(4.13,5.18,t);
    const yaw=reveal===1?turn*TAU:(turn-1)*TAU*reveal-1.31*(1.-reveal);
    const stroke=14.*phase+.69*Math.sin(3.*phase)+.41*Math.sin(5.*phase+.35)+.18*Math.sin(7.*phase)-2.5*(1.-dart);
    const swimBank=bank+.052*Math.sin(stroke-1.34)-.13*(1.-dart);
    const swimPitch=pitch+.019*Math.sin(stroke+.08)+.014*Math.sin(3.*phase)+.108*(1.-spread);
    const far=Math.min(1,Math.max(0,(.884-depth)/.41)+1.-dart);
    const zoom=dart*(.96+.04*spread);
    const scale=zoom*width;
    const track=.5+(x-.5)*spread+.052*Math.sin(spread*Math.PI)+.032*Math.sin(reveal*Math.PI);
    const positionY=.469+(y-.469)*spread;
    const ih=Math.min(.802,aspect*1.53);
    const rect=ink?[.5,.446,ih*ink.image.width/ink.image.height/aspect,ih]:null;
    const height=Math.min(.34,.207+.061*aspect)*(.69+.31*daylight);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    ocean.illuminate(elapsed,aspect,height,daylight);
    gl.useProgram(field.program);
    gl.uniform1i(field.irradiance,2);
    gl.uniform1f(field.clock,elapsed);
    gl.uniform1f(field.aspect,aspect);
    gl.uniform1f(field.surfaceHeight,height);
    gl.uniform1f(field.daylight,daylight);
    gl.drawArrays(gl.TRIANGLES,0,3);
    ocean.draw(aspect);
    gl.useProgram(plankton.program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.uniform1f(plankton.clock,elapsed);
    gl.uniform1f(plankton.pxScale,Math.max(.65,canvas.height/1120));
    gl.drawArrays(gl.POINTS,0,Math.round(Math.min(touchBoot?480:1000,aspect*(touchBoot?200:362)+(touchBoot?120:195))));
    gl.disable(gl.BLEND);

    if(!rig){
      if(ink)ink.draw(t,rect);
      return;
    }
    const pose=rig.evaluate(stroke);
    if(ink){
      ink.draw(t,rect);
      const hideReplay=t<5.97&&!paused;
      if(replay.hidden!==hideReplay)replay.hidden=hideReplay;
    }
    if(!prepareEntrance && dart<.001)return;
    // Compile the first fish and particle draws before playback. A one-pixel
    // corner scissor leaves the opening clear and avoids a hitch at the reveal.
    if(prepareEntrance){
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0,0,1,1);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(fish.program);
    gl.bindTexture(gl.TEXTURE_2D,pigment);
    gl.uniform1i(fish.pigment,0);
    gl.uniform1i(fish.irradiance,2);
    gl.uniform3f(fish.screen,canvas.width,canvas.height,height);
    gl.uniformMatrix4fv(fish.skeleton,false,pose);
    gl.uniform4f(fish.placement,track,positionY,scale,.41);
    gl.uniform3f(fish.angles,yaw,swimPitch,swimBank);
    gl.uniform1f(fish.aspect,aspect);
    gl.uniform1f(fish.clock,elapsed);
    gl.uniform1f(fish.stroke,stroke);
    gl.uniform1f(fish.depth,far);
    gl.bindVertexArray(rig.vao);
    gl.uniform1f(fish.glintScale,0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.TRIANGLES,rig.indices,gl.UNSIGNED_SHORT,0);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.depthMask(false);
    gl.uniform1f(fish.glintScale,canvas.width*scale*.086);
    gl.drawElements(gl.POINTS,rig.glints,gl.UNSIGNED_SHORT,rig.indices*2);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    // Draw wake bubbles in front of the fish so the tail swish trails sparkling bubbles across the foreground.
    gl.disable(gl.DEPTH_TEST);
    const tailStrength=scale>.05?(1.22+.75*(1.-spread)):0;
    wake(elapsed,scale>.05?trailingEdge(pose,rig.tip,elapsed,stroke,yaw,swimPitch,swimBank,scale,track,positionY,aspect):null,
      aspect,tailStrength);
    if(sparks)sparks(prepareEntrance?4.35:t,rect);
    if(prepareEntrance){
      gl.disable(gl.SCISSOR_TEST);
      prepareEntrance=false;
    }
  }
  function render(now){
    if(document.hidden||stopped||held) return;
    // Cap touch/iPad at ~30fps so ProMotion 120Hz does not thermally throttle the whole page.
    if(touchBoot&&!paused&&lastFrame&&now-lastFrame<31){
      request=requestAnimationFrame(render);
      return;
    }
    lastFrame=now;
    const delta = previous ? (now-previous)*.001 : 0;
    previous=now;
    if(!paused){
      elapsed+=Math.min(.1,delta);
      if(!rig)elapsed=Math.min(elapsed,3.78);
      const slowLimit=touchBoot?14:32, minRes=touchBoot?.55:.65, slowBudget=touchBoot?.048:.026;
      slowFrames=delta>slowBudget?slowFrames+1:Math.max(0,slowFrames-1);
      if(slowFrames>=slowLimit && resolution>minRes){
        resolution=Math.max(minRes,resolution*.82);slowFrames=0;resizePending=true;
      }
    }
    if(resizePending||density!==window.devicePixelRatio)resize();
    try{
      draw();
    }catch(error){
      fallback(error);
      return;
    }
    if(!paused)request=requestAnimationFrame(render);
  }
  function update(){
    cancelAnimationFrame(request);
    previous=0;
    lastFrame=0;
    toggle.dataset.paused=String(paused);
    toggle.setAttribute('aria-label',paused?'播放':'暂停');
    send('paused',{paused});
    if(!document.hidden&&!held) request=requestAnimationFrame(render);
  }
  toggle.addEventListener('click',()=>{paused=!paused;update();});
  reduced.addEventListener('change',()=>{paused=reduced.matches;update();});
  document.addEventListener('visibilitychange',update);
  // Coalesce address-bar and rotation changes into the next frame without
  // resetting the animation clock. A paused shot only needs one redraw.
  function requestResize(){
    if(paused&&!resizePending&&!document.hidden&&!held&&!stopped){
      cancelAnimationFrame(request);
      request=requestAnimationFrame(render);
    }
    resizePending=true;
  }
  window.addEventListener('resize',requestResize);
  coarse.addEventListener('change',()=>{
    resolution=1;
    slowFrames=0;
    requestResize();
  });
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback(Error('Context lost'));});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  resize();draw();
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL draw failed');
  status.hidden=true;
  toggle.hidden=false;
  update();
  if(embedded){
    send('listening');
    rig=await swimmer;
    if(stopped)return;
    prepareEntrance=true;
    if(resizePending)resize();
    draw();
    send('ready');
    if(!paused&&!held&&!document.hidden&&!request)update();
  }
}

function fallback(error) {
  if(stopped)return;
  stopped=true;
  send('fallback');
  console.error(error);
  cancelAnimationFrame(request);
  toggle.hidden=replay.hidden=true;
  const poster=document.querySelector('#poster');
  poster.src='https://www.vireva.com.au/friend_uploads/fashion-assets/61add364f7ec5c72/media/hero-films/arowana-new-cover-1eda50fdf018.webp';
  poster.hidden=false;
  status.hidden=false;
  status.textContent='当前浏览器显示静态封面';
}
start().catch(fallback);
