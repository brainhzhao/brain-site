<template>
  <div class="earth-page" @mousemove="onMouseMove">
    <canvas ref="canvasRef" class="earth-canvas"></canvas>

    <transition name="fade">
      <div class="loading-mask" v-if="loading">
        <div class="loader-ring"></div>
        <p>正在加载<span class="loader-pct">{{ loadPct }}%</span></p>
      </div>
    </transition>

    <transition name="fade">
      <div class="transition-mask" v-if="transitioning"></div>
    </transition>

    <!-- 顶部 -->
    <transition name="bar-fade">
      <div class="top-bar" v-show="uiVisible">
        <button class="icon-btn back-btn" @click="goBack" title="返回">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        </button>
        <div class="title-area">
          <h1>{{ mode === 'surface' ? '地表探索' : '地月系统' }}</h1>
          <p class="sub-desc">{{ mode === 'surface' ? '真实卫星地图 · 大气层 · 日出日落' : '高清昼夜地球 · 国家标签 · 真实轨道' }}</p>
        </div>
      </div>
    </transition>

    <!-- 导航 -->
    <transition name="bar-fade">
      <div class="body-nav" v-show="uiVisible">
        <button class="body-chip" :class="{ selected: mode === 'space' && focus === 'earth' }" @click="flyTo('earth')">
          <span class="chip-dot" style="--c:#3a86ff"></span>地球
        </button>
        <button class="body-chip" :class="{ selected: mode === 'space' && focus === 'moon' }" @click="flyTo('moon')">
          <span class="chip-dot" style="--c:#cfcfcf"></span>月球
        </button>
        <button class="body-chip" :class="{ selected: mode === 'space' && focus === 'overview' }" @click="flyTo('overview')">
          <span class="chip-dot" style="--c:#5f8cff"></span>地月全景
        </button>
        <div class="nav-divider"></div>
        <button class="body-chip surface-chip" :class="{ selected: mode === 'surface' }" @click="mode === 'surface' ? exitSurface() : enterSurface()">
          <span class="chip-dot" style="--c:#ffb15f"></span>{{ mode === 'surface' ? '返回太空' : '登陆地表' }}
        </button>
      </div>
    </transition>

    <!-- 信息面板 -->
    <transition name="panel-slide">
      <div class="info-panel" :key="mode + focus" v-show="uiVisible">
        <template v-if="mode === 'surface'">
          <div class="panel-header">
            <div class="body-icon" style="background:#ffb15f"></div>
            <div><h3>地表探索</h3><span class="type-badge">第一人称视角</span></div>
          </div>
          <p class="panel-desc">站在真实卫星地图上。鼠标拖拽环顾四周，滚轮缩放。可调纬度查看不同地点的日出日落。</p>
          <!-- 地表信息 -->
          <div class="surface-info" v-if="mode === 'surface'">
            <div class="surf-stat"><span class="surf-label">当地时间</span><span class="surf-val">{{ localTimeStr }}</span></div>
            <div class="surf-stat"><span class="surf-label">太阳高度</span><span class="surf-val">{{ sunAltText }}°</span></div>
            <div class="surf-stat"><span class="surf-label">月亮高度</span><span class="surf-val">{{ moonAltDeg }}°</span></div>
            <div class="surf-stat"><span class="surf-label">时段</span><span class="surf-val" :style="{color: timeOfDayColor}">{{ timeOfDayStr }}</span></div>
          </div>
        </template>
        <template v-else>
          <div class="panel-header">
            <div class="body-icon" :style="{ background: info.color }"></div>
            <div><h3>{{ info.name }}</h3><span class="type-badge">{{ info.type }}</span></div>
          </div>
          <div class="panel-stats">
            <div class="stat-item" v-for="s in info.stats" :key="s.unit">
              <span class="stat-val">{{ s.val }}</span>
              <span class="stat-unit">{{ s.unit }}</span>
            </div>
          </div>
          <p class="panel-desc">{{ info.desc }}</p>
        </template>
      </div>
    </transition>

    <!-- 太空控制栏 -->
    <transition name="bar-fade">
      <div class="control-bar" v-show="uiVisible && mode === 'space'">
        <button class="ctrl-btn" :class="{ active: showOrbit }" @click="showOrbit = !showOrbit">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="12" rx="10" ry="4.5"/></svg>
          轨道
        </button>
        <button class="ctrl-btn" :class="{ active: realScale }" @click="toggleScale">
          {{ realScale ? '真实比例' : '紧凑视图' }}
        </button>
        <div class="ctrl-divider"></div>
        <div class="speed-control">
          <span class="speed-label">{{ speedText }}</span>
          <input type="range" min="0" max="4" step="1" v-model.number="speedLevel" class="speed-slider" />
        </div>
      </div>
    </transition>

    <!-- 地表控制栏 -->
    <transition name="bar-fade">
      <div class="control-bar" v-show="uiVisible && mode === 'surface'">
        <span class="speed-label">纬度: {{ surfLat.toFixed(0) }}°</span>
        <input type="range" min="-66" max="66" step="0.5" v-model.number="surfLat" class="speed-slider" style="width:120px" />
        <div class="ctrl-divider"></div>
        <span class="speed-label">{{ speedTextSurf }}</span>
        <input type="range" min="0" max="4" step="1" v-model.number="surfSpeedLevel" class="speed-slider" />
        <div class="ctrl-divider"></div>
        <button class="ctrl-btn" @click="jumpTime(6)">看日出</button>
        <button class="ctrl-btn" @click="jumpTime(18)">看日落</button>
        <button class="ctrl-btn" @click="jumpTime(0)">看星空</button>
        <div class="ctrl-divider"></div>
        <span class="speed-label">FOV: {{ surfFov.toFixed(0) }}°</span>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const router = useRouter()
const canvasRef = ref(null)

/* ─── 模式 ─── */
const mode = ref('space')
const focus = ref('earth')
const loading = ref(true)
const loadPct = ref(0)
const transitioning = ref(false)
const uiVisible = ref(true)
let uiHideTimer = null

function onMouseMove() {
  uiVisible.value = true; clearTimeout(uiHideTimer); uiHideTimer = setTimeout(() => { uiVisible.value = false }, 4000)
}

/* ─── 太空信息 ─── */
const EARTH_INFO = { name: '地球', type: '行星', color: '#3a86ff', stats: [{ val: '6,371', unit: 'km 半径' }, { val: '23.93', unit: 'h 自转' }, { val: '23.44°', unit: '黄赤交角' }], desc: '8K卫星影像 + 昼夜城市灯光 + 经纬网 + 七大洲/国家标签。' }
const MOON_INFO = { name: '月球', type: '天然卫星', color: '#cfcfcf', stats: [{ val: '1,737', unit: 'km 半径' }, { val: '384,400', unit: 'km 距离' }, { val: '27.32', unit: '天 公转' }], desc: '8K高清贴图呈现环形山细节。' }
const OVERVIEW_INFO = { name: '地月系统', type: '天体系统', color: '#5f8cff', stats: [{ val: '1 : 3.67', unit: '半径比' }, { val: '1 : 60.3', unit: '半径:距离' }, { val: '1.28', unit: '光秒' }], desc: '真实比例：地月距离约为地球半径的 60.3 倍。' }
const info = computed(() => focus.value === 'earth' ? EARTH_INFO : focus.value === 'moon' ? MOON_INFO : OVERVIEW_INFO)

/* ─── 太空控制 ─── */
const showOrbit = ref(true)
const realScale = ref(true)
const speedLevel = ref(2)
const SPEED_TEXT = ['暂停', '慢', '正常', '快', '极快']
const speedText = computed(() => SPEED_TEXT[speedLevel.value])

/* ─── 物理常数 ─── */
const EARTH_R = 6.371, MOON_R = 1.737, DIST_REAL = 384.4, DIST_COMPACT = 70
const ECC = 0.0549, ORBIT_INC = 5.14 * Math.PI / 180, AXIAL_TILT = 23.44 * Math.PI / 180
const EARTH_DAY = 0.9973, MOON_PERIOD = 27.32
const SPACE_DAYS = [0, 0.3, 1.5, 6, 24]
const SUN_DIR = new THREE.Vector3(1, 0.16, 0.32).normalize()

let renderer, scene, camera, controls, animId
let spaceGroup, earthGroup, earth, clouds, atmosphere, moonOrbit, moon, orbitLine, starField
let surfaceRoot, groundMesh, skyDome, sunDisk, sunGlow, moonSurf, milkyDome, starPoints
let sunLightSurf, hemiLightSurf
let earthAngle = 0, moonAngle = 0, lastT = 0
const camTarget = new THREE.Vector3(), camPosTarget = new THREE.Vector3()
let flying = false
const curDist = () => realScale.value ? DIST_REAL : DIST_COMPACT
function moonR(t) { const a = curDist(); return a * (1 - ECC * ECC) / (1 + ECC * Math.cos(t)) }

/* ─── 地表状态 ─── */
const SKY_R = 5000, GROUND_R = 4500, EYE = 1.7
const SURF_HOURS = [0, 0.4, 1.2, 4, 12]
let surfTime = ref(12), surfLat = ref(35), surfSpeedLevel = ref(2)
let surfYaw = Math.PI / 2, surfPitch = -0.28, surfFov = ref(62)
let dragging = false, lastPX = 0, lastPY = 0
const _sunDirS = new THREE.Vector3(), _moonDirS = new THREE.Vector3()

// 计算属性：地表天文信息
const sunAltDeg = computed(() => {
  const hour = surfTime.value % 24
  const latRad = surfLat.value * Math.PI / 180
  // 太阳时角（简化：假设正午太阳在正南）
  const ha = (hour - 12) * 15 * Math.PI / 180
  // 太阳赤纬（简化为春分后约45天）
  const dec = 17 * Math.PI / 180
  // 高度角公式
  const sinAlt = Math.sin(latRad) * Math.sin(dec) + Math.cos(latRad) * Math.cos(dec) * Math.cos(ha)
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180 / Math.PI
})
const sunAltText = computed(() => sunAltDeg.value.toFixed(2))
const moonAltDeg = computed(() => {
  // 月球高度角（简化的月球位置）
  const hour = (surfTime.value + 6) % 24
  const latRad = surfLat.value * Math.PI / 180
  const ha = ((hour - 10) % 24) * 15 * Math.PI / 180
  const dec = 15 * Math.PI / 180
  const sinAlt = Math.sin(latRad) * Math.sin(dec) + Math.cos(latRad) * Math.cos(dec) * Math.cos(ha)
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180 / Math.PI
})
const timeOfDayStr = computed(() => {
  const alt = sunAltDeg.value
  if (alt > 5) return '白昼'
  if (alt > 0) return '日出/日落'
  if (alt > -6) return '晨昏蒙影'
  if (alt > -18) return '天文暮光'
  return '夜晚'
})
const timeOfDayColor = computed(() => {
  const alt = sunAltDeg.value
  if (alt > 5) return '#ffd700'
  if (alt > 0) return '#ff8c00'
  if (alt > -6) return '#ff6347'
  return '#4169e1'
})
const localTimeStr = computed(() => {
  const h = Math.floor(surfTime.value % 24)
  const m = Math.floor((surfTime.value % 1) * 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
})
const speedTextSurf = computed(() => SPEED_TEXT[surfSpeedLevel.value])

/* ═══════════ 初始化 ═══════════ */

function initAll() {
  const canvas = canvasRef.value
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(surfFov.value, window.innerWidth / window.innerHeight, 0.01, 12000)
  camera.position.set(0, EARTH_R * 0.5, EARTH_R * 1.55)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true; controls.dampingFactor = 0.06
  controls.minDistance = EARTH_R * 1.15; controls.maxDistance = 1500

  const manager = new THREE.LoadingManager()
  manager.onProgress = (_u, l, t) => { loadPct.value = Math.round((l / t) * 100) }
  manager.onLoad = () => setTimeout(() => { loading.value = false }, 200)
  const loader = new THREE.TextureLoader(manager)
  const maxA = renderer.capabilities.getMaxAnisotropy()
  const tex = (p, s = true) => { const t = loader.load(p); if (s) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxA; return t }

  buildSpaceScene(tex)
  buildSurfaceScene(tex)

  flyTo('earth', true)
}

/* ═══════════ 太空场景 ═══════════ */
function buildSpaceScene(tex) {
  spaceGroup = new THREE.Group()
  scene.add(spaceGroup)

  // 星空
  starField = new THREE.Mesh(new THREE.SphereGeometry(5000, 64, 64),
    new THREE.MeshBasicMaterial({ map: tex('/textures/stars_milkyway.jpg'), side: THREE.BackSide }))
  spaceGroup.add(starField)

  // 光照
  const sunLight = new THREE.DirectionalLight(0xffffff, 2.4)
  sunLight.position.copy(SUN_DIR).multiplyScalar(800); spaceGroup.add(sunLight)
  spaceGroup.add(new THREE.AmbientLight(0x223044, 0.16))

  // 太阳
  const sm = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 32),
    new THREE.MeshBasicMaterial({ map: tex('/textures/sunmap.jpg'), color: 0xfff0d0 }))
  sm.position.copy(SUN_DIR).multiplyScalar(1600); spaceGroup.add(sm)

  // 地球
  earthGroup = new THREE.Group(); earthGroup.rotation.z = AXIAL_TILT; spaceGroup.add(earthGroup)
  const earthMat = new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      dayTex: { value: tex('/textures/earth_day.jpg') },
      nightTex: { value: tex('/textures/earth_night.jpg') },
      specTex: { value: tex('/textures/earthspec1k.jpg', false) },
      sunDir: { value: SUN_DIR.clone() }, camPos: { value: new THREE.Vector3() }
    },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 wp=modelMatrix*vec4(position,1.0); vP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform sampler2D dayTex,nightTex,specTex; uniform vec3 sunDir,camPos;
      varying vec2 vUv; varying vec3 vN,vP;
      void main(){
        vec3 N=normalize(vN),L=normalize(sunDir); float c=dot(N,L);
        float d=smoothstep(-0.04,0.18,c);
        vec3 day=texture2D(dayTex,vUv).rgb*1.3;
        vec3 night=texture2D(nightTex,vUv).rgb*vec3(1.1,0.95,0.7)*1.3;
        vec3 col=mix(night,day,d);
        col+=vec3(0.5,0.15,0.04)*clamp(1.0-abs(c-0.03)*6.0,0.0,1.0)*smoothstep(-0.2,0.15,c)*0.5;
        float ocean=texture2D(specTex,vUv).r;
        vec3 V=normalize(camPos-vP),H=normalize(L+V);
        col+=vec3(0.6,0.75,0.95)*pow(max(dot(N,H),0.0),55.0)*ocean*d*1.3;
        col+=vec3(0.2,0.4,0.85)*pow(1.0-max(dot(N,V),0.0),3.5)*d*0.6;
        gl_FragColor=vec4(col,1.0);
      }`
  })
  earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R, 160, 160), earthMat)
  earthGroup.add(earth)

  clouds = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R * 1.01, 128, 128),
    new THREE.MeshLambertMaterial({
      map: tex('/textures/earth_clouds_hd.jpg'),
      alphaMap: tex('/textures/earth_clouds_hd.jpg', false), transparent: true, depthWrite: false, opacity: 0.9
    }))
  earthGroup.add(clouds)

  atmosphere = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R * 1.16, 96, 96),
    new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      uniforms: { glowColor: { value: new THREE.Color(0x4ea3ff) } },
      vertexShader: `varying vec3 vNo,vVi;
        void main(){ vNo=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vVi=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vNo,vVi; uniform vec3 glowColor;
        void main(){ float i=pow(1.0-abs(dot(vNo,vVi)),3.0); gl_FragColor=vec4(glowColor,i*0.9); }`
    }))
  earthGroup.add(atmosphere)

  // 经纬网
  const gridMat = new THREE.LineBasicMaterial({ color: 0x88aacc, transparent: true, opacity: 0.2 })
  const gridR = EARTH_R * 1.003
  ;[0, 23.44, -23.44, 66.56, -66.56].forEach(lat => {
    const r = gridR * Math.cos(lat * Math.PI / 180), y = gridR * Math.sin(lat * Math.PI / 180), pts = []
    for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)) }
    earthGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat))
  })
  for (let i = 0; i < 8; i++) {
    const a0 = i * Math.PI / 4, pts = []
    for (let lat = -Math.PI / 2; lat <= Math.PI / 2; lat += Math.PI / 64)
      pts.push(new THREE.Vector3(Math.cos(lat) * Math.cos(a0) * gridR, Math.sin(lat) * gridR, Math.cos(lat) * Math.sin(a0) * gridR))
    earthGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat))
  }

  // 标签
  const labels = [
    { text: '亚洲', lat: 48, lon: 90, c: '#ffcccc' }, { text: '欧洲', lat: 50, lon: 10, c: '#ccddff' },
    { text: '北美洲', lat: 42, lon: -100, c: '#ffddaa' }, { text: '南美洲', lat: -15, lon: -58, c: '#ddffcc' },
    { text: '非洲', lat: 0, lon: 25, c: '#ffeebb' }, { text: '大洋洲', lat: -25, lon: 135, c: '#ccffdd' },
    { text: '太平洋', lat: 0, lon: -150, c: '#aaddff' }, { text: '印度洋', lat: -20, lon: 70, c: '#aaddff' },
    { text: '大西洋', lat: 0, lon: -30, c: '#aaddff' },
    { text: '中国', lat: 35, lon: 105, c: '#ff4444' }, { text: '美国', lat: 38, lon: -98, c: '#4488ff' },
    { text: '俄罗斯', lat: 60, lon: 90, c: '#ddccaa' }, { text: '巴西', lat: -10, lon: -55, c: '#44cc44' },
    { text: '澳大利亚', lat: -26, lon: 133, c: '#ffaa44' }
  ]
  labels.forEach(l => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64
    const ctx = cv.getContext('2d'); ctx.font = 'bold 28px sans-serif'; ctx.fillStyle = l.c; ctx.textAlign = 'center'; ctx.fillText(l.text, 128, 40)
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true, depthWrite: false }))
    const phi = l.lat * Math.PI / 180, theta = l.lon * Math.PI / 180, r = EARTH_R * 1.12
    s.position.set(r * Math.cos(phi) * Math.cos(theta), r * Math.sin(phi), r * Math.cos(phi) * Math.sin(theta))
    s.scale.set(EARTH_R * 0.65, EARTH_R * 0.16, 1)
    earthGroup.add(s)
  })

  // 月球
  moonOrbit = new THREE.Group(); moonOrbit.rotation.x = ORBIT_INC; spaceGroup.add(moonOrbit)
  moon = new THREE.Mesh(new THREE.SphereGeometry(MOON_R, 96, 96),
    new THREE.MeshPhongMaterial({ map: tex('/textures/moon_hd.jpg'), bumpMap: tex('/textures/moon_hd.jpg', false), bumpScale: 0.04, shininess: 2 }))
  moonOrbit.add(moon)
  buildOrbitLine()
}

function buildOrbitLine() {
  if (orbitLine) { moonOrbit.remove(orbitLine); orbitLine.geometry.dispose(); orbitLine.material.dispose() }
  const pts = []; for (let i = 0; i <= 256; i++) { const t = (i / 256) * Math.PI * 2; const r = moonR(t); pts.push(new THREE.Vector3(Math.cos(t) * r, 0, Math.sin(t) * r)) }
  orbitLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4a5a7a, transparent: true, opacity: 0.6 }))
  moonOrbit.add(orbitLine)
}

/* ═══════════ 地表场景（纯Three.js，用8K地球纹理做地面） ═══════════ */
function buildSurfaceScene(tex) {
  surfaceRoot = new THREE.Group()
  surfaceRoot.visible = false
  scene.add(surfaceRoot)

  // ── 天空穹顶（大气散射shader）─
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uSunDir; varying vec3 vDir;
      void main(){
        vec3 V=normalize(vDir); float h=V.y;
        vec3 L=normalize(uSunDir); float sH=L.y; float sDot=clamp(dot(V,L),-1.0,1.0);
        float day=smoothstep(-0.18,0.15,sH);
        float dusk=exp(-pow(sH/0.16,2.0));
        vec3 dZen=vec3(0.14,0.38,0.82), dHor=vec3(0.58,0.74,0.95);
        vec3 nZen=vec3(0.005,0.009,0.025), nHor=vec3(0.016,0.032,0.075);
        vec3 dusHor=vec3(1.0,0.42,0.16), dusZen=vec3(0.22,0.14,0.36);
        vec3 zen=mix(nZen,dZen,day), hor=mix(nHor,dHor,day);
        hor=mix(hor,dusHor,dusk*0.88); zen=mix(zen,dusZen,dusk*0.52);
        float tt=pow(clamp(h,0.0,1.0),0.45);
        vec3 sky=mix(hor,zen,tt);
        sky=mix(sky,sky*0.35,smoothstep(0.0,-0.16,h));
        float glow=pow(max(sDot,0.0),4.5)*0.55+pow(max(sDot,0.0),55.0)*1.4;
        vec3 glowCol=mix(vec3(1.0,0.48,0.18),vec3(1.0,0.96,0.86),day);
        sky+=glowCol*glow*(0.55+dusk*1.3);
        float ang=acos(clamp(sDot,-1.0,1.0));
        float disk=smoothstep(0.026,0.019,ang)*smoothstep(-0.04,0.02,sH);
        vec3 sunCol=mix(vec3(1.0,0.42,0.15),vec3(1.0,0.97,0.93),clamp(sH/0.28,0.0,1.0));
        sky=mix(sky,sunCol*1.5,disk);
        gl_FragColor=vec4(sky,1.0);
      }`
  })
  skyDome = new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 48, 48), skyMat)
  surfaceRoot.add(skyDome)

  // ── 银河穹顶（夜晚显示）─
  milkyDome = new THREE.Mesh(new THREE.SphereGeometry(SKY_R * 0.94, 64, 64),
    new THREE.MeshBasicMaterial({ map: tex('/textures/stars_milkyway.jpg'), side: THREE.BackSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  milkyDome.rotation.z = 0.4; surfaceRoot.add(milkyDome)

  // ── 星点 ──
  const starGeo = new THREE.BufferGeometry()
  const N = 2200, arr = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    const u = Math.random(), v = Math.random()
    const theta = u * Math.PI * 2, phi = Math.acos(2 * v - 1)
    arr[i * 3] = SKY_R * 0.88 * Math.sin(phi) * Math.cos(theta)
    arr[i * 3 + 1] = Math.abs(SKY_R * 0.88 * Math.cos(phi)) * 0.85 + 40
    arr[i * 3 + 2] = SKY_R * 0.88 * Math.sin(phi) * Math.sin(theta)
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  starPoints = new THREE.Points(starGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 14, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, fog: false }))
  surfaceRoot.add(starPoints)

  // ── 光照 ──
  sunLightSurf = new THREE.DirectionalLight(0xffffff, 0); surfaceRoot.add(sunLightSurf)
  hemiLightSurf = new THREE.HemisphereLight(0x88aaff, 0x3a3326, 0.25); surfaceRoot.add(hemiLightSurf)

  // ── 地面：明确可见的近景真实地形（草地/泥土/岩石混合纹理）─
  const groundCanvas = document.createElement('canvas')
  groundCanvas.width = groundCanvas.height = 1024
  const gctx2 = groundCanvas.getContext('2d')
  const img = gctx2.createImageData(1024, 1024)
  for (let y = 0; y < 1024; y++) {
    for (let x = 0; x < 1024; x++) {
      const i = (y * 1024 + x) * 4
      const n1 = Math.sin(x * 0.031 + y * 0.017) * 0.5 + Math.sin(x * 0.011 - y * 0.027) * 0.35 + Math.sin((x + y) * 0.071) * 0.15
      const n2 = Math.sin(x * 0.11) * Math.sin(y * 0.09)
      let r = 56 + n1 * 22, g = 92 + n1 * 28, b = 38 + n1 * 12
      if (n2 > 0.55) { r = 120 + n1 * 25; g = 108 + n1 * 18; b = 82 + n1 * 12 }
      if (n2 < -0.62) { r = 92 + n1 * 18; g = 78 + n1 * 12; b = 58 + n1 * 10 }
      img.data[i] = Math.max(0, Math.min(255, r))
      img.data[i + 1] = Math.max(0, Math.min(255, g))
      img.data[i + 2] = Math.max(0, Math.min(255, b))
      img.data[i + 3] = 255
    }
  }
  gctx2.putImageData(img, 0, 0)
  const groundTex = new THREE.CanvasTexture(groundCanvas)
  groundTex.colorSpace = THREE.SRGBColorSpace
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping
  groundTex.repeat.set(42, 42)

  const groundGeo = new THREE.PlaneGeometry(GROUND_R * 2, GROUND_R * 2, 220, 220)
  groundGeo.rotateX(-Math.PI / 2)
  const gpos = groundGeo.attributes.position
  for (let i = 0; i < gpos.count; i++) {
    const x = gpos.getX(i), z = gpos.getZ(i)
    const h = Math.sin(x * 0.006) * Math.cos(z * 0.008) * 5 + Math.sin((x + z) * 0.018) * 1.8
    gpos.setY(i, h)
  }
  groundGeo.computeVertexNormals()
  groundMesh = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide }))
  surfaceRoot.add(groundMesh)

  // 近景土路：保证一进入地表就能看到“脚下道路”和透视线
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x7a6045, roughness: 0.95 })
  const road = new THREE.Mesh(new THREE.PlaneGeometry(90, 1400, 8, 32), roadMat)
  road.rotation.x = -Math.PI / 2
  road.position.set(0, 0.18, 520)
  surfaceRoot.add(road)

  // 湖泊：放在右前方，蓝色反光，明确区分地面元素
  const lake = new THREE.Mesh(new THREE.CircleGeometry(180, 96), new THREE.MeshStandardMaterial({ color: 0x226da8, roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.86, side: THREE.DoubleSide }))
  lake.rotation.x = -Math.PI / 2
  lake.position.set(360, 0.28, 620)
  lake.scale.set(1.6, 0.75, 1)
  surfaceRoot.add(lake)

  // 远山：围住地平线，解决“只有天空没有地面边界”的问题
  for (let layer = 0; layer < 3; layer++) {
    const r = 2600 + layer * 520
    const geo = new THREE.CylinderGeometry(r, r, 260 + layer * 80, 160, 1, true)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) {
        const a = Math.atan2(pos.getZ(i), pos.getX(i))
        const ridge = Math.abs(Math.sin(a * 4.7 + layer) + Math.sin(a * 11.3) * 0.45 + Math.cos(a * 19.1) * 0.25)
        pos.setY(i, pos.getY(i) + ridge * (180 - layer * 30))
      }
    }
    geo.computeVertexNormals()
    const color = [0x38562d, 0x4d6c55, 0x6d8384][layer]
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }))
    m.position.y = -95 - layer * 20
    surfaceRoot.add(m)
  }

  // 树木：真实的3D树干+树冠，左右前景都能看见
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b3925, roughness: 0.8 })
  const leafMats = [0x2f6d28, 0x3f7d31, 0x4b8a36].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }))
  const treePositions = []
  for (let i = 0; i < 90; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const z = 80 + Math.random() * 1500
    const x = side * (100 + Math.random() * 650)
    treePositions.push([x, z, 0.7 + Math.random() * 1.4])
  }
  treePositions.forEach(([x, z, s]) => {
    const t = new THREE.Group()
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.2 * s, 1.8 * s, 22 * s, 8), trunkMat)
    trunk.position.y = 11 * s
    t.add(trunk)
    for (let j = 0; j < 3; j++) {
      const crown = new THREE.Mesh(new THREE.ConeGeometry((13 - j * 2) * s, 28 * s, 10), leafMats[j % leafMats.length])
      crown.position.y = (28 + j * 12) * s
      t.add(crown)
    }
    t.position.set(x, 0, z)
    surfaceRoot.add(t)
  })

  // 近景草丛点：强化“站在地上”的感觉
  const grassGeo = new THREE.BufferGeometry()
  const grassCount = 1800
  const grassArr = new Float32Array(grassCount * 3)
  const grassCol = new Float32Array(grassCount * 3)
  for (let i = 0; i < grassCount; i++) {
    const z = 4 + Math.random() * 360
    const x = (Math.random() - 0.5) * 620
    grassArr[i * 3] = x; grassArr[i * 3 + 1] = 0.6 + Math.random() * 1.6; grassArr[i * 3 + 2] = z
    grassCol[i * 3] = 0.16 + Math.random() * 0.14; grassCol[i * 3 + 1] = 0.38 + Math.random() * 0.25; grassCol[i * 3 + 2] = 0.08
  }
  grassGeo.setAttribute('position', new THREE.BufferAttribute(grassArr, 3))
  grassGeo.setAttribute('color', new THREE.BufferAttribute(grassCol, 3))
  surfaceRoot.add(new THREE.Points(grassGeo, new THREE.PointsMaterial({ size: 2.2, vertexColors: true })))

  // 湖岸细节：石岸、芦苇、浅滩
  const shoreMat = new THREE.MeshStandardMaterial({ color: 0x9b8b6d, roughness: 0.9 })
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x6f7f2c, roughness: 0.85 })
  const reedTipMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2d, roughness: 0.8 })
  for (let i = 0; i < 120; i++) {
    const a = Math.random() * Math.PI * 2
    const rr = 175 + Math.random() * 36
    const x = 360 + Math.cos(a) * rr * 1.6
    const z = 620 + Math.sin(a) * rr * 0.75
    if (i % 3 === 0) {
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + Math.random() * 7, 0), shoreMat)
      stone.position.set(x, 1.8, z)
      stone.scale.set(1.4, 0.45, 1)
      surfaceRoot.add(stone)
    } else {
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 18 + Math.random() * 14, 5), reedMat)
      reed.position.set(x, 9, z)
      reed.rotation.z = (Math.random() - 0.5) * 0.25
      const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 5, 3, 6), reedTipMat)
      tip.position.set(x, 23, z)
      tip.rotation.z = reed.rotation.z
      surfaceRoot.add(reed, tip)
    }
  }

  // 更复杂的树：树干 + 分叉 + 多团树冠，替代“纸片/圆锥树”的廉价感
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4a2d1f, roughness: 0.95 })
  const crownMats = [0x2f6f2f, 0x3f7f35, 0x567f38].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 }))
  function addDetailedTree(x, z, s = 1) {
    const g = new THREE.Group()
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.1 * s, 3.2 * s, 42 * s, 10), barkMat)
    trunk.position.y = 21 * s
    g.add(trunk)
    for (let i = 0; i < 5; i++) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 1.1 * s, 22 * s, 7), barkMat)
      br.position.set((i - 2) * 5 * s, (36 + i * 2) * s, (i % 2 ? 5 : -5) * s)
      br.rotation.z = (i - 2) * 0.22
      br.rotation.x = (i % 2 ? 0.45 : -0.45)
      g.add(br)
    }
    for (let i = 0; i < 9; i++) {
      const crown = new THREE.Mesh(new THREE.SphereGeometry((15 + Math.random() * 8) * s, 12, 9), crownMats[i % crownMats.length])
      crown.scale.set(1.15, 0.85, 1.05)
      crown.position.set((Math.random() - 0.5) * 36 * s, (56 + Math.random() * 28) * s, (Math.random() - 0.5) * 30 * s)
      g.add(crown)
    }
    g.position.set(x, 0, z)
    g.rotation.y = Math.random() * Math.PI * 2
    surfaceRoot.add(g)
  }
  for (let i = 0; i < 38; i++) {
    const side = i % 2 === 0 ? -1 : 1
    addDetailedTree(side * (260 + Math.random() * 780), 120 + Math.random() * 1850, 0.75 + Math.random() * 1.2)
  }

  // 村庄：房屋、烟囱、窗户、栅栏、路牌、灯柱
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xb48b62, roughness: 0.85 })
  const wallMat2 = new THREE.MeshStandardMaterial({ color: 0x9e7350, roughness: 0.85 })
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7b2e25, roughness: 0.8 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d2430, roughness: 0.7 })
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b472c, roughness: 0.9 })
  function addHouse(x, z, s = 1, rot = 0) {
    const h = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(34 * s, 24 * s, 30 * s), Math.random() > 0.5 ? wallMat : wallMat2)
    body.position.y = 12 * s
    h.add(body)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(28 * s, 18 * s, 4), roofMat)
    roof.rotation.y = Math.PI / 4
    roof.position.y = 33 * s
    roof.scale.z = 0.75
    h.add(roof)
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(5 * s, 15 * s, 5 * s), new THREE.MeshStandardMaterial({ color: 0x5a4a3f, roughness: 0.9 }))
    chimney.position.set(9 * s, 42 * s, -4 * s)
    h.add(chimney)
    const door = new THREE.Mesh(new THREE.BoxGeometry(7 * s, 12 * s, 0.8 * s), woodMat)
    door.position.set(0, 6 * s, 15.5 * s)
    h.add(door)
    ;[-10, 10].forEach(wx => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(6 * s, 5 * s, 0.9 * s), darkMat)
      win.position.set(wx * s, 15 * s, 15.6 * s)
      h.add(win)
    })
    h.position.set(x, 0, z)
    h.rotation.y = rot
    surfaceRoot.add(h)
  }
  const village = [[-210, 520, 1.05, 0.25], [-300, 650, 0.9, -0.15], [-160, 760, 1.0, 0.4], [-390, 820, 1.15, -0.45], [-260, 940, 0.85, 0.1], [-480, 1040, 1.0, 0.55]]
  village.forEach(([x, z, s, r]) => addHouse(x, z, s, r))

  function addFence(x1, z1, x2, z2, count) {
    const dx = (x2 - x1) / count, dz = (z2 - z1) / count
    const len = Math.sqrt(dx * dx + dz * dz)
    const ang = Math.atan2(dx, dz)
    for (let i = 0; i <= count; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 16, 6), woodMat)
      post.position.set(x1 + dx * i, 8, z1 + dz * i)
      surfaceRoot.add(post)
      if (i < count) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3, len), woodMat)
        rail.position.set(x1 + dx * (i + 0.5), 10, z1 + dz * (i + 0.5))
        rail.rotation.y = ang
        surfaceRoot.add(rail)
      }
    }
  }
  addFence(-560, 470, -80, 470, 14)
  addFence(-560, 1080, -80, 1080, 14)
  addFence(-560, 470, -560, 1080, 16)
  addFence(-80, 470, -80, 1080, 16)

  const sign = new THREE.Group()
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 26, 8), woodMat)
  signPost.position.y = 13
  const board = new THREE.Mesh(new THREE.BoxGeometry(42, 16, 3), new THREE.MeshStandardMaterial({ color: 0x8b5e34, roughness: 0.9 }))
  board.position.y = 30
  sign.add(signPost, board)
  sign.position.set(72, 0, 360)
  surfaceRoot.add(sign)

  const lampMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.7 })
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd58a })
  ;[[-115, 420], [-90, 680], [-110, 940]].forEach(([x, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 42, 8), lampMat)
    pole.position.set(x, 21, z)
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), lampGlowMat)
    bulb.position.set(x, 44, z)
    surfaceRoot.add(pole, bulb)
  })

  // 动物：牛、鹿、鸭子，全部用几何体拼出可辨识轮廓
  function addAnimal(x, z, s = 1, type = 'cow') {
    const group = new THREE.Group()
    const bodyColor = type === 'deer' ? 0x8b5a2b : 0x5a4636
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.75 })
    const body = new THREE.Mesh(new THREE.BoxGeometry(18 * s, 10 * s, 30 * s), bodyMat)
    body.position.y = 13 * s
    group.add(body)
    const head = new THREE.Mesh(new THREE.BoxGeometry(9 * s, 8 * s, 10 * s), bodyMat)
    head.position.set(0, 16 * s, 21 * s)
    group.add(head)
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.6 * s, 1.8 * s, 13 * s, 6), bodyMat)
      leg.position.set((i < 2 ? -6 : 6) * s, 6.5 * s, (i % 2 ? -9 : 9) * s)
      group.add(leg)
    }
    if (type === 'deer') {
      ;[-1, 1].forEach(side => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(1.2 * s, 12 * s, 6), new THREE.MeshStandardMaterial({ color: 0xd0b285, roughness: 0.7 }))
        horn.position.set(side * 3 * s, 25 * s, 24 * s)
        horn.rotation.z = side * 0.35
        group.add(horn)
      })
    }
    group.position.set(x, 0, z)
    group.rotation.y = Math.random() * Math.PI * 2
    surfaceRoot.add(group)
  }
  for (let i = 0; i < 9; i++) addAnimal(-450 + Math.random() * 330, 520 + Math.random() * 460, 0.75 + Math.random() * 0.55, i % 3 === 0 ? 'deer' : 'cow')
  for (let i = 0; i < 8; i++) {
    const duck = new THREE.Group()
    const dm = new THREE.MeshStandardMaterial({ color: 0xd9b24c, roughness: 0.65 })
    const body = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 8), dm); body.scale.set(1.3, 0.7, 1); body.position.y = 4
    const head = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 6), dm); head.position.set(0, 7, 5)
    const beak = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 6), new THREE.MeshStandardMaterial({ color: 0xf08a24, roughness: 0.7 })); beak.position.set(0, 7, 8); beak.rotation.x = Math.PI / 2
    duck.add(body, head, beak)
    duck.position.set(260 + Math.random() * 210, 0.8, 520 + Math.random() * 170)
    duck.rotation.y = Math.random() * Math.PI * 2
    surfaceRoot.add(duck)
  }

  // 人：头、身体、四肢；分布在村口、湖边、路上
  function addPerson(x, z, s = 1, shirt = 0x3366cc) {
    const p = new THREE.Group()
    const skin = new THREE.MeshStandardMaterial({ color: 0xd8a071, roughness: 0.75 })
    const cloth = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.8 })
    const pants = new THREE.MeshStandardMaterial({ color: 0x263247, roughness: 0.8 })
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.3 * s, 4.2 * s, 14 * s, 10), cloth)
    body.position.y = 16 * s
    const head = new THREE.Mesh(new THREE.SphereGeometry(4.2 * s, 12, 9), skin)
    head.position.y = 26 * s
    p.add(body, head)
    ;[-1, 1].forEach(side => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * s, 1.0 * s, 13 * s, 7), skin)
      arm.position.set(side * 5.2 * s, 16 * s, 0)
      arm.rotation.z = side * 0.35
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * s, 1.2 * s, 13 * s, 7), pants)
      leg.position.set(side * 1.8 * s, 6.5 * s, 0)
      p.add(arm, leg)
    })
    p.position.set(x, 0, z)
    p.rotation.y = Math.random() * Math.PI * 2
    surfaceRoot.add(p)
  }
  const shirts = [0x3366cc, 0xbb4444, 0xd0a23a, 0x4d8b5a, 0x8b62c9]
  ;[[-130, 380], [-190, 540], [-260, 610], [-350, 760], [-240, 900], [170, 440], [430, 660], [80, 260], [-470, 980], [-120, 1030]].forEach((p, i) => addPerson(p[0], p[1], 0.85 + Math.random() * 0.25, shirts[i % shirts.length]))

  // ── 太阳盘 + 辉光 ──
  sunDisk = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff5d0, fog: false }))
  surfaceRoot.add(sunDisk)
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = 256; glowCanvas.height = 256
  const gctx = glowCanvas.getContext('2d')
  const grad = gctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  grad.addColorStop(0, 'rgba(255,220,150,0.9)')
  grad.addColorStop(0.3, 'rgba(255,180,100,0.4)')
  grad.addColorStop(1, 'rgba(255,150,50,0)')
  gctx.fillStyle = grad; gctx.fillRect(0, 0, 256, 256)
  sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glowCanvas), color: 0xffcf8a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
  }))
  sunGlow.scale.set(900, 900, 1); surfaceRoot.add(sunGlow)

  // ── 月亮 ──
  moonSurf = new THREE.Mesh(new THREE.SphereGeometry(78, 56, 56),
    new THREE.MeshStandardMaterial({ map: tex('/textures/moon_hd.jpg'), roughness: 1, metalness: 0, emissive: 0x181818, fog: false }))
  surfaceRoot.add(moonSurf)

  // ── 雾 ──
  scene.fog = null
}

/* 辉光贴图 */
function makeGlowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, 'rgba(255,220,140,0.9)')
  g.addColorStop(0.25, 'rgba(255,180,90,0.45)')
  g.addColorStop(0.6, 'rgba(255,140,40,0.08)')
  g.addColorStop(1, 'rgba(255,100,20,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

/* ═══════════ 动画循环 ═══════════ */
function animate() {
  animId = requestAnimationFrame(animate)
  const now = performance.now(); const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now

  if (mode.value === 'space') {
    animateSpace(dt)
  } else {
    animateSurface(dt)
  }
}

function animateSpace(dt) {
  const dDays = SPACE_DAYS[speedLevel.value] * dt
  earthAngle += (Math.PI * 2 / EARTH_DAY) * dDays
  moonAngle += (Math.PI * 2 / MOON_PERIOD) * dDays
  earth.rotation.y = earthAngle; clouds.rotation.y = earthAngle * 1.05
  const mr = moonR(moonAngle)
  moon.position.set(Math.cos(moonAngle) * mr, 0, Math.sin(moonAngle) * mr)
  moon.rotation.y = -moonAngle + Math.PI / 2
  orbitLine.visible = showOrbit.value
  earth.material.uniforms.camPos.value.copy(camera.position)
  if (flying) {
    camera.position.lerp(camPosTarget, 0.06); controls.target.lerp(camTarget, 0.08)
    if (camera.position.distanceTo(camPosTarget) < EARTH_R * 0.05) flying = false
  }
  controls.update()
  renderer.render(scene, camera)
}

function animateSurface(dt) {
  // 时间推进
  const dHours = SURF_HOURS[surfSpeedLevel.value] * dt
  surfTime.value = (surfTime.value + dHours) % 24

  // 计算太阳方向（基于当地时间和纬度）
  const hour = surfTime.value
  const latRad = surfLat.value * Math.PI / 180
  // 时角：正午时太阳在正南
  const ha = (hour - 12) * Math.PI / 12  // -π 到 π
  // 太阳赤纬（简化季节模型）
  const dec = 17 * Math.PI / 180  // 约5月的赤纬
  // 太阳在地平坐标系中的方位和高度
  const sinAlt = Math.sin(latRad) * Math.sin(dec) + Math.cos(latRad) * Math.cos(dec) * Math.cos(ha)
  const cosAzSin = -Math.cos(dec) * Math.sin(ha)
  const cosAzCos = Math.sin(dec) * Math.cos(latRad) - Math.cos(dec) * Math.sin(latRad) * Math.cos(ha)
  const altitude = Math.asin(Math.max(-1, Math.min(1, sinAlt)))
  const azimuth = Math.atan2(cosAzSin, cosAzCos)

  // 太阳方向向量
  _sunDirS.set(
    Math.cos(altitude) * Math.sin(azimuth),
    Math.sin(altitude),
    Math.cos(altitude) * Math.cos(azimuth)
  )

  // 更新天空 shader
  skyDome.material.uniforms.uSunDir.value.copy(_sunDirS)

  // 更新太阳盘位置（放在远处天空球上）
  const sunDist = SKY_R * 0.92
  sunDisk.position.copy(_sunDirS).multiplyScalar(sunDist)
  sunGlow.position.copy(sunDisk.position)

  // 更新光照
  sunLightSurf.position.copy(_sunDirS).multiplyScalar(SKY_R * 0.8)
  const sunIntensity = Math.max(0, _sunDirS.y)  // 只有地平线以上才有光
  sunLightSurf.intensity = sunIntensity * 2.5

  // 天空颜色影响环境光
  hemiLightSurf.intensity = 0.1 + sunIntensity * 0.3

  // 星星可见度（夜晚才显示）
  const nightAmt = Math.max(0, -_sunDirS.y / 0.3)  // 太阳越低越明显
  milkyDome.material.opacity = Math.min(1, nightAmt * 1.2)
  starPoints.material.opacity = Math.min(0.9, nightAmt * 1.1)

  // 月亮（简化位置：跟随时间但偏移）
  const moonHa = ((hour + 6) % 24 - 12) * Math.PI / 12
  const moonDec = 15 * Math.PI / 180
  const mSinAlt = Math.sin(latRad) * Math.sin(moonDec) + Math.cos(latRad) * Math.cos(moonDec) * Math.cos(moonHa)
  const mAltitude = Math.asin(Math.max(-1, Math.min(1, mSinAlt)))
  const mCosAzSin = -Math.cos(moonDec) * Math.sin(moonHa)
  const mCosAzCos = Math.sin(moonDec) * Math.cos(latRad) - Math.cos(moonDec) * Math.sin(latRad) * Math.cos(moonHa)
  const mAzimuth = Math.atan2(mCosAzSin, mCosAzCos)
  _moonDirS.set(
    Math.cos(mAltitude) * Math.sin(mAzimuth),
    Math.sin(mAltitude),
    Math.cos(mAltitude) * Math.cos(mAzimuth)
  )
  moonSurf.position.copy(_moonDirS).multiplyScalar(sunDist * 0.98)
  // 月相：根据日月夹角调整月亮朝向（被太阳照亮的面朝向太阳）
  moonSurf.lookAt(_sunDirS.clone().multiplyScalar(sunDist))

  // 第一人称相机
  updateSurfaceCamera()

  renderer.render(scene, camera)
}

function updateSurfaceCamera() {
  const cp = Math.cos(surfPitch), sp = Math.sin(surfPitch)
  const cy = Math.cos(surfYaw), sy = Math.sin(surfYaw)
  camera.position.set(0, EYE, 0)
  camera.lookAt(cy * cp, EYE + sp, sy * cp)
  camera.fov = surfFov.value
  camera.updateProjectionMatrix()
}

/* ═══════════ 交互 ═══════════ */
function flyTo(target, instant = false) {
  if (mode.value === 'surface') exitSurface()
  focus.value = target
  const d = curDist()
  if (target === 'earth') { camTarget.set(0, 0, 0); camPosTarget.set(EARTH_R * 0.9, EARTH_R * 0.5, EARTH_R * 1.55) }
  else if (target === 'moon') {
    const r = moonR(moonAngle); const mp = new THREE.Vector3(Math.cos(moonAngle) * r, 0, Math.sin(moonAngle) * r)
    moonOrbit.localToWorld(mp); camTarget.copy(mp); camPosTarget.set(mp.x + MOON_R * 4, mp.y + MOON_R * 2, mp.z + MOON_R * 5)
  }
  else { camTarget.set(d * 0.35, 0, 0); camPosTarget.set(d * 0.35, d * 0.42, d * 1.0) }
  if (instant) { camera.position.copy(camPosTarget); controls.target.copy(camTarget); controls.update() } else flying = true
}
function toggleScale() { realScale.value = !realScale.value; buildOrbitLine(); flyTo(focus.value) }

/* ── 模式切换 ── */
function enterSurface() {
  transitioning.value = true
  setTimeout(() => {
    mode.value = 'surface'
    controls.enabled = false
    spaceGroup.visible = false
    surfaceRoot.visible = true
    transitioning.value = false
    // 重置相机到第一人称
    camera.fov = surfFov.value; camera.updateProjectionMatrix()
    camera.position.set(0, EYE, 0)
    surfYaw = Math.PI / 2; surfPitch = -0.28
    scene.fog = null
  }, 400)
}
function exitSurface() {
  if (mode.value !== 'surface') return
  transitioning.value = true
  setTimeout(() => {
    mode.value = 'space'
    surfaceRoot.visible = false
    spaceGroup.visible = true
    controls.enabled = true
    transitioning.value = false
    flyTo(focus.value, true)
  }, 400)
}

function jumpTime(targetHour) {
  surfTime.value = targetHour
}

/* ── 鼠标控制（第一人称） ── */
function onMouseDownSurface(e) {
  if (mode.value !== 'surface') return
  dragging = true; lastPX = e.clientX; lastPY = e.clientY
}
function onMouseMoveSurface(e) {
  if (!dragging || mode.value !== 'surface') return
  const dx = e.clientX - lastPX, dy = e.clientY - lastPY
  lastPX = e.clientX; lastPY = e.clientY
  surfYaw -= dx * 0.003
  surfPitch = Math.max(-Math.PI * 0.45, Math.min(Math.PI * 0.45, surfPitch - dy * 0.003))
}
function onMouseUpSurface() { dragging = false }
function onWheelSurface(e) {
  if (mode.value !== 'surface') return
  surfFov.value = Math.max(25, Math.min(110, surfFov.value + e.deltaY * 0.03))
  e.preventDefault()
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}
function goBack() { if (mode.value === 'surface') { exitSurface(); return } router.back() }

watch(showOrbit, () => { if (orbitLine) orbitLine.visible = showOrbit.value })

onMounted(() => {
  initAll()
  lastT = performance.now()
  animate()
  onMouseMove()
  // 注册地表模式鼠标事件
  canvasRef.value.addEventListener('mousedown', onMouseDownSurface)
  window.addEventListener('mousemove', onMouseMoveSurface)
  window.addEventListener('mouseup', onMouseUpSurface)
  canvasRef.value.addEventListener('wheel', onWheelSurface, { passive: false })
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  cancelAnimationFrame(animId); clearTimeout(uiHideTimer)
  window.removeEventListener('resize', onResize)
  canvasRef.value?.removeEventListener('mousedown', onMouseDownSurface)
  window.removeEventListener('mousemove', onMouseMoveSurface)
  window.removeEventListener('mouseup', onMouseUpSurface)
  canvasRef.value?.removeEventListener('wheel', onWheelSurface)
  controls && controls.dispose()
  if (scene) scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose()
    if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { Object.values(m).forEach(v => { if (v && v.isTexture) v.dispose() }); m.dispose() }) }
  })
  renderer && (renderer.dispose(), renderer.forceContextLoss())
})
</script>

<style scoped>
.earth-page { position: fixed; inset: 0; background: #05060d; overflow: hidden; }
.earth-canvas { display: block; width: 100%; height: 100%; cursor: grab; }
.earth-canvas:active { cursor: grabbing; }

.loading-mask { position: absolute; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; background: radial-gradient(circle at 50% 45%, #0a1226, #05060d 70%); color: rgba(255,255,255,0.8); font-size: 0.9rem; }
.loader-ring { width: 56px; height: 56px; border-radius: 50%; border: 3px solid rgba(95,140,255,0.18); border-top-color: #5f8cff; animation: spin 0.9s linear infinite; }
.loader-pct { color: #6fb1ff; font-weight: 700; margin-left: 6px; }
@keyframes spin { to { transform: rotate(360deg); } }
.transition-mask { position: absolute; inset: 0; z-index: 40; background: #05060d; }
.fade-enter-active, .fade-leave-active { transition: opacity 0.4s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.top-bar { position: absolute; top: 0; left: 0; right: 0; display: flex; align-items: center; gap: 20px; padding: 20px 28px; background: linear-gradient(180deg, rgba(5,6,13,0.85), transparent); z-index: 30; }
.title-area h1 { font-size: 1.4rem; font-weight: 800; color: #fff; line-height: 1.2; background: linear-gradient(135deg, #6fb1ff, #b9d4ff); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
.sub-desc { font-size: 0.78rem; color: rgba(255,255,255,0.5); margin-top: 2px; }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; height: 38px; min-width: 38px; padding: 0 12px; border-radius: 10px; cursor: pointer; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: rgba(255,255,255,0.85); font-size: 0.8rem; transition: all 0.25s; }
.icon-btn:hover { background: rgba(95,140,255,0.18); border-color: rgba(95,140,255,0.5); }
.back-btn { flex-shrink: 0; }

.body-nav { position: absolute; top: 50%; left: 24px; transform: translateY(-50%); display: flex; flex-direction: column; gap: 10px; z-index: 30; }
.body-chip { display: flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 22px; cursor: pointer; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: rgba(255,255,255,0.8); font-size: 0.82rem; transition: all 0.25s; white-space: nowrap; }
.body-chip:hover { background: rgba(255,255,255,0.1); transform: translateX(4px); }
.body-chip.selected { background: rgba(95,140,255,0.2); border-color: #5f8cff; color: #fff; }
.surface-chip.selected { background: rgba(255,150,60,0.2); border-color: #ffb15f; }
.chip-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--c); box-shadow: 0 0 8px var(--c); }
.nav-divider { height: 1px; background: rgba(255,255,255,0.12); margin: 4px 8px; }

.info-panel { position: absolute; right: 28px; top: 92px; width: 300px; padding: 20px; border-radius: 16px; z-index: 30; background: rgba(12,16,28,0.82); backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,0.1); }
.panel-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.body-icon { width: 36px; height: 36px; border-radius: 50%; box-shadow: 0 0 16px currentColor; }
.panel-header h3 { color: #fff; font-size: 1.1rem; font-weight: 700; }
.type-badge { display: inline-block; margin-top: 3px; padding: 2px 10px; font-size: 0.7rem; color: #9db8ff; border-radius: 10px; background: rgba(95,140,255,0.15); }
.panel-stats { display: flex; gap: 8px; margin-bottom: 14px; }
.stat-item { flex: 1; text-align: center; padding: 10px 4px; border-radius: 10px; background: rgba(255,255,255,0.04); }
.stat-val { display: block; color: #fff; font-size: 0.95rem; font-weight: 700; }
.stat-unit { display: block; margin-top: 3px; color: rgba(255,255,255,0.5); font-size: 0.68rem; }
.panel-desc { color: rgba(255,255,255,0.7); font-size: 0.82rem; line-height: 1.7; }

/* 地表信息 */
.surface-info { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.08); }
.surf-stat { flex: 1; min-width: 80px; padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,0.04); }
.surf-label { display: block; font-size: 0.68rem; color: rgba(255,255,255,0.5); margin-bottom: 3px; }
.surf-val { display: block; font-size: 0.95rem; font-weight: 700; color: #fff; }

.control-bar { position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 12px; z-index: 30; padding: 10px 18px; border-radius: 30px; background: rgba(12,16,28,0.85); backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,0.12); }
.ctrl-btn { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: 18px; cursor: pointer; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: rgba(255,255,255,0.85); font-size: 0.8rem; white-space: nowrap; transition: all 0.25s; }
.ctrl-btn:hover { background: rgba(95,140,255,0.18); border-color: rgba(95,140,255,0.5); }
.ctrl-btn.active { background: rgba(95,140,255,0.25); border-color: #5f8cff; color: #fff; }
.ctrl-divider { width: 1px; height: 24px; background: rgba(255,255,255,0.15); }
.speed-control { display: flex; align-items: center; gap: 10px; }
.speed-label { font-size: 0.78rem; color: rgba(255,255,255,0.7); min-width: 42px; }
.speed-slider { width: 110px; accent-color: #5f8cff; cursor: pointer; }

.bar-fade-enter-active, .bar-fade-leave-active { transition: opacity 0.4s; }
.bar-fade-enter-from, .bar-fade-leave-to { opacity: 0; }
.panel-slide-enter-active, .panel-slide-leave-active { transition: all 0.4s; }
.panel-slide-enter-from, .panel-slide-leave-to { opacity: 0; transform: translateX(20px); }

@media (max-width: 768px) {
  .info-panel { width: calc(100% - 32px); right: 16px; top: 80px; }
  .body-nav { left: 12px; }
  .control-bar { gap: 8px; padding: 8px 12px; bottom: 16px; flex-wrap: wrap; max-width: 92vw; justify-content: center; }
  .ctrl-btn { padding: 0 10px; font-size: 0.74rem; }
  .speed-slider { width: 80px; }
}
</style>
