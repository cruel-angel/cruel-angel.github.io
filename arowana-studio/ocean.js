// Underwater, looking up through a wind sea. Units are metres and seconds.
// Long waves carry the surface mesh. Short gravity / capillary waves evolve
// separately in a periodic slope tile, attached to the moving water parcels.
const tileWidth=1.21;
function spectrum(count,short) {
  const data=new Float32Array(4*count), phase=[], speed=[];
  let seed=short?79791:58493;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const tau=2*Math.PI;
  for(let i=0;i<count;++i){
    const f=(i+rnd())/count;
    if(!short && i>=count-3){
      // Long cross swells travel across the width of the window, out of
      // phase with the smaller wind-driven waves moving into the distance.
      const [kx,kz,amplitude,angle]=[[1.14,.55,.091,1.8],[-.79,1.24,.063,4.2],[.57,-.39,.081,.17]][i-count+3];
      data.set([kx,kz,amplitude,0],4*i);
      phase.push(angle);
      speed.push(Math.sqrt(9.81*Math.hypot(kx,kz)));
      continue;
    }
    const k=short?45*Math.pow(10,f):2.23*Math.pow(21.1,f);
    const a=1.02+(1.53+.75*f)*(rnd()+rnd()-1.03)+(i%5===3?1.83:0)+(i%7===1?-2.22:0);
    let kx=k*Math.cos(a), kz=k*Math.sin(a);
    if(short){
      kx=Math.round(kx*tileWidth/tau)*tau/tileWidth;
      kz=Math.round(kz*tileWidth/tau)*tau/tileWidth;
    }
    const w=Math.hypot(kx,kz);
    // Fall off towards the high frequencies, preserving a light cross sea.
    const steep=short?(.014-.0077*f):(.067-.04*f);
    data.set([kx,kz,steep*(.63+.68*rnd())/w,0],4*i);
    phase.push(tau*rnd());
    speed.push(Math.sqrt(9.81*w+.000074*w*w*w)+.078*kx-.026*kz);
  }
  return t=>{
    for(let i=0;i<count;i++)data[4*i+3]=(phase[i]-.53*speed[i]*t)%tau;
    return data;
  };
}

const quad=`#version 300 es
out vec2 uv;
void main() {
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}`;

// Project onto the plane perpendicular to the light, not a fixed screen row.
// This coordinate is identical at a moving crest and along its entire shaft.
export const beamProjection=`
float beamOrigin(float x,float y,float height,float aspect){
    return x+(y-.559375*height)*(.34+(x-.65)*.29)*min(1.65,1.78/aspect);
}
`;

export function createOcean(gl,shaderProgram,lightweight=false){
  const swellCount=lightweight?32:51;
  const rippleCount=lightweight?32:56;
  const tile=lightweight?128:256, levels=lightweight?8:9;
  const probeW=lightweight?1024:2048;
  const irradianceN=lightweight?1152:2304;
  const resolveHalf=lightweight?16:24;
  const w=lightweight?241:481, h=lightweight?65:117;

  const rippleFS=`#version 300 es
precision highp float;
uniform vec4 modes[${rippleCount}];
in vec2 uv;
out vec4 result;
void main(){
    vec2 a=vec2(0.),b=a;
    vec2 p=uv*${tileWidth};
    for(int i=0;i<${rippleCount};i++) {
        vec4 m=modes[i];
        vec2 slope=m.xy*m.z*cos(dot(m.xy,p)+m.w);
        if(i<${rippleCount/2})a+=slope;else b+=slope;
    }
    result=.5+vec4(a,b)*vec4(1.85,1.85,2.68,2.68);
}`;

  const vs=`#version 300 es
${beamProjection}
layout(location=0) in vec2 grid;
uniform vec4 modes[${swellCount}];
uniform float aspect, height;
uniform int pass;
uniform float aperture;
out vec3 point, normal;
out vec2 parcel, lightPath;
out float focus, farEdge;
flat out vec3 beam;
uniform highp sampler2D capillary;
const vec3 sun=vec3(.319,.353,.880);
const float depth=2.18;
const float stretch=.314;
const float chop=.71;
void main(){
    vec2 q=grid;
    float i=float(gl_VertexID);
    if(pass==1)q=vec2(-.115+1.23*(i+.5)/${irradianceN}.,.515+.112*float(gl_InstanceID));
    if(pass==2)q=vec2(fract(i*.61803399+.21),.08+.812*fract(i*.41362+.35));
    if(pass==3)q=vec2(float(gl_VertexID/2)/${w-1}.*1.36-.18,1.);
    float z=depth*stretch/(.372-.179*q.y);
    vec2 flatPos=vec2((q.x-.5)*aspect*z/.91,z);
    vec3 offset=vec3(0.);
    vec3 jac=vec3(0.);
    vec2 slope=vec2(0.);
    // Horizontal orbital velocities sharpen each crest. The same Jacobian
    // gives the true two tangents and the local compression of short waves.
    for(int j=0;j<${swellCount};j++){
        vec4 mode=modes[j];
        vec2 k=mode.xy,dir=normalize(k);
        float theta=dot(k,flatPos)+mode.w;
        float h=mode.z*sin(theta);
        float lateral=mode.z*cos(theta);
        offset+=vec3(chop*lateral*dir,h);
        jac+=chop*h*vec3(dir.x*k.x,dir.x*k.y,dir.y*k.y);
        slope+=k*lateral;
    }
    vec3 dx=vec3(1.-jac.x,slope.x,-jac.y);
    vec3 dz=vec3(-jac.y,slope.y,1.-jac.z);
    normal=normalize(cross(dz,dx));
    point=vec3(flatPos.x+offset.x,depth+offset.z,z+offset.y);
    focus=jac.x+jac.z;
    parcel=flatPos;
    farEdge=q.y;
    float y=(.372-stretch*point.y/point.z)*height/.32;
    float x=.91*point.x/(aspect*point.z);
    lightPath=vec2(beamOrigin(.5+x,y,height,aspect),y);
    float w=point.z;
    gl_Position=vec4(2.*x*w,(1.-2.*y)*w,.89*w-1.6,w);
    beam=vec3(0.);
    if(pass==3){
        // Trace the exact middle of the antialiased far edge. Its varying
        // height is carried along with the light, not estimated in the field.
        gl_Position=vec4(2.*lightPath.x-1.,float(gl_VertexID%2)*2.-1.,0.,1.);
    }
    if(pass==1){
        // Project four rows of rays onto a slice below the surface. Bundles
        // converge under crests, diverge in troughs. No readback is needed.
        vec3 r=refract(-sun,normal,1./1.333);
        float reach=.83+.157*float(gl_InstanceID);
        x+=.91*reach*(r.x/max(-r.y,.3)+.283)/(aspect*w);
        gl_Position=vec4(2.*x,0.,0.,1.);
        float energy=max(.0,dot(normal,sun));
        beam=vec3(.013+.023*energy,.024+.029*energy,.006+.019*energy);
        gl_PointSize=13.;
    }
    if(pass==2){
        // Only light a star at an actual image of the sun or a bright window.
        vec4 ripples=textureLod(capillary,parcel/${tileWidth},0.)-.5;
        vec2 steep=(ripples.xy/1.85+ripples.zw/2.68)*clamp(.72+focus*1.66,.26,1.16);
        vec3 n=normalize(normal-vec3(steep.x,0.,steep.y));
        vec3 sky=refract(normalize(point*vec3(.74,1.06,.96)),-n,1.333);
        float disk=pow(max(0.,dot(sun,sky)),274.);
        float sun2=pow(max(0.,dot(vec3(-.292,.568,.771),sky)),312.);
        float power=smoothstep(.096,.87,disk+.80*sun2);
        beam=vec3(power);
        gl_PointSize=aperture*(.35+.65*fract(i*.4311))*sqrt(power);
        if(power<.014)gl_Position=vec4(2.,2.,0.,1.);
    }
}`;

const fs=`#version 300 es
precision highp float;
uniform highp int pass;
uniform highp sampler2D capillary;
uniform highp sampler2D solarMap;
uniform float daylight;
in vec3 point, normal;
in vec2 parcel, lightPath;
in float focus, farEdge;
flat in vec3 beam;
out vec4 color;
const vec3 sun=vec3(.319,.353,.880);
const float eta=1.333;
float bell(float x){return exp(-x*x);}
float peak(vec3 dir,vec3 target,float width){
    vec3 d=dir-target;
    return exp(-dot(d,d)*width);
}
void main(){
    if(pass==1){
        float r=gl_PointCoord.x-.5;
        color=vec4(beam*exp(-r*r*vec3(21.,95.,37.)),1.);
        return;
    }
    if(pass==2){
        vec2 b=gl_PointCoord-.5;
        vec2 v=abs(mat2(.81,.586,-.586,.81)*b);
        float r=length(v);
        float star=exp(-min(v.x,v.y)*159.-r*7.6);
        vec3 spark=vec3(.91,.97,1.)*(exp(-950.*r*r)+.61*star);
        spark+=vec3(.98,.74,.59)*.52*exp(-10.2*r);
        color=vec4(spark*beam*(.071+1.31*daylight*daylight),1.);
        return;
    }
    vec2 uv=parcel/${tileWidth};
    float dist=length(fwidth(uv))*${tile}.;
    // Mip-filter by the pixel footprint, also when the camera sees a fold.
    vec4 shortWaves=textureLod(capillary,uv,max(0.,log2(max(.01,dist))-.4))-.5;
    vec2 steep=shortWaves.xy/1.85+shortWaves.zw/2.68;
    vec3 n=normalize(normal-vec3(steep.x,0.,steep.y)*clamp(.72+focus*1.66,.26,1.16));
    vec3 ray=normalize(point*vec3(.74,1.06,.96));
    float cosine=clamp(dot(n,ray),0.,1.);
    float k=1.-eta*eta*(1.-cosine*cosine);
    float aa=clamp(.65*fwidth(k),.006,.14);
    float ct=sqrt(max(0.,k));
    vec3 sky=eta*ray+(ct-eta*cosine)*n;
    vec3 bounced=reflect(ray,n);
    // Snell's window. Fresnel for light crossing the water/air boundary.
    float rs=(eta*cosine-ct)/max(.001,eta*cosine+ct);
    float rp=(cosine-eta*ct)/max(.001,cosine+eta*ct);
    float transmit=smoothstep(-aa,aa,k)*(1.-.5*(rs*rs+rp*rp));
    float pool=peak(sky,sun,7.4);
    float glint=peak(sky,sun,374.)*transmit;
    float fire=peak(sky,sun,54.);
    float horizon=bell(k/.092);
    // Evaluate the two radiance fields at the reflected and refracted angles.
    // Warm sky at grazing angles, clear light near zenith, amber horizon.
    float elevation=sky.y;
    float amber=bell((elevation-.095)*12.);
    vec3 through=mix(vec3(.81,.401,.134),vec3(.875,.552,.284),smoothstep(.12,.6,elevation));
    through+=vec3(.12,.077,.091)*amber+vec3(.04,.066,.111)*pool;
    through+=vec3(.144,.174,.214)*fire+vec3(1.16,1.58,2.1)*glint;
    float ribbon=bell((sky.y-.38-sky.x*.16)*24.);
    float rim=bell((sky.y-.69+.07*sky.x)*43.);
    through+=vec3(.113,.174,.212)*ribbon+vec3(.25,.291,.372)*rim;
    float pearl=peak(sky,vec3(-.215,.664,.716),48.);
    float lace=sky.y+.23*sky.x+.11*sky.z;
    float ice=bell((lace-.595)*31.);
    float gold=bell((lace-.652)*71.);
    through+=vec3(.12,.218,.451)*pearl;
    through+=vec3(.061,.187,.457)*ice+vec3(.214,.24,.355)*gold;
    through+=vec3(.154,.209,.325)*bell((sky.y-.226+sky.x*.28)*16.);
    through=mix(through,vec3(.43,.596,.78),smoothstep(.72,.98,elevation)*.78);
    // The underside reflects neighbouring sunlit crests, as well as the water column.
    float h=-bounced.y+.054*bounced.x;
    vec3 under=mix(vec3(.13,.312,.423),vec3(.716,.411,.229),smoothstep(.05,.48,h));
    under=mix(under,vec3(.915,.574,.286),smoothstep(.43,.77,h));
    under+=vec3(.177,.286,.412)*bell((h-.231)*11.);
    float lightSide=dot(bounced,vec3(.28,-.50,.812));
    float reflected=.49+.51*smoothstep(.29,.79,lightSide);
    under+=vec3(.29,.317,.39)*bell((h-.554)*22.)*reflected;
    under+=vec3(.166,.168,.16)*bell((h-.893)*13.);
    under+=vec3(.124,.198,.352)*bell((h-.711)*23.);
    vec3 rgb=mix(under,through,transmit);
    rgb*=.91+.09*pool+.065*focus+.096*sun.x+.095*dot(n,sun);
    // Caustic lines where the reflected view crosses a second steep facet.
    float edge=h-.55-.39*bounced.x;
    rgb+=vec3(.26,.31,.37)*bell(edge*38.)*(1.-transmit);
    rgb+=vec3(.108,.085,.081)*min(1.,focus*1.9+.12);
    float prism=sky.y+.58*sky.x+.16;
    float flare=peak(sky,vec3(-.292,.568,.771),460.);
    rgb+=transmit*vec3(.91,1.21,1.52)*flare;
    rgb+=transmit*vec3(.071,.19,.36)*bell((prism-.75)*13.);
    rgb+=transmit*vec3(.21,.197,.154)*bell((prism-.775)*52.);

    // Dispersion at a moving critical angle separates cool edges from
    // transmitted sunlight. Integrate above the footprint of a single pixel.
    float width=.009+.82*aa;
    vec3 path=(k-vec3(.009,.014,.024))/width;
    rgb+=vec3(.274,.326,.431)*exp(-path*path);
    vec3 shift=(edge-vec3(-.019,.0,.018)) / (.016+fwidth(edge));
    rgb+=vec3(.34,.47,.55)*exp(-shift*shift)*(1.-transmit);
    float hot=bell(k/(.056+aa*.48));
    rgb+=vec3(.139,.145,.126)*hot;
    rgb+=vec3(.115,.167,.273)*bell((k-.028)/(.013+aa));
    float split=bell((lace-.622)*18.)*transmit;
    rgb+=vec3(.065,.127,.182)*split;
    rgb+=vec3(.033,.095,.136)*horizon;
    if(pass==3){
        // The edge sees the same reflected and transmitted light as the
        // visible mesh. Sun-facing facets admit more energy from above.
        float inlet=smoothstep(.065,.64,dot(n,sun));
        float flash=glint+transmit*(flare+.41*fire+.23*pool)+.19*hot;
        color=vec4(inlet,smoothstep(.48,1.04,rgb.g),flash,3.5*lightPath.y);
        return;
    }
    if(farEdge>.74){
        vec3 light=textureLod(solarMap,vec2(lightPath.x,.5),0.).rgb;
        float band=1.-farEdge;
        // Spill a little of the same gold back into the water at each inlet.
        rgb+=vec3(1.,.79,.54)*(.32*light.r*bell(band*24.)+.21*light.g*bell(band*11.));
    }
    // Compress reflected whites gently; retain the concentrated solar glints.
    rgb-=vec3(.158,.137,.136)*smoothstep(.575,.96,rgb.g);
    rgb+=vec3(.54,.55,.73)*glint;
    rgb=clamp(rgb,0.,4.);
    vec3 excess=max(rgb-.85,vec3(0.));
    rgb=min(rgb,vec3(.85))+excess/(1.+6.6*excess);
    vec3 night=mix(rgb,vec3(dot(rgb,vec3(.23,.65,.12))),.42)*vec3(.122,.226,.391)+vec3(0.,.01,.036);
    float opacity=1.-smoothstep(.988,1.012,farEdge);
    color=vec4(mix(night,rgb,daylight),opacity);
}`;

// Resolve a fine filament, its penumbra and the broad local halo once per
// column. The full-resolution field and scales then need only one lookup.
  const resolveFS=`#version 300 es
precision highp float;
uniform highp sampler2D probes;
in vec2 uv;
out vec4 result;
void main(){
    vec3 sum=vec3(0.),weights=vec3(0.);
    float y=0.;
    for(int j=-${resolveHalf};j<=${resolveHalf};++j){
        float s=float(j);
        float x=uv.x+s*(1.+.082*abs(s))/${probeW}.;
        vec3 focus=texture(probes,vec2(x,.25)).rgb;
        vec4 edge=texture(probes,vec2(x,.75));
        float gate=.09+.75*edge.r+.25*edge.g+.67*edge.b;
        float energy=gate*(.17+.7*focus.r+.53*focus.g+.59*focus.b);
        vec3 width=vec3(.39,.12,.055);
        vec3 w=exp(-s*s*width*width);
        sum+=energy*w;
        weights+=w;
        y+=edge.a*w.r;
    }
    result=vec4(sum/weights,y/weights.r);
}`;

  const surface=shaderProgram(gl,vs,fs);
  const ripple=shaderProgram(gl,quad,rippleFS);
  const resolve=shaderProgram(gl,quad,resolveFS);
  const longWaves=spectrum(swellCount,false),smallWaves=spectrum(rippleCount,true);
  function buffer(w,h,mips){
    const texture=gl.createTexture(),frame=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texStorage2D(gl.TEXTURE_2D,mips,gl.RGBA8,w,h);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips>1?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    if(mips===1)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Ocean pass unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {texture,frame};
  }
  const probes=buffer(probeW,2,1),light=buffer(probeW,1,1),slopes=buffer(tile,tile,levels);
  const coordinates=new Float32Array(2*w*h);
  const indices=new Uint16Array(6*(w-1)*(h-1));
  let k=0;
  for(let j=0;j<h;j++){
    for(let i=0;i<w;i++){
      const n=i+j*w;
      coordinates[n*2]=i/(w-1)*1.36-.18;
      coordinates[n*2+1]=j/(h-1)*1.85-.81;
      if(i&&j){
        indices[k++]=n-w-1;indices[k++]=n-w;indices[k++]=n;
        indices[k++]=n-w-1;indices[k++]=n;indices[k++]=n-1;
      }
    }
  }
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,coordinates,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  function illuminate(clock,aspect,height,daylight){
    gl.useProgram(ripple.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER,slopes.frame);
    gl.viewport(0,0,tile,tile);
    gl.uniform4fv(ripple.modes,smallWaves(clock));
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,probes.frame);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,light.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,slopes.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(surface.program);
    gl.uniform1i(surface.capillary,1);
    gl.uniform1i(surface.solarMap,2);
    gl.uniform4fv(surface.modes,longWaves(clock));
    gl.uniform1f(surface.aspect,aspect);
    gl.uniform1f(surface.height,height);
    gl.uniform1f(surface.daylight,daylight);
    gl.uniform1i(surface.pass,1);
    gl.viewport(0,0,probeW,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArraysInstanced(gl.POINTS,0,irradianceN,4);
    gl.disable(gl.BLEND);
    gl.viewport(0,1,probeW,1);
    gl.uniform1i(surface.pass,3);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,2*w);
    gl.bindFramebuffer(gl.FRAMEBUFFER,light.frame);
    gl.viewport(0,0,probeW,1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,probes.texture);
    gl.useProgram(resolve.program);
    gl.uniform1i(resolve.probes,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,light.texture);
    gl.activeTexture(gl.TEXTURE0);
  }
  function draw(aspect){
    gl.useProgram(surface.program);
    gl.uniform1i(surface.pass,0);
    gl.bindVertexArray(vao);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.uniform1i(surface.pass,2);
    gl.uniform1f(surface.aperture,gl.drawingBufferHeight*.12);
    gl.drawArrays(gl.POINTS,0,Math.round(115*aspect));
    gl.disable(gl.BLEND);
  }
  return {illuminate,draw};
}
