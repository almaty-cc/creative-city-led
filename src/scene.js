/* Creative City — фон: рифлёное матовое стекло, за ним огни ночного города. Чистый WebGL, без библиотек.
   Проход 1 (низкое разрешение): огни — боке трёх глубин, LED-экраны, полосы фар, свет курсора.
   Проход 2: рифлёные линзы, матовое размытие, блики и бороздки; окраска строго по фирменной шкале.
   Управление — window.CCBG: s (сцена), y (прокрутка в экранах), mx/my (курсор), paused, still, active (время последнего действия). */
(() => {
  'use strict';
  const BG = window.CCBG = window.CCBG || { s: 0, y: 0, mx: .5, my: .5, paused: false, still: false, active: 0 };
  const canvas = document.getElementById('scene');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) { document.documentElement.classList.add('no-3d'); return; }
  const mobile = innerWidth < 760 || matchMedia('(pointer:coarse)').matches;
  const DPR = Math.min(devicePixelRatio || 1, mobile ? 1 : 1.35);
  const LRES = mobile ? .3 : .38;

  const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const N = mobile ? 7 : 11, TAPS = mobile ? 2 : 3;
  const FS_L = `precision highp float;varying vec2 vUv;uniform vec2 uR;uniform float uT,uY,uK;uniform vec2 uM;
  float h(float n){return fract(sin(n*127.1)*43758.5453);}
  float bokeh(vec2 p,vec2 c,float r){float d=length(p-c);float b=smoothstep(r,r*.86,d);return b*.72+smoothstep(r*.62,r*.95,d)*b*.45;}
  float box(vec2 p,vec2 c,vec2 s,float k){vec2 q=abs(p-c)-s;return 1.-smoothstep(0.,k,length(max(q,0.))+min(max(q.x,q.y),0.));}
  void main(){float asp=uR.x/uR.y;vec2 p=vec2(vUv.x*asp,vUv.y);float I=0.;
    for(int L=0;L<3;L++){float dep=float(L),par=.1+dep*.16;
      for(int i=0;i<${N};i++){float id=float(i)+dep*37.;
        float x=h(id*1.31)*(asp+.4)-.2+sin(uT*.07+id)*.025;
        float y=fract(h(id*2.71)+uY*par+uT*.006*(1.+dep))*1.5-.25;
        float r=mix(.02,.075,h(id*5.13))*(1.+dep*.8);
        float tw=.65+.35*sin(uT*(.4+h(id)*.8)+id*3.1);
        I+=bokeh(p,vec2(x,y),r)*mix(.12,1.,pow(h(id*7.77),3.))*tw*(.3+dep*.28);}}
    for(int i=0;i<5;i++){float id=float(i)*11.3+3.;
      vec2 c=vec2(h(id)*asp,fract(h(id*1.7)+uY*.22+uT*.004)*1.4-.2);
      I+=box(p,c,vec2(mix(.04,.12,h(id*2.3)),mix(.03,.07,h(id*3.9))),.06)*.32*(.55+.45*sin(uT*.5+id));}
    for(int i=0;i<6;i++){float id=float(i)*5.7+1.;float x=h(id)*asp,w=mix(.002,.008,h(id*4.1));
      I+=exp(-pow((p.x-x)/w,2.))*smoothstep(1.2,.1,abs(p.y-fract(uY*.35+h(id*9.))*1.2+.1))*.22;}
    vec2 m=vec2(uM.x*asp,uM.y);I+=exp(-length(p-m)*6.5)*.85+exp(-length(p-m)*2.2)*.18;
    I+=(1.-vUv.y)*.07;
    gl_FragColor=vec4(vec3(I*uK*.5),1.);}`; // ×0.5: запас под 8-битную текстуру
  const FS_G = `precision highp float;varying vec2 vUv;uniform sampler2D uL;uniform vec2 uR,uM;uniform float uW,uA,uT,uB;
  float n2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 ramp(float x){vec3 c0=vec3(.008,.020,.051),c1=vec3(.039,.153,.400),c2=vec3(.059,.294,.902),c3=vec3(.169,.439,1.),c4=vec3(.949,.961,1.);
    x=clamp(x,0.,1.);if(x<.3)return mix(c0,c1,smoothstep(0.,.3,x));if(x<.55)return mix(c1,c2,smoothstep(.3,.55,x));if(x<.8)return mix(c2,c3,smoothstep(.55,.8,x));return mix(c3,c4,smoothstep(.8,1.,x));}
  void main(){vec2 fc=gl_FragCoord.xy;float ca=cos(uA),sa=sin(uA);
    vec2 q=mat2(ca,-sa,sa,ca)*(fc-.5*uR);float f=fract(q.x/uW),ln=f-.5;
    float bend=(ln*1.85+pow(abs(ln),3.)*sign(ln)*2.6)*uW;mat2 inv=mat2(ca,sa,-sa,ca);
    vec2 uv=(fc+inv*vec2(-bend,0.))/uR,ax=inv*vec2(1.,0.)/uR,ay=inv*vec2(0.,1.)/uR;
    float I=0.,ws=0.;for(int k=-${TAPS};k<=${TAPS};k++){float fk=float(k),w=exp(-fk*fk*.18);I+=texture2D(uL,uv+ay*fk*9.*uB+ax*fk*1.6).r*w;ws+=w;}
    I=I/ws*2.;I*=1.+(n2(fc*.7+uT)-.5)*.07;
    float groove=smoothstep(0.,.07,f)*smoothstep(1.,.9,f),body=.78+.22*cos(ln*3.14159);
    float spec=pow(max(0.,1.-abs(f-.2)/.1),3.),specR=pow(max(0.,1.-abs(f-.86)/.05),4.);
    float lit=I*body*(.45+.55*groove)+spec*(.008+I*.6)+specR*I*.28;
    lit+=spec*exp(-length((fc/uR-uM)*vec2(uR.x/uR.y,1.))*3.)*.35;
    vec3 col=ramp(lit);col*=1.-smoothstep(.3,.85,length(vUv-.5))*.6;col*=1.-.42*smoothstep(.62,0.,vUv.x);
    gl_FragColor=vec4(col,1.);}`;

  const prog = (fs) => {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  // ресурсы GL создаются заново, если телефон отобрал контекст (нехватка памяти, браузер свёрнут)
  let PL, PG, tex, fbo, lost = false;
  function setup() {
    PL = prog(FS_L); PG = prog(FS_G);
    if (!PL || !PG) return false;
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); fbo = gl.createFramebuffer();
    return true;
  }
  if (!setup()) { document.documentElement.classList.add('no-3d'); return; }
  // контекст потерян — прячем холст (под ним фирменный градиент), восстановлен — пересобираем и рисуем
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; document.documentElement.classList.add('gl-lost'); });
  canvas.addEventListener('webglcontextrestored', () => { if (!setup()) return; lost = false; size(); document.documentElement.classList.remove('gl-lost'); });
  let W = 1, H = 1, LW = 1, LH = 1, need = true;
  function size() {
    W = Math.round(innerWidth * DPR); H = Math.round(innerHeight * DPR);
    canvas.width = W; canvas.height = H;
    LW = Math.max(2, Math.round(W * LRES)); LH = Math.max(2, Math.round(H * LRES));
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LW, LH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    need = true;
  }
  let rz, lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
    if (mobile && innerWidth === lastW && Math.abs(innerHeight - lastH) < lastH * .3) return;
    lastW = innerWidth; lastH = innerHeight; size();
  }, 120); });
  size();

  //            0 суть 1 миссия 2 ядро 3 якоря 4 город 5 характер 6 голос 7 анти 8 lab 9 финал
  const AW = [46, 30, 64, 64, 30, 30, 22, 22, 38, 38], AA = [0, 0, 0, 0, 0, 0, -.08, -.08, .12, .12];
  const AK = [.85, .66, .78, .78, .7, .7, .6, .6, .78, .78], AB = [1, 1.3, .8, .8, 1, 1, 1.5, 1.5, 1.1, 1.1];
  const at = (a, s) => { const i = Math.max(0, Math.min(a.length - 1, Math.floor(s))), j = Math.min(a.length - 1, i + 1), t = Math.max(0, Math.min(1, s - i)), e = t * t * (3 - 2 * t); return a[i] + (a[j] - a[i]) * e; };

  const sm = { s: 0, y: 0, mx: .5, my: .5 };
  let last = performance.now(), time = 0, skip = false, lastKey = '';
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000);
    if (lost || BG.paused || document.hidden) { last = now; return; }
    // в покое — 30 кадров в секунду, при прокрутке и движении мыши — полная частота
    const idle = now - (BG.active || 0) > 900;
    if (idle && !need && !BG.still) { skip = !skip; if (skip) return; }
    last = now;
    const k = BG.still ? 1 : 1 - Math.pow(.002, dt * (idle ? 2 : 1));
    sm.s += (BG.s - sm.s) * k; sm.y += ((BG.y || 0) - sm.y) * k; sm.mx += (BG.mx - sm.mx) * k * .8; sm.my += (BG.my - sm.my) * k * .8;
    if (BG.still) { const key = [sm.s, sm.y, sm.mx, sm.my].map((v) => v.toFixed(3)).join(); if (key === lastKey && !need) return; lastKey = key; }
    else time += dt * (idle ? 2 : 1);
    need = false;
    // проход 1
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, LW, LH); gl.useProgram(PL.p);
    gl.uniform2f(PL.u.uR, LW, LH); gl.uniform1f(PL.u.uT, time); gl.uniform1f(PL.u.uY, sm.y); gl.uniform1f(PL.u.uK, at(AK, sm.s)); gl.uniform2f(PL.u.uM, sm.mx, sm.my);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // проход 2
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(PG.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(PG.u.uL, 0);
    gl.uniform2f(PG.u.uR, W, H); gl.uniform2f(PG.u.uM, sm.mx, sm.my); gl.uniform1f(PG.u.uT, time);
    gl.uniform1f(PG.u.uW, at(AW, sm.s) * DPR * (innerWidth < 760 ? .62 : 1)); gl.uniform1f(PG.u.uA, at(AA, sm.s)); gl.uniform1f(PG.u.uB, at(AB, sm.s));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  BG.redraw = () => { need = true; };
  document.documentElement.classList.add('has-3d');
  requestAnimationFrame(frame);
})();
