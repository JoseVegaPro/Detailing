// A single full-screen triangle shades a glass beaker with a transparent background.
// Time 0–1 fills it, 1–2 adds dye, 2–3 stirs the plume into solution.
(() => {
  const fragment = `
precision highp float;
uniform vec2 size;
uniform vec3 dye;
uniform float t, dose, day;
const float R=.232, TOP=.345, BASE=-.375, TILT=.15; // TILT: how round the rim looks from this height
float bell(float x) { return exp(-x*x); }
float hash(vec2 p) { return fract(sin(dot(p,vec2(71.3,43.7)))*471.78); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p) {
  float v=0., k=.5;
  for(int i=0;i<4;i++){ v+=k*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; k*=.5; }
  return v;
}
// Distance to an ellipse outline, negative inside.
float oval(vec2 p, vec2 r) {
  float k=length(p/r);
  return (k-1.)*k/max(length(p/(r*r)),.001);
}
// Everything is drawn with transparency, so the glass stands on whatever is behind it.
void lay(inout vec4 c, vec3 color, float a) {
  a=clamp(a,0.,1.);
  c=vec4(color*a+c.rgb*(1.-a), a+c.a*(1.-a));
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*size)/size.y;
  float x=p.x, y=p.y, a=abs(x), aa=1.2/size.y;
  float n=min(a/R,1.), h=sqrt(max(0.,1.-n*n));
  float water=smoothstep(0.,.95,t), ink=clamp(t-1.,0.,1.), stir=smoothstep(2.,3.,t);
  float rush=sin(3.14159*clamp(t-2.,0.,1.));
  float moving=1.-smoothstep(2.6,3.,t);
  float floorY=BASE-TILT*R*h+.05*pow(n,7.);       // rounded foot, seen slightly from above
  float inner=floorY+.026-.012*n;
  float level=mix(BASE-.02,.235,water*(1.-dose*(1.-smoothstep(0.,.8,ink))));
  float surface=level+moving*((.0035+.006*rush)*sin(x*24.+t*12.)*step(.02,t))+rush*.05*(n*n-.5);
  vec3 clear=mix(vec3(.42,.70,.90),vec3(.66,.84,.94),day);
  vec4 c=vec4(0.);

  // Shadow on the table, and light coloured by the liquid falling through it.
  vec2 g=vec2(x-.02,y-BASE+.026);
  float full=smoothstep(.3,1.,water), tinted=smoothstep(.35,1.,ink);
  float table=smoothstep(.5*size.x/size.y,.5*size.x/size.y-.07,a); // fades out before the canvas ends
  lay(c,vec3(.05,.06,.09),table*mix(.5,.23,day)*exp(-pow(length(g/vec2(.250,.050)),4.)));
  lay(c,mix(clear,dye,tinted),table*full*mix(.34,.42,day)*exp(-pow(length((g-vec2(.055,-.012))/vec2(.225,.040)),2.)));

  // The far side of the glass.
  float flare=.018*smoothstep(.055,0.,TOP-y);
  float rim=oval(vec2(x,y-TOP),vec2(R+.018,(R+.018)*TILT));
  float walls=max(a-R-flare,max(floorY-y,y-TOP));
  float glass=1.-smoothstep(-aa,aa,min(walls,rim));
  lay(c,mix(vec3(.55,.68,.82),vec3(.80,.84,.89),day),glass*mix(.10,.20,day));

  // Liquid.
  float W=R-.011, hl=sqrt(max(0.,1.-pow(min(a/W,1.),2.)));
  float disc=oval(vec2(x,y-surface),vec2(W,W*TILT));
  float volume=max(a-W,max(inner-y,y-surface));
  float wet=(1.-smoothstep(-aa,aa,min(volume,max(disc,inner-y))))*smoothstep(0.,.08,t);
  float depth=max(0.,surface-TILT*W*hl-y);
  float around=asin(clamp(x/W,-1.,1.));
  // Dye sinks in curling plumes, then a stir winds it round the glass.
  float spin=stir*7.;
  vec2 warp=vec2(cloud(vec2(x*9.+3.,depth*7.-t*1.1)),cloud(vec2(x*9.-t*.5,depth*7.+9.)))-.47;
  float reach=ink*ink*(3.-2.*ink)*.82;
  float wide=.030+.24*smoothstep(0.,1.,ink)*(.45+.55*smoothstep(reach,0.,depth))+.10*bell((depth-reach*.78)*9.);
  float plume=smoothstep(wide,wide*.25,abs(x+warp.x*.26))*smoothstep(reach+.03,reach-.10,depth+warp.y*.26);
  float curls=cloud(vec2(around*1.5+spin+warp.x*2.2,depth*8.-around*1.1+warp.y*2.2));
  float back=cloud(vec2(-around*1.4+spin*.8+5.,depth*7.+around+warp.x));
  plume*=.50+1.0*smoothstep(.25,.62,curls);
  float ribbons=smoothstep(.30,.60,curls)*.65+smoothstep(.32,.62,back)*.35;
  float tint=mix(plume*step(.001,ink),ribbons,smoothstep(0.,.35,stir));
  tint=mix(tint,1.,smoothstep(.45,1.,stir));
  tint=clamp(tint,0.,1.);
  // Longer path through the middle: deeper colour. The far wall focuses light to the right.
  float path=.35+.65*hl;
  vec3 deep=pow(dye,vec3(1.+.30*path))*(1.06-.10*path);
  vec3 body=mix(clear*(1.02-.10*path),deep,tint);
  body+=mix(.13,.17,day)*bell((n*sign(x)-.52)*3.6)*(.6+.4*tint)*mix(clear,mix(dye,vec3(1),.35),tint);
  body=mix(body,mix(clear,dye,tint)*.6+.4,.16*smoothstep(-.32,.22,y)*(1.-.5*n)); // lighter near the surface
  body*=1.-.24*smoothstep(.80,1.,n)-.10*smoothstep(.25,0.,y-floorY)*(1.-.5*h);
  body+=.20*mix(clear,dye,tint)*bell((y-inner-.012)*46.);
  float thick=mix(mix(.30,.36,day)+.10*(1.-hl),.88,tint);
  lay(c,body,wet*thick);
  // Bubbles ride up while it is moving.
  for(int i=0;i<2;i++){
    float s=17.+float(i)*13.;
    vec2 q=vec2(x+.008*sin(17.*y+t*5.),y-t*(.13+.08*float(i)))*s;
    float seed=hash(floor(q)+float(i)*7.);
    float r=length(fract(q)-vec2(.3+.4*seed,.5)), size=.05+.10*fract(seed*7.);
    float air=step(.74,seed)*moving*step(volume,-.012)*smoothstep(.02,.05,depth);
    lay(c,vec3(1),air*(.42*bell((r-size)*22.)+.10*step(r,size)));
  }
  // The surface: a paler disc with a bright meniscus where it climbs the glass.
  float on=(1.-smoothstep(-aa,aa,disc))*smoothstep(0.,.08,t);
  float top=mix(smoothstep(0.,.5,ink)*(1.-smoothstep(.02,.17,abs(x+warp.x*.2))),1.,smoothstep(0.,.5,stir));
  top*=step(.001,ink);
  vec3 skin=mix(mix(clear,vec3(1),.45),mix(dye,vec3(1),.30),top);
  skin+=.16*bell((x+.07+.03*sin(y*160.+t*9.)*moving)*15.);
  lay(c,skin,on*mix(.55,.88,top));
  lay(c,mix(vec3(1),mix(clear,dye,top),.25),bell(disc*size.y/1.5)*wet*.75);

  // Near side: edges pick up the room, the middle stays clear.
  vec3 line=mix(vec3(.80,.89,.98),vec3(.30,.35,.42),day);
  float side=smoothstep(.86,1.,a/(R+flare));
  float wall=1.-smoothstep(-aa,aa,walls);
  lay(c,line,wall*side*mix(.34,.30,day));
  lay(c,line,bell((a-R-flare+.002)*size.y/1.5)*step(floorY+.02,y)*step(y,TOP)*mix(.62,.50,day));
  // Thick base: a bright lens with a dark line under it.
  float foot=y-floorY;
  lay(c,vec3(1),wall*bell((foot-.017)*105.)*mix(.30,.62,day)*(.45+.55*h));
  lay(c,line,bell(foot*size.y/1.7)*mix(.50,.46,day)*step(a,R));
  // Window light: a tall soft panel on the left, a thin one on the right.
  float tall=smoothstep(BASE+.03,BASE+.10,y)*smoothstep(TOP-.035,TOP-.085,y);
  float panel=smoothstep(-.193,-.187,x)*smoothstep(-.148,-.156,x);
  lay(c,vec3(1),tall*panel*mix(.26,.50,day)*(.55+.45*smoothstep(-.3,.3,y)));
  lay(c,vec3(1),tall*(.34*bell((x+.137)*330.)+.42*bell((x-.201)*170.))*mix(.75,1.,day));
  // Etched marks, following the curve of the glass.
  float my=y+TILT*R*h-.02, row=my*22.;
  float major=1.-mod(floor(row+.5),2.);
  float mark=smoothstep(aa,-aa,abs(fract(row+.5)-.5)/22.-.0019)*step(abs(my+.005),.235)
    *smoothstep(-aa,aa,x-mix(.112,.080,major))*smoothstep(aa,-aa,x-.150);
  vec3 etched=mix(vec3(.92,.96,1.),mix(vec3(.30,.35,.42),vec3(1),wet),day);
  lay(c,etched,mark*mix(.70,.85,day));

  // Water, then product, poured in.
  float pour=smoothstep(0.,.10,fract(t))*smoothstep(.86,.66,fract(t))*step(t,1.999);
  float jet=.0125*pour*(1.+.10*sin(y*46.+t*50.))*(1.+.35*smoothstep(.2,.5,y));
  float flow=smoothstep(jet+aa,jet-aa,a)*step(surface-.012,y)*step(.001,pour);
  vec3 poured=mix(clear,dye,step(1.,t));
  lay(c,poured*(.82+.30*bell((x+.004)*260.)),flow*mix(.62,.96,step(1.,t)));
  lay(c,vec3(1),flow*.6*bell((x+.004)*520.));
  float ring=oval(vec2(x,y-surface),vec2(.030+.05*fract(t*5.),(.030+.05*fract(t*5.))*TILT*1.3));
  lay(c,vec3(1),pour*on*.55*bell(ring*size.y/2.)*(1.-fract(t*5.)));

  // Rolled lip, brighter at the front.
  float lip=abs(rim+.004);
  lay(c,mix(vec3(.72,.82,.93),vec3(.62,.67,.73),day),(1.-smoothstep(.0045-aa,.0045+aa,lip))*mix(.40,.55,day));
  lay(c,line,bell(rim*size.y/1.5)*mix(.55,.50,day));
  lay(c,vec3(1),bell((rim+.005)*size.y/1.6)*(.45+.5*step(y,TOP)));
  gl_FragColor=c;
}`;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function create(guide) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const gl = canvas.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});
    if (!gl) return null;
    const program = gl.createProgram();
    function shader(type, source) {
      const unit = gl.createShader(type);
      gl.shaderSource(unit,source);
      gl.compileShader(unit);
      if (!gl.getShaderParameter(unit, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(unit));
      gl.attachShader(program, unit);
    }
    shader(gl.VERTEX_SHADER,'attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}');
    shader(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const pos = gl.getAttribLocation(program,'pos');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    const uniform = key => gl.getUniformLocation(program,key);
    const time = uniform('t'), size = uniform('size');
    const day = uniform('day');
    document.addEventListener('lightingchange', () => {
      if (lastTime !== undefined) render(lastTime);
    });
    let frame, lastTime;
    function render(t) {
      if (!canvas.isConnected || !canvas.clientWidth || !canvas.clientHeight) return;
      const scale = Math.min(2,devicePixelRatio);
      const w = Math.round(canvas.clientWidth*scale), h = Math.round(canvas.clientHeight*scale);
      if (canvas.width!==w || canvas.height!==h) {
        canvas.width=w; canvas.height=h;
        gl.viewport(0,0,w,h);
      }
      gl.uniform2f(size,w,h);
      // The guide's tile is light in both themes, like the product photos.
      gl.uniform1f(day,guide || document.documentElement.dataset.theme === 'light' ? 1 : 0);
      gl.uniform1f(time,t);
      gl.drawArrays(gl.TRIANGLES,0,3);
      lastTime = t;
      return true;
    }
    new ResizeObserver(() => {
      if (lastTime !== undefined) render(lastTime);
    }).observe(canvas);
    function play(state='all', color, ratio) {
      cancelAnimationFrame(frame);
      if (color) {
        gl.uniform3fv(uniform('dye'),color.slice(1).match(/../g).map(v=>parseInt(v,16)/255));
        gl.uniform1f(uniform('dose'),1/(1+Number(ratio)));
      }
      const end = {empty:0,water:1,product:2,mixed:3,all:3}[state];
      const start = state==='all' ? 0 : Math.max(0,end-1);
      const begin = performance.now();
      function draw(now) {
        const t = still.matches ? end : Math.min(end,start+Math.max(0,now-begin)/875);
        if (render(t) && t<end) frame=requestAnimationFrame(draw);
      }
      frame=requestAnimationFrame(draw);
    }
    return {canvas,play};
  }
  const views = new Map();
  window.liquidView = (host,color,ratio) => {
    const guide = host.classList.contains('guide-product');
    if (!views.has(guide)) {
      try { views.set(guide,create(guide)); } catch (error) { console.warn(error);views.set(guide,null); }
    }
    const view = views.get(guide);
    if (!view) return;
    host.append(view.canvas);
    host.classList.add('liquid-ready');
    view.play(guide?'empty':'all',color,ratio);
    return view;
  };
})();
