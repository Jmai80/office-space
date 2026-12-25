import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// ─────────────────────────────────────────────────────────────
// Bilden: vägen från 3D-scen till skärm.
//   scen (HDR) → kontaktskugga (AO) → glöd (bloom) → framkallning
// Scenen ritas bara EN gång per bildruta. Det är viktigt för mer än
// farten: dörrar och klockor rör sig i onBeforeRender, så ett extra
// scenvarv hade fått dem att gå dubbelt så fort.
// ─────────────────────────────────────────────────────────────

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const shader = (uniforms, fragmentShader, extra) => new THREE.ShaderMaterial({
  uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
  vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, ...extra })

const LEVELS = [
  { name: 'Låg',   ratio: 1,    msaa: 0, ao: false, bloom: false },
  { name: 'Mellan', ratio: 1,   msaa: 4, ao: true,  bloom: true },
  { name: 'Hög',   ratio: 2,    msaa: 4, ao: true,  bloom: true },
]

// AO: hur mycket av omgivningen skymmer den här punkten? Bara ur djupet.
const AO = /* glsl */`
varying vec2 vUv;
uniform sampler2D tDepth; uniform mat4 uInv; uniform vec2 uRes; uniform float uProj;
vec3 at(vec2 uv){ vec4 p = uInv * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2. - 1., 1.); return p.xyz / p.w; }
void main(){
  vec3 p = at(vUv);
  if (-p.z > 45.) { gl_FragColor = vec4(1., 60., 0., 1.); return; }
  vec2 e = 1. / uRes;
  // normal ur djupet: välj den granne som ligger närmast i djup på varje ledd
  vec3 l = p - at(vUv - vec2(e.x, 0.)), r = at(vUv + vec2(e.x, 0.)) - p;
  vec3 d = p - at(vUv - vec2(0., e.y)), u = at(vUv + vec2(0., e.y)) - p;
  vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
  float spin = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float R = .5, sum = 0.;
  float px = clamp(R * uProj / -p.z, 4. , 90.); // radien i pixlar
  for (int i = 0; i < 14; i++) {
    float a = (float(i) + .5) / 14.;
    float t = spin + float(i) * 2.39996;
    vec3 v = at(vUv + vec2(cos(t), sin(t)) * a * px * e) - p;
    float dd = dot(v, v);
    float w = max(0., 1. - dd / (R * R));
    sum += w * max(0., dot(v, n) - .012 + p.z * .0018) / (sqrt(dd) + .02);
  }
  gl_FragColor = vec4(clamp(1. - sum / 14. * 3.8, 0., 1.), -p.z, 0., 1.);
}`

const AO_BLUR = /* glsl */`
varying vec2 vUv; uniform sampler2D tAO; uniform vec2 uDir;
void main(){
  vec2 c = texture2D(tAO, vUv).xy; float s = c.x, w = 1.;
  for (int i = -4; i <= 4; i++) { if (i == 0) continue;
    vec2 q = texture2D(tAO, vUv + uDir * float(i)).xy;
    float k = exp(-float(i * i) * .08) * max(0., 1. - abs(q.y - c.y) / (.04 + c.y * .025));
    s += q.x * k; w += k; }
  gl_FragColor = vec4(s / w, c.y, 0., 1.);
}`

const DOWN = /* glsl */`
varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uTexel; uniform float uCut;
vec3 s(float x, float y){ return min(texture2D(tIn, vUv + vec2(x, y) * uTexel).rgb, vec3(12.)); }
void main(){
  vec3 c = s(0.,0.)*.25 + (s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125 + (s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.))*.0625;
  if (uCut > 0.) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut * 2.2, m); }
  gl_FragColor = vec4(c, 1.);
}`

const UP = /* glsl */`
varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uTexel;
vec3 s(float x, float y){ return texture2D(tIn, vUv + vec2(x, y) * uTexel).rgb; }
void main(){ gl_FragColor = vec4((s(0.,0.)*4. + (s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2. + s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)) / 16. * .8, 1.); }`

const DEVELOP = /* glsl */`
varying vec2 vUv;
uniform sampler2D tScene, tAO, tBloom; uniform float uAO, uBloom, uExposure, uTime, uAspect;
vec3 film(vec3 x){ // ACES (Hill): högdagrar rullar av mjukt i stället för att klippa
  const mat3 A = mat3(.59719,.076,.0284, .35458,.90834,.13383, .04823,.01566,.83777);
  const mat3 B = mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602);
  x = A * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081);
  return clamp(B * x, 0., 1.);
}
void main(){
  vec3 c = texture2D(tScene, vUv).rgb;
  float lum = dot(c, vec3(.3, .6, .1));
  float ao = mix(1., texture2D(tAO, vUv).x, uAO * (1. - smoothstep(.7, 1.6, lum))); // ljuskällor skuggas inte
  c *= ao;
  c += texture2D(tBloom, vUv).rgb * uBloom;
  c = film(c * uExposure);
  c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.06);
  c = mix(c, c * vec3(.95, 1.015, 1.03), .6 * (1. - smoothstep(0., .5, lum)));  // kall, svagt grön skugga
  vec2 q = (vUv - .5) * vec2(mix(1., uAspect, .35), 1.);
  c *= 1. - smoothstep(.28, .95, length(q)) * .42;
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 91., vec2(12.9898, 78.233))) * 43758.5453);
  c += (g - .5) * .016; // filmkorn: håller också mörka toningar fria från ränder
  gl_FragColor = vec4(c, 1.);
}`

export function createPipeline(renderer, scene, camera) {
  const half = { type: THREE.HalfFloatType, depthBuffer: false }
  const quad = new FullScreenQuad()
  const black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true
  const ao = shader({ tDepth: null, uInv: new THREE.Matrix4(), uRes: new THREE.Vector2(), uProj: 1 }, AO)
  const aoBlur = shader({ tAO: null, uDir: new THREE.Vector2() }, AO_BLUR)
  const down = shader({ tIn: null, uTexel: new THREE.Vector2(), uCut: 0 }, DOWN)
  const up = shader({ tIn: null, uTexel: new THREE.Vector2() }, UP, { blending: THREE.AdditiveBlending, transparent: true })
  const develop = shader({ tScene: null, tAO: black, tBloom: black, uAO: 0, uBloom: 0, uExposure: 1.45, uTime: 0, uAspect: 1 }, DEVELOP)

  let level = 2, manual = false
  let main, aoA, aoB, mips = []

  const params = new URLSearchParams(location.search)
  const wanted = params.get('grafik') ?? (() => { try { return localStorage.getItem('grafik') } catch { return null } })()
  if (wanted !== null && LEVELS[+wanted]) { level = +wanted; manual = true }

  function build() {
    const q = LEVELS[level]
    for (const t of [main, aoA, aoB, ...mips]) t?.dispose()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, q.ratio))
    renderer.setSize(window.innerWidth, window.innerHeight)
    const { width: w, height: h } = renderer.domElement
    main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q.msaa })
    main.depthTexture = new THREE.DepthTexture(w, h)
    const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2)
    aoA = new THREE.WebGLRenderTarget(aw, ah, half); aoB = aoA.clone()
    mips = []
    for (let i = 1; i <= 6; i++) mips.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), half))
    renderer.shadowMap.needsUpdate = true
  }
  build()

  const pass = (material, target) => {
    quad.material = material
    renderer.setRenderTarget(target)
    quad.render(renderer)
  }

  function render(time) {
    const q = LEVELS[level]
    renderer.setRenderTarget(main)
    renderer.clear()
    renderer.render(scene, camera)

    if (q.ao) {
      ao.uniforms.tDepth.value = main.depthTexture
      ao.uniforms.uInv.value.copy(camera.projectionMatrixInverse)
      ao.uniforms.uRes.value.set(aoA.width, aoA.height)
      ao.uniforms.uProj.value = camera.projectionMatrix.elements[5] * aoA.height / 2
      pass(ao, aoA)
      aoBlur.uniforms.tAO.value = aoA.texture; aoBlur.uniforms.uDir.value.set(1 / aoA.width, 0); pass(aoBlur, aoB)
      aoBlur.uniforms.tAO.value = aoB.texture; aoBlur.uniforms.uDir.value.set(0, 1 / aoA.height); pass(aoBlur, aoA)
    }
    if (q.bloom) {
      let src = main
      for (const [i, m] of mips.entries()) {
        down.uniforms.tIn.value = src.texture
        down.uniforms.uTexel.value.set(1 / src.width, 1 / src.height)
        down.uniforms.uCut.value = i === 0 ? 1.1 : 0
        pass(down, m); src = m
      }
      renderer.autoClear = false
      for (let i = mips.length - 1; i > 0; i--) {
        up.uniforms.tIn.value = mips[i].texture
        up.uniforms.uTexel.value.set(1 / mips[i].width, 1 / mips[i].height)
        pass(up, mips[i - 1])
      }
      renderer.autoClear = true
    }
    const u = develop.uniforms
    u.tScene.value = main.texture
    u.tAO.value = q.ao ? aoA.texture : black; u.uAO.value = q.ao ? 1 : 0
    u.tBloom.value = q.bloom ? mips[0].texture : black; u.uBloom.value = q.bloom ? 0.16 : 0
    u.uTime.value = time; u.uAspect.value = camera.aspect
    pass(develop, null)
  }

  // ── självreglering: hackar det i tre sekunder sänks nivån ett steg ──
  let slow = 0, seen = 0
  function measure(delta) {
    if (manual || document.hidden || delta > 0.5) return
    seen += delta
    if (seen < 4) return // låt laddning och skuggkompilering lägga sig
    slow = delta > 1 / 38 ? slow + delta : Math.max(0, slow - delta * 2)
    if (slow > 3 && level > 0) { level--; slow = 0; seen = 0; build() }
  }

  return {
    render, measure, resize: build,
    get name() { return LEVELS[level].name },
    cycle() { // G-tangenten: spelaren bestämmer själv
      level = (level + 1) % LEVELS.length
      manual = true
      try { localStorage.setItem('grafik', level) } catch { /* privat läge */ }
      build()
    },
    develop,
  }
}
