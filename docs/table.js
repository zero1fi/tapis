// La table : un vrai tapis en 3D, une pile de jetons par jour du mois d'exemple. WebGL2 sans librairie.
// Le visiteur survole une pile, remplit la case du 30, et la caméra avance le long de la table avec le défilement.
const Table = (() => {
  const CELL = 2.4, R = 0.8, TH = 0.215, MAXS = 48, G = 30;
  const TONES = { gain: 0, loss: 1, flat: 2, big: 3 };
  const KIND = { casino: 0, bets: 1, trading: 2, savings: 3, custom: 4 };
  const GLYPHS = [
    "M20 11c3 4.200 7 6.200 7 9.800 0 3.200-4 4.400-5.800 1.900.2 2.400 1 4 2.300 5.300h-7c1.300-1.300 2.100-2.900 2.300-5.300C17 25.200 13 24 13 20.800c0-3.600 4-5.600 7-9.800Z",
    "M20 11.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17Zm0 4.700 3.600 2.600-1.400 4.300h-4.400l-1.400-4.300Z",
    "M14 18h1.800v-4h1.400v4H19v7h-1.800v3h-1.400v-3H14zM21 14h1.800v-3h1.400v3H26v8h-1.800v4h-1.400v-4H21z",
    "M13 24.500h14V28H13zM13 19h14v3.500H13zM15 13.500h14V17H15z",
    "M18.200 12h3.600v6.200H28v3.600h-6.200V28h-3.600v-6.200H12v-3.600h6.200z",
  ];
  const toneOf = (net) => (net >= 300 ? "big" : Math.abs(net) <= 2 ? "flat" : net > 0 ? "gain" : "loss");
  const count = (net) => Math.max(1, Math.min(16, Math.round(Math.sqrt(Math.abs(net)) * 0.6)));
  const spot = (d) => [-8.4 + ((d - 1) % 7) * CELL + CELL / 2 + 0.16, Math.floor((d - 1) / 7) * CELL + CELL / 2 + 0.2];
  // Hasard toujours identique, pour que la table ne change pas à chaque visite
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  let gl, cv, progC, progJ, vaoC, vaoJ, instBuf, inst, nIdx, texPrint, texGlyph, print2d;
  let now = 0, last = 0, raf = 0, dirty = true, hover = null, total = 0, texts = null, ready = false;
  const stacks = [], lamp = { x: 0, z: 0 }, mouse = { x: 0, y: 0 };
  let cam = null, want = null, vp = null, eye = [0, 0, 0];
  const onHover = [];

  const VSC = `#version 300 es
  in vec2 a; uniform mat4 uM; uniform vec2 uT; out vec2 p;
  void main(){ p = a*90. + uT; gl_Position = uM*vec4(p.x,0.,p.y,1.); }`;
  const FSC = `#version 300 es
  precision highp float; in vec2 p; out vec4 o;
  uniform vec4 uS[${MAXS}]; uniform int uN; uniform vec3 uL; uniform vec2 uT; uniform sampler2D uP; uniform vec4 uBox; uniform float uDim;
  float h(vec2 q){ q = fract(mod(q,251.)*vec2(.1234,.4562)); q += dot(q,q+45.32); return fract(q.x*q.y); }
  float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){
    float px = max(length(dFdx(p)),length(dFdy(p)));
    float fine = 1.-smoothstep(.012,.05,px), mid = 1.-smoothstep(.05,.2,px);
    float fib = (n(p*vec2(95.,34.))-.5)*fine + (n(p*vec2(31.,84.))-.5)*fine*.8 + (n(p*17.)-.5)*mid*.5;
    float mott = n(p*.55)*.5 + n(p*1.7+9.)*.3;
    vec3 felt = mix(vec3(.052,.205,.145), vec3(.078,.275,.195), mott) * (1.+fib*.42);
    vec2 uv = (p-uBox.xy)/(uBox.zw-uBox.xy);
    if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
      vec4 t = texture(uP,uv);
      float wear = .93+fib*.3-.1*smoothstep(.55,.95,n(p*2.3));
      felt = mix(felt, t.rgb/max(t.a,.001)*(.95+fib*.22), t.a*clamp(wear,0.,1.));
    }
    float sh = 1.;
    for(int i=0;i<uN;i++){
      vec4 s = uS[i]; vec2 d0 = p-s.xy; if(dot(d0,d0)>40.||s.z<=0.) continue;
      vec2 off = (s.xy-uL.xz)*s.z/(uL.y-s.z)*1.35;
      float t = clamp(dot(d0,off)/max(dot(off,off),1e-4),0.,1.);
      float d = length(d0-off*t)-${R.toFixed(2)};
      float b = mix(.05,.55,t*min(s.z/2.,1.));
      sh *= 1.-.62*s.w*(1.-smoothstep(-b*.5,b,d))*(1.-.35*t);
      sh *= 1.-.45*s.w*exp(-max(length(d0)-${R.toFixed(2)},0.)*4.5);
    }
    float r = length((p-uL.xz)*vec2(.82,1.));
    float li = .2 + 1.12*exp(-r*r/150.);
    vec3 c = felt*li*sh*vec3(1.05,1.,.93);
    o = vec4(pow(c*uDim,vec3(.82)),1.);
  }`;
  const VSJ = `#version 300 es
  layout(location=0) in vec4 a; // rayon, hauteur, angle, zone
  layout(location=1) in vec2 nr; layout(location=2) in vec4 i0; layout(location=3) in vec4 i1;
  uniform mat4 uM; centroid out vec3 w; centroid out vec3 N; centroid out vec3 loc; flat out vec3 inf;
  void main(){
    float an = a.z+i0.w; vec2 d = vec2(cos(an),sin(an));
    w = i0.xyz + vec3(d.x*a.x, a.y, d.y*a.x); N = normalize(vec3(d.x*nr.x,nr.y,d.y*nr.x));
    loc = vec3(cos(a.z)*a.x, sin(a.z)*a.x, a.y/${TH.toFixed(3)}); inf = i1.xyz;
    gl_Position = uM*vec4(w,1.);
  }`;
  const FSJ = `#version 300 es
  precision highp float; centroid in vec3 w; centroid in vec3 N; centroid in vec3 loc; flat in vec3 inf; out vec4 o;
  uniform vec3 uL; uniform vec3 uE; uniform sampler2D uG; uniform float uDim;
  void main(){
    int k = int(inf.x+.5);
    vec3 col = k==0?vec3(.075,.50,.30):k==1?vec3(.62,.07,.15):k==2?vec3(.74,.55,.14):vec3(.95,.62,.12);
    vec3 cream = vec3(.90,.86,.76);
    float q = length(loc.xy)/${R.toFixed(2)}, an = atan(loc.y,loc.x)/6.28318+.5;
    float f = abs(fract(an*6.)-.5), aa = fwidth(an*6.); aa = min(aa,.2);
    float sp = 1.-smoothstep(.17-aa,.17+aa,f);
    float thin = smoothstep(.052-aa,.052+aa,abs(f-.085)+.022);
    vec3 b = mix(col,cream,sp);
    float top = step(.5,N.y);
    if(top>.5){
      float e = fwidth(q);
      b = mix(col,cream,sp*smoothstep(.70-e,.70+e,q));
      float ring = smoothstep(.035+e,.035-e,abs(q-.685));
      b = mix(b,cream*.94,ring);
      float ins = 1.-smoothstep(.645-e,.645+e,q);
      b = mix(b, k==3?vec3(.30,.17,.02):vec3(.055,.085,.075), ins);
      vec2 g = loc.xy/${R.toFixed(2)}*.80+.5;
      float gg = texture(uG,vec2((clamp(g.x,0.,1.)+inf.y)/5.,clamp(g.y,0.,1.))).a;
      b = mix(b, k==3?vec3(1.,.80,.34):mix(col*1.5,cream,.25), gg*ins);
    } else {
      b *= .62+.38*smoothstep(0.,.22,min(loc.z,1.-loc.z));
    }
    vec3 n = normalize(N), L = normalize(uL-w), V = normalize(uE-w), H = normalize(L+V);
    float r = length((w.xz-uL.xz)*vec2(.82,1.));
    float li = exp(-r*r/150.);
    float dif = max(dot(n,L),0.), ao = mix(.5,1.,smoothstep(0.,1.1,w.y+top*.9));
    float sh = pow(max(dot(n,H),0.),k==3?38.:60.)*(k==3?.75:.34);
    float rim = pow(1.-max(dot(n,V),0.),3.)*.16;
    vec3 amb = mix(vec3(.10,.22,.17),vec3(.42,.46,.42),n.y*.5+.5);
    vec3 c = b*(amb*(.35+.4*li)*ao + dif*1.0*li*vec3(1.06,1.,.9)*ao) + (sh+rim)*li*.85*vec3(1.,.95,.82) ;
    c *= 1.+inf.z*.28;
    o = vec4(pow(c*uDim,vec3(.84)),1.);
  }`;

  function program(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const x = gl.createShader(t);
      gl.shaderSource(x, s.trim());
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x));
      gl.attachShader(p, x);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const a = gl.getActiveUniform(p, i).name;
      u[a.replace("[0]", "")] = gl.getUniformLocation(p, a);
    }
    return { p, u };
  }

  function chipGeometry() {
    const seg = 56, b = 0.035, v = [], ix = [];
    // rayon, hauteur, normale rayon, normale haut
    const rings = [[0, TH, 0, 1], [R - b, TH, 0, 1], [R - b, TH, 0.3, 1], [R - b * 0.3, TH - b * 0.3, 1, 1], [R, TH - b, 1, 0.25], [R, b, 1, -0.1], [R - b, 0, 1, -0.8]];
    for (const [r, y, nx, ny] of rings) for (let i = 0; i <= seg; i++) v.push(r, y, (i / seg) * Math.PI * 2, 0, nx, ny);
    for (let k = 0; k < rings.length - 1; k++) {
      if (k === 1) continue;
      for (let i = 0; i < seg; i++) {
        const a = k * (seg + 1) + i, c = a + seg + 1;
        ix.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }
    return [new Float32Array(v), new Uint16Array(ix)];
  }

  // Ce qui est imprimé sur le drap : le nom, la phrase en arc, le calendrier
  const BOX = [-12, -10.6, 12, 13.4];
  function drawPrint() {
    const S = print2d.width / 24, x = print2d.getContext("2d");
    const cream = "#e9e1cb";
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, print2d.width, print2d.height);
    x.setTransform(S, 0, 0, S, 12 * S, 10.6 * S);
    x.fillStyle = x.strokeStyle = cream;
    const font = (w, s) => (x.font = `${w} ${s}px "Big Shoulders", "Arial Narrow", sans-serif`);
    x.textBaseline = "alphabetic";
    // Le nom, étiré à la largeur du calendrier
    font(900, 7);
    const m = x.measureText("TAPIS");
    const k = 16.8 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    x.save();
    x.translate(-8.4 + m.actualBoundingBoxLeft * k, -1.45);
    x.scale(k, 1);
    x.fillText("TAPIS", 0, 0);
    x.restore();
    // La phrase en arc, comme la règle du blackjack écrite sur une vraie table
    font(700, 0.76);
    const str = texts.arc.toUpperCase(), rad = 24, sp = 0.07;
    const wid = [...str].map((c) => x.measureText(c).width + sp);
    let a = -wid.reduce((s, w) => s + w, 0) / 2 / rad;
    [...str].forEach((c, i) => {
      a += wid[i] / 2 / rad;
      x.save();
      x.translate(Math.sin(a) * rad, -8.45 + rad - Math.cos(a) * rad);
      x.rotate(a);
      x.textAlign = "center";
      x.fillText(c, 0, 0);
      x.restore();
      a += wid[i] / 2 / rad;
    });
    // Le calendrier
    x.textAlign = "left";
    font(700, 0.46);
    texts.days.forEach((d, i) => x.fillText(d, -8.4 + i * CELL + 0.14, -0.22));
    x.lineWidth = 0.055;
    x.strokeRect(-8.4, 0, 16.8, 9.6);
    x.lineWidth = 0.035;
    x.beginPath();
    for (let i = 1; i < 7; i++) { x.moveTo(-8.4 + i * CELL, 0); x.lineTo(-8.4 + i * CELL, 9.6); }
    for (let i = 1; i < 4; i++) { x.moveTo(-8.4, i * CELL); x.lineTo(8.4, i * CELL); }
    x.stroke();
    x.lineWidth = 0.055;
    x.strokeRect(-8.4, 9.6, 4.8, CELL);
    x.beginPath(); x.moveTo(-6, 9.6); x.lineTo(-6, 12); x.stroke();
    font(700, 0.62);
    for (let d = 1; d <= 30; d++) x.fillText(String(d), -8.4 + ((d - 1) % 7) * CELL + 0.14, Math.floor((d - 1) / 7) * CELL + 0.68);
    // Le total du mois, dans la place libre
    font(700, 0.72);
    x.fillText(texts.month, -3.2, 10.62);
    font(900, 1.5);
    x.textAlign = "right";
    x.fillStyle = total > 0 ? "#7fe3b2" : total < 0 ? "#ff94a6" : cream;
    x.fillText(texts.money(total), 8.4, 11.45);
    x.fillStyle = cream;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texPrint);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print2d);
    gl.generateMipmap(gl.TEXTURE_2D);
    dirty = true;
  }

  function texture(unit) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }

  /** Une pile. t0 : quand elle tombe, null si elle est déjà posée. */
  function pile(x, z, tone, kind, n, t0, data) {
    const chips = Array.from({ length: n }, (_, i) => ({
      x: x + (rnd() - 0.5) * 0.09, z: z + (rnd() - 0.5) * 0.09, rot: i === n - 1 ? (rnd() - 0.5) * 0.7 : rnd() * 6.3,
      y: i * TH, at: t0 === null ? -1e9 : t0 + i * 0.045,
    }));
    const s = { x, z, tone: TONES[tone], kind: KIND[kind], chips, lift: 0, v: 0, data };
    stacks.push(s);
    dirty = true;
    return s;
  }

  const FALL = 0.62;
  function height(c, t) {
    const u = t - c.at;
    if (u < 0) return null;
    if (u < FALL) return 0.5 * G * (FALL * FALL - u * u);
    const b = (u - FALL) / 0.2;
    return b < 1 ? 0.12 * 4 * b * (1 - b) : 0;
  }

  function matrix(c) {
    const asp = cv.width / cv.height, f = 1 / Math.tan((28 * Math.PI) / 360);
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
    const fw = [sy * cp, -sp, -cy * cp], r = [cy, 0, sy], up = [sy * sp, cp, -cy * sp];
    eye = [c.x - fw[0] * c.dist, -fw[1] * c.dist, c.z - fw[2] * c.dist];
    const d = (v) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2];
    const V = [r[0], up[0], -fw[0], 0, r[1], up[1], -fw[1], 0, r[2], up[2], -fw[2], 0, -d(r), -d(up), d(fw), 1];
    const n = 0.5, z = 160;
    const P = [f / asp, 0, 0, 0, 0, f, 0, 0, -c.sx, -c.sy, (z + n) / (n - z), -1, 0, 0, (2 * z * n) / (n - z), 0];
    const M = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) M[i * 4 + j] += P[k * 4 + j] * V[i * 4 + k];
    return M;
  }

  const project = (x, y, z) => {
    const m = vp, w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * innerWidth, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * cv.clientHeight];
  };

  /** Quelle pile est sous ce point ? On teste la pile au repos, jamais la pile soulevée. */
  function pick(px, py) {
    if (!vp) return null;
    let best = null, bd = 1e9;
    for (const s of stacks) {
      if (!s.data) continue;
      const [x0, y0] = project(s.x, 0, s.z), [x1, y1] = project(s.x, s.chips.length * TH, s.z), [x2, y2] = project(s.x + R, 0, s.z);
      const r = Math.hypot(x2 - x0, y2 - y0) + 3, t = Math.max(0, Math.min(1, ((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / (Math.hypot(x1 - x0, y1 - y0) ** 2 + 1e-6)));
      if (Math.hypot(px - x0 - (x1 - x0) * t, (py - y0 - (y1 - y0) * t) * 1.25) > r) continue;
      const depth = Math.hypot(eye[0] - s.x, eye[1], eye[2] - s.z);
      if (depth < bd) { bd = depth; best = s; }
    }
    return best;
  }

  function setHover(s) {
    if (s === hover) return;
    hover = s;
    dirty = true;
    onHover.forEach((f) => f(s));
    wake();
  }

  function frame(t) {
    raf = 0;
    t /= 1000;
    const vrai = last ? t - last : 0.016, dt = Math.min(0.05, vrai);
    last = t;
    now += Math.min(1, vrai); // la chute suit l'heure réelle, même si les images arrivent lentement
    let alive = false;
    // Caméra : elle rattrape la position voulue
    const k = 1 - Math.exp(-dt * 6);
    for (const p in want) {
      const d = want[p] - cam[p];
      if (Math.abs(d) > 0.0006) { cam[p] += d * k; alive = true; } else cam[p] = want[p];
    }
    const lx = cam.x + cam.sx * -3 + mouse.x * 3.2, lz = cam.z - 1.5 + mouse.y * 2;
    for (const [p, v] of [["x", lx], ["z", lz]]) { const d = v - lamp[p]; if (Math.abs(d) > 0.004) { lamp[p] += d * (1 - Math.exp(-dt * 4)); alive = true; } }
    // Piles : ressort au survol, d'autant plus faible qu'on est loin de la souris
    const sh = new Float32Array(MAXS * 4);
    let n = 0, ns = 0;
    const far = (s) => Math.abs(s.z - cam.z) > cam.dist * 1.1 + 6;
    for (const s of stacks) {
      const goal = hover ? Math.max(0, 1 - Math.hypot(s.x - hover.x, s.z - hover.z) / 4.2) ** 2 * (s === hover ? 1 : 0.4) : 0;
      s.v += ((goal - s.lift) * 190 - s.v * 17) * dt;
      s.lift += s.v * dt;
      if (Math.abs(goal - s.lift) > 0.002 || Math.abs(s.v) > 0.01) alive = true; else { s.lift = goal; s.v = 0; }
      if (far(s)) { if (s.chips.length && now < s.chips.at(-1).at + FALL + 0.25) alive = true; continue; }
      let hgt = 0;
      s.chips.forEach((c, i) => {
        const y = height(c, now);
        if (y === null || y > 0 || now < c.at + FALL + 0.21) alive = true;
        if (y === null) return;
        if (y < 0.3) hgt = c.y + TH;
        const o = n++ * 8, l = Math.max(0, s.lift);
        inst[o] = c.x; inst[o + 1] = c.y + y + l * (0.1 + i * 0.1); inst[o + 2] = c.z; inst[o + 3] = c.rot + l * i * 0.1;
        inst[o + 4] = s.tone; inst[o + 5] = s.kind; inst[o + 6] = s === hover ? l : 0;
      });
      if (ns < MAXS) { sh.set([s.x, s.z, hgt * (1 + s.lift * 0.4), hgt ? 1 - s.lift * 0.15 : 0], ns * 4); ns++; }
    }
    if (dirty || alive) {
      vp = matrix(cam);
      const L = [lamp.x, 15, lamp.z];
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.useProgram(progC.p);
      gl.uniformMatrix4fv(progC.u.uM, false, vp);
      gl.uniform2f(progC.u.uT, cam.x, cam.z);
      gl.uniform3fv(progC.u.uL, L);
      gl.uniform4fv(progC.u.uS, sh);
      gl.uniform1i(progC.u.uN, ns);
      gl.uniform1f(progC.u.uDim, cam.dim);
      gl.bindVertexArray(vaoC);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(progJ.p);
      gl.uniformMatrix4fv(progJ.u.uM, false, vp);
      gl.uniform3fv(progJ.u.uL, L);
      gl.uniform3fv(progJ.u.uE, eye);
      gl.uniform1f(progJ.u.uDim, cam.dim);
      gl.bindVertexArray(vaoJ);
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, n * 8);
      gl.drawElementsInstanced(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0, n);
      dirty = false;
      if (hover) onHover.forEach((f) => f(hover));
    }
    if (alive) wake(); else last = 0;
  }
  const wake = () => { if (!raf && ready && !document.hidden) raf = requestAnimationFrame(frame); };

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.75);
    const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirty = true; wake(); }
  }

  function start(canvas, t) {
    cv = canvas;
    texts = t;
    gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return false;
    progC = program(VSC, FSC);
    progJ = program(VSJ, FSJ);
    vaoC = gl.createVertexArray();
    gl.bindVertexArray(vaoC);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(progC.p, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const [v, ix] = chipGeometry();
    nIdx = ix.length;
    vaoJ = gl.createVertexArray();
    gl.bindVertexArray(vaoJ);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    for (const [l, c, o] of [[0, 4, 0], [1, 2, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 24, o); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    inst = new Float32Array(700 * 8);
    instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
    for (const [l, o] of [[2, 0], [3, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); }
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.02, 0.06, 0.045, 1);

    print2d = document.createElement("canvas");
    print2d.width = print2d.height = innerWidth < 700 ? 2048 : 4096;
    texPrint = texture(0);
    const g = document.createElement("canvas");
    g.width = 1280; g.height = 256;
    const x = g.getContext("2d");
    GLYPHS.forEach((d, i) => { x.setTransform(9.4, 0, 0, 9.4, i * 256 + 128 - 188, 128 - 188); x.fill(new Path2D(d), "evenodd"); });
    texGlyph = texture(1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(progC.p);
    gl.uniform1i(progC.u.uP, 0);
    gl.uniform4fv(progC.u.uBox, BOX);
    gl.useProgram(progJ.p);
    gl.uniform1i(progJ.u.uG, 1);

    for (const [d, kind, won, lost] of MOIS) {
      const net = won - lost, [px, pz] = spot(d);
      total += net;
      pile(px, pz, toneOf(net), kind, count(net), 0.25 + Math.hypot(px, pz - 5) * 0.075, { day: d, kind, won, lost, net });
    }
    size();
    addEventListener("resize", size);
    document.addEventListener("visibilitychange", () => { last = 0; wake(); });
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; document.documentElement.classList.add("sans3d"); });
    return true;
  }

  return {
    GLYPHS, toneOf,
    start,
    /** À appeler quand les polices sont là et que la première caméra est réglée. */
    go() { drawPrint(); ready = true; wake(); },
    camera(c) { want = c; if (!cam) cam = { ...c }, (lamp.x = c.x), (lamp.z = c.z); dirty = true; wake(); },
    mouse(x, y) { mouse.x = x; mouse.y = y; wake(); },
    hoverAt(px, py) { setHover(px === null ? null : pick(px, py)); return hover; },
    onHover: (f) => onHover.push(f),
    above: (s) => project(s.x, s.chips.length * TH * 1.5 + 0.35, s.z),
    /** Remplit une case du mois et refait le total. */
    note(day, kind, won, lost) {
      const i = stacks.findIndex((s) => s.data?.day === day);
      if (i >= 0) { total -= stacks[i].data.net; stacks.splice(i, 1); }
      const net = won - lost, [x, z] = spot(day);
      total += net;
      const s = pile(x, z, toneOf(net), kind, count(net), now + 0.05, { day, kind, won, lost, net });
      setTimeout(() => { drawPrint(); wake(); }, 650 + s.chips.length * 45);
      wake();
      return { tone: toneOf(net), net, total };
    },
    pile(x, z, tone, kind, n) { return pile(x, z, tone, kind, n, null, null); },
    /** Change la hauteur d'une pile : les jetons en plus tombent, ceux en trop partent. */
    grow(s, n) {
      let k = 0;
      while (s.chips.length < n) s.chips.push({ x: s.x + (rnd() - 0.5) * 0.12, z: s.z + (rnd() - 0.5) * 0.12, rot: rnd() * 6.3, y: s.chips.length * TH, at: now + k++ * 0.04 - 0.28 });
      s.chips.length = n;
      dirty = true;
      wake();
    },
    get total() { return total; },
  };
})();
