import type { BorealAtmosphereActionsValue } from "@/components/boreal/BorealAtmosphereContext";

const QUAD_VERT = `
attribute vec2 aPos;
attribute vec2 aUv;
uniform vec4 uRect;
uniform vec2 uSize;
varying vec2 v;
void main(){
  v=vec2(aUv.x,1.-aUv.y);
  vec2 world=uRect.xy+aPos*uRect.zw;
  vec2 ndc=world/max(uSize*.5,vec2(1.));
  gl_Position=vec4(ndc,0.,1.);
}`;

// The folds travel independently of the fine rays, which stream along each curtain.
const SKY_FRAG = `
precision highp float;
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

const SCENERY_FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D artwork;
uniform float hearth, time, wind;
uniform bool cabin;
void main(){
  vec4 c=texture2D(artwork,v);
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

const SNOW_VERT = `
precision highp float;
uniform float time, wind, ratio;
uniform vec2 size, windowCenter;
attribute vec3 position;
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

const SNOW_FRAG = `
precision highp float;
varying float lit,opacity;
void main(){
  float alpha=1.-smoothstep(.09,.5,length(gl_PointCoord-.5));
  gl_FragColor=vec4(mix(vec3(.91,.97,1.),vec3(1.,.71,.34),lit),alpha*opacity);
}`;

const LAYER_NAMES = ["ridge", "lodge", "pines"] as const;
const DEPTHS = [0.23, 0.5, 1] as const;
const SNOW_DENSITY = [4700, 8100, 22000] as const;
const SNOW_COUNT = 240;

type ParallelCompileExt = { COMPLETION_STATUS_KHR: number } | null;

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

async function decodeTextureSource(
  url: string,
  signal: AbortSignal,
): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`Failed to fetch ${url}`);
      const blob = await response.blob();
      if (signal.aborted) throw new Error("aborted");
      return await createImageBitmap(blob);
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }

  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    const onAbort = () => reject(new Error("aborted"));
    signal.addEventListener("abort", onAbort, { once: true });
    img.onload = () => {
      signal.removeEventListener("abort", onAbort);
      if (typeof img.decode === "function") {
        img.decode().then(
          () => resolve(img),
          () => resolve(img),
        );
      } else {
        resolve(img);
      }
    };
    img.onerror = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error(`Failed to load ${url}`));
    };
    img.src = url;
  });
}

function startProgramLink(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string,
) {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vs || !fs || !program) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    if (program) gl.deleteProgram(program);
    return null;
  }
  gl.shaderSource(vs, vertSrc);
  gl.compileShader(vs);
  gl.shaderSource(fs, fragSrc);
  gl.compileShader(fs);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  return { program, vs, fs };
}

function finalizeProgram(
  gl: WebGL2RenderingContext,
  pending: {
    program: WebGLProgram;
    vs: WebGLShader;
    fs: WebGLShader;
  } | null,
): WebGLProgram | null {
  if (!pending) return null;
  const { program, vs, fs } = pending;
  const ok = Boolean(gl.getProgramParameter(program, gl.LINK_STATUS));
  gl.detachShader(program, vs);
  gl.detachShader(program, fs);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!ok) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function uploadTexture(
  gl: WebGL2RenderingContext,
  source: ImageBitmap | HTMLImageElement,
): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  return tex;
}

function closeSource(source: ImageBitmap | HTMLImageElement) {
  if (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap) {
    source.close();
  }
}

export async function createWinterScene(
  canvas: HTMLCanvasElement,
  state: BorealAtmosphereActionsValue,
  existingContext?: WebGL2RenderingContext | null,
) {
  const maybeGl =
    existingContext ??
    canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
  if (!maybeGl) {
    throw new Error("WebGL2 unavailable");
  }
  const gl: WebGL2RenderingContext = maybeGl;

  const abort = new AbortController();
  let disposed = false;

  const target = canvas.parentElement!;
  const compact = canvas.clientWidth <= 820;
  const suffix = compact ? "-small.webp" : ".webp";

  // Start off-thread WebP fetching/decoding while kicking off shader compilation.
  const sourcesPromise = Promise.all(
    LAYER_NAMES.map((name) =>
      decodeTextureSource(`/winter/${name}${suffix}`, abort.signal),
    ),
  );

  // Kick off all three shader programs so drivers can compile them in parallel.
  const parallelExt = gl.getExtension(
    "KHR_parallel_shader_compile",
  ) as ParallelCompileExt;

  let skyProg: WebGLProgram | null = null;
  let sceneryProg: WebGLProgram | null = null;
  let snowProg: WebGLProgram | null = null;
  let quadBuffer: WebGLBuffer | null = null;
  let skyVao: WebGLVertexArrayObject | null = null;
  let sceneryVao: WebGLVertexArrayObject | null = null;
  let snowBuffers: WebGLBuffer[] = [];
  let snowVaos: WebGLVertexArrayObject[] = [];
  let textures: WebGLTexture[] = [];

  const snowData = [0, 1, 2].map((layerIndex) => {
    const data = new Float32Array(SNOW_COUNT * 4);
    for (let i = 0; i < SNOW_COUNT; i++) {
      const base = i * 4;
      data[base] = Math.random();
      data[base + 1] = Math.random();
      data[base + 2] = Math.random();
      data[base + 3] =
        0.25 + layerIndex * 0.75 + Math.random() * (layerIndex + 0.5);
    }
    return data;
  });

  // Uniform & attribute caches (repopulated cleanly on context restore)
  let skyLocs!: {
    aPos: number;
    aUv: number;
    uRect: WebGLUniformLocation | null;
    uSize: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    portrait: WebGLUniformLocation | null;
    strength: WebGLUniformLocation | null;
    size: WebGLUniformLocation | null;
  };
  let sceneryLocs!: {
    aPos: number;
    aUv: number;
    uRect: WebGLUniformLocation | null;
    uSize: WebGLUniformLocation | null;
    artwork: WebGLUniformLocation | null;
    hearth: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    wind: WebGLUniformLocation | null;
    cabin: WebGLUniformLocation | null;
  };
  let snowLocs!: {
    position: number;
    radius: number;
    time: WebGLUniformLocation | null;
    wind: WebGLUniformLocation | null;
    ratio: WebGLUniformLocation | null;
    size: WebGLUniformLocation | null;
    windowCenter: WebGLUniformLocation | null;
  };

  async function buildGpuResources(
    sources: Array<ImageBitmap | HTMLImageElement>,
  ): Promise<boolean> {
    if (disposed || gl.isContextLost()) return false;

    const pSky = startProgramLink(gl, QUAD_VERT, SKY_FRAG);
    const pScenery = startProgramLink(gl, QUAD_VERT, SCENERY_FRAG);
    const pSnow = startProgramLink(gl, SNOW_VERT, SNOW_FRAG);

    if (parallelExt) {
      const list = [pSky, pScenery, pSnow];
      for (let tries = 0; tries < 40; tries++) {
        if (disposed || gl.isContextLost()) return false;
        const done = list.every(
          (item) =>
            !item ||
            Boolean(
              gl.getProgramParameter(
                item.program,
                parallelExt.COMPLETION_STATUS_KHR,
              ),
            ),
        );
        if (done) break;
        await nextFrame();
      }
    } else {
      await yieldToMain();
    }

    if (disposed || gl.isContextLost()) return false;

    skyProg = finalizeProgram(gl, pSky);
    await yieldToMain();
    if (disposed || gl.isContextLost()) return false;
    sceneryProg = finalizeProgram(gl, pScenery);
    await yieldToMain();
    if (disposed || gl.isContextLost()) return false;
    snowProg = finalizeProgram(gl, pSnow);

    if (!skyProg || !sceneryProg || !snowProg) {
      return false;
    }

    skyLocs = {
      aPos: gl.getAttribLocation(skyProg, "aPos"),
      aUv: gl.getAttribLocation(skyProg, "aUv"),
      uRect: gl.getUniformLocation(skyProg, "uRect"),
      uSize: gl.getUniformLocation(skyProg, "uSize"),
      time: gl.getUniformLocation(skyProg, "time"),
      portrait: gl.getUniformLocation(skyProg, "portrait"),
      strength: gl.getUniformLocation(skyProg, "strength"),
      size: gl.getUniformLocation(skyProg, "size"),
    };
    sceneryLocs = {
      aPos: gl.getAttribLocation(sceneryProg, "aPos"),
      aUv: gl.getAttribLocation(sceneryProg, "aUv"),
      uRect: gl.getUniformLocation(sceneryProg, "uRect"),
      uSize: gl.getUniformLocation(sceneryProg, "uSize"),
      artwork: gl.getUniformLocation(sceneryProg, "artwork"),
      hearth: gl.getUniformLocation(sceneryProg, "hearth"),
      time: gl.getUniformLocation(sceneryProg, "time"),
      wind: gl.getUniformLocation(sceneryProg, "wind"),
      cabin: gl.getUniformLocation(sceneryProg, "cabin"),
    };
    snowLocs = {
      position: gl.getAttribLocation(snowProg, "position"),
      radius: gl.getAttribLocation(snowProg, "radius"),
      time: gl.getUniformLocation(snowProg, "time"),
      wind: gl.getUniformLocation(snowProg, "wind"),
      ratio: gl.getUniformLocation(snowProg, "ratio"),
      size: gl.getUniformLocation(snowProg, "size"),
      windowCenter: gl.getUniformLocation(snowProg, "windowCenter"),
    };

    // Upload one texture per yielded turn so uploads never stack into a long task.
    textures = [];
    for (const source of sources) {
      if (disposed || gl.isContextLost()) return false;
      const tex = uploadTexture(gl, source);
      if (!tex) return false;
      textures.push(tex);
      await yieldToMain();
    }

    if (disposed || gl.isContextLost()) return false;

    quadBuffer = gl.createBuffer();
    if (!quadBuffer) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -0.5, -0.5, 0, 0, 0.5, -0.5, 1, 0, -0.5, 0.5, 0, 1, 0.5, 0.5, 1, 1,
      ]),
      gl.STATIC_DRAW,
    );

    skyVao = gl.createVertexArray();
    sceneryVao = gl.createVertexArray();
    if (!skyVao || !sceneryVao) return false;

    gl.bindVertexArray(skyVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.enableVertexAttribArray(skyLocs.aPos);
    gl.vertexAttribPointer(skyLocs.aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(skyLocs.aUv);
    gl.vertexAttribPointer(skyLocs.aUv, 2, gl.FLOAT, false, 16, 8);

    gl.bindVertexArray(sceneryVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.enableVertexAttribArray(sceneryLocs.aPos);
    gl.vertexAttribPointer(sceneryLocs.aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(sceneryLocs.aUv);
    gl.vertexAttribPointer(sceneryLocs.aUv, 2, gl.FLOAT, false, 16, 8);

    snowBuffers = [];
    snowVaos = [];
    for (const data of snowData) {
      const buf = gl.createBuffer();
      const vao = gl.createVertexArray();
      if (!buf || !vao) return false;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(snowLocs.position);
      gl.vertexAttribPointer(snowLocs.position, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(snowLocs.radius);
      gl.vertexAttribPointer(snowLocs.radius, 1, gl.FLOAT, false, 16, 12);
      snowBuffers.push(buf);
      snowVaos.push(vao);
    }
    gl.bindVertexArray(null);

    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(
      gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,
      gl.ONE,
      gl.ONE_MINUS_SRC_ALPHA,
    );
    gl.clearColor(0, 0, 0, 0);

    return true;
  }

  function releaseGpuResources() {
    gl.bindVertexArray(null);
    for (const vao of snowVaos) gl.deleteVertexArray(vao);
    snowVaos = [];
    if (skyVao) {
      gl.deleteVertexArray(skyVao);
      skyVao = null;
    }
    if (sceneryVao) {
      gl.deleteVertexArray(sceneryVao);
      sceneryVao = null;
    }
    for (const tex of textures) gl.deleteTexture(tex);
    textures = [];
    for (const buf of snowBuffers) gl.deleteBuffer(buf);
    snowBuffers = [];
    if (quadBuffer) {
      gl.deleteBuffer(quadBuffer);
      quadBuffer = null;
    }
    if (skyProg) {
      gl.deleteProgram(skyProg);
      skyProg = null;
    }
    if (sceneryProg) {
      gl.deleteProgram(sceneryProg);
      sceneryProg = null;
    }
    if (snowProg) {
      gl.deleteProgram(snowProg);
      snowProg = null;
    }
  }

  const sources = await sourcesPromise;
  if (disposed) {
    sources.forEach(closeSource);
    return () => {};
  }

  let ready = await buildGpuResources(sources).finally(() =>
    sources.forEach(closeSource),
  );

  if (!ready || disposed) {
    releaseGpuResources();
    if (!disposed) {
      throw new Error("WebGL2 winter scene initialization failed");
    }
    return () => {};
  }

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
  let w = 0,
    h = 0,
    layerW = 0,
    layerH = 0,
    originX = 0,
    originY = 0;
  let time = 0,
    portrait = 0,
    strength = 1,
    hearth = 0,
    wind = 0,
    ratio = 1,
    winX = 0.73,
    winY = 0.742;
  const snowDrawCounts = [0, 0, 0];

  function resize() {
    if (!ready || !skyProg || gl.isContextLost()) return;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const landscape = window.matchMedia(
      "(min-width: 540px) and (max-height: 500px) and (min-aspect-ratio: 3/2)",
    ).matches;
    const phone = !landscape && (w / h <= 1.1 || w <= 740);
    const scale = phone
      ? Math.min(w / 565, h / 590)
      : Math.max(w / 1960, Math.min(w / 1370, h / 765));
    originX = (phone ? 0.61 : 0.73) * w - 460 * scale - w / 2;
    originY = h / 2 - (phone ? 0.79 : 0.742) * h;
    winX = (phone ? 0.61 : 0.73) - (23 * scale) / w;
    winY = (phone ? 0.79 : 0.742) - (55 * scale) / h;
    portrait = Number(phone);
    ratio =
      Math.min(
        window.devicePixelRatio || 1,
        phone ? 1.5 : 1.35,
        Math.sqrt(2560000 / (w * h)),
      ) * quality;
    const backingW = Math.max(1, Math.round(w * ratio));
    const backingH = Math.max(1, Math.round(h * ratio));
    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }
    gl.viewport(0, 0, backingW, backingH);
    layerW = 2200 * scale;
    layerH = 860 * scale;
    for (let i = 0; i < 3; i++) {
      snowDrawCounts[i] = Math.min(
        SNOW_COUNT,
        Math.ceil((w * h * quality) / SNOW_DENSITY[i]),
      );
    }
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
    if (!skyProg || !sceneryProg || !snowProg || gl.isContextLost()) return;
    const blend = 1 - Math.exp(-dt * 4);
    px += (tx - px) * blend;
    py += (ty - py) * blend;
    const t = (time += dt);
    wind = Math.sin(t * 0.31) + 0.32 * Math.sin(t * 0.81);
    strength = 0.4 + state.auroraStrengthRef.current * 0.01;
    hearth += (Number(state.stokedRef.current) - hearth) * (dt ? blend : 1);
    const showSnow = state.snowRef.current === "flurry";

    gl.clear(gl.COLOR_BUFFER_BIT);

    // 0: Sky + Aurora + Stars + Meteor
    gl.useProgram(skyProg);
    gl.bindVertexArray(skyVao);
    gl.uniform4f(skyLocs.uRect, 0, 0, w, h);
    gl.uniform2f(skyLocs.uSize, w, h);
    gl.uniform1f(skyLocs.time, t);
    gl.uniform1f(skyLocs.portrait, portrait);
    gl.uniform1f(skyLocs.strength, strength);
    gl.uniform2f(skyLocs.size, w, h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Interleaved layers (1: ridge, 3: lodge/cabin, 5: pines) and snow planes (2, 4, 6)
    gl.activeTexture(gl.TEXTURE0);
    for (let i = 0; i < 3; i++) {
      const depth = DEPTHS[i];
      const lx = originX - px * depth * 12;
      const ly = originY + py * depth * 6 - scroll * (1 - depth) * 58;

      gl.useProgram(sceneryProg);
      gl.bindVertexArray(sceneryVao);
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.uniform1i(sceneryLocs.artwork, 0);
      gl.uniform4f(sceneryLocs.uRect, lx, ly, layerW, layerH);
      gl.uniform2f(sceneryLocs.uSize, w, h);
      gl.uniform1f(sceneryLocs.hearth, hearth);
      gl.uniform1f(sceneryLocs.time, t);
      gl.uniform1f(sceneryLocs.wind, wind);
      gl.uniform1i(sceneryLocs.cabin, i === 1 ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (showSnow && snowDrawCounts[i] > 0) {
        gl.useProgram(snowProg);
        gl.bindVertexArray(snowVaos[i]);
        gl.uniform1f(snowLocs.time, t);
        gl.uniform1f(snowLocs.wind, wind);
        gl.uniform1f(snowLocs.ratio, ratio);
        gl.uniform2f(snowLocs.size, w, h);
        gl.uniform2f(snowLocs.windowCenter, winX, winY);
        gl.drawArrays(gl.POINTS, 0, snowDrawCounts[i]);
      }
    }

    if (!target.hasAttribute("data-live")) {
      canvas.style.opacity = "1";
      target.setAttribute("data-live", "");
    }
  }

  function tick(now: number) {
    const elapsed = now - prev;
    const interval = quality < 1 || portrait || compact ? 1000 / 30 : 1000 / 60;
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
    if (!ready || !active || document.hidden || gl.isContextLost() || !skyProg)
      return;
    onScroll();
    draw(0);
    if (!state.motionPausedRef.current) {
      prev = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function lost(event?: Event) {
    event?.preventDefault();
    ready = false;
    cancelAnimationFrame(frame);
    target.removeAttribute("data-live");
    canvas.style.opacity = "0";
  }

  async function restored() {
    if (disposed) return;
    try {
      const reloaded = await Promise.all(
        LAYER_NAMES.map((name) =>
          decodeTextureSource(`/winter/${name}${suffix}`, abort.signal),
        ),
      );
      if (disposed) {
        reloaded.forEach(closeSource);
        return;
      }
      ready = await buildGpuResources(reloaded).finally(() =>
        reloaded.forEach(closeSource),
      );
      if (ready && !disposed) {
        resize();
      }
    } catch {
      // Leave static fallback visible if context recovery fails.
    }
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
  canvas.addEventListener("webglcontextrestored", restored, options);

  const unsubscribe = state.subscribeAtmosphereChange(refresh);
  resize();

  return () => {
    disposed = true;
    abort.abort();
    lost();
    events.abort();
    unsubscribe();
    observer.disconnect();
    sizeObserver.disconnect();
    cancelAnimationFrame(frame);
    releaseGpuResources();
  };
}
