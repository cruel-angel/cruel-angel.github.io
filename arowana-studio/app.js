/*! (c) 2026 李文斌 (CRUEL ANGEL / Wenbin Li). All Rights Reserved. 版权所有，严禁未经授权复制、反编译、抓取、镜像或商用。Unauthorized reproduction, decompilation, scraping, or commercial use is prohibited. */
function dt(e,p,o){let r=e.tagName==="CANVAS",t=e.style.cursor,g=e.style.touchAction,i='a,button,input,select,textarea,[role="button"],[role="group"],[contenteditable]',d=[],a=null;function c(m,f,M,T){m.addEventListener(f,M,T),d.push(()=>m.removeEventListener(f,M,T))}function x(m){let f=e.getBoundingClientRect(),M=T=>Math.max(0,Math.min(1,T));return[M((m.clientX-f.left)/f.width),M((m.clientY-f.top)/f.height)]}function P(m){let f=a;a=null,e.style.cursor=t,f&&(e.hasPointerCapture(f.id)&&e.releasePointerCapture(f.id),f.hit&&f.fish.release(m))}function n(){P(!0)}function R(m){if(a||!m.isPrimary||m.button!==0||m.target.closest(i))return;let f=p();if(!f)return;let M=x(m),T=f.grab(...M);T&&(e.style.cursor="grabbing"),a={id:m.pointerId,fish:f,hit:T,x:m.clientX,y:m.clientY,start:performance.now(),touch:m.pointerType==="touch",grabbed:!1},e.setPointerCapture(m.pointerId)}function _(m){return!r&&a.touch&&!a.grabbed&&performance.now()-a.start<150&&Math.abs(m.clientY-a.y)>Math.abs(m.clientX-a.x)*1.25}function y(m){let f=a;if(!f){if(m.pointerType==="mouse"&&!m.buttons){let M=p(),T=M&&!m.target.closest(i)&&M.hit(...x(m));e.style.cursor=T?"grab":t}return}if(m.pointerId===f.id){if(!p()||!m.buttons)return n();if(!f.grabbed){if(Math.hypot(m.clientX-f.x,m.clientY-f.y)<(f.touch?7:4))return;if(!f.hit||_(m))return n();f.grabbed=!0,e.style.cursor="grabbing"}f.fish.drag(...x(m))}}function E(m){let f=a;if(!f||f.id!==m.pointerId)return;let M=!f.grabbed&&(!f.hit||performance.now()-f.start<370)&&Math.hypot(m.clientX-f.x,m.clientY-f.y)<(f.touch?7:4);P(!1),M&&p()&&o(...x(m))}function B(m){(a==null?void 0:a.id)===m.pointerId&&n()}return e.style.touchAction=r?"pinch-zoom":"pan-y pinch-zoom",c(e,"pointerdown",R),c(e,"pointermove",y),c(e,"pointerup",E),c(e,"pointerleave",()=>{a||(e.style.cursor=t)}),c(e,"lostpointercapture",B),c(e,"pointercancel",B),c(window,"pointerdown",m=>{a&&a.id!==m.pointerId&&n()},!0),r||c(e,"touchmove",m=>{if(m.touches.length!==1)return n();a!=null&&a.touch&&a.hit&&m.cancelable&&!_(m.touches[0])&&m.preventDefault()},{passive:!1}),c(window,"blur",n),c(window,"pagehide",n),c(document,"visibilitychange",n),()=>{n(),d.forEach(m=>m()),e.style.touchAction=g}}function ut(e,p){let o=new Float32Array(4*e),r=[],t=[],g=p?79791:58493,i=()=>(g=Math.imul(1664525,g)+1013904223>>>0)/4294967296,d=2*Math.PI;for(let a=0;a<e;++a){let c=(a+i())/e;if(!p&&a>=e-3){let[E,B,m,f]=[[1.14,.55,.091,1.8],[-.79,1.24,.063,4.2],[.57,-.39,.081,.17]][a-e+3];o.set([E,B,m,0],4*a),r.push(f),t.push(Math.sqrt(9.81*Math.hypot(E,B)));continue}let x=p?45*Math.pow(10,c):2.23*Math.pow(21.1,c),P=1.02+(1.53+.75*c)*(i()+i()-1.03)+(a%5===3?1.83:0)+(a%7===1?-2.22:0),n=x*Math.cos(P),R=x*Math.sin(P);p&&(n=Math.round(n*1.21/d)*d/1.21,R=Math.round(R*1.21/d)*d/1.21);let _=Math.hypot(n,R),y=p?.014-.0077*c:.067-.04*c;o.set([n,R,y*(.63+.68*i())/_,0],4*a),r.push(d*i()),t.push(Math.sqrt(9.81*_+74e-6*_*_*_)+.078*n-.026*R)}return a=>{for(let c=0;c<e;c++)o[4*c+3]=(r[c]-.53*t[c]*a)%d;return o}}var pt=`#version 300 es
out vec2 uv;
void main() {
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}`,Ze=`
float beamOrigin(float x,float y,float height,float aspect){
    return x+(y-.559375*height)*(.34+(x-.65)*.29)*min(1.65,1.78/aspect);
}
`;function vt(e,p,o=!1){let r=o?32:51,t=o?32:56,g=o?128:256,i=o?8:9,d=o?1024:2048,a=o?1152:2304,c=o?16:24,x=o?241:481,P=o?65:117,n=`#version 300 es
precision highp float;
uniform vec4 modes[${t}];
in vec2 uv;
out vec4 result;
void main(){
    vec2 a=vec2(0.),b=a;
    vec2 p=uv*${1.21};
    for(int i=0;i<${t};i++) {
        vec4 m=modes[i];
        vec2 slope=m.xy*m.z*cos(dot(m.xy,p)+m.w);
        if(i<${t/2})a+=slope;else b+=slope;
    }
    result=.5+vec4(a,b)*vec4(1.85,1.85,2.68,2.68);
}`,R=`#version 300 es
${Ze}
layout(location=0) in vec2 grid;
uniform vec4 modes[${r}];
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
    if(pass==1)q=vec2(-.115+1.23*(i+.5)/${a}.,.515+.112*float(gl_InstanceID));
    if(pass==2)q=vec2(fract(i*.61803399+.21),.08+.812*fract(i*.41362+.35));
    if(pass==3)q=vec2(float(gl_VertexID/2)/${x-1}.*1.36-.18,1.);
    float z=depth*stretch/(.372-.179*q.y);
    vec2 flatPos=vec2((q.x-.5)*aspect*z/.91,z);
    vec3 offset=vec3(0.);
    vec3 jac=vec3(0.);
    vec2 slope=vec2(0.);
    for(int j=0;j<${r};j++){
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
        gl_Position=vec4(2.*lightPath.x-1.,float(gl_VertexID%2)*2.-1.,0.,1.);
    }
    if(pass==1){
        vec3 r=refract(-sun,normal,1./1.333);
        float reach=.83+.157*float(gl_InstanceID);
        x+=.91*reach*(r.x/max(-r.y,.3)+.283)/(aspect*w);
        gl_Position=vec4(2.*x,0.,0.,1.);
        float energy=max(.0,dot(normal,sun));
        beam=vec3(.013+.023*energy,.024+.029*energy,.006+.019*energy);
        gl_PointSize=13.;
    }
    if(pass==2){
        vec4 ripples=textureLod(capillary,parcel/${1.21},0.)-.5;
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
}`,_=`#version 300 es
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
    vec2 uv=parcel/${1.21};
    float dist=length(fwidth(uv))*${g}.;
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
    float rs=(eta*cosine-ct)/max(.001,eta*cosine+ct);
    float rp=(cosine-eta*ct)/max(.001,cosine+eta*ct);
    float transmit=smoothstep(-aa,aa,k)*(1.-.5*(rs*rs+rp*rp));
    float pool=peak(sky,sun,7.4);
    float glint=peak(sky,sun,374.)*transmit;
    float fire=peak(sky,sun,54.);
    float horizon=bell(k/.092);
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
    float edge=h-.55-.39*bounced.x;
    rgb+=vec3(.26,.31,.37)*bell(edge*38.)*(1.-transmit);
    rgb+=vec3(.108,.085,.081)*min(1.,focus*1.9+.12);
    float prism=sky.y+.58*sky.x+.16;
    float flare=peak(sky,vec3(-.292,.568,.771),460.);
    rgb+=transmit*vec3(.91,1.21,1.52)*flare;
    rgb+=transmit*vec3(.071,.19,.36)*bell((prism-.75)*13.);
    rgb+=transmit*vec3(.21,.197,.154)*bell((prism-.775)*52.);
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
        float inlet=smoothstep(.065,.64,dot(n,sun));
        float flash=glint+transmit*(flare+.41*fire+.23*pool)+.19*hot;
        color=vec4(inlet,smoothstep(.48,1.04,rgb.g),flash,3.5*lightPath.y);
        return;
    }
    if(farEdge>.74){
        vec3 light=textureLod(solarMap,vec2(lightPath.x,.5),0.).rgb;
        float band=1.-farEdge;
        rgb+=vec3(1.,.79,.54)*(.32*light.r*bell(band*24.)+.21*light.g*bell(band*11.));
    }
    rgb-=vec3(.158,.137,.136)*smoothstep(.575,.96,rgb.g);
    rgb+=vec3(.54,.55,.73)*glint;
    rgb=clamp(rgb,0.,4.);
    vec3 excess=max(rgb-.85,vec3(0.));
    rgb=min(rgb,vec3(.85))+excess/(1.+6.6*excess);
    vec3 night=mix(rgb,vec3(dot(rgb,vec3(.23,.65,.12))),.42)*vec3(.122,.226,.391)+vec3(0.,.01,.036);
    float opacity=1.-smoothstep(.988,1.012,farEdge);
    color=vec4(mix(night,rgb,daylight),opacity);
}`,y=`#version 300 es
precision highp float;
uniform highp sampler2D probes;
in vec2 uv;
out vec4 result;
void main(){
    vec3 sum=vec3(0.),weights=vec3(0.);
    float y=0.;
    for(int j=-${c};j<=${c};++j){
        float s=float(j);
        float x=uv.x+s*(1.+.082*abs(s))/${d}.;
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
}`,E=p(e,R,_),B=p(e,pt,n),m=p(e,pt,y),f=ut(r,!1),M=ut(t,!0);function T(b,w,k){let O=e.createTexture(),F=e.createFramebuffer();if(e.bindTexture(e.TEXTURE_2D,O),e.texStorage2D(e.TEXTURE_2D,k,e.RGBA8,b,w),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,k>1?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),k===1&&e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,F),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,O,0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw Error("Ocean pass unavailable");return e.bindFramebuffer(e.FRAMEBUFFER,null),{texture:O,frame:F}}let D=T(d,2,1),h=T(d,1,1),s=T(g,g,i),l=new Float32Array(2*x*P),L=new Uint16Array(6*(x-1)*(P-1)),z=0;for(let b=0;b<P;b++)for(let w=0;w<x;w++){let k=w+b*x;l[k*2]=w/(x-1)*1.36-.18,l[k*2+1]=b/(P-1)*1.85-.81,w&&b&&(L[z++]=k-x-1,L[z++]=k-x,L[z++]=k,L[z++]=k-x-1,L[z++]=k,L[z++]=k-1)}let U=e.createVertexArray();e.bindVertexArray(U),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,l,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,L,e.STATIC_DRAW),e.bindVertexArray(null);function S(b,w,k,O){e.useProgram(B.program),e.bindFramebuffer(e.FRAMEBUFFER,s.frame),e.viewport(0,0,g,g),e.uniform4fv(B.modes,M(b)),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,D.frame),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,h.texture),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,s.texture),e.generateMipmap(e.TEXTURE_2D),e.useProgram(E.program),e.uniform1i(E.capillary,1),e.uniform1i(E.solarMap,2),e.uniform4fv(E.modes,f(b)),e.uniform1f(E.aspect,w),e.uniform1f(E.height,k),e.uniform1f(E.daylight,O),e.uniform1i(E.pass,1),e.viewport(0,0,d,1),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.drawArraysInstanced(e.POINTS,0,a,4),e.disable(e.BLEND),e.viewport(0,1,d,1),e.uniform1i(E.pass,3),e.drawArrays(e.TRIANGLE_STRIP,0,2*x),e.bindFramebuffer(e.FRAMEBUFFER,h.frame),e.viewport(0,0,d,1),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,D.texture),e.useProgram(m.program),e.uniform1i(m.probes,0),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,e.drawingBufferWidth,e.drawingBufferHeight),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,h.texture),e.activeTexture(e.TEXTURE0)}function v(b){e.useProgram(E.program),e.uniform1i(E.pass,0),e.bindVertexArray(U),e.enable(e.DEPTH_TEST),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.drawElements(e.TRIANGLES,L.length,e.UNSIGNED_SHORT,0),e.bindVertexArray(null),e.disable(e.DEPTH_TEST),e.clear(e.DEPTH_BUFFER_BIT),e.blendFunc(e.ONE,e.ONE),e.uniform1i(E.pass,2),e.uniform1f(E.aperture,e.drawingBufferHeight*.12),e.drawArrays(e.POINTS,0,Math.round(115*b)),e.disable(e.BLEND)}return{illuminate:S,draw:v}}var xt=`#version 300 es
out vec2 uv;
void main() {
    vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    uv = vec2(corner.x, 1.0 - corner.y);
    gl_Position = vec4(corner * 2.0 - 1.0, 0.99, 1.0);
}
`,yt=`
${Ze}
uniform highp sampler2D irradiance;
float sunPool(float x,float phase){
    float dx=(x-.734-.042*sin(.61*phase))*4.85;
    return exp(-dx*dx);
}
`,bt=`#version 300 es
precision highp float;
${yt}
uniform float daylight;
uniform float clock, aspect, surfaceHeight;
in vec2 uv;
out vec4 color;
void main() {
    float y = uv.y;
    float x = .5 + (uv.x-.5) * min(1., .61*aspect+.11);
    vec3 blue = mix(vec3(.001,.445,.706), vec3(.001,.347,.593), pow(y, 1.42));
    blue += vec3(.004,.032,.042)*cos(4.93*(x-.54))*.78;
    float rayX=beamOrigin(uv.x,y,surfaceHeight,aspect);
    vec4 source=texture(irradiance,vec2(rayX,.5));
    float d=max(0.,y-source.a/3.5);
    float pool=sunPool(rayX,clock);
    float window=smoothstep(.02,.27,rayX)*(1.-smoothstep(.933,1.,rayX));
    float core=source.r*(.55+.75*source.r);
    float shaft=(.39*core+.23*source.g)*exp(-d*4.48);
    float scatter=.32*source.b*exp(-d*7.2);
    float spill=(.32*source.g+.19*core)*exp(-d*33.);
    float column=window*(.24+.76*pool);
    vec3 gold=mix(vec3(.52,.64,.79),vec3(1.,.59,.338),.26+.74*pool);
    blue+=gold*column*(shaft+scatter);
    blue+=vec3(1.,.759,.562)*window*(.35+.65*pool)*spill;
    float focus=exp(-6.*dot(uv-.5,uv-.5));
    vec3 night=blue*vec3(.05,.145,.219)*(1.-.49*focus);
    vec3 rgb=mix(night,blue,daylight);
    float corner = pow(abs(uv.x-.5)*2., 2.)*.067 + .10*y*y;
    rgb *= 1.-corner;
    rgb += (fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;
    color=vec4(rgb,1.);
}
`,gt=`
vec2 operculum(vec2 p){
    float u=clamp((p.y-330.-.40*(p.x-732.))/150.,-.73,1.375);
    float x=733.1+u*(-5.5+u*(-42.9+u*(17.3+u*(-46.2+17.2*u))));
    float slope=(-5.5+u*(-85.8+u*(51.9+u*(-184.8+86.*u))))/150.;
    vec2 gradient=vec2(1.+.40*slope,-slope);
    float d=(p.x-x)*inversesqrt(dot(gradient,gradient));
    // A single convex sweep keeps the shell from kinking at full extension.
    float arm=(u-.32)/1.04;
    float arch=max(0.,1.-arm*arm);
    float pivot=arch*smoothstep(0.,.25,arch);
    return vec2(d,pivot);
}
`,wt=`#version 300 es
${gt}
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 joints;
layout(location=4) in vec4 anatomy;
uniform mat4 skeleton[24];
uniform vec4 respiration; // upper & lower rotation, delayed gill lift, throat expansion
uniform vec2 hinge;
uniform vec4 placement;
uniform vec3 angles;
uniform float aspect, clock, stroke, whipAmp, whipPhase, closeLook;
out vec3 eyeNormal, eyePoint;
out vec2 chart;
out vec4 tissue;
uniform float glintScale;
out vec2 flash;
flat out int material;
mat2 rotation(float angle) {
    float c=cos(angle),s=sin(angle);
    return mat2(c,s,-s,c);
}
void orient(inout vec3 v) {
    v.yz=rotation(angles.z)*v.yz;
    v.xy=rotation(angles.y)*v.xy;
    v.xz=rotation(angles.x)*v.xz;
}
void main() {
    mat4 bone = skeleton[int(joints.x)]*(1.-joints.z/255.)+skeleton[int(joints.y)]*(joints.z/255.);
    material=int(joints.w);
    if(anatomy.w>0.) {
        int finJoint = material==1?21:(material==2?22:23);
        bone=bone*(1.-anatomy.w)+skeleton[finJoint]*anatomy.w;
    }
    vec3 rest=point, localNormal=normal;
    float along=anatomy.x, across=anatomy.y;
    float turn=pow(abs(sin(angles.x)),3.);
    float side=anatomy.z>.001?1.:-1.;
    if(material==10){
        vec2 hinge=vec2(.261,-.068);
        vec2 arm=point.xy-hinge;
        float span=max(0.,arm.x*3.4);
        float ray=sqrt(arm.x*arm.x+.52*arm.y*arm.y)*3.22;
        float fan=arm.y*7.55;
        float flex=span*smoothstep(0.,.26,span);
        float bendPhase=stroke+1.61-2.48*ray-.38*fan;
        float roll=flex*(.095*sin(bendPhase)+.017*sin(2.*bendPhase-.45*ray)
                        +.020*cos(clock*1.55-4.2*ray));
        rest.xy=hinge+rotation(roll)*arm;
        float fringe=smoothstep(.44,.565,point.x)*smoothstep(-.02,.066,point.y);
        rest.y+=.009*fringe*sin(bendPhase-1.55+.57*sin(clock*1.44-4.33*ray));
        float drift=stroke+1.16-1.32*ray-.72*fan;
        rest.z+=flex*ray*(.029*sin(drift)+.003*sin(2.*drift+.3*fan));
        localNormal.xy=rotation(roll)*localNormal.xy;
    }else if(material==1 || material==2) {
        float dorsal=material==1?1.:-1.;
        float loose=smoothstep(.49,.93,along);
        float w=mix(across,1.,loose)*smoothstep(.0,.24,along);
        float lag=stroke-3.74-3.25*along-.71*w+dorsal*.79;
        float billow=sin(lag)+.18*sin(lag*2.+1.3*along);
        rest.z+=w*w*(.022*billow+.0032*sin(2.38*clock-10.4*along+2.*w));
        rest.y+=w*(.010*cos(lag)+.011*loose*sin(lag-.91)+.002*sin(10.*along-clock*3.1));
        rest.x+=w*.005*dorsal*cos(lag+.5);
        if(material==1)rest.y+=.001*(across-.5)*smoothstep(.91,.97,along)*(1.-smoothstep(.98,1.,along));
    }else if(material==6 || material==7){
        bool longFin=material==6;
        float fan=side*turn*(longFin?.41:.16)*smoothstep(.05,.48,along);
        vec2 root=longFin?vec2(-.311,.05*side):vec2(-.128,.023*side);
        rest.xz=root+rotation(fan)*(rest.xz-root);
        float f=stroke*(longFin?1.:1.5)-along*(longFin?4.6:3.8)+side*1.16;
        float w=along*along;
        float slow=sin(clock*1.76-3.61*along+side);
        rest.z+=side*w*(.016*sin(f)+.011*slow);
        rest.y+=w*(.016*cos(f+.57)+.01*slow)+turn*along*(longFin?.034:.012);
        if(!longFin)rest.z-=side*.016*(1.-smoothstep(.06,.29,along));
        rest.y+=.007*(1.-smoothstep(.59,.82,along))*sin(3.14159*along)*(across-.5)*sin(f-.62);
        localNormal.xz=rotation(fan)*localNormal.xz;
    }else if(material==3 || material==0 || material==8 || material==9 || material==11) {
        if(material==0 || material==11){
            vec2 g=uv*vec2(2688.,1056.);
            vec2 edge=operculum(g);
            float flap=edge.y*smoothstep(-215.,-12.,edge.x)*smoothstep(475.,609.,g.x);
            float follow=material==11?across:anatomy.z;
            float v=max(0.,g.y-203.);
            float d=g.x-607.+v*v*(.0014+.000005*v);
            float cheek=smoothstep(198.,302.,g.y)*(1.-smoothstep(350.,432.,g.y))
                       *smoothstep(-119.,-23.,d)*(1.-smoothstep(-10.,52.,d));
            float lift=respiration.z*(.52+.48*closeLook);
            float fan=lift*flap;
            float swing=fan*follow;
            float fold=cheek*(.71*lift+.29*respiration.w);
            float hollow=material==11?anatomy.z*fan:0.;
            float outward=clamp(point.z*68.,-1.,1.);
            rest.x-=swing*(.011+.0045*lift)+.0051*fold;
            rest.y+=swing*(.0003+.0055*smoothstep(320.,469.,g.y))-.0041*fold;
            rest.z+=outward*(.018*swing+.0088*fold-.028*hollow);
            float facing=sign(localNormal.z*point.z);
            localNormal.x-=facing*(.33*swing+.14*fold);
            localNormal.y+=facing*.13*swing;
        }
        if(material!=3){
            float tip=1.-smoothstep(-.488,-.477,point.x);
            rest.xy+=vec2(.0031,-.00285)*tip;
        }
        if(material==3){
            float a=6.2831853*floor(across*7.+.5)/7.;
            vec2 radial=vec2(-cos(a),sin(a));
            float u=along, u2=u*u;
            float lag=clock*2.2-3.1*u+.65*side;
            float spread=.023+.011*turn;
            rest.x=-.479-u*(.0665+.009*side);
            rest.y=.1075+(.015-.007*side)*u+.0015*smoothstep(.0,.16,u)+.013*u2+.004*u2*sin(lag);
            rest.z=side*(.009+spread*u+.007*u2*sin(stroke-2.4*u+side));
            rest.yz+=radial*(.00016+.00225*pow(1.-u,.9));
            localNormal=normalize(vec3(.28*radial.x+side*.4*radial.y,radial));
        }
        float flex=1.-smoothstep(-.448,-.399,rest.x);
        float lower=material==9?across:(material==3||material==8?1.:0.);
        float lift=1.-smoothstep(-.464,-.425,rest.x);
        float angle=mix(respiration.x*lift,respiration.y*flex,lower);
        vec2 lip=rest.xy-hinge;
        rest.xy=hinge+rotation(angle)*lip;
        localNormal.xy=rotation(angle)*localNormal.xy;
        if(material==9){
            float front=1.-smoothstep(-.485,-.411,point.x);
            float recess=along*flex;
            float opening=smoothstep(.0,.055,respiration.y-respiration.x);
            float roll=sin(3.14159*min(1.,along*6.5))*flex*opening;
            rest.z*=1.-.75*recess;
            rest.xy+=vec2(.032,-.022)*recess*front;
            rest.xy+=vec2(.0028,.0042)*recess*front*(lower-.5);
            rest.xy+=vec2(-.0010,.00155)*(2.*lower-1.)*roll;
            rest.z+=.0012*roll*clamp(point.z*85.,-1.,1.);
        }
        float throat=exp(-pow(abs(point.x+.363)*18.,2.)-pow(abs(point.y+.016)*20.,2.));
        float pump=throat*respiration.w;
        rest.z+=.0029*pump*clamp(point.z*90.,-1.,1.);
        rest.y-=.0024*pump;
    }
    vec3 p = (bone * vec4(rest,1.)).xyz;
    vec3 n = mat3(bone)*localNormal;
    if (material==3) p.z+=.0025*along*along*sin(stroke+side*1.45);
    float axial = smoothstep(-.39,.49,point.x);
    p.z += angles.z*.46*axial*axial;
    p.y += axial*(.014*sin(stroke-5.7*axial+.57)+.010*sin(clock*1.5-3.7*axial));
    if(whipAmp>.0001){
        float u=smoothstep(-.18,.54,point.x);
        float spineTheta=whipPhase-3.8*u;
        float finLag=(material==10||material==1||material==2)?(.28*across):0.;
        float theta=spineTheta-finLag;
        float spineAmp=whipAmp*u*u*.17;
        float amp=whipAmp*u*u*(.17+.04*float(material==10));
        float spineLat=spineAmp*sin(spineTheta);
        float lat=amp*sin(theta);
        float slope=clamp(spineAmp*(-3.8*cos(spineTheta))*1.15,-.55,.55);
        p.z+=lat;
        p.x-=.14*spineLat*spineLat;
        n.xz=rotation(-slope*.62)*n.xz;
    }
    float bend = 1.73*pow(abs(sin(angles.x)),2.1);
    if(bend>.0001) {
        float u=clamp(p.x,-.302,.43);
        float a=-bend*u;
        float a2=a*a;
        float lateral=1.-a2*(1./6.-a2*(1./120.-a2/5040.));
        float sagitta=a*(.5-a2*(1./24.-a2*(1./720.-a2/40320.)));
        vec2 axis=u*vec2(lateral,sagitta);
        p.xz=axis+rotation(a)*vec2(p.x-u,p.z);
        n.xz=rotation(a)*n.xz;
    }
    orient(p);
    orient(n);
    float w = 1.-p.z*placement.w;
    gl_Position=vec4((placement.xy-.5)*2.*w+p.xy*vec2(1.,aspect)*2.*placement.z,
                     -.85*p.z,w);
    chart=uv;
    eyePoint=p;
    eyeNormal=n;
    tissue=anatomy;
    if(material==10)tissue.zw=point.xy;
    if(material==0 || material==8)tissue.y=sin(6.2831853*anatomy.y);
    flash=vec2(0.);
    if(glintScale>0.){
        float seed=fract(float(gl_VertexID)*.618);
        float travel=.5+.5*cos(30.*p.x+clock*3.6+seed*.85);
        float wave=pow(travel,10.)*pow(.5+.5*cos(clock*1.37+seed*24.07),2.);
        float factor=(material==0||material==8)?1.24:.95;
        flash=vec2((.008+wave*.77)*factor,seed);
        gl_Position.z-=.022*w;
        gl_PointSize=glintScale*(.44+.62*seed+.24*wave)*factor;
    }
}
`,Et=`#version 300 es
precision highp float;
${yt}
${gt}
uniform vec3 screen;
uniform sampler2D pigment;
uniform float clock,stroke,depth,closeLook;
uniform vec4 respiration;
in vec3 eyeNormal,eyePoint;
in vec2 chart;
in vec4 tissue;
uniform float glintScale;
in vec2 flash;
flat in int material;
out vec4 color;
float intensity(vec3 c){return dot(c,vec3(.25,.62,.13));}
float shell(vec2 p){
    vec3 c=textureLod(pigment,p,3.25).rgb;
    return dot(c,vec3(.63,.25,-.48));
}
float shine(vec2 d,float scale){
    vec2 p=abs(d)*scale;
    return exp(-dot(p,p)*.62)+.29*exp(-min(p.x,p.y)*4.-length(p)*.42);
}
void main() {
    if(glintScale>0.){
        vec2 q=gl_PointCoord-.5;
        float a=.53+.42*flash.y+.13*cos(clock*1.5);
        vec2 b=abs(mat2(cos(a),sin(a),-sin(a),cos(a))*q);
        float radius=length(b);
        float cone=exp(-min(b.x,b.y)*92.-radius*7.);
        float flare=exp(-dot(b,b)*815.)+.46*cone+.24*exp(-radius*11.);
        color=vec4(vec3(1.,.814,.95)*flash.x*flare*1.8,1.);
        return;
    }
    vec2 texel=max(1./vec2(textureSize(pigment,0)),fwidth(chart)*.81);
    vec3 dye=texture(pigment,chart,-.43).rgb;
    vec2 offset=texel*1.45;
    float left=intensity(texture(pigment,chart-vec2(offset.x,0.),-.3).rgb);
    float right=intensity(texture(pigment,chart+vec2(offset.x,0.),-.3).rgb);
    float below=intensity(texture(pigment,chart+vec2(0.,offset.y),-.3).rgb);
    float above=intensity(texture(pigment,chart-vec2(0.,offset.y),-.3).rgb);
    float contrast=intensity(dye)-.25*(left+right+above+below);
    float dx=right-left,dy=below-above;
    vec3 face=cross(dFdx(eyePoint),dFdy(eyePoint));
    vec3 n=normalize(eyeNormal);
    vec3 view=normalize(vec3(0.,0.,2.45)-eyePoint);
    if(dot(view,n)<0.) n=-n;
    bool fin=material==1 || material==2 || material==6 || material==7 || material==10;
    dye+=clamp(contrast*(fin?.68:1.02),-.086,.076);
    float coverage=1.;
    if(fin) {
        if(dot(face,face)>1.e-23){
            vec3 facet=normalize(face);
            n=normalize(mix(n,(dot(facet,view)<0.?-facet:facet),.39));
        }
        float margin=material==10?tissue.x:((material==6||material==7)?tissue.x:max(tissue.y,smoothstep(.72,1.,tissue.x)));
        coverage=1.-.22*margin*margin;
        float matte = max(dye.r-.19*dye.b, dye.g-.74*dye.b);
        float ray = .5+.5*cos(43.*tissue.y+7.*tissue.x);
        vec3 silk = mix(vec3(.88,.49,.22),vec3(.97,.85,.64),ray);
        float avoidBlue=1.-smoothstep(.021,.14,matte);
        dye=mix(dye,silk,avoidBlue*(material==10?.74:.92));
    }
    vec2 roll=vec2(0.);
    float relief=0.;
    float shading=0.;
    if(material==0 || material==8){
        vec2 ds=vec2(9.,11.)/vec2(2688.,1056.);
        float h0=shell(chart);
        float l=shell(chart-vec2(ds.x,0.)),r=shell(chart+vec2(ds.x,0.));
        float u=shell(chart-vec2(0.,ds.y)),d=shell(chart+vec2(0.,ds.y));
        relief=smoothstep(.249,.30,chart.x)*(1.-smoothstep(.734,.806,chart.x))
                *smoothstep(.09,.27,abs(dot(n,view)))*(1.-smoothstep(.69,.95,tissue.y));
        roll=vec2(l-r,d-u)*relief;
        shading=clamp(h0-(l+r+u+d)*.25,-.25,.24)*relief;
    }
    float dir=sign(dFdx(chart.x));
    vec2 ridge=vec2(-dx*dir,dy)*(fin?.16:.32)+roll*vec2(dir*.82,.85);
    vec3 bevel=normalize(n+vec3(ridge,0.));
    vec3 light=normalize(vec3(.42*sin(clock*.76),.79,.54));
    vec3 mirror=reflect(-view,bevel);
    float facing=clamp(dot(bevel,view),0.,1.);
    float rim=pow(1.-facing,3.);
    float gleam=max(0.,dot(mirror,light));
    float y=eyePoint.y;
    float x=eyePoint.x-.46*y;
    float warp=sin(18.*x+2.3*sin(13.*y+clock*.58)+clock*1.42);
    float net=sin(37.*x+3.8*sin(13.*x-clock*.88)+warp*1.74+clock*.56);
    float ribbon=pow(.5+.5*net,9.);
    float shimmer=sin(23.*x+13.*y+clock*1.9+2.6*warp);
    float brightness=intensity(dye);
    vec3 rgb=dye*(.952+.038*warp+.045*shimmer+.078*dot(bevel,light));
    rgb*=1.+.77*shading+.22*dot(roll,vec2(-.6,.80));
    rgb+=vec3(.74,.91,1.)*(.32*pow(gleam,64.)+.058*pow(gleam,8.)+.102*rim);
    float pearl=pow(max(0.,dot(bevel,normalize(view+light))),82.);
    float scaleBreath=.5+.5*sin(clock*1.45-eyePoint.x*3.6+eyePoint.y*2.2);
    rgb+=relief*(pearl*(.26+.08*scaleBreath)+.052*scaleBreath*(.35+.65*facing))*vec3(1.04,.92,.84);
    rgb+=vec3(.96,.85,.77)*ribbon*(.025+.136*brightness)*smoothstep(-.10,.12,y);
    rgb+=.044*vec3(shimmer,-warp,-shimmer)*smoothstep(.17,.69,brightness);
    if(fin){
        float striation=sin(73.*chart.y-42.*chart.x+3.*sin(12.*chart.x+stroke));
        rgb+=vec3(.073,.078,.099)*(.45+.55*striation)*ribbon;
        rgb=mix(rgb,vec3(.22,.56,.92),.052+.13*rim);
    }
    if(material==10){
        vec2 v=tissue.zw-vec2(.174,-.068);
        float dist=length(v);
        float angle=atan(v.y,v.x);
        float radial=angle-.15*smoothstep(.14,.41,dist)*sin(angle*2.3);
        float rib=86.*radial+1.07*sin(12.*radial)+.25*sin(24.*dist+radial);
        float strength=(1.-smoothstep(1.4,3.4,fwidth(rib)))*smoothstep(.126,.214,dist);
        float keel=pow(.5+.5*cos(rib),9.)-.33*pow(.5+.5*cos(rib-1.28),4.);
        float flex=.54+.46*cos(clock*2.6-16.*dist+5.*radial);
        rgb+=vec3(1.,.831,.615)*strength*keel*(.082+.098*flex);
        float sheen=.5+.5*cos(stroke-5.5*tissue.x+1.4*tissue.y);
        rgb+=vec3(.086,.063,.021)*sheen*sheen*brightness;
        coverage=.99-.087*smoothstep(.17,.78,tissue.x)-.12*smoothstep(.69,1.,tissue.x);
    }
    if(material==4){
        vec2 eyeCenter=vec2(.1580,.1972);
        vec2 eye=(chart-eyeCenter)*vec2(1.,.393);
        float eyeMask=1.-smoothstep(.0072,.0138,length(eye));
        float sx=sin(clock*.82+.42*sin(clock*.38));
        float sy=cos(clock*.64+.38*sin(clock*.44+1.1));
        vec2 glance=vec2(sign(sx)*pow(abs(sx),.66),sign(sy)*pow(abs(sy),.72)*.78);
        vec2 lookShift=glance*(.00125+.00095*closeLook)*eyeMask;
        vec3 eyeDye=texture(pigment,chart-lookShift/vec2(1.,.393),-.43).rgb;
        float glint=shine(eye-lookShift*.62+vec2(.0042,.0048),740.)
                  +.38*shine(eye-lookShift*.40-vec2(.0034,.0028),1140.);
        rgb=eyeDye*.92+vec3(.94,.99,1.)*glint;
    }
    if(material==3){
        float tip=smoothstep(.12,.92,tissue.x);
        float rootBlend=1.-smoothstep(0.,.42,tissue.x);
        vec3 lipRoot=mix(vec3(.97,.56,.34),vec3(.98,.78,.72),.28+.24*smoothstep(-.2,.7,bevel.y));
        vec3 tipGold=vec3(1.,.74,.42);
        vec3 base=mix(lipRoot,tipGold,tip);
        float cylLight=.70+.32*max(0.,dot(bevel,light))+.18*smoothstep(-.5,.7,bevel.y);
        float underWater=1.-smoothstep(-.75,.15,bevel.y);
        rgb=base*cylLight;
        rgb=mix(rgb,rgb*vec3(.78,.86,1.06),underWater*.26);
        rgb+=vec3(1.,.90,.80)*(.38*pow(gleam,24.)+.28*pearl+.22*rim);
        rgb+=vec3(1.,.80,.84)*rootBlend*(.16*rim+.10*shimmer);
        coverage=1.-.10*smoothstep(.82,1.,tissue.x);
    }
    if(material==9){
        float inset=tissue.x;
        float floorLight=smoothstep(.55,1.,tissue.y);
        float inner=1.-exp(-7.4*inset);
        vec3 enamel=mix(dye,vec3(1.,.66,.47),.72);
        vec3 lining=mix(vec3(.55,.18,.19),vec3(.87,.41,.35),floorLight);
        vec3 shade=vec3(.145,.043,.073)+vec3(.078,.016,.01)*floorLight;
        rgb=mix(enamel,lining,smoothstep(0.,.13,inset));
        rgb=mix(rgb,shade,inner*inner);
        rgb+=vec3(.36,.30,.21)*exp(-pow(abs(inset-.046)*32.,2.))*(.7+.3*shimmer);
        coverage=1.;
    }
    if(material==11){
        float t=tissue.x;
        float arc=chart.y*1056.-.4*chart.x*2688.;
        float grain=1.04*arc+9.*t+4.*sin(arc*.051+2.1*t)
                  +1.65*sin(arc*.151)+.76*sin(arc*.38+3.3*t);
        float comb=pow(.5+.5*cos(grain),2.5)*(1.-smoothstep(1.35,3.15,fwidth(grain)));
        float scatter=.72+.19*sin(.5*grain)+.09*cos(.27*grain);
        vec3 shellEdge=mix(dye,vec3(.99,.75,.45),.54);
        vec3 roll=mix(shellEdge,vec3(.56,.20,.13),smoothstep(.01,.14,t));
        roll+=vec3(.45,.36,.22)*exp(-abs(t-.046)*49.)*(.73+.26*shimmer);
        vec3 deep=vec3(.137,.038,.094);
        float root=t+.037*sin(.044*arc)+.017*cos(.21*arc);
        float recessed=smoothstep(.38,.85,root);
        vec3 lamellae=vec3(.385,.086,.099)+vec3(.24,.082,.043)*comb*scatter;
        vec3 pocket=mix(deep,lamellae,recessed*(.87+.12*shimmer));
        pocket+=vec3(.17,.056,.023)*exp(-abs(root-.84)*19.);
        pocket*=1.-.29*exp(-abs(root-.73)*22.);
        pocket+=vec3(.082,.022,.012)*exp(-abs(root-.67)*18.);
        pocket=mix(pocket,dye*.56,smoothstep(.9,1.,t));
        rgb=mix(roll,pocket,smoothstep(.07,.25,t));
        coverage=1.;
    }
    if(material==0 || material==8){
        vec2 g=chart*vec2(2688.,1056.);
        float v=max(0.,g.y-203.);
        float d=g.x-607.+v*v*(.0014+.000005*v);
        float open=respiration.z;
        vec2 edge=operculum(g);
        float flare=open*edge.y;
        float socketShadow=(1.-tissue.z)*exp(-abs(edge.x-3.)/14.);
        rgb*=1.-.50*socketShadow*flare;
        rgb+=vec3(.35,.31,.23)*flare*tissue.z*exp(-abs(edge.x-.5)/4.);
        float fade=smoothstep(184.,251.,g.y)*(1.-smoothstep(343.,420.,g.y));
        float slit=exp(-abs(d-4.)/(2.6+6.*open))*fade;
        rgb*=1.-slit*(.09+.42*open);
        rgb+=vec3(.30,.21,.14)*fade*open*exp(-abs(d+5.)/4.5);
        float bottom=tissue.y;
        float mass=smoothstep(.17,.77,bottom);
        float abdominal=smoothstep(.219,.269,chart.x)*(1.-smoothstep(.391,.457,chart.x))*smoothstep(.51,.91,bottom);
        float socket=smoothstep(587.,613.,g.x)*(1.-smoothstep(641.,685.,g.x));
        socket*=smoothstep(488.,506.,g.y+.25*(g.x-627.));
        abdominal=max(abdominal,socket);
        vec3 ochre=vec3(.978,.586,.292) + .092*shimmer + .115*ribbon + .10*rim;
        rgb=mix(rgb,ochre,abdominal*.93);
        float guard=smoothstep(.48,.535,chart.x)*smoothstep(.66,.74,chart.y);
        rgb=mix(rgb,ochre,guard*(1.-smoothstep(.075,.45,dye.r))*.94);
        rgb=mix(rgb,rgb*vec3(1.065,.82,.62)+vec3(.053,.02,0.),.69*mass);
    }
    if(fin){
        float warmth=smoothstep(.21,.87,chart.y);
        rgb*=vec3(1.03,.987,.959)-warmth*vec3(-.036,.056,.11);
        float translucence=.09*(1.-smoothstep(.07,.28,brightness));
        rgb=mix(rgb,vec3(.11,.49,.94),translucence);
        if(material==6 || material==7){
            if(material==6){
                float root=1.-smoothstep(.02,.13,tissue.x);
                rgb=mix(rgb,vec3(1.,.71,.50)+.10*shimmer,root*.6);
            }
            rgb*=.90+.156*smoothstep(0.,.4,tissue.x);
            coverage*=smoothstep(.0,material==7?.153:.048,tissue.x);
        }
    }
    rgb=mix(vec3(intensity(rgb)),rgb,1.063);
    rgb*=.875+.125*smoothstep(-.95,.5,bevel.y);
    float skim=pow(.5+.5*cos(32.*x+12.*y+2.6*warp+clock*1.27),17.);
    rgb+=vec3(.175,.125,.083)*skim*(1.-rim)*smoothstep(.15,.8,brightness);
    vec2 pixel=gl_FragCoord.xy/screen.xy;
    float origin=beamOrigin(pixel.x,1.-pixel.y,screen.z,screen.x/screen.y);
    vec3 flux=texture(irradiance,vec2(origin,.5)).rgb;
    float column=(flux.r+.48*flux.g+.23*flux.b)*(.41+.59*sunPool(origin,clock))*(1.-smoothstep(.933,1.,origin));
    float incident=max(.0,bevel.y*.68+bevel.z*.42);
    float cavityAtten=material==11?.16*(1.-smoothstep(.04,.18,tissue.x)):material==9?(1.-smoothstep(.02,.35,tissue.x))*.18:1.;
    rgb+=vec3(1.,.777,.649)*column*incident*(.074+.096*brightness)*cavityAtten;
    rgb=mix(rgb,vec3(.008,.28,.65),depth*.078);
    vec3 excess=max(rgb-.855,vec3(0.));
    rgb=min(rgb,vec3(.855))+excess/(1.+5.35*excess);
    color=vec4(rgb,coverage);
}
`,Mt=`#version 300 es
uniform float clock,aspect,pxScale;
out float gain;
out float sizeClass;
float random(float a){return fract(sin(a*39.43)*5483.41);}
void main(){
    float id=float(gl_VertexID)+3.5;
    float seed=random(id);
    float t=clock*(.013+.016*seed);
    float y=fract(random(id+123.91)+t);
    float x=fract(random(id+32.3)+.012*sin(t*4.+y*9.+id)+.002*sin(t*16.+id));
    float twinkle=pow(.5+.5*sin(clock*(1.45+seed)+id*17.),5.);
    gain=(.28+.72*twinkle)*smoothstep(.0,.10,y)*(1.-smoothstep(.773,.84,y));
    sizeClass=seed;
    gl_Position=vec4(vec2(x,y)*2.-1.,.87,1.);
    gl_PointSize=pxScale*(2.4+seed*1.6+pow(seed,10.)*(5.+twinkle*10.));
}
`,kt=`#version 300 es
precision highp float;
in float gain,sizeClass;
out vec4 color;
void main(){
    vec2 a=gl_PointCoord-.5;
    float halo=exp(-dot(a,a)*28.);
    vec2 d=abs(mat2(.78,.625,-.625,.78)*a);
    float spike=exp(-min(d.x,d.y)*66.-length(d)*7.);
    color=vec4(vec3(.98,.81,.81)*gain*(halo+spike*sizeClass),1.);
}
`;var Ht=`#version 300 es
layout(location=0) in vec4 source;   // screen xy, release time, lifespan
layout(location=1) in vec4 flow;     // launch velocity xy, buoyancy, eddy radius
layout(location=2) in vec4 bubble;   // diameter, phase, spin, transmission
uniform vec3 frame;                  // seconds, aspect, framebuffer width
out vec4 shape;
out vec2 sway;
void main(){
    float t=frame.x-source.z;
    if(t<0. || t>=source.w) {
        gl_Position=vec4(2.,2.,0.,1.);
        gl_PointSize=1.;
        return;
    }
    float a=bubble.y, phase=a+t*bubble.z;
    bool oral=bubble.w>1.;
    float drag=1.-exp(-t*2.55);
    float lift=t-.31*(1.-exp(-3.2258*t));
    vec2 jet=flow.xy*(drag/2.55);
    vec2 curl=vec2(sin(phase),cos(phase))*(flow.w*drag);
    curl.x+=sin(t*3.1+a)*.005*lift;
    vec2 p=source.xy+(jet+curl+vec2(.009*sin(a)*t,flow.z*lift))*vec2(1.,frame.y);
    gl_Position=vec4(p*2.-1.,.8,1.);
    float opacity=smoothstep(0.,.115,t)*(1.-smoothstep(.57,1.,t/source.w));
    opacity*=1.-smoothstep(.72,.806,p.y);
    float diameter=bubble.x*frame.z*(.80+.2*drag+.051*lift);
    if(oral){
        diameter*=.43+.57*smoothstep(0.,.15,t);
        opacity=smoothstep(.0,.045,t)*(1.-smoothstep(.63,1.,t/source.w))*(1.-smoothstep(.735,.827,p.y));
    }
    float size=max(1.18,diameter);
    float pulse=sin(phase*1.63+.23*sin(phase*.68));
    float tilt=.21*sin(phase+.6)+.061*pulse;
    sway=vec2(cos(tilt),sin(tilt));
    gl_PointSize=ceil(1.68*size);
    shape=vec4(size,gl_PointSize/size,pulse,(oral?-.98:bubble.w)*opacity*min(1.,diameter/1.08));
}
`,$t=`#version 300 es
precision highp float;
in vec4 shape;
in vec2 sway;
out vec4 color;
void main(){
    vec2 q=(2.*gl_PointCoord-1.)*shape.y;
    q=mat2(sway.x,sway.y,-sway.y,sway.x)*q;
    float size=shape.x, pulse=shape.z;
    if(shape.w<0.){
        q.y/=.89+.076*pulse;
        q.x+=.039*pulse*q.y*q.y;
        float r=length(q),aa=1.14/size;
        float rim=smoothstep(.69-aa,.94,r);
        float edge=1.-smoothstep(1.-aa,1.+aa,r);
        float crown=exp(-pow(abs(r-.79)*7.5,2.))*smoothstep(.06,.73,-q.y);
        float pearl=exp(-29.*dot(q+vec2(.30,.56),q+vec2(.30,.56)));
        float tiny=exp(-95.*dot(q-vec2(.48,.43),q-vec2(.48,.43)));
        float floorGlow=exp(-pow(abs(r-.844)*10.,2.))*smoothstep(.23,.82,q.y);
        vec3 rgb=mix(vec3(.004,.14,.32),vec3(.46,.86,1.),rim);
        rgb+=vec3(.88,.84,.84)*(crown*.99+pearl+tiny)+vec3(.86,.47,.29)*floorGlow;
        float opacity=edge*min(1.,.11+.59*rim+.60*crown+.78*pearl+.62*tiny+.50*floorGlow);
        color=vec4(rgb,-shape.w*opacity);
        return;
    }
    if(size<4.5){
        q.y*=1.14;
        float r2=dot(q,q);
        float weight=exp(-1.65*r2);
        vec3 pearl=mix(vec3(.60,.84,1.),vec3(1.,.95,.88),.54+.44*pulse);
        color=vec4(pearl,weight*shape.w*(.70+.24*pulse));
        return;
    }
    q.y/=.69-.103*smoothstep(5.,35.,size)+.064*pulse;
    q.y+=.087-.21*q.x*q.x+.043*pulse*q.x;
    float radial=length(q);
    float aa=1.28/size;
    float silhouette=1.-smoothstep(1.-aa,1.+aa,radial);
    float edge=smoothstep(.81-aa,.995,radial);
    float cap=1.-smoothstep(-.58,.21,q.y+.17*q.x*q.x-.063*pulse);
    vec2 h=q-vec2(.21+.15*pulse,-.61);
    float glint=exp(-dot(h,h)*6.7);
    float flame=exp(-5.4*dot(q+vec2(.62,.086),q+vec2(.62,.086)));
    float caustic=exp(-17.*abs(radial-.803))*(.23+.77*smoothstep(.12,.68,q.y));
    vec3 tint=mix(vec3(.035,.094,.38),vec3(.57,.81,1.),cap);
    tint+=vec3(.75,.79,.86)*glint+.27*edge+vec3(.29,.58,.91)*caustic;
    tint=mix(tint,vec3(1.,.46,.47),.87*flame);
    tint+=vec3(.48,.41,.33)*cap*cap;
    float opacity=silhouette*min(1.,.26+.54*cap+.64*edge+.56*flame+.7*glint);
    float halo=exp(-dot(h,h)*2.)*(.18+.08*pulse)*(1.-silhouette);
    color=vec4(mix(tint,vec3(.87,.95,1.),1.-silhouette),(opacity+halo)*shape.w);
}
`;function Tt(e,p,o=!1){let r=p(e,Ht,$t),t=o?1200:2048,g=12,i=new Float32Array(t*g),d=e.createVertexArray(),a=e.createBuffer();e.bindVertexArray(d),e.bindBuffer(e.ARRAY_BUFFER,a),e.bufferData(e.ARRAY_BUFFER,i.byteLength,e.DYNAMIC_DRAW);for(let U=0;U<3;U++)e.enableVertexAttribArray(U),e.vertexAttribPointer(U,4,e.FLOAT,!1,g*4,16*U);e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,null);let c=0,x=0,P=11811,n=()=>(P=Math.imul(P,1664525)+1013904223>>>0)/4294967296,R=(U,S,v)=>U+(S-U)*v,_=1/38,y=-1,E=0,B=0,m=0,f=0,M=0,T=0,D=0,h=0,s=0,l=0;function L(U,S,v,b,w,k,O,F,N){let C=1-w*w,I=Math.sin(k-.13),X=.26+.74*I*I,Y=F*(.72+.28*X),G=n()<.5?-1:1,Z=(.034+.025*n())*b*(1+.65*N),$=w*b,V=(n()<.17?.032:-.033)+.018*Math.cos(k-1.21)+.021*(n()-.5),u=S+.004*$-.007*b*G,A=v+V*b*O,H=Math.floor((3+n()*4+X*5+C*8)*F),K=N>.08?Math.floor((o?4:8)*N):0,te=H+K,ce=Math.max(.48,Math.min(1.14,b/.85))/2560,re=n()<(.035+.044*X+.12*N)*F,de=n()<.24+.18*N;for(let ae=0;ae<te;ae++){let ee=c*g,ne=ae>=H,Ne=!ne&&ae===0&&re,Ue=ne&&ae%3===0,Ae=Ne?22+n()*20:Ue?15+n()*16:ne?2+2.4*n():ae===1&&de?6+n()*10:1.1+4*n()**2.8,We=Ae/42,ue=Z*(n()+n()-.96),fe=(n()-.5)*1.55+(w>=0?0:Math.PI),Me=ne?(.22+.48*n())*N*b:0,De=Math.cos(fe)*Me,ge=Math.sin(fe)*Me*.65;i[ee++]=u+ue*.66,i[ee++]=A+O*(Z*(n()+n()-1)+(ne?(n()-.5)*.08*b:0)),i[ee++]=U+n()*_,i[ee++]=ne?1.55+n()*1.35:1.95+n()*1.45+.55*C,i[ee++]=(.16+.18*n())*$*Y+.14*h+ue*2+De,i[ee++]=.19*s+b*(.078*(n()-.55)+.055*I*w)+ge,i[ee++]=(.018+.021*n()+We*.094+.061*C)*b,i[ee++]=b*(.004+.017*n()+.009*C+.012*N),i[ee++]=Ae*ce,i[ee++]=k+n()*3.9,i[ee++]=G*(2.25+n()*2.77),i[ee]=Ne||Ue?.9+n()*.1:ne?.72+n()*.22:.54+n()*.42,c=(c+1)%t}return te}function z(U,S,v){let{x:b,y:w,scale:k,dirX:O,dirY:F,index:N}=S,C=[.009,.016,.0115,.0054,.008][N]*(.88+.22*n()),I=Math.min(1.16,k,.99/Math.min(1.8,v)+.53),X=c*g;i[X++]=b,i[X++]=w,i[X++]=U,i[X++]=2.95+n();let Y=(.123+.052*n())*I;return i[X++]=O*Y+(n()-.5)*.016,i[X++]=Y*(F+.21*n()),i[X++]=(.069+C*4.2)*I,i[X++]=.004+.004*n(),i[X++]=C*Math.min(1.85,k),i[X++]=n()*6.283,i[X++]=(n()<.5?-1:1)*(2.6+n()*2.35),i[X]=2,c=(c+1)%t,1}return function(S,v,b,w=1,k=0,O=null){if(!v||w<=0){y=S,l=0,x=c=0;return}let{x:F,y:N,scale:C,yaw:I,stroke:X}=v,Y=Math.cos(I),G=S-y,Z=y<0||l===0||G<0||G>.23||Math.abs(b-D)>.02||Math.abs(F-B)>.24||Math.abs(N-m)>.28;if(Z){let V=y>=0&&!l?0:1.65;E=S-V,c=x=0,h=s=0,P=11811,B=F+V*.062*C*Y,m=N,M=C,T=X-V*3.62,f=Y,y=E}else if(G>0){let V=1-Math.exp(-G*12);h=R(h,Math.max(-.45,Math.min(.45,(F-B)/G)),V),s=R(s,Math.max(-.3,Math.min(.3,(N-m)/b/G)),V)}let $=c,W=0;for(;E<=S;){let V=S>y?(E-y)/(S-y):1,u=R(B,F,V);u>=-.14&&u<=1.14&&(W+=L(E,u,R(m,N,V),R(M,C,V),R(f,Y,V),R(T,X,V),b,Z?w:R(l,w,V),k)),E+=_}if(O&&O.count>0&&(W+=z(S,O,b)),l=w,D=b,y=S,B=F,m=N,M=C,f=Y,T=X,x=Math.min(t,x+W),W){e.bindBuffer(e.ARRAY_BUFFER,a);let V=Math.min(t-$,W);e.bufferSubData(e.ARRAY_BUFFER,$*g*4,i,$*g,V*g),W>V&&e.bufferSubData(e.ARRAY_BUFFER,0,i,0,Math.min(t,W-V)*g),e.bindBuffer(e.ARRAY_BUFFER,null)}e.bindVertexArray(d),e.useProgram(r.program),e.uniform3f(r.frame,S,b,e.drawingBufferWidth),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.drawArrays(e.POINTS,0,x),e.blendFunc(e.ONE,e.ONE),e.disable(e.BLEND),e.bindVertexArray(null)}}var Ce=[67,65,51,68],Zt=new Set([22050618,144953630,364823692,1850492048,3015784611,731165144,2292478681,919341369,2511600044]);function Jt(e){let p=2166136261;for(let o=0;o<e.length;o++)p^=e.charCodeAt(o),p=Math.imul(p,16777619)>>>0;return p>>>0}function Je(){if(location.protocol==="file:")throw Error("Unauthorized local copy");let e=(location.hostname||"").toLowerCase();if(!Zt.has(Jt(e)))throw Error("Unauthorized domain");if(window.parent!==window)try{if(window.parent.location.origin!==location.origin)throw Error("Unauthorized frame")}catch{throw Error("Unauthorized frame")}}function Ke(e,p){let o=new Uint8Array(e);if(o.length<12||o[0]!==Ce[0]||o[1]!==Ce[1]||o[2]!==Ce[2]||o[3]!==Ce[3])return e;Je();let r=o[5];if(p&&r!==p)throw Error("Asset signature mismatch");let t=(o[8]|o[9]<<8|o[10]<<16|o[11]<<24)>>>0,g=(17371<<16|42076)>>>0,i=(t^g^Math.imul(r,2654435761))>>>0;i||(i=610839777);let d=new Uint8Array(o.length-12),a=0,c=d.length;for(;a<c;)i^=i<<13>>>0,i^=i>>>17,i^=i<<5>>>0,i>>>=0,d[a]=o[12+a]^i&255,a+1<c&&(d[a+1]=o[13+a]^i>>>8&255),a+2<c&&(d[a+2]=o[14+a]^i>>>16&255),a+3<c&&(d[a+3]=o[15+a]^i>>>24&255),a+=4;return d.buffer}async function Ve(e,p,o,r="image/webp"){let t=await e(p),g=Ke(t,o),i=new Uint8Array(g),d=new Blob([i],{type:r}),a=URL.createObjectURL(d);try{let c=new Image;if(c.decoding="async",await new Promise((x,P)=>{let n=setTimeout(()=>P(Error("Image timeout")),15e3),R=()=>{clearTimeout(n),x()},_=()=>{clearTimeout(n),P(Error("Image failed"))};c.addEventListener("load",R,{once:!0}),c.addEventListener("error",_,{once:!0}),c.src=a,c.complete&&c.naturalWidth>0&&R()}),typeof c.decode=="function"&&await Promise.race([c.decode().catch(()=>{}),new Promise(x=>setTimeout(x,1200))]),!c.naturalWidth)throw Error("Empty texture");return c}finally{URL.revokeObjectURL(a),i.fill(0)}}var Kt=[[[.09,296,118,10],[.195,320,99,370,98,383,159,65],[.286,391,197,327,225,306,267,61],[.368,284,317,384,267,435,253,47],[.471,478,241,557,185,565,226,44],[.538,581,254,510,260,454,306,21],[.588,431,325,405,345,376,356,5]],[[.612,336,378,5],[.691,256,413,314,483,336,500,37],[.745,355,468,373,449,387,437,17]],[[.742,356,384,6],[.795,386,367,412,419,410,446,32],[.849,405,470,399,483,408,529,12]],[[.837,419,348,5],[.894,484,330,509,375,468,415,41],[.935,445,441,425,480,409,514,10]],[[.92,534,358,4],[.981,578,305,605,365,570,408,41],[1.045,540,452,534,476,507,510,31]],[[1.012,417,444,17],[1.067,458,416,537,407,574,380,20]],[[1.086,174,567,4],[1.164,112,583,84,588,112,626,56],[1.232,130,652,243,596,310,568,31],[1.311,396,541,500,512,636,508,29],[1.417,721,502,759,529,752,550,48]],[[1.388,530,506,30],[1.503,483,540,297,656,264,702,8]],[[1.495,264,698,10],[1.565,286,682,433,592,395,686,43],[1.665,377,747,336,818,311,835,48],[1.736,234,785,301,720,360,698,23]],[[1.706,436,653,5],[1.775,457,643,551,605,565,605,14]],[[1.764,488,564,5],[1.826,556,522,593,550,567,602,44],[1.908,558,649,607,674,640,710,35],[1.98,599,731,485,775,468,745,50],[2.039,453,716,532,700,543,648,11]],[[2.055,433,837,9],[2.114,467,805,551,867,482,886,33],[2.168,444,894,417,905,400,901,7]],[[2.156,420,948,9],[2.225,442,987,481,932,532,945,29],[2.252,528,974,499,980,472,998,11]],[[2.229,267,922,5],[2.303,304,864,332,930,320,981,33]],[[2.31,196,986,4],[2.391,237,1036,360,974,343,1027,47],[2.481,331,1098,269,1125,278,1155,37],[2.511,297,1156,345,1102,377,1059,5]],[[2.51,373,1012,13],[2.612,400,1050,510,939,614,986,23]],[[2.573,554,741,16],[2.731,581,773,568,1108,538,1162,24]],[[2.683,587,973,9],[2.796,642,1054,685,1122,654,1170,73],[2.912,627,1218,476,1258,488,1150,42]],[[2.881,430,1100,11],[2.97,436,1023,545,981,508,1078,37],[3.067,493,1113,461,1092,442,1125,28]],[[3.023,508,1058,17],[3.168,483,1158,358,1298,245,1280,38],[3.333,161,1277,102,1208,80,1142,12],[3.417,69,1119,58,1102,24,1109,3]]];function Qt(){let o=new Float32Array(273568).fill(1e5),r=new Uint8Array(412*664*4);for(let t of Kt){let[g,i,d,a]=t[0];for(let c=1;c<t.length;c++){let[x,P,n,R,_,y,E,B]=t[c],m=Math.ceil((Math.hypot(i-P,d-n)+Math.hypot(P-R,n-_)+Math.hypot(R-y,_-E))/9),f=i,M=d,T=a;for(let D=1;D<=m;D++){let h=D/m,s=1-h,l=s*s*s*i+3*s*h*(s*P+h*R)+h*h*h*y,L=s*s*s*d+3*s*h*(s*n+h*_)+h*h*h*E,z=a+(B-a)*h,U=l-f,S=L-M,v=Math.max(.001,Math.hypot(U,S)),b=1.6*Math.max(T,z)+19,w=Math.max(0,Math.floor((Math.min(f,l)-b)/2)),k=Math.min(412,(Math.max(f,l)+b)*.5),O=Math.max(0,Math.floor((Math.min(M,L)-b-40)/2)),F=Math.min(664,(Math.max(M,L)+b-40)*.5);for(let N=O;N<F;N++){let C=2*N+41-M;for(let I=w;I<k;I++){let X=2*I+1-f,Y=Math.max(0,Math.min(1,(X*U+C*S)/(v*v))),G=X-Y*U,Z=C-Y*S,$=T+(z-T)*Y,W=(G*G+Z*Z)/(($+5)*($+5)),V=N*412+I,u=g+(x-g)*(D-1+Y)/m,A=W+.65*u;if(A>=o[V])continue;o[V]=A;let H=(Z*U-G*S)/(v*($+5)),K=u+Math.min(.087,.041*W)+.011*H;r[4*V]=Math.round(Math.min(1,Math.max(0,K/3.66))*255),r[4*V+1]=Math.round(127+Math.min(127,Math.max(-127,H*68))),r[4*V+2]=Math.min(255,Math.round(3.2*$)),r[4*V+3]=255}}f=l,M=L,T=z}g=x,i=y,d=E,a=B}}return{w:412,h:664,map:r}}var eo=`#version 300 es
uniform vec4 layoutBox;
out vec2 uv;
void main(){
    vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
    uv=vec2(corner.x,1.-corner.y);
    gl_Position=vec4((layoutBox.xy+(corner-.5)*layoutBox.zw)*2.-1.,0.,1.);
}`,to=`#version 300 es
precision highp float;
uniform sampler2D copybook;
uniform sampler2D marks;
uniform float elapsed;
in vec2 uv;
out vec4 color;
float grain(vec2 p){
    vec3 v=fract(p.xyx * vec3(.1031,.103,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
}
void main(){
    vec2 p=(uv-.5)*vec2(.75,1.);
    float seed=grain(floor(uv*vec2(992.,1570.)));
    float eddy=sin(34.*p.x+26.*p.y+2.5*sin(p.x*27.));
    float front=elapsed-4.22-length(p)*1.5-.031*eddy;
    float surge=smoothstep(-.05,.29,front);
    vec2 flow=vec2(-p.y,p.x)*.24 + p*.19;
    vec2 at=uv-surge*(flow+.014*vec2(eddy,sin(48.*p.y+2.*eddy)));
    vec4 stroke=textureLod(marks,at,0.);
    vec4 overlap=textureLod(marks,at,2.7);
    float contact=mix(stroke.x,overlap.x/max(overlap.a,.002),.92);
    float dry=sin(132.*stroke.y+23.*stroke.x)+.7*sin(295.*stroke.y+28.*stroke.x);
    float when=3.66*contact+.018*dry+.020*(seed-.5);
    float age=elapsed-when;
    float edge=.030+min(.102,2.3*fwidth(3.66*contact));
    float wet=smoothstep(-edge,edge,age);
    float scatter=1.-smoothstep(.018,.246,front+.13*(seed-.5));
    float alpha=stroke.a*scatter*wet;
    vec3 ink=texture(copybook,at,-.46).rgb;
    vec3 halo=texture(copybook,at,2.2).rgb;
    float peak=max(ink.r,max(ink.g,ink.b));
    float gleam=exp(-abs(age-.016)*17.)*(.75+.5*stroke.b)*(1.-.77*peak)+.59*surge;
    float light=max(halo.r,max(halo.g,halo.b));
    vec3 col=max(ink-vec3(.009),vec3(0.));
    col+=gleam*(ink*.51+vec3(1.,.76,.44)*light*.55);
    col+=max(ink-halo,vec3(0.))*.12;
    color=vec4(col*alpha,min(1.,peak*1.2+light*.70)*alpha);
}`;async function At(e,p,o,r){var y;let t=null,g=r?Ve(r,"./a3.dat?v=6cd61bce96f3",3).then(E=>(t=E,!0),()=>!1):new Promise(E=>{let B=new Image;B.fetchPriority="high",B.src="./a3.dat?v=6cd61bce96f3",t=B,B.decode().then(()=>E(!0),()=>E(!1))}),i=null,d=!1,a=p(e,eo,to),{w:c,h:x,map:P}=Qt(),n;if(parent!==window&&location.origin!=="null")try{n=(y=parent.document.getElementById("ink-preview"))==null?void 0:y.textContent}catch{}if(n){let E,B=new Promise(f=>{E=setTimeout(()=>f(!1),Math.max(0,7950-parent.performance.now()))}),m=await Promise.race([g,B]);clearTimeout(E),m&&t?i=t:(i=new Image,i.src="data:image/webp;base64,"+n,await i.decode(),g.then(f=>{f&&t&&(d=!0)}))}else{if(!await g||!t)throw Error("Ink texture unavailable");i=t}e.activeTexture(e.TEXTURE0);let R=o(e,i,!0),_=e.createTexture();return e.bindTexture(e.TEXTURE_2D,_),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,c,x,0,e.RGBA,e.UNSIGNED_BYTE,P),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),{image:i,draw(E,B){E<.06||E>5.49||(e.useProgram(a.program),e.bindVertexArray(null),e.disable(e.DEPTH_TEST),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,_),e.uniform1i(a.marks,1),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,R),d&&(e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t),e.generateMipmap(e.TEXTURE_2D),d=!1),e.uniform1i(a.copybook,0),e.uniform4fv(a.layoutBox,B),e.uniform1f(a.elapsed,E),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.disable(e.BLEND),e.blendFunc(e.ONE,e.ONE))}}}var oo=`#version 300 es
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
vec2 current(vec2 p, vec2 impulse, vec2 core, float side, float age) {
    float push=1.-exp(-age*2.05);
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
    float fold=sin(10.*q.y+sin(17.*q.x));
    float side=sign(q.x+.11*fold+.025);
    float band=sin(8.*q.x-15.*q.y+1.6*fold);
    vec2 core=vec2(.397*side,.09*side);
    float spray=seed.z*seed.z;
    vec2 impulse=vec2(.34*side+.15*band+.064,.45*q.y+.14*fold);
    impulse*=.8+.55*seed.y;
    impulse+=spin(6.283185*seed.x)*vec2(.025+.245*spray,0.);
    float fade=smoothstep(.0,.092,age)*(1.-smoothstep(.25*life,life,age));
    fade*=1.-smoothstep(7.38,8.72,seconds);
    float glint=pow(.5+.5*cos(9.*age+seed.y*41.),9.);
    float luminance=max(pigment.r,max(pigment.g,pigment.b));
    vec3 spectrum=mix(vec3(.24,.72,1.),vec3(1.,.61,.135),smoothstep(-.47,.33,band+.67*fold+.58*(seed.z-.5)));
    vec3 dye=pigment/max(luminance,.12);
    radiance=mix(dye,spectrum,.52)*sqrt(luminance)*fade*(1.28+.44*smoothstep(.05,.6,age));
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
`,ao=`#version 300 es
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
`;function ro(e,p){let o=document.createElement("canvas"),r=o.width=Math.min(e.naturalWidth,896),t=o.height=Math.round(r*e.naturalHeight/e.naturalWidth),g=o.getContext("2d",{willReadFrequently:!0});g.drawImage(e,0,0,r,t);let i=g.getImageData(0,0,r,t).data;o.width=o.height=1;let d=1104572,a=()=>(d=Math.imul(1664525,d)+1013904223>>>0)/4294967296,c=new Float32Array(p*9),x=0;for(let P=0;x<p&&P<p*64;P++){let n=a(),R=a(),_=4*(Math.floor(n*r)+r*Math.floor(R*t)),y=i[_],E=i[_+1],B=i[_+2],m=Math.max(y,E,B)*i[_+3]/255;if(m<32||m<a()*200)continue;let f=x++*9;c[f]=n,c[f+1]=1-R,c[f+2]=y/255,c[f+3]=E/255,c[f+4]=B/255;for(let M=5;M<9;M++)c[f+M]=a()}return c.subarray(0,x*9)}function Rt(e,p,o,r=!1){let t=p(e,oo,ao),g=r||e.canvas.clientWidth<700,i=ro(o,g?14500:41500),d=i.length/9,a=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,a),e.bufferData(e.ARRAY_BUFFER,i,e.STATIC_DRAW);function c(n){let R=e.createVertexArray();e.bindVertexArray(R);for(let[_,y,E]of[[0,2,0],[1,3,8],[2,4,20]])e.enableVertexAttribArray(_),e.vertexAttribPointer(_,y,e.FLOAT,!1,36,E),e.vertexAttribDivisor(_,n);return R}let x=c(0),P=c(1);return e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,null),function(R,_){if(R<4.22||R>=8.72||!d)return;let y=e.isEnabled(e.DEPTH_TEST);e.disable(e.DEPTH_TEST),e.enable(e.BLEND),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE),e.useProgram(t.program),e.uniform4fv(t.rect,_),e.uniform2f(t.viewport,e.drawingBufferWidth,e.drawingBufferHeight),e.uniform1f(t.seconds,R),e.uniform1i(t.filament,0),e.bindVertexArray(x),e.drawArrays(e.POINTS,0,d),e.uniform1i(t.filament,1),e.bindVertexArray(P),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,10,Math.floor(d*.057)),e.bindVertexArray(null),e.blendFunc(e.ONE,e.ONE),e.disable(e.BLEND),y&&e.enable(e.DEPTH_TEST)}}var j=document.querySelector("canvas"),Te=document.querySelector("button"),Ie=document.querySelector("#replay"),xe=document.querySelector("#detail"),Fe=document.querySelector("#zoomPanel"),ke=document.querySelector("#zoomRange"),he=document.querySelector("#zoomReadout"),tt=document.querySelector("output"),Le=matchMedia("(prefers-reduced-motion: reduce)"),it=new URLSearchParams(location.search),zt=it.get("hero")==="1",ie=window.parent!==window&&it.has("embed"),_t=!ie&&!zt&&it.get("shot")==="profile"?17.85:0,le=ie;function ye(e,p={}){ie&&window.parent.postMessage({type:"arowana:"+e,...p},location.origin)}ie&&document.documentElement.classList.add("embedded");var J=Le.matches,be=0,me=!1,se=Math.PI*2,oe=[[0,.2,.415,.95,.03,.022,.04],[1.2,.19,.465,.78,.235,.052,.11],[2.4,.29,.465,.81,.435,.035,.04],[3.6,.52,.435,.9,.498,-.02,-.03],[4.4,1.06,.39,.88,.52,-.022,-.05],[4.9,1.46,.26,.82,.705,.02,-.06],[5.4,1.34,.1,1.02,.935,-.18,-.03],[6.3,1.25,.05,1.11,.968,-.22,-.02],[8.2,1.135,.045,1.13,.982,-.23,-.01],[10,.74,.34,.92,1.002,-.035,-.02],[12.2,.25,.48,.66,1.14,.078,.09],[14.2,.3,.42,.8,1.375,.052,.05],[16.2,.68,.385,.97,1.49,-.024,-.03],[18,1.2,.38,.88,1.535,-.018,-.06],[18.6,1.44,.41,.78,1.69,.042,-.07],[19.3,1.15,.43,.86,1.905,.046,-.04],[21.4,.64,.415,.99,1.99,.026,-.02],[22.9,.34,.415,1,2.012,.022,.02],[24,.2,.415,.95,2.03,.022,.04]],ot=Math.round(oe[oe.length-1][4]-oe[0][4]);function no(e){let p=(e%24+24)%24,o=oe.findIndex(n=>n[0]>p)-1,r=oe[o],t=oe[o+1],g=o===0?oe[oe.length-2]:oe[o-1],i=o===oe.length-2?oe[1]:oe[o+2],d=g[0]-(o===0?24:0),a=i[0]+(o===oe.length-2?24:0),c=t[0]-r[0],x=(p-r[0])/c,P=[];for(let n=1;n<r.length;++n){let R=g[n]-(o===0&&n===4?ot:0),_=i[n]+(o===oe.length-2&&n===4?ot:0),y=(t[n]-R)*c/(t[0]-d),E=(_-r[n])*c/(a-r[0]);P.push(r[n]+(t[n]-r[n])*x*x*(3-2*x)+x*(1-x)*((1-x)*y-x*E))}return P}function q(e,p,o){let r=Math.max(0,Math.min(1,(o-e)/(p-e)));return r*r*(3-2*r)}function Pt(e,p){let[o,r,t,g,i,d]=no(e),a=q(0,.82,1.38-p),c=q(.86,.5,p),x=(e%24+24)%24,P=q(5.1,6,x)*(1-q(8.4,9.6,x)),n=.94+.24*c,R=r+.03,_=.429+.54*(r-.47)-.048*c-.045*c*P,y=Math.max(t,t+(.96-t)*.38*c),E=.32*c*P,B=1.001-.028*a+(1.34+E)*c+.52*a*Math.sin(g*se)**2,m=(1.75+1.85*c)/p,f=1-P;return[.5+(o-.5)*n+.3*c*P,R+(_-R)*a,y*Math.min(B,m),g,i-.16*a*f*Math.cos(e*se/24+.2),d,y]}function io(){let e=(h,s,l)=>Math.max(s,Math.min(l,h)),p=(h,s)=>s-h-Math.round(s-h),o=null,r=null,t=null,g=0,i=0,d=1,a=1,c=-1;function x(h,s){if(!r||!o||!Number.isFinite(h)||!Number.isFinite(s))return null;let l=r,L=null,z=1/0;for(let U of l.picks){let S=nt(l.pose,U,l.time,l.stroke,l.yaw,l.pitch,l.bank,l.scale,l.x,l.y,l.aspect),v=(h-S.x)**2+((1-s-S.y)/l.aspect)**2,b=l.scale*U.radius+l.pad*1.45;v<b*b&&v<z&&(z=v,L={point:U,offsetX:S.x-h,offsetY:S.y-(1-s)})}return L}function P(h){let s=q(1.3,.56,h);return[.55-.05*s,.46-.04*s,s]}function n(h,s){let l=q(1.3,.56,h);return Math.min((.78+.14*l)*s,3.6/h,2.6)}function R(){return(t==null?void 0:t.kind)==="inspect"||(t==null?void 0:t.kind)==="grip"||d>1.08}function _(h,s,l){let L=e(Number(h)||1,.65,2.8);if(d=L,s&&(a=L),!(!o||!r)){if(l&&L<=1.08){if(s){t=null;return}M(i-g,r.aspect,r.time,0,.95);return}if((t==null?void 0:t.kind)!=="grip"){if(L>1.08){let z=r.time+4;(t==null?void 0:t.kind)!=="inspect"?t={kind:"inspect",from:o.slice(),start:r.time-(s?1:0),duration:.68,turn:o[3],pitch:e(o[4],-.46,.46),bank:e(o[5],-.52,.52),spin:0,last:r.time,autoResume:z}:t.autoResume=z}else if((t==null?void 0:t.kind)==="inspect"){if(s){t=null;return}M(i-g,r.aspect,r.time,0,.95)}}}}function y(h){if(!o||!r||(t==null?void 0:t.kind)==="grip")return;let s=d>1.08||(t==null?void 0:t.kind)==="inspect";_(s?1:1.75,h,s)}function E(h,s){if(!r||!o||!Number.isFinite(h)||!Number.isFinite(s))return!1;let l=R(),L=x(h,s);return!L&&!l?!1:(t={kind:"grip",anchor:L,from:o.slice(),start:r.time,last:r.time,u:h,v:s,x:h,y:s,tx:h,ty:s,spin:0,moved:!1},!0)}function B(h,s){(t==null?void 0:t.kind)!=="grip"||!Number.isFinite(h)||!Number.isFinite(s)||(Math.hypot(h-t.u,s-t.v)>.005&&(t.moved=!0),t.tx=e(h,0,1),t.ty=e(s,.06,.96))}function m(h){if((t==null?void 0:t.kind)!=="grip")return;let s=h?0:e(t.spin,-1.6,1.6);t.moved?(d>1.08&&(d=1),M(i-g,r.aspect,r.time,s,1.45)):d>1.08?t={kind:"inspect",from:o.slice(),start:r.time,duration:.3,turn:o[3],pitch:e(o[4],-.48,.48),bank:e(o[5],-.6,.6),spin:0,last:r.time,autoResume:r.time+4}:M(i-g,r.aspect,r.time,0,.85)}function f(h,s){if(!r||!o||!Number.isFinite(h)||!Number.isFinite(s))return;d>1.08&&(d=1);let l=e(h,.012,.988),L=e(1-s,.043,.835),z=r.aspect,U=q(.86,.5,z),S=Math.min(1.24/z,.58+.49*U),v=l-o[0],b=Math.hypot(v,(L-o[1])/z),w=-.25-.19*Math.tanh(4.6*v/S),k=e((.55-L)*.94,-.2,.43),O=[l-S*e(v*.63/S,-.42,.42),L-S*z*(.114-.48*k),S,w,k,0,.66],F=e(.76+.72*b+.76*Math.abs(p(o[3],w)),.82,1.96);t={kind:"seek",start:r.time,from:o.slice(),dest:O,target:l,level:L,duration:F}}function M(h,s,l,L,z=2.15){let U=1/0,S=0;for(let v=0;v<96;v++){let b=v*.25,w=Pt(b,s);if(w[0]<.15||w[0]>.9)continue;let k=w[0]-o[0],O=(w[1]-o[1])/s,F=k*k+O*O+1.2*p(o[3],w[3])**2+.18*(w[2]-o[2])**2+.35*Math.max(0,k*Math.cos(o[3]*se));F<U&&(S=b,U=F)}g=S-h-.34*z,t={kind:"coast",from:o.slice(),start:l,duration:z,spin:L}}function T(h,s,l){(t==null?void 0:t.kind)==="seek"&&l>t.start+t.duration+1.25&&M(h,s,l,0);let L=c>=0?e(l-c,0,.1):0;c=l,a+=(d-a)*(L?1-Math.exp(-10*L):1),i=h+g;let z=Pt(i,s),U=Math.min(3.15/s,z[2]*Math.min(1.48,a)),S=[z[0],z[1],U,z[3],z[4],z[5],e(z[6]*Math.min(1.32,a),.42,1.15)];if(!t)return o=S;let v=t,b=l-v.start,w=v.from;if(v.kind==="grip"){let I=e(l-v.last,0,.1);v.last=l;let X=1-Math.exp(-24*I);v.x+=(v.tx-v.x)*X,v.y+=(v.ty-v.y)*X;let Y=v.x-v.u,G=v.y-v.v,Z=1.25-.15*q(.85,.5,s),$=w[3]-Y*Z,W=e(($-o[3])*(1-Math.exp(-16*I)),-1.85*I,1.85*I);v.spin+=(W/Math.max(.001,I)-v.spin)*(1-Math.exp(-12*I));let V=o[3]+W,[u,A]=P(s),H=v.moved?q(0,.42,b):0,K=w[0]+(u+e(Y*.08,-.05,.05)-w[0])*H,te=w[1]+(A-e(G*.06,-.04,.04)-w[1])*H,ce=d>1.08?n(s,a):e(w[2],n(s,.95),Math.max(w[2],n(s,1.15))),re=w[2]+(ce-w[2])*q(0,.36,b),de=e(w[5]+G*1.18,-.62,.62),ae=o[5]+(de-o[5])*(1-Math.exp(-15*I)),ee=e(w[4]+G*.42*Math.cos(se*V),-.48,.48),ne=o[4]+(ee-o[4])*(1-Math.exp(-15*I));return o=[K,te,re,V,ne,ae,Math.max(w[6],.96)]}if(v.kind==="inspect"){if(v.autoResume&&l>=v.autoResume)return d>1.08&&(d=1),M(h,s,l,v.spin,1.35),o;let I=e(l-v.last,0,.1);v.last=l,v.turn+=v.spin*I,v.spin*=Math.exp(-4.2*I);let[X,Y]=P(s),G=d>1.08?n(s,a):Math.max(w[2],n(s,1)),Z=[X+.011*Math.sin(l*.62),Y+.01*Math.cos(l*.74),G,v.turn+.006*Math.sin(l*.66),v.pitch+.014*Math.sin(l*.84),v.bank+.016*Math.cos(l*.72),1.04],$=q(0,v.duration,b),W=w.map((V,u)=>V+(Z[u]-V)*$);return W[3]=$>=1?Z[3]:w[3]+(Z[3]-w[3])*$,o=W}let k=v.kind==="coast";if(k&&b>=v.duration)return t=null,o=S;let O=k?S:v.dest,F=q(0,v.duration,b),N=p(w[3],O[3]),C=w.map((I,X)=>I+(O[X]-I)*F);if(C[3]=w[3]+N*(k?F:q(0,.88*v.duration,b)),C[5]-=.13*Math.sin(F*Math.PI)*Math.sin(N*Math.PI),k){let I=b*Math.exp(-3.7*b)*(1-F);C[3]+=v.spin*I,C[0]-=.32*I*Math.cos(w[3]*se),C[1]+=.06*s*I}return o=C}function D(h,s,l,L,z,U,S,v,b,w,k,O,F){let N=t;if((N==null?void 0:N.kind)==="seek"){let C=Ft(s,z,U,S,v,b,w,k,F),I=q(.18,1,(l-N.start)/N.duration);b+=(N.target-C.x)*I,w+=(N.level-C.y)*I}if(N&&(N.kind==="grip"||N.kind==="inspect"||N.kind==="coast")){let C=N.kind==="coast"?1-q(0,1,l-N.start):q(0,.2,l-N.start),I=.807+.045*q(1.3,.5,k),X=I;for(let Y=0;Y<h.length;Y+=3){let G=nt(s,h[Y],l,L,z,U,S,v,b,w,k);X=Math.max(X,G.y-1.9*Math.max(0,-G.x,G.x-1))}w-=C*(X-I)}return r={picks:h,pose:s,time:l,stroke:L,yaw:z,pitch:U,bank:S,scale:v,x:b,y:w,aspect:k,pad:O},N&&(o[0]=b,o[1]=w),r}return{sample:T,place:D,grab:E,drag:B,release:m,seek:f,focus:y,setZoom:_,hit:(h,s)=>R()||!!x(h,s),get courseTime(){return i},get interaction(){return(t==null?void 0:t.kind)||"cruise"},get zoomValue(){return d},get angles(){return o?{x:o[0],y:o[1],scale:o[2],turn:o[3],pitch:o[4],bank:o[5]}:null},get force(){return(t==null?void 0:t.kind)==="grip"?Math.min(1,Math.abs(t.spin)*1.1):0},greeting(h){if((t==null?void 0:t.kind)==="inspect"||(t==null?void 0:t.kind)==="grip")return q(1.05,1.85,a);if((t==null?void 0:t.kind)!=="seek")return 0;let s=h-t.start-t.duration;return q(-.43,0,s)*(1-q(.58,1.24,s))},reset(){g=i=0,d=a=1,c=-1,o=r=t=null}}}var at=-.399,rt=.047,Qe=[.176,.219,.277,.32,.369];function so(e,p){let o=(e*2.05+.2*Math.sin(e*.82)+.85)/se,r=Math.floor(o),t=o-r,g=q(.005,.238,t)*(1-q(.285,.585,t)),i=q(.11,.316,t)*(1-q(.33,.69,t)),d=q(.096,.435,t)*(1-q(.435,.918,t)),a=g*(.95+.05*Math.sin(e*1.316)),c=(.042+.115*p)*a;return{cycle:r,phase:t,upper:-c*.145,lower:c*.855,gill:d,pump:i}}function Ft(e,p,o,r,t,g,i,d,a){let{upper:c,lower:x}=a,P=.5*(Math.cos(c)+Math.cos(x)),n=.5*(Math.sin(c)+Math.sin(x)),R=-.48391-at,_=.11237-rt,y=at+P*R-n*_-.0016,E=rt+n*R+P*_,B=0,m=e[0]*y+e[4]*E+e[8]*B+e[12],f=e[1]*y+e[5]*E+e[9]*B+e[13],M=e[2]*y+e[6]*E+e[10]*B+e[14],T=1.73*Math.abs(Math.sin(p))**2.1;if(T>1e-4){let L=Math.max(-.302,Math.min(m,.43)),z=-T*L,U=Math.sin(z),S=Math.cos(z),v=m-L;m=-U/T+S*v-U*M,M=(S-1)/T+U*v+S*M}let D=f*Math.cos(r)-M*Math.sin(r),h=f*Math.sin(r)+M*Math.cos(r),s=m*Math.cos(o)-D*Math.sin(o),l=1-.41*(s*Math.sin(p)+h*Math.cos(p));return{x:g+t*(s*Math.cos(p)-h*Math.sin(p))/l,y:i+t*d*(m*Math.sin(o)+D*Math.cos(o))/l,scale:t,dirX:-Math.cos(p),dirY:.34-Math.sin(o)}}function nt(e,p,o,r,t,g,i,d,a,c,x){let{x:P,y:n,z:R,b0:_,b1:y,mix:E,fin:B,material:m=10}=p,f=P,M=n,T=R;if(m===10){let k=P-.261,O=n+.068,F=Math.sqrt(k*k+.52*O*O)*3.22,N=O*7.55,C=Math.max(0,k*3.4)*q(0,.26,k*3.4),I=r+1.61-2.48*F-.38*N,X=C*(.095*Math.sin(I)+.017*Math.sin(2*I-.45*F)+.02*Math.cos(o*1.55-4.33*F)),Y=Math.cos(X),G=Math.sin(X),$=.009*(q(.44,.565,P)*q(-.02,.066,n))*Math.sin(I-1.55+.57*Math.sin(o*1.44-4.33*F)),W=r+1.16-1.32*F-.72*N;f=.261+k*Y-O*G,M=-.068+k*G+O*Y+$,T=R+C*F*(.029*Math.sin(W)+.003*Math.sin(2*W+.3*N))}function D(k,O){let F=16*k+O;return e[F]*f+e[F+4]*M+e[F+8]*T+e[F+12]}function h(k){return(D(_,k)*(1-E)+D(y,k)*E)*(1-B)+D(m===1?21:m===2?22:23,k)*B}let s=q(-.39,.49,P),l=h(0),L=h(1)+s*(.014*Math.sin(r-5.7*s+.57)+.01*Math.sin(o*1.5-3.7*s)),z=h(2)+i*.46*s*s,U=1.73*Math.abs(Math.sin(t))**2.1;if(U>1e-4){let k=Math.max(-.302,Math.min(l,.43)),O=-U*k,F=Math.sin(O),N=Math.cos(O),C=l-k;l=-F/U+N*C-F*z,z=(N-1)/U+F*C+N*z}let S=L*Math.cos(i)-z*Math.sin(i),v=L*Math.sin(i)+z*Math.cos(i),b=l*Math.cos(g)-S*Math.sin(g),w=1-.41*(b*Math.sin(t)+v*Math.cos(t));return{x:a+d*(b*Math.cos(t)-v*Math.sin(t))/w,y:c+d*x*(l*Math.sin(g)+S*Math.cos(g))/w,scale:d,yaw:t,stroke:r}}function Ee(e,p,o){let r=e.createProgram();for(let[i,d]of[[e.VERTEX_SHADER,p],[e.FRAGMENT_SHADER,o]]){let a=e.createShader(i);if(e.shaderSource(a,d),e.compileShader(a),!e.getShaderParameter(a,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(a));e.attachShader(r,a),e.deleteShader(a)}if(e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw Error(e.getProgramInfoLog(r));let t={},g=e.getProgramParameter(r,e.ACTIVE_UNIFORMS);for(let i=0;i<g;i++){let{name:d}=e.getActiveUniform(r,i);t[d.replace("[0]","")]=e.getUniformLocation(r,d)}return{program:r,...t}}function St(e,p,o){let r=e.createTexture();if(e.bindTexture(e.TEXTURE_2D,r),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,p),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,o?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),o){e.generateMipmap(e.TEXTURE_2D);let t=e.getExtension("EXT_texture_filter_anisotropic");t&&e.texParameterf(e.TEXTURE_2D,t.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,e.getParameter(t.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}return r}function co(e,p){let[o,r,t,g]=new Uint32Array(p,0,4),i=16+o*24,d=i+r*2;if(t!==24||p.byteLength!==d+64*t*(g+1))throw Error("Unexpected rig data");let a=new Float32Array(p,d),c=e.createVertexArray();e.bindVertexArray(c),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Uint8Array(p,16,o*24),e.STATIC_DRAW),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer());let x=[],P=[],n=new Set,R=null,_=new DataView(p,16,o*24),y=new Uint8Array(p,16,o*24);for(let M=0;M<o;M++){let T=M*24,D=y[T+19],h=y[T+20],s=y[T+21];if(D===0||D===10||D===1||D===2){let l=D===0?10:24,L=D*4096+Math.round(h/l)*64+Math.round(s/(D===0?20:30));n.has(L)||(n.add(L),P.push({material:D,radius:D===0?.032:.036,x:_.getInt16(T,!0)/32767,y:_.getInt16(T+2,!0)/32767,z:_.getInt16(T+4,!0)/32767,b0:y[T+16],b1:y[T+17],mix:y[T+18]/255,fin:y[T+23]/255}))}D===10&&s===255&&(!R||Math.abs(h/255-.628)<Math.abs(R.u-.628))&&(R={u:h/255,x:_.getInt16(T,!0)/32767,y:_.getInt16(T+2,!0)/32767,z:_.getInt16(T+4,!0)/32767,b0:y[T+16],b1:y[T+17],mix:y[T+18]/255,fin:y[T+23]/255}),D===0&&s===191&&M%7===0&&h>16&&h<223&&x.push(M),(D===1||D===2||D===10)&&(s===255||s===0)&&M%9===0&&h>25&&h<219&&x.push(M),D===6&&s===255&&h===153&&x.push(M)}let E=new Uint16Array(r+x.length);E.set(new Uint16Array(p,i,r)),E.set(x,r),e.bufferData(e.ELEMENT_ARRAY_BUFFER,E,e.STATIC_DRAW),new Uint8Array(p,16,d-16).fill(0),[[3,e.SHORT,!0,0],[3,e.SHORT,!0,6],[2,e.UNSIGNED_SHORT,!0,12],[4,e.UNSIGNED_BYTE,!1,16],[4,e.UNSIGNED_BYTE,!0,20]].forEach(([M,T,D,h],s)=>{e.enableVertexAttribArray(s),e.vertexAttribPointer(s,M,T,D,24,h)}),e.bindVertexArray(null);let m=new Float32Array(16*t);function f(M){let T=M/se%1*g,D=T%1,h=Math.floor(T)*m.length;for(let s=0;s<m.length;s++)m[s]=a[h+s]*(1-D)+a[h+m.length+s]*D;return m}return{vao:c,indices:r,evaluate:f,glints:x.length,tip:R,picks:P}}async function et(e,p=2,o=15e3){let r;for(let t=0;t<=p;t++){let g=t?e+(e.includes("?")?"&":"?")+"retry="+t:e,i=typeof AbortController=="function"?new AbortController:null,d=i?setTimeout(()=>i.abort(),o):0;try{let a={credentials:"same-origin",priority:"high"};i&&(a.signal=i.signal);let c=await fetch(g,a);if(!c.ok)throw Error("Missing rig ("+c.status+")");return await c.arrayBuffer()}catch(a){r=a}finally{clearTimeout(d)}}throw r||Error("Missing rig")}async function lo(){Je();let e=u=>{u.preventDefault()};j.addEventListener("contextmenu",e),j.addEventListener("dragstart",e);let p=matchMedia("(pointer: coarse)"),o=()=>p.matches||/iPad|iPhone|iPod|Android/i.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1,r=o(),t=j.getContext("webgl2",{alpha:!1,antialias:!r,powerPreference:r?"default":"high-performance"});if(!t)throw Error("WebGL 2 unavailable");let g=0,i=(u,A)=>(g+=u,ye("progress",{value:g}),A),d=zt?At(t,Ee,St,et).then(u=>i(43,u)):null,a,c,x=!1,P=Promise.all([et("./a1.dat?v=9ad65dd409b7").then(u=>i(31,Ke(u,1))),Ve(et,"./a2.dat?v=a667c4eadf42",2).then(u=>i(20,u))]).then(([u,A])=>{let H=co(t,u);return t.activeTexture(t.TEXTURE0),c=St(t,A,!0),H});ie&&P.catch(Ge);let n=await d;ie||(a=await P);let R=vt(t,Ee,r),_=Ee(t,xt,bt),y=Ee(t,wt,Et),E=Ee(t,Mt,kt),B=Tt(t,Ee,r),m=n?Rt(t,Ee,n.image,r):null,f=n&&J?3.78:_t,M=0,T=0,D=!1,h=0,s=-1,l=io();function L(u){if(!n)return u*.34;let A=u-5.2;return A<=0?u+18.35:A<1.2?23.55+A-.66/2.4*A*A:24.354+.34*(A-1.2)}let z=()=>!!a&&!J&&!le&&!me&&!document.hidden&&(!n||f>=5.68);function U(u,A){z()&&l.seek(u,A)}let S={hit:(u,A)=>z()&&l.hit(u,A),grab:(u,A)=>z()&&l.grab(u,A),drag:(u,A)=>{z()&&l.drag(u,A)},release:u=>l.release(u),get state(){return l.interaction},get zoom(){return l.zoomValue},get angles(){return l.angles}},v=!1,b=1;function w(u,A){!a||le||me||document.hidden||n&&f<5.68||(l.setZoom(u,J||Le.matches,!!A),J&&W())}function k(){!a||le||me||document.hidden||n&&f<5.68||(l.focus(J||Le.matches),J&&W())}if(xe.addEventListener("click",()=>{if(!ie&&Fe){let u=Fe.hidden;Fe.hidden=!u,xe.setAttribute("aria-expanded",String(u))}else k()}),ke){let u=()=>{let A=Number(ke.value);w(A),he&&(he.textContent=A.toFixed(1)+"\xD7")};ke.addEventListener("input",u),he==null||he.addEventListener("click",()=>{ke.value="1",w(1,!0),he&&(he.textContent="1.0\xD7")})}ie?window.arowanaInteraction=S:dt(j,()=>z()?S:null,U),window.addEventListener("message",u=>{var A,H,K,te,ce,re;if(!(u.origin!==location.origin||u.source!==window.parent)&&(((A=u.data)==null?void 0:A.type)==="arowana:swim"&&U(u.data.x,u.data.y),!!ie)){if(((H=u.data)==null?void 0:H.type)==="arowana:hold"){let de=!!u.data.value,ae=!!u.data.offscreen;r&&ae!==D&&(D=ae,clearTimeout(h),D?h=setTimeout(()=>{D&&le&&!me&&(j.width=1,j.height=1,I=!0)},650):(j.width<=1||j.height<=1)&&(I=!0)),de!==le&&(le=de,W())}((K=u.data)==null?void 0:K.type)==="arowana:zoom"&&w(u.data.value,u.data.reset),((te=u.data)==null?void 0:te.type)==="arowana:detail"&&k(),((ce=u.data)==null?void 0:ce.type)==="arowana:replay"&&Ie.click(),((re=u.data)==null?void 0:re.type)==="arowana:toggle"&&Te.click()}}),n&&(j.setAttribute("aria-label","\u6C34\u4E2D\u9010\u7B14\u6D6E\u73B0\u539F\u56FE\u4E66\u6CD5\uFF0C\u91D1\u9F99\u9C7C\u7A7F\u8FC7\u7B14\u89E6\uFF0C\u5E26\u8D77\u7EC6\u788E\u7684\u5149\u70B9\u548C\u4E1D\u7EBF"),Ie.addEventListener("click",()=>{l.reset(),f=_t,s=-1,J=!1,W()}));let O=1,F=0,N="",C=1,I=!1,X=t.getParameter(t.MAX_VIEWPORT_DIMS),Y=t.getParameter(t.MAX_RENDERBUFFER_SIZE);x=!!n&&!!a;function G(){I=!1,C=window.devicePixelRatio||1;let u=o(),A=u?135e4:84e5,H=Math.max(1,j.clientWidth),K=Math.max(1,j.clientHeight),te=Math.min(C,u?1.5:2,Math.sqrt(A/(H*K)),Math.min(X[0],Y)/H,Math.min(X[1],Y)/K)*O,ce=Math.max(1,Math.round(H*te)),re=Math.max(1,Math.round(K*te));j.width!==ce&&(j.width=ce),j.height!==re&&(j.height=re),t.viewport(0,0,j.width,j.height)}function Z(){let u=j.width/j.height,A=n?f:20;if(ie){let Q=A<4.12?"ink":A<5.68?"impact":"swim";Q!==N&&(N=Q,ye("stage",{stage:Q}))}let H=L(f),K=.1*Math.sin(H*se/12),te=H+K*q(6,7.6,A),ce=Math.max(.9,1+.055*Math.cos(H*se/12)),re=Math.max(0,ce-1)*q(6,7.6,A),[de,ae,ee,ne,Ne,Ue,Ae]=l.sample(te,u,f);ie||(xe.hidden=!a||A<5.68,xe.hidden&&Fe&&(Fe.hidden=!0)),Math.abs(l.zoomValue-b)>.005&&(b=l.zoomValue,ke&&(ke.value=String(b)),he&&(he.textContent=b.toFixed(1)+"\xD7"),xe.querySelector("span").textContent=Math.abs(b-1)>.05?b.toFixed(1)+"\xD7":"\u7F29\u653E",ye("zoom",{value:b})),v!==(l.interaction==="inspect")&&(v=!v,xe.setAttribute("aria-pressed",String(v)),xe.querySelector("span").textContent=Math.abs(l.zoomValue-1)>.05?l.zoomValue.toFixed(1)+"\xD7":"\u7F29\u653E",ye("detail",{focused:v}));let We=Math.max(0,Math.min(1,(A-3.96)/.58)),ue=1-Math.pow(1-We,3),fe=q(4.32,5.62,A),Me=q(4.12,5.05,A),De=q(4.48,5.24,A),ge=Math.sin(De*Math.PI),It=q(4.1,4.68,A),Lt=Math.max(0,Math.min(1,(A-5.16)/.42)),st=1-Math.pow(1-Lt,3),Nt=It*(1-st),Ut=q(4.46,4.86,A)*(1-st),Ye=q(.86,.5,u),Re=te*se/24,je=q(4.08,4.88,A),Dt=ne-ot,_e=je===1?ne*se:Dt*se*je-1.34*(1-je),Bt=2.15*(1-Math.pow(1-Math.max(0,Math.min(1,(A-4.52)/.56)),2.4)),we=15.5*Re+.52*Math.sin(3*Re)+.3*Math.sin(5*Re+.35)+.14*Math.sin(7*Re)-2.2*(1-ue)+Bt,Ot=Math.max(ge,.14*re,.26*l.force),qt=ge>.001?De*Math.PI+.35:we*.9,Be=Ue+.052*Math.sin(we-1.34)-.12*(1-ue)-.11*ge,Oe=Ne+.019*Math.sin(we+.08)+.014*Math.sin(3*Re)+.08*(1-fe),Xt=Math.min(1,Math.max(0,(.884-Ae)/.41)+(1-ue)*.95),pe=ue*(.94+.06*fe+(.26-.12*Ye)*Nt)*ee,Pe=.5+(de-.5)*fe+.03*Math.sin(fe*Math.PI)-(.13+.03*Ye)*Ut,Se=.458+(ae-.458)*fe,ct=Math.min(.802,u*1.53),He=n?[.5,.446,ct*n.image.width/n.image.height/u,ct]:null,$e=Math.min(.34,.207+.061*u)*(.69+.31*Me);if(t.clear(t.DEPTH_BUFFER_BIT),t.disable(t.DEPTH_TEST),t.disable(t.BLEND),t.bindVertexArray(null),R.illuminate(f,u,$e,Me),t.useProgram(_.program),t.uniform1i(_.irradiance,2),t.uniform1f(_.clock,f),t.uniform1f(_.aspect,u),t.uniform1f(_.surfaceHeight,$e),t.uniform1f(_.daylight,Me),t.drawArrays(t.TRIANGLES,0,3),R.draw(u),t.useProgram(E.program),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE),t.uniform1f(E.clock,f),t.uniform1f(E.pxScale,Math.max(.65,j.height/1120)),t.drawArrays(t.POINTS,0,Math.round(Math.min(r?480:1e3,u*(r?200:362)+(r?120:195)))),t.disable(t.BLEND),!a){n&&n.draw(A,He);return}let qe=a.evaluate(we);if(n){n.draw(A,He);let Q=A<5.97&&!J;Ie.hidden!==Q&&(Ie.hidden=Q)}if(!x&&ue<.001)return;x&&(t.enable(t.SCISSOR_TEST),t.scissor(0,0,1,1)),t.enable(t.DEPTH_TEST),t.useProgram(y.program),t.bindTexture(t.TEXTURE_2D,c),t.uniform1i(y.pigment,0),t.uniform1i(y.irradiance,2),t.uniform3f(y.screen,j.width,j.height,$e),t.uniformMatrix4fv(y.skeleton,!1,qe),t.uniform3f(y.angles,_e,Oe,Be),t.uniform1f(y.aspect,u),t.uniform1f(y.clock,f);let Ct=q(.64,.96,Ae),lt=(l.courseTime%24+24)%24,Vt=q(5.1,5.9,lt)*(1-q(8.4,9.6,lt)),Gt=l.greeting(f),Xe=Math.min(1,Math.max(Ct*(.72+.28*Ye),Vt,Gt))*q(5,5.8,A),ve=so(f,Xe);if(!x&&A>=5.68){let Q=l.place(a.picks,qe,f,we,_e,Oe,Be,pe,Pe,Se,u,(r?12:5)/Math.max(1,j.clientWidth),ve);Pe=Q.x,Se=Q.y}t.uniform4f(y.placement,Pe,Se,pe,.41),t.uniform4f(y.respiration,ve.upper,ve.lower,ve.gill,ve.pump),t.uniform2f(y.hinge,at,rt),t.uniform1f(y.stroke,we),t.uniform1f(y.whipAmp,x?0:Ot),t.uniform1f(y.whipPhase,qt),t.uniform1f(y.closeLook,x?0:Xe),t.uniform1f(y.depth,Xt),t.bindVertexArray(a.vao),t.uniform1f(y.glintScale,0),t.enable(t.BLEND),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),t.drawElements(t.TRIANGLES,a.indices,t.UNSIGNED_SHORT,0),t.blendFunc(t.ONE,t.ONE),t.depthMask(!1),t.uniform1f(y.glintScale,j.width*pe*.086),t.drawElements(t.POINTS,a.glints,t.UNSIGNED_SHORT,a.indices*2),t.depthMask(!0),t.disable(t.BLEND),t.disable(t.DEPTH_TEST);let ft=null;if(!x&&A>5.8&&Xe>.32&&pe>.45&&Math.abs(Math.cos(_e))>.64)for(let Q=0;Q<Qe.length;Q++){let ht=ve.phase-Qe[Q],mt=ve.cycle*Qe.length+Q;if(ht<0||ht>.036||mt<=s||(s=mt,Q!==1&&Q!==2&&Xe<.62))continue;let ze=Ft(qe,_e,Oe,Be,pe,Pe,Se,u,ve);if(ze.x>.025&&ze.x<.975&&ze.y>.05&&ze.y<.755){ft={...ze,index:Q,count:1};break}}let Wt=ge*.95+.25*re+.34*l.force,Yt=pe>.05?1+.55*(1-fe)+.85*ge:0;B(f,pe>.05?nt(qe,a.tip,f,we,_e,Oe,Be,pe,Pe,Se,u):null,u,Yt,Wt,ft),m&&m(x?4.35:A,He),x&&(t.disable(t.SCISSOR_TEST),x=!1)}function $(u){if(document.hidden||me||le)return;if(r&&!J&&T&&u-T<31){be=requestAnimationFrame($);return}T=u;let A=M?(u-M)*.001:0;if(M=u,!J){f+=Math.min(.1,A),a||(f=Math.min(f,3.78));let H=r?14:56,K=r?.55:.65,te=r?.048:.038;(!n||f>10)&&(F=A>te?F+1:Math.max(0,F-1),F>=H&&O>K&&(O=Math.max(K,O*.82),F=0,I=!0))}(I||C!==window.devicePixelRatio)&&G();try{Z()}catch(H){Ge(H);return}J||(be=requestAnimationFrame($))}function W(){(J||le||document.hidden)&&l.release(!0),cancelAnimationFrame(be),M=0,T=0,Te.dataset.paused=String(J),Te.setAttribute("aria-label",J?"\u64AD\u653E":"\u6682\u505C"),ye("paused",{paused:J}),!document.hidden&&!le&&(be=requestAnimationFrame($))}Te.addEventListener("click",()=>{J=!J,W()}),Le.addEventListener("change",()=>{J=Le.matches,W()}),document.addEventListener("visibilitychange",W);function V(){l.release(!0),J&&!I&&!document.hidden&&!le&&!me&&(cancelAnimationFrame(be),be=requestAnimationFrame($)),I=!0}if(window.addEventListener("resize",V),p.addEventListener("change",()=>{O=1,F=0,V()}),j.addEventListener("webglcontextlost",u=>{u.preventDefault(),Ge(Error("Context lost"))}),j.addEventListener("webglcontextrestored",()=>location.reload()),G(),Z(),t.getError()!==t.NO_ERROR)throw Error("WebGL draw failed");if(tt.hidden=!0,Te.hidden=!1,W(),ie){if(ye("listening"),a=await P,me)return;x=!0,I&&G(),Z(),ye("ready"),!J&&!le&&!document.hidden&&!be&&W()}}function Ge(e){if(me)return;me=!0,ye("fallback"),console.error(e),cancelAnimationFrame(be),Te.hidden=Ie.hidden=xe.hidden=!0;let p=document.querySelector("#poster");p.src="https://www.vireva.com.au/friend_uploads/fashion-assets/61add364f7ec5c72/media/hero-films/arowana-new-cover-1eda50fdf018.webp",p.hidden=!1,tt.hidden=!1,tt.textContent=e&&/Unauthorized/.test(String(e.message||""))?"\xA9 2026 \u674E\u6587\u658C (CRUEL ANGEL) \u7248\u6743\u6240\u6709 \xB7 \u672A\u6388\u6743\u955C\u50CF\u7981\u6B62\u52A0\u8F7D":"\u5F53\u524D\u6D4F\u89C8\u5668\u663E\u793A\u9759\u6001\u5C01\u9762"}lo().catch(Ge);
