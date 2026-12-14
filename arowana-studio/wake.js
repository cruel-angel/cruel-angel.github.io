// Positions are captured when a bubble leaves the fin. Nothing in the shader
// tracks the fish afterwards: the water keeps a history of each stroke.
const vertex = `#version 300 es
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
    // Drag slows the horizontal jet, while buoyancy accelerates large bubbles.
    float drag=1.-exp(-t*2.4);
    float lift=t-.31*(1.-exp(-3.2258*t));
    vec2 jet=flow.xy*(drag/2.4);
    vec2 curl=vec2(sin(phase),cos(phase))*(flow.w*drag);
    curl.x+=sin(t*3.1+a)*.005*lift;
    vec2 p=source.xy+(jet+curl+vec2(.009*sin(a)*t,flow.z*lift))*vec2(1.,frame.y);
    gl_Position=vec4(p*2.-1.,.8,1.);
    float opacity=smoothstep(0.,.115,t)*(1.-smoothstep(.57,1.,t/source.w));
    opacity*=1.-smoothstep(.72,.806,p.y);
    float diameter=bubble.x*frame.z*(.80+.2*drag+.051*lift);
    float size=max(1.18,diameter);
    float pulse=sin(phase*1.63+.23*sin(phase*.68));
    float tilt=.21*sin(phase+.6)+.061*pulse;
    sway=vec2(cos(tilt),sin(tilt));
    gl_PointSize=ceil(1.68*size);
    shape=vec4(size,gl_PointSize/size,pulse,bubble.w*opacity*min(1.,diameter/1.08));
}
`;

const fragment = `#version 300 es
precision highp float;
in vec4 shape;
in vec2 sway;
out vec4 color;
void main(){
    // gl_PointCoord runs downwards. The brightest part of the air/water
    // interface is its upper dome, opposite the blue transmission window.
    vec2 q=(2.*gl_PointCoord-1.)*shape.y;
    q=mat2(sway.x,sway.y,-sway.y,sway.x)*q;
    float size=shape.x, pulse=shape.z;
    if(size<4.5){
        q.y*=1.17;
        float weight=exp(-1.56*dot(q,q));
        vec3 pearl=mix(vec3(.58,.81,1.),vec3(1.,.96,.91),.54+.44*pulse);
        color=vec4(pearl,weight*shape.w*(.72+.23*pulse));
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
`;

export function createWake(gl,shaderProgram){
    const fx=shaderProgram(gl,vertex,fragment);
    const capacity=2048, stride=12;
    const data=new Float32Array(capacity*stride);
    const vao=gl.createVertexArray(), buffer=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<3;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,4,gl.FLOAT,false,stride*4,16*i);
    }
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);

    let head=0, count=0, seed=11811;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const lerp=(a,b,f)=>a+(b-a)*f;
    const step=1/38;
    let lastTime=-1, next=0, lastX=0, lastY=0, lastSide=0, lastScale=0, lastBeat=0, lastAspect=0;
    let kickX=0, kickY=0, previousStrength=0;

    function release(at,x,y,scale,side,beat,aspect,strength){
        const turn=1-side*side;
        // The animated outer ray reaches maximum sideways excursion near
        // 3.27 radians. Shed a wake when it sweeps through, between reversals.
        const sweep=Math.sin(beat-.13);
        const impulse=.26+.74*sweep*sweep;
        const jet=strength*(.72+.28*impulse);
        const whorl=rand()<.5?-1:1;
        const eddy=(.034+.025*rand())*scale;
        const aft=side*scale;
        // Two counter-rotating sheets shed at the tips of the fin. Smaller
        // broken bubbles remain in the low trailing filament for longer.
        const top=rand()<.17;
        const arc=(top?.032:-.033)+.018*Math.cos(beat-1.21)+.021*(rand()-.5);
        const cx=x+.004*aft-.007*scale*whorl;
        const cy=y+arc*scale*aspect;
        const spray=Math.floor((4+rand()*5+impulse*7+turn*11)*strength);
        const diameterScale=Math.max(.48,Math.min(1.14,scale/.85))/2560;
        const big=rand()<(.035+.044*impulse)*strength;
        const medium=rand()<.24;
        for(let i=0;i<spray;i++){
            let j=head*stride;
            const large=i===0&&big;
            const width=large?21+rand()*21:i===1&&medium?6+rand()*11:1.1+4.4*rand()**2.8;
            const size=width/42;
            const spread=eddy*(rand()+rand()-.96);
            data[j++]=cx+spread*.66;
            data[j++]=cy+aspect*eddy*(rand()+rand()-1.);
            data[j++]=at+rand()*step;
            data[j++]=2.03+rand()*1.52+.61*turn;
            data[j++]=(.16+.18*rand())*aft*jet+.14*kickX+spread*2.;
            data[j++]=.19*kickY+scale*(.078*(rand()-.55)+.055*sweep*side);
            data[j++]=(.018+.021*rand()+size*.094+.061*turn)*scale;
            data[j++]=scale*(.004+.017*rand()+.009*turn);
            data[j++]=width*diameterScale;
            data[j++]=beat+rand()*3.9;
            data[j++]=whorl*(2.25+rand()*2.77);
            data[j]=large?.91+rand()*.09:.56+rand()*.43;
            head=(head+1)%capacity;
        }
        return spray;
    }

    return function draw(t,tail,aspect,strength=1){
        if(!tail || strength<=0){
            lastTime=t;
            previousStrength=0;
            count=head=0;
            return;
        }
        const {x,y,scale,yaw,stroke}=tail;
        const side=Math.cos(yaw);
        const dt=t-lastTime;
        const reset=lastTime<0 || previousStrength===0 || dt<0 || dt>.23 ||
            Math.abs(aspect-lastAspect)>.02 || Math.abs(x-lastX)>.24 || Math.abs(y-lastY)>.28;
        if(reset){
            // Pre-roll for a standalone still, but never seed bubbles before
            // the reveal if the fish was hidden behind the opening title.
            const history=lastTime>=0 && !previousStrength?0:1.65;
            next=t-history;
            head=count=0;
            kickX=kickY=0;
            seed=11811;
            lastX=x+history*.062*scale*side;
            lastY=y;
            lastScale=scale;
            lastBeat=stroke-history*3.62;
            lastSide=side;
            lastTime=next;
        }else if(dt>0){
            const damping=1-Math.exp(-dt*12);
            kickX=lerp(kickX,Math.max(-.45,Math.min(.45,(x-lastX)/dt)),damping);
            kickY=lerp(kickY,Math.max(-.3,Math.min(.3,(y-lastY)/aspect/dt)),damping);
        }
        const first=head;
        let added=0;
        while(next<=t){
            const f=t>lastTime?(next-lastTime)/(t-lastTime):1;
            const rx=lerp(lastX,x,f);
            // Keep existing foreground bubbles drifting even after the tail exits off-screen.
            if(rx>=-.14&&rx<=1.14){
                added+=release(next,rx,lerp(lastY,y,f),lerp(lastScale,scale,f),
                    lerp(lastSide,side,f),lerp(lastBeat,stroke,f),aspect,reset?strength:lerp(previousStrength,strength,f));
            }
            next+=step;
        }
        previousStrength=strength;
        lastAspect=aspect; lastTime=t; lastX=x; lastY=y;
        lastScale=scale; lastSide=side; lastBeat=stroke;
        count=Math.min(capacity,count+added);
        if(added){
            gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
            const span=Math.min(capacity-first,added);
            gl.bufferSubData(gl.ARRAY_BUFFER,first*stride*4,data,first*stride,span*stride);
            if(added>span)gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,Math.min(capacity,added-span)*stride);
            gl.bindBuffer(gl.ARRAY_BUFFER,null);
        }
        gl.bindVertexArray(vao);
        gl.useProgram(fx.program);
        gl.uniform3f(fx.frame,t,aspect,gl.drawingBufferWidth);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.POINTS,0,count);
        gl.blendFunc(gl.ONE,gl.ONE);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(null);
    };
}