/* The moving picture. One canvas draws every scene, clip and film, so that one scene flows into the next: the camera glides on,
   pushes through the picture, or smoke and wind roll over. The movement itself is in the clips (l_<name>.mp4); nothing is bent here. */
const ALIVE = (() => {
  const c = document.getElementById('gl'), g = c.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!g) return null;
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform float t,k,ty,dr;uniform sampler2D Ta,Tb;uniform vec4 Ca,Cb;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}
vec2 at(vec2 u,vec4 C){return (u-.5)/C.z+C.xy;}
vec3 sa(vec2 u,vec4 C){return texture2D(Ta,at(u,C)).rgb;}
vec3 sb(vec2 u,vec4 C){return texture2D(Tb,at(u,C)).rgb;}
vec2 mir(vec2 p){return 1.-abs(1.-mod(p,2.));}
void main(){vec3 c;if(k<=0.)c=sa(v,Ca);else if(k>=1.)c=sb(v,Cb);
else if(ty<.5){/* the camera swings on along one long picture */float e=k*k*(3.-2.*k),sp=6.*k*(1.-k);c=vec3(0.);float W=0.;for(int i=0;i<9;i++){float o=(float(i)-4.+hs(v*917.+t)-.5)/8.*.075*sp,x=v.x*dr+(dr<0.?1.:0.)+e*1.3+o;float q=smoothstep(.98,1.32,x);vec2 pa=vec2(x,v.y),pb=vec2(x-1.3,v.y);if(dr<0.){pa.x=1.-pa.x;pb.x=1.-pb.x;}pa=mir(at(pa,Ca));pb=mir(at(pb,Cb));c+=mix(texture2D(Ta,pa).rgb,texture2D(Tb,pb).rgb,q);W+=1.;}c/=W;float s=smoothstep(0.,.12,k);if(s<1.)c=mix(sa(v+vec2(dr*e*1.3,0.),Ca),c,s);s=smoothstep(.86,1.,k);if(s>0.)c=mix(c,sb(v-vec2(dr*(1.3-e*1.3),0.),Cb),s);}
else if(ty<1.5){/* through the picture into the next one */float e=k*k*(3.-2.*k),sp=4.*k*(1.-k);vec4 A=Ca,B=Cb;A.z*=1.+e*1.5;B.z*=1.+(1.-e)*.55;vec2 d=(v-.5)*sp*.16;c=vec3(0.);float q=smoothstep(.3,.72,k+(.5-length(v-.5))*.35*sp);for(int i=0;i<8;i++){vec2 u=v-d*((float(i)+hs(v*917.+t))/8.);c+=mix(texture2D(Ta,at(u,A)).rgb,texture2D(Tb,mir(at(u,B))).rgb,q);}c/=8.;float s=smoothstep(0.,.1,k);if(s<1.)c=mix(sa(v,A),c,s);s=smoothstep(.85,1.,k);if(s>0.)c=mix(c,sb(v,B),s);}
else{/* smoke or wind rolls over and leaves the next scene behind */float n=fb(v*vec2(3.2,4.)+vec2(-t*.9*dr,t*.5)),x=dr>0.?v.x:1.-v.x,f=k*2.1-.55-x*.75-(n-.5)*.75,q=smoothstep(0.,.16,f),cl=smoothstep(-.42,.02,f)*(1.-smoothstep(.1,.62,f));vec2 w=vec2(n-.5,fb(v*5.+t)-.5)*cl*.09;c=mix(sa(v+w,Ca),sb(v+w,Cb),q);vec3 sm=ty<2.5?mix(vec3(.16,.09,.09),vec3(1.,.5,.13),pow(n,3.)*1.9+.12):mix(vec3(.62,.86,.78),vec3(.95,1.,.96),n);c=mix(c,sm,cl*clamp(.35+n,.0,.94));if(ty<2.5)c+=vec3(1.,.42,.08)*smoothstep(.06,0.,abs(f))*.7;}
gl_FragColor=vec4(c,1.);}`;
  const sh = (y, s) => { const o = g.createShader(y); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; }; let pr; try { pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(pr)); } catch (e) { console.warn('no living picture', e); return null; }
  g.useProgram(pr); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(pr, 'a'), 2, g.FLOAT, false, 0, 0);
  const U = {}, u = n => U[n] || (U[n] = g.getUniformLocation(pr, n)); ['Ta', 'Tb'].forEach((n, i) => g.uniform1i(u(n), i));
  const tex = src => { const o = g.createTexture(); g.bindTexture(g.TEXTURE_2D, o); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v); if (src) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return o; };
  const pics = {}; let took = 0, drawn = 0, ok = true, now = null, old = null, from = 0, len = 0, ty = 0, dr = 1, ask = 0, clock = 0;
  const held = [], keep = u => { held.push(u); if (held.length > 6) delete pics[held.shift()]; }; /* a phone has little memory: only the newest pictures stay decoded */
  const pic = url => url ? pics[url] || (pics[url] = (async () => { const i = new Image(); i.src = url; await i.decode(); return i; })(), keep(url), pics[url]) : Promise.resolve(null);
  c.addEventListener('webglcontextlost', () => { ok = false; c.hidden = true; if (ALIVE.lost) ALIVE.lost(); });
  const slot = (T, o) => Object.assign({ T, cam: { x: .5, y: .5, z: 1.05 }, to: null, vid: null, seen: -1 }, o);
  const drop = s => { if (s) { g.deleteTexture(s.T); } };
  const start = (s, y) => { if (old && (clock - from) / len < .45) { drop(now); now = s; return; } if (old) drop(old); old = now; now = s; from = clock; [ty, dr, len] = y || [1, 1, .9]; if (!old) from = -9; };
  const pull = s => { const v = s && s.vid; if (!v || v.readyState < 2 || v.currentTime === s.seen) return; s.seen = v.currentTime; g.bindTexture(g.TEXTURE_2D, s.T); try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, v); } catch (e) { s.vid = null; } };
  const put = (s, q) => { const C = s.cam, L = .5 / C.z; g.uniform4f(u('C' + q), Math.max(L, Math.min(1 - L, C.x)), Math.max(L, Math.min(1 - L, C.y)), C.z, 0); };
  return {
    get ok() { return ok; }, get busy() { return !!old; }, lost: null, preload: pic,
    /* a scene: its clip v once it plays, before that its first picture */
    async scene(url, y, v, plays) { const my = ++ask; let i; try { [i] = await Promise.all([pic(url), plays]); } catch (e) { return; } if (my !== ask || !ok) return; start(slot(tex(i), { vid: v }), y); pull(now); },
    film(v, y) { ask++; start(slot(tex(), { vid: v, cam: { x: .5, y: .5, z: 1 }, fix: 1 }), y); pull(now); },
    /* the scene that stays behind keeps its own camera */
    leave(cam, to) { if (!now) return; if (now.fix) now.vid = null; if (!now.fix && !now.to) { now.cam = { ...cam }; now.to = { ...to }; } },
    draw(d, cam) { if (!ok) return; clock += d; took += d; if (++drawn === 45) { if (took / 45 > .03 && c.width > 700) { c.width = Math.round(c.width * .78); c.height = Math.round(c.width * .5625); } took = drawn = 0; } /* a slow computer gets a smaller canvas, never a jerky picture */ if (!now) return; if (!now.fix && !now.to) now.cam = cam; for (const s of [now, old]) if (s && s.to) { const e = 1 - Math.pow(.5, d); for (const q of ['x', 'y', 'z']) s.cam[q] += (s.to[q] - s.cam[q]) * e; } let k = old ? (clock - from) / len : 1; if (k >= 1) { drop(old); old = null; k = 1; } pull(now); if (old) pull(old);
      g.uniform1f(u('t'), clock); g.uniform1f(u('k'), k); g.uniform1f(u('ty'), ty); g.uniform1f(u('dr'), dr); [old ? old.T : now.T, now.T].forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); }); g.activeTexture(g.TEXTURE2); put(old || now, 'a'); put(now, 'b'); g.viewport(0, 0, c.width, c.height); g.drawArrays(g.TRIANGLES, 0, 3); }
  };
})();
