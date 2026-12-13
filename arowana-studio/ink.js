// Each movement follows the supplied brushwork, including its hooks and returns.
// Coordinates are half-size source pixels (before the 40-unit top crop).
// First row is [time,x,y,radius]; subsequent rows give cubic handles,
// end point, and local nib width. Time spacing describes pressure and release.
const strokes = [
  [[.09,296,118,10],
   [.195,320,99,370,98,383,159,65],
   [.286,391,197,327,225,306,267,61],
   [.368,284,317,384,267,435,253,47],
   [.471,478,241,557,185,565,226,44],
   [.538,581,254,510,260,454,306,21],
   [.588,431,325,405,345,376,356,5]],

  [[.612,336,378,5],[.691,256,413,314,483,336,500,37],[.745,355,468,373,449,387,437,17]],
  [[.742,356,384,6],[.795,386,367,412,419,410,446,32],[.849,405,470,399,483,408,529,12]],
  [[.837,419,348,5],[.894,484,330,509,375,468,415,41],[.935,445,441,425,480,409,514,10]],
  [[.920,534,358,4],[.981,578,305,605,365,570,408,41],[1.045,540,452,534,476,507,510,31]],
  [[1.012,417,444,17],[1.067,458,416,537,407,574,380,20]],

  // A wet, slow onset, then accelerate through the long horizontal.
  [[1.086,174,567,4],
   [1.164,112,583,84,588,112,626,56],
   [1.232,130,652,243,596,310,568,31],
   [1.311,396,541,500,512,636,508,29],
   [1.417,721,502,759,529,752,550,48]],
  [[1.388,530,506,30],[1.503,483,540,297,656,264,702,8]],
  [[1.495,264,698,10],
   [1.565,286,682,433,592,395,686,43],
   [1.665,377,747,336,818,311,835,48],
   [1.736,234,785,301,720,360,698,23]],
  [[1.706,436,653,5],[1.775,457,643,551,605,565,605,14]],
  [[1.764,488,564,5],[1.826,556,522,593,550,567,602,44],
   [1.908,558,649,607,674,640,710,35],
   [1.98,599,731,485,775,468,745,50],[2.039,453,716,532,700,543,648,11]],

  [[2.055,433,837,9],[2.114,467,805,551,867,482,886,33],[2.168,444,894,417,905,400,901,7]],
  [[2.156,420,948,9],[2.225,442,987,481,932,532,945,29],[2.252,528,974,499,980,472,998,11]],
  [[2.229,267,922,5],[2.303,304,864,332,930,320,981,33]],
  [[2.31,196,986,4],[2.391,237,1036,360,974,343,1027,47],
   [2.481,331,1098,269,1125,278,1155,37],[2.511,297,1156,345,1102,377,1059,5]],
  [[2.51,373,1012,13],[2.612,400,1050,510,939,614,986,23]],
  [[2.573,554,741,16],[2.731,581,773,568,1108,538,1162,24]],
  [[2.683,587,973,9],[2.796,642,1054,685,1122,654,1170,73],
   [2.912,627,1218,476,1258,488,1150,42]],
  [[2.881,430,1100,11],[2.97,436,1023,545,981,508,1078,37],
   [3.067,493,1113,461,1092,442,1125,28]],
  [[3.023,508,1058,17],
   [3.168,483,1158,358,1298,245,1280,38],
   [3.333,161,1277,102,1208,80,1142,12],
   [3.417,69,1119,58,1102,24,1109,3]]
];

// Rasterise only once, at a quarter of the texture resolution. Each texel
// stores arrival, bristle offset and pressure; the print always comes from
// the full-resolution original. A weighted nearest path keeps adjacent curls
// separate, even when the nib is wider than their gap.
function makeStrokeMap() {
  const w=412,h=664, best=new Float32Array(w*h).fill(1e5);
  const map=new Uint8Array(w*h*4);
  for(const stroke of strokes) {
    let [ta,xa,ya,ra]=stroke[0];
    for(let i=1;i<stroke.length;i++){
      const [tb,cx,cy,dx,dy,xb,yb,rb]=stroke[i];
      const n=Math.ceil((Math.hypot(xa-cx,ya-cy)+Math.hypot(cx-dx,cy-dy)+Math.hypot(dx-xb,dy-yb))/9);
      let x=xa,y=ya,r=ra;
      for(let j=1;j<=n;j++) {
        const b=j/n,a=1-b;
        const X=a*a*a*xa+3*a*b*(a*cx+b*dx)+b*b*b*xb;
        const Y=a*a*a*ya+3*a*b*(a*cy+b*dy)+b*b*b*yb;
        const R=ra+(rb-ra)*b;
        const ex=X-x,ey=Y-y,len=Math.max(.001,Math.hypot(ex,ey)),pad=1.6*Math.max(r,R)+19;
        const loX=Math.max(0,Math.floor((Math.min(x,X)-pad)/2)), hiX=Math.min(w,(Math.max(x,X)+pad)*.5);
        const loY=Math.max(0,Math.floor((Math.min(y,Y)-pad-40)/2)), hiY=Math.min(h,(Math.max(y,Y)+pad-40)*.5);
        for(let row=loY;row<hiY;row++){
          const py=2*row+41-y;
          for(let col=loX;col<hiX;col++){
            const px=2*col+1-x, u=Math.max(0,Math.min(1,(px*ex+py*ey)/(len*len)));
            const mx=px-u*ex,my=py-u*ey,mark=r+(R-r)*u;
            const dist=(mx*mx+my*my)/((mark+5)*(mark+5)), idx=row*w+col;
            // A later crossing shouldn't cut a notch into a wet downstroke.
            const stamp=ta+(tb-ta)*(j-1+u)/n;
            const score=dist+.65*stamp;
            if(score>=best[idx])continue;
            best[idx]=score;
            const across=(my*ex-mx*ey)/(len*(mark+5));
            const nib=stamp+Math.min(.087,.041*dist)+.011*across;
            map[4*idx]=Math.round(Math.min(1,Math.max(0,nib/3.66))*255);
            map[4*idx+1]=Math.round(127+Math.min(127,Math.max(-127,across*68)));
            map[4*idx+2]=Math.min(255,Math.round(3.2*mark));
            map[4*idx+3]=255;
          }
        }
        x=X;y=Y;r=R;
      }
      ta=tb;xa=xb;ya=yb;ra=rb;
    }
  }
  return {w,h,map};
}

const inkVertex=`#version 300 es
uniform vec4 layoutBox;
out vec2 uv;
void main(){
    vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
    uv=vec2(corner.x,1.-corner.y);
    gl_Position=vec4((layoutBox.xy+(corner-.5)*layoutBox.zw)*2.-1.,0.,1.);
}`;

const inkFragment=`#version 300 es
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
    // Feather timing across the joins. Only the stroke map is filtered here,
    // so the original metallic fibres stay sharp at the end of each pass.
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
}`;

// Keep the nib map independent of the animated view. A single quad, no per-frame
// canvas painting and no readbacks. The untouched artwork also seeds the wake.
export async function createInk(gl,shaderProgram,uploadTexture) {
  const master=new Image();
  master.fetchPriority='high';
  master.src='./ink.webp?v=1325ecbc3344';
  let image=master,enhance=false;
  const art=shaderProgram(gl,inkVertex,inkFragment);
  const {w,h,map}=makeStrokeMap();
  let preview;
  if(parent!==window && location.origin!=='null'){
    try{preview=parent.document.getElementById('ink-preview')?.textContent;}catch{}
  }
  if(!preview)await master.decode();
  else{
    const full=master.decode().then(()=>true,()=>false);
    let timer;
    const deadline=new Promise(resolve=>{
      timer=setTimeout(()=>resolve(false),Math.max(0,7950-parent.performance.now()));
    });
    const decoded=await Promise.race([full,deadline]);
    clearTimeout(timer);
    if(!decoded){
      image=new Image();
      image.src='data:image/webp;base64,'+preview;
      await image.decode();
      full.then(ok=>{enhance=ok;});
    }
  }
  gl.activeTexture(gl.TEXTURE0);
  const paper=uploadTexture(gl,image,true);
  const timing=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,timing);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,map);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return {image,draw(t,rect){
    if(t<.06||t>5.49)return;
    gl.useProgram(art.program);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,timing);
    gl.uniform1i(art.marks,1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,paper);
    if(enhance){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,master);
      gl.generateMipmap(gl.TEXTURE_2D);
      enhance=false;
    }
    gl.uniform1i(art.copybook,0);
    gl.uniform4fv(art.layoutBox,rect);
    gl.uniform1f(art.elapsed,t);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.disable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
  }};
}
