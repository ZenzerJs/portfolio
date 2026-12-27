import * as THREE from "three";
import type { BorealAtmosphereActionsValue } from "@/components/boreal/BorealAtmosphereContext";

const vertexShader = `
varying vec2 v;
void main(){
  v=vec2(uv.x,1.-uv.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

// The folds travel independently of the fine rays, which stream along each curtain.
const sky = `
varying vec2 v;
uniform float time, portrait, strength;
uniform vec2 size;
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(float x){
  float i=floor(x), f=fract(x);
  return mix(hash(vec2(i,0.)),hash(vec2(i+1.,0.)),f*f*(3.-2.*f));
}
void main(){
  float y=v.y;
  float h=clamp(y/.66,0.,1.);
  vec3 col=vec3(4.,14.,32.)/255.+vec3(78.,114.,140.)/255.*h*h;
  vec2 p=v*size/33.;
  float star=hash(floor(p));
  vec2 d=fract(p)-.12-.76*vec2(hash(floor(p)+3.),hash(floor(p)+25.));
  float bright=.65+.3*sin(star*500.+time*1.25);
  col+=bright*(1.-smoothstep(.0,.034,length(d)))*step(.56,star)*(1.-smoothstep(.2,.65,y));
  col+=step(.989,star)*bright*exp(-48.*min(length(d*vec2(.2,1.)),length(d*vec2(1.,.2))));
  // An occasional meteor crosses the clear part of the sky.
  float age=mod(time+12.,24.);
  if(age<1.55){
    vec2 trail=(v-vec2(.81-.29*age,.045+.125*age))*size;
    vec2 axis=normalize(vec2(.29,-.125)*size);
    float across=dot(trail,vec2(-axis.y,axis.x));
    float along=dot(trail,axis);
    col+=vec3(.77,.93,1.)*exp(-abs(across)*1.25-max(along,0.)*.016)
      *smoothstep(-3.,0.,along)*sin(age*2.0268);
  }
  float a=mix(v.x,v.x*.5+.48,portrait);
  for(int i=0;i<3;i++){
    float j=float(i);
    float phase=time*(.09+.026*j);
    float x=a+(y-.4)*(v.x*.21-.026)+.018*sin(phase+j)+.009*sin(phase*1.6+9.*a);
    float edge=mix(.29,.46,portrait)+.10*sin(10.*x+sin(15.*x+phase*.36)+j*.46)
      +.08*sin(6.*x+j*.68)+.009*sin(48.*x+j*.5-phase)+.007*sin(82.*x+phase)+.052*j;
    float b=(edge-y)/(.39+.1*cos(x*18.+phase));
    float ray=.22+.14*noise(x*120.+phase)+.26*noise(x*620.-phase)+.105*cos(50.*x+phase);
    float glow=exp(-abs(b)*(b<0.?31.:4.8));
    float k=(glow*ray+.048*exp(-abs(b)*3.))*smoothstep(.16,.55,a)*strength;
    vec3 tint=i==2?vec3(.43,.31,.76):i==1?vec3(.18,.65,.7):vec3(.37,.84,.61);
    col+=tint*k*(1.-col);
  }
  gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)*.009,1.);
}`;

const scenery = `
varying vec2 v;
uniform sampler2D artwork;
uniform float hearth, time, wind;
uniform bool cabin;
void main(){
  vec4 c=texture2D(artwork,vec2(v.x,1.-v.y));
  if(cabin){
    // Art-space coordinates relative to the front steps.
    vec2 q=v*vec2(2200.,860.)-vec2(1560.,430.);
    float warm=.09+hearth*.30+.028*sin(3.4*time)+.024*sin(8.3*time+sin(time));
    vec2 light=(q-vec2(-23.,-55.))/vec2(100.,94.);
    c.rgb+=vec3(1.,.52,.15)*warm*exp(-dot(light,light));
    vec2 pool=(q-vec2(-22.,14.))/vec2(145.,19.);
    c.rgb+=vec3(1.,.56,.2)*warm*exp(-dot(pool,pool));
    float height=-q.y-221.;
    if(height>0.&&height<145.){
      float age=height/145.;
      float drift=age*(wind*42.+sin(age*8.-time*.75)*17.);
      float plume=(q.x-84.-drift)/(5.+age*21.);
      float fog=exp(-plume*plume)*(1.-age)*(.18+.07*sin(age*15.-time*1.4));
      if(c.a<.001)c=vec4(.78,.86,.98,fog);
    }
  }
  gl_FragColor=c;
}`;

const flakes = `
uniform float time, wind, ratio;
uniform vec2 size, windowCenter;
attribute float radius;
varying float lit, opacity;
void main(){
  float s=radius;
  float phase=position.z*6.283;
  float y=position.y+time*(.019+s*.014);
  float x=position.x+time*(.006+.002*s)+.026*wind+.014*sin(phase+time*.6);
  vec2 p=fract(vec2(x,y));
  lit=exp(-length((p-windowCenter)*size)/90.);
  opacity=(.25+.14*s+.12*sin(phase+time))*mix(.36,1.,smoothstep(.34,.59,p.x+p.y*.4));
  gl_Position=vec4(p.x*2.-1.,1.-2.*p.y,0.,1.);
  gl_PointSize=ratio*(1.+s*1.65);
}`;
const flakeColor = `
varying float lit,opacity;
void main(){
  float alpha=1.-smoothstep(.09,.5,length(gl_PointCoord-.5));
  gl_FragColor=vec4(mix(vec3(.91,.97,1.),vec3(1.,.71,.34),lit),alpha*opacity);
}`;

export async function createWinterScene(
  canvas: HTMLCanvasElement,
  state: BorealAtmosphereActionsValue,
) {
  const loader = new THREE.TextureLoader();
  const compact = canvas.clientWidth <= 820;
  const textures = await Promise.all(
    ["ridge", "lodge", "pines"].map((name) =>
      loader.loadAsync("/winter/" + name + (compact ? "-small" : "") + ".webp"),
    ),
  );
  for (const texture of textures) {
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
  }
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
  });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 10;
  const u = {
    time: { value: 0 },
    portrait: { value: 0 },
    strength: { value: 1 },
    hearth: { value: 0 },
    wind: { value: 0 },
    ratio: { value: 1 },
    size: { value: new THREE.Vector2() },
    windowCenter: { value: new THREE.Vector2() },
  };
  const quad = new THREE.PlaneGeometry(1, 1);
  function plane(order: number, texture?: THREE.Texture) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...u,
        artwork: { value: texture },
        cabin: { value: order === 3 },
      },
      vertexShader,
      fragmentShader: texture ? scenery : sky,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    const m = new THREE.Mesh(quad, mat);
    m.renderOrder = order;
    scene.add(m);
    return m;
  }
  const skyPlane = plane(0);
  const layers = textures.map((tex, i) => plane([1, 3, 5][i], tex));
  const snow = [2, 4, 6].map((order, i) => {
    const geo = new THREE.BufferGeometry();
    const coords = Float32Array.from({ length: 720 }, () => Math.random());
    const radii = Float32Array.from(
      { length: 240 },
      () => 0.25 + i * 0.75 + Math.random() * (i + 0.5),
    );
    geo.setAttribute("position", new THREE.BufferAttribute(coords, 3));
    geo.setAttribute("radius", new THREE.BufferAttribute(radii, 1));
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: flakes,
        fragmentShader: flakeColor,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    );
    points.frustumCulled = false;
    points.renderOrder = order;
    scene.add(points);
    return points;
  });
  let frame = 0,
    prev = 0,
    active = true,
    slow = 0,
    quality = 1;
  let tx = 0,
    ty = 0,
    px = 0,
    py = 0,
    scroll = 0;
  const origin = new THREE.Vector2();
  const target = canvas.parentElement!;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const landscape = window.matchMedia(
      "(min-width: 540px) and (max-height: 500px) and (min-aspect-ratio: 3/2)",
    ).matches;
    const phone = !landscape && (w / h <= 1.1 || w <= 740);
    const scale = phone
      ? Math.min(w / 565, h / 590)
      : Math.max(w / 1960, Math.min(w / 1370, h / 765));
    origin.set(
      (phone ? 0.61 : 0.73) * w - 460 * scale - w / 2,
      h / 2 - (phone ? 0.79 : 0.742) * h,
    );
    u.windowCenter.value.set(
      (phone ? 0.61 : 0.73) - (23 * scale) / w,
      (phone ? 0.79 : 0.742) - (55 * scale) / h,
    );
    u.portrait.value = Number(phone);
    u.size.value.set(w, h);
    u.ratio.value =
      Math.min(
        window.devicePixelRatio,
        phone ? 1.5 : 1.35,
        Math.sqrt(2560000 / (w * h)),
      ) * quality;
    renderer.setDrawingBufferSize(w, h, u.ratio.value);
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: h / 2,
      bottom: -h / 2,
    });
    camera.updateProjectionMatrix();
    skyPlane.scale.set(w, h, 1);
    layers.forEach((layer) => layer.scale.set(2200 * scale, 860 * scale, 1));
    snow.forEach((p, i) =>
      p.geometry.setDrawRange(
        0,
        Math.min(240, Math.ceil((w * h * quality) / [4700, 8100, 22000][i])),
      ),
    );
    refresh();
  }
  function onScroll() {
    if (!active || state.motionPausedRef.current) return;
    scroll = Math.min(
      1,
      Math.max(0, -target.getBoundingClientRect().top / target.clientHeight),
    );
  }
  function draw(dt: number) {
    const blend = 1 - Math.exp(-dt * 4);
    px += (tx - px) * blend;
    py += (ty - py) * blend;
    const t = (u.time.value += dt);
    u.wind.value = Math.sin(t * 0.31) + 0.32 * Math.sin(t * 0.81);
    u.strength.value = 0.4 + state.auroraStrengthRef.current * 0.01;
    u.hearth.value +=
      (Number(state.stokedRef.current) - u.hearth.value) * (dt ? blend : 1);
    layers.forEach((p, i) => {
      const depth = [0.23, 0.5, 1][i];
      p.position.set(
        origin.x - px * depth * 12,
        origin.y + py * depth * 6 - scroll * (1 - depth) * 58,
        0,
      );
    });
    snow.forEach((p) => (p.visible = state.snowRef.current === "flurry"));
    renderer.render(scene, camera);
    if (!target.hasAttribute("data-live")) {
      canvas.style.opacity = "1";
      target.setAttribute("data-live", "");
    }
  }
  function tick(now: number) {
    const elapsed = now - prev;
    const interval =
      quality < 1 || u.portrait.value || compact ? 1000 / 30 : 1000 / 60;
    if (elapsed >= interval - 1.5) {
      // Allow occasional missed frames, but adapt to sustained GPU pressure.
      if (elapsed > interval * 1.22 && elapsed < 250 && quality === 1)
        slow += 2;
      else slow = Math.max(0, slow - 1);
      if (slow > 24) {
        quality = 0.72;
        resize();
        return;
      }
      prev = now;
      draw(Math.min(elapsed / 1000, 0.075));
    }
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    if (!active || document.hidden || renderer.getContext().isContextLost())
      return;
    onScroll();
    draw(0);
    if (!state.motionPausedRef.current) {
      prev = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function lost() {
    cancelAnimationFrame(frame);
    target.removeAttribute("data-live");
    canvas.style.opacity = "0";
  }
  function move(e: PointerEvent) {
    if (e.pointerType !== "mouse" || state.motionPausedRef.current) return;
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
  }
  function reset() {
    tx = ty = 0;
  }
  const observer = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    refresh();
  });
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  observer.observe(canvas);
  const events = new AbortController(),
    options = { signal: events.signal };
  window.addEventListener("scroll", onScroll, { ...options, passive: true });
  target.addEventListener("pointermove", move, options);
  target.addEventListener("pointerleave", reset, options);
  document.addEventListener("visibilitychange", refresh, options);
  canvas.addEventListener("webglcontextlost", lost, options);
  canvas.addEventListener("webglcontextrestored", resize, options);
  const unsubscribe = state.subscribeAtmosphereChange(refresh);
  resize();
  return () => {
    lost();
    events.abort();
    unsubscribe();
    observer.disconnect();
    sizeObserver.disconnect();
    cancelAnimationFrame(frame);
    textures.forEach((t) => t.dispose());
    quad.dispose();
    snow.forEach((s) => s.geometry.dispose());
    [skyPlane, ...layers, ...snow].forEach((p) => p.material.dispose());
    renderer.dispose();
  };
}
