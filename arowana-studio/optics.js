import {beamProjection} from './ocean.js?v=20261214d';
export const fieldVertex = `#version 300 es
out vec2 uv;
void main() {
    vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    uv = vec2(corner.x, 1.0 - corner.y);
    gl_Position = vec4(corner * 2.0 - 1.0, 0.99, 1.0);
}
`;

// Project the same patch of sun across water, scales and fins.
const shafts = `
${beamProjection}
uniform highp sampler2D irradiance;
float sunPool(float x,float phase){
    float dx=(x-.734-.042*sin(.61*phase))*4.85;
    return exp(-dx*dx);
}
`;

export const fieldFragment = `#version 300 es
precision highp float;
${shafts}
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
    // A tight caustic diffuses into a wider shaft as light travels down.
    // Every component samples the moving wave field; no independent stripes.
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
    // Light dithering keeps gradients smooth on 8-bit framebuffers.
    rgb += (fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;
    color=vec4(rgb,1.);
}
`;

export const animalVertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 joints;
layout(location=4) in vec4 anatomy;
uniform mat4 skeleton[24];
uniform vec4 placement;
uniform vec3 angles;
uniform float aspect, clock, stroke;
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
    // Fin roots stay in the body. Water bends the rays first, then the thin
    // trailing edge. The various lengths give each membrane its own phase.
    if(material==10){
        // Each ray pivots about the same peduncle. Delay follows its length,
        // so the long upper tip keeps travelling as the shorter rays reverse.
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
        // Let the fine edge stream out on the recovery. Use the rest position
        // across the whole sheet to avoid a crease where the UVs converge.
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
        // Retain a membrane between the last two dorsal rays even as the
        // sail folds away from the eye. Keep the very end tapered to a point.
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
    }else if(material==3){
        rest.z+=side*turn*along*.034;
        rest.y+=.004*along*sin(stroke+side);
    }else if(material==5 || material==0) {
        float breath=.5+.5*sin(clock*3.62+.29*sin(clock*1.41)-.32*side);
        if(material==5){
            float valve=pow(max(0.,sin(3.14159*along)),.64)*across*across;
            rest.z+=side*valve*(.002+.014*breath);
            rest.x-=.0048*valve*breath;
            localNormal.x+=.24*across*breath;
        }else{
            float throat=exp(-pow(abs(point.x+.353)*13.,2.)-pow(abs(point.y-.009)*18.,2.));
            rest.z+=.0041*throat*sign(point.z)*breath;
            rest.y-=.0024*throat*breath;
        }
    }
    vec3 p = (bone * vec4(rest,1.)).xyz;
    vec3 n = mat3(bone)*localNormal;
    if (material==3) p.z+=.0025*along*along*sin(stroke+side*1.45);
    float axial = smoothstep(-.39,.49,point.x);
    p.z += angles.z*.46*axial*axial;
    p.y += axial*(.014*sin(stroke-5.7*axial+.57)+.010*sin(clock*1.5-3.7*axial));
    // The tail follows the head into a turn. Keep the skull rigid ahead of the first vertebra.
    float bend = 1.73*pow(abs(sin(angles.x)),2.1);
    if(bend>.0001) {
        float u=clamp(p.x,-.302,.43);
        float a=-bend*u;
        // Arc coordinates as sinc(a) and (1-cos(a))/a. The turn never
        // exceeds .745 radians here. Avoid subtracting nearly equal values
        // when the fish is broadside, even on lower precision shader units.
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
    if(material==0)tissue.y=sin(6.2831853*anatomy.y);
    flash=vec2(0.);
    if(glintScale>0.){
        float seed=fract(float(gl_VertexID)*.618);
        float travel=.5+.5*cos(30.*p.x+clock*3.6+seed*.85);
        float wave=pow(travel,10.)*pow(.5+.5*cos(clock*1.37+seed*24.07),2.);
        float factor=material==0?1.24:.95;
        flash=vec2((.008+wave*.77)*factor,seed);
        gl_Position.z-=.022*w;
        gl_PointSize=glintScale*(.44+.62*seed+.24*wave)*factor;
    }
}
`;

export const animalFragment = `#version 300 es
precision highp float;
${shafts}
uniform vec3 screen;
uniform sampler2D pigment;
uniform float clock,stroke,depth;
in vec3 eyeNormal,eyePoint;
in vec2 chart;
in vec4 tissue;
uniform float glintScale;
in vec2 flash;
flat in int material;
out vec4 color;
float intensity(vec3 c){return dot(c,vec3(.25,.62,.13));}
// Read the broad ridges in the original pigment independently of the
// high-frequency grain. Gold rims sit proud of the cool, recessed flanks.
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
    // Work at the output pixel footprint. A bounded luminance residual retains
    // the edges of the scales without white outlines or exaggerated chroma.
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
    bool fin=material==1 || material==2 || material>=6;
    dye+=clamp(contrast*(fin?.68:1.02),-.086,.076);
    float coverage=1.;
    if(fin) {
        if(dot(face,face)>1.e-23){
            vec3 facet=normalize(face);
            n=normalize(mix(n,(dot(facet,view)<0.?-facet:facet),.39));
        }
        float margin=material==10?tissue.x:((material==6||material==7)?tissue.x:max(tissue.y,smoothstep(.72,1.,tissue.x)));
        coverage=1.-.22*margin*margin;
        // Only the thin membranes can fade to clear water at their outer edge.
        float matte = max(dye.r-.19*dye.b, dye.g-.74*dye.b);
        float ray = .5+.5*cos(43.*tissue.y+7.*tissue.x);
        vec3 silk = mix(vec3(.88,.49,.22),vec3(.97,.85,.64),ray);
        float avoidBlue=1.-smoothstep(.021,.14,matte);
        dye=mix(dye,silk,avoidBlue*(material==10?.74:.92));
    }
    vec2 roll=vec2(0.);
    float relief=0.;
    float shading=0.;
    if(material==0){
        vec2 ds=vec2(9.,11.)/vec2(2688.,1056.);
        float h0=shell(chart);
        float l=shell(chart-vec2(ds.x,0.)),r=shell(chart+vec2(ds.x,0.));
        float u=shell(chart-vec2(0.,ds.y)),d=shell(chart+vec2(0.,ds.y));
        relief=smoothstep(.249,.30,chart.x)*(1.-smoothstep(.734,.806,chart.x))
                *smoothstep(.09,.27,abs(dot(n,view)))*(1.-smoothstep(.69,.95,tissue.y));
        roll=vec2(l-r,d-u)*relief;
        shading=clamp(h0-(l+r+u+d)*.25,-.25,.24)*relief;
    }
    // Orient the rolled lips in the skin's local frame on either side.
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
        // Narrow highlights follow the rays from the peduncle to the newly
        // extended tip. Only the light moves across the stretched membrane.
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
    if(material==5){
        float rim=1.-smoothstep(0.,.058,1.-tissue.y);
        rgb+=vec3(.26,.17,.11)*rim;
    }
    if(material==4){
        vec2 eye=(chart-vec2(.1582,.1963))*vec2(1.,.393);
        rgb=dye*.88+vec3(.90,.97,1.)*shine(eye+vec2(.0045,.0051+.0017*sin(clock)),790.);
    }
    if(material==3)rgb=mix(rgb,vec3(1.,.84,.56),.62);
    if(material==0){
        vec2 g=chart*vec2(2688.,1056.);
        float d=g.x-(738.-.0047*pow(abs(g.y-312.),2.));
        float open=.5+.5*sin(clock*3.62+.29*sin(clock*1.41));
        float slit=exp(-abs(d+3.)/(4.+11.*open))*smoothstep(183.,267.,g.y)*(1.-smoothstep(395.,482.,g.y));
        rgb*=1.-slit*(.25+.56*open);
        float bottom=tissue.y;
        float mass=smoothstep(.17,.77,bottom);
        float abdominal=smoothstep(.219,.269,chart.x)*(1.-smoothstep(.391,.457,chart.x))*smoothstep(.51,.91,bottom);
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
            rgb*=.90+.156*smoothstep(0.,.4,tissue.x);
            coverage*=smoothstep(.0,material==7?.153:.048,tissue.x);
        }
    }
    rgb=mix(vec3(intensity(rgb)),rgb,1.063);
    rgb*=.875+.125*smoothstep(-.95,.5,bevel.y);
    // A shallow oblique caustic bends over the shoulder as the animal banks.
    float skim=pow(.5+.5*cos(32.*x+12.*y+2.6*warp+clock*1.27),17.);
    rgb+=vec3(.175,.125,.083)*skim*(1.-rim)*smoothstep(.15,.8,brightness);
    vec2 pixel=gl_FragCoord.xy/screen.xy;
    float origin=beamOrigin(pixel.x,1.-pixel.y,screen.z,screen.x/screen.y);
    vec3 flux=texture(irradiance,vec2(origin,.5)).rgb;
    float column=(flux.r+.48*flux.g+.23*flux.b)*(.41+.59*sunPool(origin,clock))*(1.-smoothstep(.933,1.,origin));
    float incident=max(.0,bevel.y*.68+bevel.z*.42);
    rgb+=vec3(1.,.777,.649)*column*incident*(.074+.096*brightness);
    rgb=mix(rgb,vec3(.008,.28,.65),depth*.078);
    vec3 excess=max(rgb-.855,vec3(0.));
    rgb=min(rgb,vec3(.855))+excess/(1.+5.35*excess);
    color=vec4(rgb,coverage);
}
`;

export const moteVertex = `#version 300 es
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
`;
export const moteFragment = `#version 300 es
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
`;
