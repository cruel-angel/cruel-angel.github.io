// Birth sites are samples from the luminous ink. The vertex shader can trace
// each one at any time, including a point a few milliseconds behind its head.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 origin;
layout(location=1) in vec3 pigment;
layout(location=2) in vec4 seed;
uniform vec4 rect;
uniform vec2 viewport;
uniform float seconds;
uniform bool filament;
out vec3 radiance;
out vec2 stroke;

mat2 spin(float a) {
    float s=sin(a),c=cos(a);
    return mat2(c,s,-s,c);
}

// A short jet splits into a counter-rotating pair. Stronger shear near
// each core winds adjacent ink fibres together while the spray drifts out.
vec2 current(vec2 p, vec2 impulse, vec2 core, float side, float age) {
    float push=1.-exp(-age*1.85);
    p+=impulse*push;
    p.x+=(.077+.032*seed.y)*age;
    p.y+=(.036+.05*seed.z)*age;
    vec2 r=p-core-vec2(.073*age,.057*age);
    float winding=side*(5.3*push+.54*age)/(1.+dot(r,r)*24.);
    p+=spin(winding)*r-r;
    float drift=push*(.008+.014*seed.w);
    p+=drift*vec2(sin(p.y*22.+age*3.4),cos(p.x*17.-age*2.9));
    return p;
}

void main(){
    vec2 paper=origin-.5;
    vec2 q=paper*vec2(.75,1.);
    float age=seconds-4.22-length(q)*1.5-.04-.065*(seed.x-.5);
    float life=1.35+seed.w*2.26;
    if(age<=0. || age>=life) {
        gl_Position=vec4(2.,2.,0.,1.);
        gl_PointSize=1.;
        radiance=vec3(0.);
        stroke=vec2(0.);
        return;
    }

    float unit=min(viewport.x,viewport.y);
    vec2 world=viewport/unit;
    vec2 p=paper*rect.zw*world;
    float portrait=1.-smoothstep(.55,1.3,viewport.x/viewport.y);
    // Break on meandering seams rather than spokes centred on the glyph.
    float fold=sin(10.*q.y+sin(17.*q.x));
    float side=sign(q.x+.11*fold+.025);
    float band=sin(8.*q.x-15.*q.y+1.6*fold);
    vec2 core=vec2(.397*side,.09*side);
    float spray=seed.z*seed.z;
    vec2 impulse=vec2(.34*side+.15*band+.064,.45*q.y+.14*fold);
    impulse*=.8+.55*seed.y;
    impulse+=spin(6.283185*seed.x)*vec2(.025+.245*spray,0.);
    // Let the wave clear the fish, then let buoyancy take the lighter dust.
    float fade=smoothstep(.0,.092,age)*(1.-smoothstep(.25*life,life,age));
    fade*=1.-smoothstep(7.38,8.72,seconds);
    float glint=pow(.5+.5*cos(9.*age+seed.y*41.),9.);
    float luminance=max(pigment.r,max(pigment.g,pigment.b));
    vec3 spectrum=mix(vec3(.24,.72,1.),vec3(1.,.61,.135),smoothstep(-.47,.33,band+.67*fold+.58*(seed.z-.5)));
    vec3 dye=pigment/max(luminance,.12);
    radiance=mix(dye,spectrum,.52)*sqrt(luminance)*fade*(1.26+.42*smoothstep(.05,.6,age));
    vec2 pt;
    stroke=vec2(0.);
    if(filament) {
        float f=float(gl_VertexID/2)/4.;
        float edge=float(gl_VertexID%2)*2.-1.;
        float lengthSec=(.021+.175*pow(seed.y,3.))*min(1.,age*6.);
        float sampleAge=max(.0,age-f*lengthSec);
        pt=current(p,impulse,core,side,sampleAge);
        vec2 diff=pt-current(p,impulse,core,side,max(0.,sampleAge-.004));
        vec2 normal=vec2(-diff.y,diff.x)*inversesqrt(dot(diff,diff)+1.e-12);
        float halfWidth=max(.77,unit*.00093)*(.79+.57*seed.w);
        pt+=normal*halfWidth*edge/unit;
        stroke=vec2(edge,f);
        radiance*=.355+.19*glint+.28*seed.z;
    } else {
        pt=current(p,impulse,core,side,age);
        float star=pow(seed.z,12.);
        gl_PointSize=clamp(unit*(.00205+.00042*portrait)*(.78+seed.y+star*(1.05+2.55*glint)),1.4,17.);
        radiance*=(.368+.54*glint+.35*star);
    }
    pt.x=mix(pt.x,p.x,.35*portrait);
    radiance*=1.+.15*portrait;
    gl_Position=vec4(2.*(rect.xy+pt/world)-1.,0.,1.);
}
`;

const fragment = `#version 300 es
precision highp float;
uniform bool filament;
in vec3 radiance;
in vec2 stroke;
out vec4 color;
void main(){
    float mask;
    if(filament){
        mask=(1.-stroke.x*stroke.x)*(1.-stroke.y);
    } else {
        vec2 offset=gl_PointCoord-.5;
        float r2=dot(offset,offset);
        mask=exp(-14.*r2)*.74+.42*exp(-58.*r2);
    }
    color=vec4(radiance*mask,0.);
}
`;

function sampleInk(image,count) {
  const canvas=document.createElement('canvas');
  const w=canvas.width=Math.min(image.naturalWidth,896);
  const h=canvas.height=Math.round(w*image.naturalHeight/image.naturalWidth);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  canvas.width=canvas.height=1;
  // Use a deterministic sequence so pausing or replaying keeps the same fibres.
  let state=0x10dabc;
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  const data=new Float32Array(count*9);
  let n=0;
  for(let attempt=0;n<count && attempt<count*64;attempt++){
    const x=random(),y=random(),i=4*(Math.floor(x*w)+w*Math.floor(y*h));
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    const value=Math.max(r,g,b)*pixels[i+3]/255;
    if(value<32 || value<random()*200)continue;
    const k=n++*9;
    data[k]=x;data[k+1]=1-y;
    data[k+2]=r/255;data[k+3]=g/255;data[k+4]=b/255;
    for(let j=5;j<9;j++)data[k+j]=random();
  }
  return data.subarray(0,n*9);
}

export function createSparks(gl,shaderProgram,image,lightweight=false) {
  const light=shaderProgram(gl,vertex,fragment);
  const compact=lightweight||gl.canvas.clientWidth<700;
  const particles=sampleInk(image,compact?14500:41500);
  const count=particles.length/9;
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,particles,gl.STATIC_DRAW);
  function geometry(divisor) {
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    for(const [i,size,offset] of [[0,2,0],[1,3,8],[2,4,20]]){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,36,offset);
      gl.vertexAttribDivisor(i,divisor);
    }
    return vao;
  }
  const dust=geometry(0),threads=geometry(1);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,null);

  return function draw(t,rect) {
    if(t<4.22 || t>=8.72 || !count)return;
    const depth=gl.isEnabled(gl.DEPTH_TEST);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    // Screen blending reveals glints over dark water and spares the fish highlights.
    gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_COLOR,gl.ZERO,gl.ONE);
    gl.useProgram(light.program);
    gl.uniform4fv(light.rect,rect);
    gl.uniform2f(light.viewport,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.uniform1f(light.seconds,t);
    gl.uniform1i(light.filament,0);
    gl.bindVertexArray(dust);
    gl.drawArrays(gl.POINTS,0,count);
    gl.uniform1i(light.filament,1);
    gl.bindVertexArray(threads);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,10,Math.floor(count*.057));
    gl.bindVertexArray(null);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.disable(gl.BLEND);
    if(depth)gl.enable(gl.DEPTH_TEST);
  };
}
