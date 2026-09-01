<template>
  <div class="solar-page" @mousemove="onMouseMove">
    <canvas ref="canvasRef" class="solar-canvas"></canvas>
    <div ref="labelLayer" class="label-layer"></div>

    <!-- 顶部工具栏 -->
    <transition name="bar-fade">
      <div class="top-bar" v-show="uiVisible">
        <button class="icon-btn back-btn" @click="goBack" title="返回">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        </button>
        <div class="title-area">
          <h1>太阳系</h1>
          <p class="sub-desc">行星尺寸 · 轨道半径 · 公转周期按比例映射</p>
        </div>
        <div class="controls-group">
          <button class="icon-btn" :class="{ active: showOrbits }" @click="showOrbits = !showOrbits" title="轨道线">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="12" rx="10" ry="4.5"/></svg>
          </button>
          <button class="icon-btn" :class="{ active: showLabels }" @click="toggleLabels" title="行星标签">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>
          </button>
          <div class="speed-control">
            <span class="speed-label">{{ speedText }}</span>
            <input type="range" min="0" max="4" step="1" v-model.number="speedLevel" class="speed-slider" />
          </div>
        </div>
      </div>
    </transition>

    <!-- 行星快速导航 -->
    <transition name="bar-fade">
      <div class="planet-nav" v-show="uiVisible">
        <button
          v-for="p in navPlanets" :key="p.key"
          class="planet-chip"
          :class="{ selected: selectedBody.key === p.key }"
          :style="{ '--planet-color': p.color }"
          @click="flyToPlanet(p.key)"
        >
          <span class="chip-dot"></span>
          {{ p.label }}
        </button>
      </div>
    </transition>

    <!-- 信息面板 -->
    <transition name="panel-slide">
      <div class="info-panel" v-if="selectedBody.name" :key="selectedBody.key" v-show="uiVisible">
        <div class="panel-header">
          <div class="planet-icon" :style="{ background: selectedBody.color || '#5f8cff' }"></div>
          <div>
            <h3>{{ selectedBody.name }}</h3>
            <span class="type-badge">{{ selectedBody.type }}</span>
          </div>
        </div>
        <div class="panel-stats">
          <div class="stat-item">
            <span class="stat-val">{{ formatNumber(selectedBody.diameterKm) }}</span>
            <span class="stat-unit">km 直径</span>
          </div>
          <div class="stat-item">
            <span class="stat-val">{{ selectedBody.distanceAU }}</span>
            <span class="stat-unit">AU 日心距</span>
          </div>
          <div class="stat-item">
            <span class="stat-val">{{ formatNumber(selectedBody.orbitalDays) }}</span>
            <span class="stat-unit">天 公转周期</span>
          </div>
        </div>
        <p class="panel-desc" v-if="selectedBody.moons && selectedBody.moons.length">
          <strong>主要卫星：</strong>{{ selectedBody.moons.join('、') }}
        </p>
        <p class="panel-desc">{{ selectedBody.desc || '' }}</p>
      </div>
    </transition>

    <!-- 底部提示 -->
    <transition name="bar-fade">
      <div class="bottom-hint" v-show="uiVisible">
        <span>拖拽旋转</span>
        <span class="dot-sep">·</span>
        <span>滚轮缩放</span>
        <span class="dot-sep">·</span>
        <span>点击行星查看详情</span>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js'

// ── UI 显隐控制 ──────────────────────────
const uiVisible = ref(true)
let uiHideTimer = null

function onMouseMove(e) {
  // 鼠标一动就显示UI
  uiVisible.value = true
  clearTimeout(uiHideTimer)
  // 3秒不动就隐藏（沉浸感）
  uiHideTimer = setTimeout(() => {
    uiVisible.value = false
  }, 3500)
}

// ── 行星天文数据（降低速度：原来0.24改为0.04） ──────────────────────────
const BASE_ORBIT_SPEED = 0.04  // 大幅降低公转速度

const PLANETS = [
  {
    key: 'mercury', name: '水星', label: '水星', type: '行星',
    diameterKm: 4879, distanceAU: 0.39, orbitalDays: 88,
    color: '#bdb8ae', inclinationDeg: 7.0, spin: 0.004,
    map: '/textures/mercurymap.jpg',
    desc: '距太阳最近的行星，表面布满陨石坑，昼夜温差可达600°C。没有大气层保护，白天可达430°C，夜晚降至-180°C。',
    satellites: []
  },
  {
    key: 'venus', name: '金星', label: '金星', type: '行星',
    diameterKm: 12104, distanceAU: 0.72, orbitalDays: 225,
    color: '#d7b27a', inclinationDeg: 3.4, spin: 0.001,
    map: '/textures/venusmap.jpg', bumpMap: '/textures/venusbump.jpg', bumpScale: 0.8,
    desc: '最热的行星，浓密的二氧化碳大气产生极端温室效应，表面温度约465°C。自转方向与其他行星相反，一天比一年还长。',
    satellites: []
  },
  {
    key: 'earth', name: '地球', label: '地球', type: '行星',
    diameterKm: 12742, distanceAU: 1.0, orbitalDays: 365,
    color: '#5f8cff', inclinationDeg: 0.0, spin: 0.01,
    map: '/textures/earthmap1k.jpg', bumpMap: '/textures/earthbump1k.jpg', bumpScale: 1.2,
    specularMap: '/textures/earthspec1k.jpg',
    cloudMap: '/textures/earthcloudmap.jpg', cloudTransMap: '/textures/earthcloudmaptrans.jpg',
    desc: '我们的家园，已知唯一拥有生命的星球。71%表面被水覆盖，拥有磁场保护大气层免受太阳风侵蚀。',
    moons: ['月球'],
    satellites: [
      { name: '月球', color: '#c8c8c8', sizeFactor: 0.27, orbitFactor: 3, speed: 0.3, map: '/textures/moonmap.jpg',
        desc: '地球唯一的天然卫星，距地球约38.4万公里，对地球潮汐有重要影响。人类于1969年首次登月。', diameterKm: 3474 }
    ]
  },
  {
    key: 'mars', name: '火星', label: '火星', type: '行星',
    diameterKm: 6779, distanceAU: 1.52, orbitalDays: 687,
    color: '#d06b4f', inclinationDeg: 1.9, spin: 0.009,
    map: '/textures/marsmap1k.jpg', bumpMap: '/textures/marsbump1k.jpg', bumpScale: 1.5,
    desc: '红色星球，拥有太阳系最高峰奥林帕斯山（21.9km）和最大峡谷水手号峡谷。火星上有季节变化和极冠。',
    moons: ['火卫一', '火卫二'],
    satellites: [
      { name: '火卫一', color: '#a09080', sizeFactor: 0.08, orbitFactor: 2.2, speed: 0.6, desc: '火星较大的卫星，形状不规则，正缓慢坠向火星。', diameterKm: 22 },
      { name: '火卫二', color: '#908070', sizeFactor: 0.05, orbitFactor: 3.5, speed: 0.35, desc: '火星较小的外侧卫星，是太阳系中最小的已知卫星之一。', diameterKm: 12 }
    ]
  },
  {
    key: 'jupiter', name: '木星', label: '木星', type: '行星',
    diameterKm: 139820, distanceAU: 5.2, orbitalDays: 4333,
    color: '#d7b48a', inclinationDeg: 1.3, spin: 0.02,
    map: '/textures/jupitermap.jpg',
    desc: '太阳系最大行星，质量是其他行星总和的2.5倍。大红斑是一个持续数百年的超级风暴，比地球还大。',
    moons: ['木卫一(Io)', '木卫二(Europa)', '木卫三(Ganymede)', '木卫四(Callisto)'],
    satellites: [
      { name: '木卫一', color: '#d4b04a', sizeFactor: 0.026, orbitFactor: 1.6, speed: 0.55, desc: '太阳系火山活动最活跃的天体，表面有数百座活火山，呈现硫磺的黄橙色。', diameterKm: 3643 },
      { name: '木卫二', color: '#c8c0a8', sizeFactor: 0.022, orbitFactor: 1.9, speed: 0.4, desc: '冰壳下可能有液态海洋，是太阳系中最可能存在地外生命的天体之一。', diameterKm: 3122 },
      { name: '木卫三', color: '#a0a0a0', sizeFactor: 0.038, orbitFactor: 2.3, speed: 0.28, desc: '太阳系最大的卫星，比水星还大，拥有自己的磁场。', diameterKm: 5268 },
      { name: '木卫四', color: '#808080', sizeFactor: 0.035, orbitFactor: 2.8, speed: 0.18, desc: '表面布满陨石坑的古老冰质卫星，内部可能有地下海洋。', diameterKm: 4821 }
    ]
  },
  {
    key: 'saturn', name: '土星', label: '土星', type: '行星',
    diameterKm: 116460, distanceAU: 9.58, orbitalDays: 10759,
    color: '#dfcd9b', inclinationDeg: 2.5, spin: 0.017,
    ring: { inner: 1.4, outer: 2.3 },
    map: '/textures/saturnmap.jpg', ringMap: '/textures/saturnringcolor.jpg',
    desc: '以壮丽的环系统闻名，主环宽度约7万公里，但厚度仅约10米。密度比水还低，理论上能浮在水面。',
    moons: ['土卫六(Titan)', '土卫二(Enceladus)'],
    satellites: [
      { name: '土卫六', color: '#d4a040', sizeFactor: 0.044, orbitFactor: 2.8, speed: 0.22, desc: '太阳系唯一拥有浓密大气层的卫星，表面有甲烷湖泊和河流，可能存在生命。', diameterKm: 5150 },
      { name: '土卫二', color: '#f0f0f0', sizeFactor: 0.005, orbitFactor: 1.8, speed: 0.45, desc: '南极有壮观的冰喷泉，地下可能有温暖的液态海洋，是寻找外星生命的热门目标。', diameterKm: 504 }
    ]
  },
  {
    key: 'uranus', name: '天王星', label: '天王星', type: '行星',
    diameterKm: 50724, distanceAU: 19.2, orbitalDays: 30687,
    color: '#8ed4df', inclinationDeg: 0.8, spin: 0.013,
    ring: { inner: 1.35, outer: 1.6, color: '#90c9cc' },
    map: '/textures/uranusmap.jpg',
    desc: '自转轴倾斜97.8°，几乎"躺着"公转。是太阳系最冷的行星（-224°C），大气中含有甲烷使其呈现蓝绿色。',
    moons: ['天卫三(Titania)', '天卫四(Oberon)'],
    satellites: [
      { name: '天卫三', color: '#b0b0b0', sizeFactor: 0.03, orbitFactor: 2.2, speed: 0.28, desc: '天王星最大的卫星，表面有峡谷和断层，可能有冰火山活动。', diameterKm: 1578 },
      { name: '天卫四', color: '#909090', sizeFactor: 0.028, orbitFactor: 2.8, speed: 0.2, desc: '天王星第二大卫星，表面被陨石坑覆盖，呈现暗红色。', diameterKm: 1523 }
    ]
  },
  {
    key: 'neptune', name: '海王星', label: '海王星', type: '行星',
    diameterKm: 49244, distanceAU: 30.05, orbitalDays: 60190,
    color: '#4e79d6', inclinationDeg: 1.8, spin: 0.014,
    map: '/textures/neptunemap.jpg',
    desc: '太阳系风速最快的行星（2100km/h），深蓝色源于大气中的甲烷吸收红光。拥有暗斑风暴系统。',
    moons: ['海卫一(Triton)'],
    satellites: [
      { name: '海卫一', color: '#c8b8a8', sizeFactor: 0.055, orbitFactor: 2.5, speed: -0.3, desc: '太阳系唯一逆行公转的大型卫星，表面有氮冰喷泉，可能是被海王星引力捕获的柯伊伯带天体。', diameterKm: 2707 }
    ]
  }
]

// ── 冥王星（矮行星）──────────────────────────
const DWARF_PLANETS = [
  {
    key: 'pluto', name: '冥王星', label: '冥王星', type: '矮行星',
    diameterKm: 2377, distanceAU: 39.5, orbitalDays: 90560,
    color: '#d4b896', inclinationDeg: 17.2, spin: 0.005,
    map: '/textures/plutomap.jpg',
    desc: '2006年被重新归类为矮行星。新视野号探测器2015年飞掠时发现其表面有心形氮冰平原"汤博区"，颜色呈淡棕色。',
    moons: ['冥卫一(Charon)'],
    satellites: [
      { name: '冥卫一', color: '#a0a0a0', sizeFactor: 0.52, orbitFactor: 4, speed: 0.25, desc: '冥王星最大的卫星，直径约冥王星一半，两者构成双矮行星系统，彼此潮汐锁定。', diameterKm: 1212 }
    ]
  }
]

const ALL_BODIES = [...PLANETS, ...DWARF_PLANETS]

const SUN = {
  key: 'sun', name: '太阳', type: '恒星', color: '#ffb833',
  diameterKm: 1392700, distanceAU: 0, orbitalDays: 0,
  desc: '太阳系的中心恒星，占总质量99.86%。核心温度约1500万°C，表面温度约5500°C。每秒将400万吨物质转化为能量。'
}

const navPlanets = [
  { key: 'sun', label: '太阳', color: '#ffb833' },
  ...ALL_BODIES.map(p => ({ key: p.key, label: p.label, color: p.color }))
]

// ── 响应式状态 ──────────────────────────
const router = useRouter()
const canvasRef = ref(null)
const labelLayer = ref(null)
const showOrbits = ref(true)
const showLabels = ref(true)
const speedLevel = ref(2)

const speedMultipliers = [0, 0.25, 1, 4, 16]
const speedText = computed(() => {
  const labels = ['暂停', '0.25x', '1x', '4x', '16x']
  return labels[speedLevel.value]
})

const selectedBody = ref({
  key: 'earth', name: '地球', type: '行星', color: '#5f8cff',
  diameterKm: 12742, distanceAU: 1, orbitalDays: 365,
  moons: ['月球'],
  desc: '我们的家园，已知唯一拥有生命的星球。71%表面被水覆盖，拥有磁场保护大气层免受太阳风侵蚀。'
})

function formatNumber(n) {
  return n ? n.toLocaleString() : '0'
}

// ── Three.js 核心变量 ──────────────────────────
let scene, camera, renderer, labelRenderer, controls, clock, frameId
let sunMesh, sunGlow, sunCorona, sunCorona2, asteroidBelt, kuiperBelt, oortCloud

const planetObjects = []
const satelliteMeshes = []  // 所有卫星
const clickableMeshes = []
const orbitLines = []
const labelObjects = []

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

// ── 视觉映射函数 ──────────────────────────
function distanceToView(au) {
  if (au === 0) return 0
  return 16 + Math.pow(au, 0.6) * 45
}

function diameterToView(km) {
  return Math.max(0.6, Math.pow(km, 0.45) * 0.02)
}

// ── 创建轨道线 ──────────────────────────
function createOrbitLine(radius, color = '#3f4d8a') {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2, false, 0)
  const points = curve.getPoints(180).map(p => new THREE.Vector3(p.x, 0, p.y))
  const geometry = new THREE.BufferGeometry().setFromPoints(points)
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.25 })
  return new THREE.LineLoop(geometry, material)
}

// ── 创建土星环（带纹理） ──────────────────────────
function createSaturnRing(innerRadius, outerRadius, textureUrl) {
  const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 128, 1)
  const pos = geometry.attributes.position
  const uv = geometry.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const dist = Math.sqrt(x * x + z * z)
    const t = (dist - innerRadius) / (outerRadius - innerRadius)
    uv.setXY(i, t, 0.5)
  }
  const textureLoader = new THREE.TextureLoader()
  const material = new THREE.MeshBasicMaterial({
    map: textureLoader.load(textureUrl),
    side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false
  })
  const ring = new THREE.Mesh(geometry, material)
  ring.rotation.x = -Math.PI / 2
  return ring
}

// ── 创建普通光环 ──────────────────────────
function createRing(innerRadius, outerRadius, color) {
  const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 120)
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
  const ring = new THREE.Mesh(geometry, material)
  ring.rotation.x = -Math.PI / 2
  return ring
}

// ── 创建粒子带 ──────────────────────────
function createBelt({ count, inner, outer, thickness, color, size, opacity, spherical = false }) {
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const i3 = i * 3
    if (!spherical) {
      const angle = Math.random() * Math.PI * 2
      const radius = inner + Math.random() * (outer - inner)
      const height = (Math.random() - 0.5) * thickness
      positions[i3] = Math.cos(angle) * radius
      positions[i3 + 1] = height
      positions[i3 + 2] = Math.sin(angle) * radius
    } else {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const radius = inner + Math.random() * (outer - inner)
      positions[i3] = radius * Math.sin(phi) * Math.cos(theta)
      positions[i3 + 1] = radius * Math.cos(phi)
      positions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.PointsMaterial({
    color, size, sizeAttenuation: true, transparent: true, opacity, depthWrite: false
  })
  return new THREE.Points(geometry, material)
}

// ── 创建行星标签（CSS2D） ──────────────────────────
function createLabel(text, color) {
  const el = document.createElement('div')
  el.className = 'planet-label'
  el.textContent = text
  el.style.setProperty('--lbl-color', color)
  const obj = new CSS2DObject(el)
  obj.layers.set(0)
  return obj
}

// ── 太阳 shader 材质 ──────────────────────────
function createSunShaderMaterial(sunTexture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTexture: { value: sunTexture },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;
      uniform float uTime;
      
      // simplex noise
      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
      vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
      
      float snoise(vec3 v) {
        const vec2 C = vec2(1.0/6.0, 1.0/3.0);
        const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
        vec3 i = floor(v + dot(v, C.yyy));
        vec3 x0 = v - i + dot(i, C.xxx);
        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min(g.xyz, l.zxy);
        vec3 i2 = max(g.xyz, l.zxy);
        vec3 x1 = x0 - i1 + C.xxx;
        vec3 x2 = x0 - i2 + C.yyy;
        vec3 x3 = x0 - D.yyy;
        i = mod289(i);
        vec4 p = permute(permute(permute(
          i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
        float n_ = 0.142857142857;
        vec3 ns = n_ * D.wyz - D.xzx;
        vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_);
        vec4 x = x_ * ns.x + ns.yyyy;
        vec4 y = y_ * ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);
        vec4 b0 = vec4(x.xy, y.xy);
        vec4 b1 = vec4(x.zw, y.zw);
        vec4 s0 = floor(b0)*2.0 + 1.0;
        vec4 s1 = floor(b1)*2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));
        vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
        vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
        vec3 p0 = vec3(a0.xy,h.x);
        vec3 p1 = vec3(a0.zw,h.y);
        vec3 p2 = vec3(a1.xy,h.z);
        vec3 p3 = vec3(a1.zw,h.w);
        vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
        p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
        vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
        m = m * m;
        return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
      }
      
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        
        // 太阳表面波动
        float noise = snoise(position * 0.5 + uTime * 0.08) * 0.06;
        vec3 newPos = position + normal * noise;
        vPosition = newPos;
        
        gl_Position = projectionMatrix * modelViewMatrix * vec4(newPos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uTexture;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;
      
      void main() {
        // 基础纹理
        vec2 scrollUv = vUv;
        scrollUv.x += uTime * 0.003;
        vec4 texColor = texture2D(uTexture, scrollUv);
        
        // 第二层纹理（不同速度滚动混合）
        vec2 scrollUv2 = vUv;
        scrollUv2.x -= uTime * 0.005;
        scrollUv2.y += uTime * 0.002;
        vec4 texColor2 = texture2D(uTexture, scrollUv2);
        
        vec4 baseColor = mix(texColor, texColor2, 0.35);
        
        // 增加温度变化（亮区偏白/黄，暗区偏橙/红）
        float brightness = dot(baseColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 hotColor = vec3(1.0, 0.95, 0.8);  // 亮区（白热）
        vec3 coolColor = vec3(1.0, 0.45, 0.1);  // 暗区（较冷的橙红）
        vec3 surfaceColor = mix(coolColor, hotColor, brightness);
        
        // 脉冲效果
        float pulse = 0.92 + 0.08 * sin(uTime * 1.2 + vUv.y * 6.0);
        
        // 边缘发光（临边昏暗效应反转——太阳边缘更亮更红）
        float rim = 1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0);
        vec3 rimColor = vec3(1.0, 0.35, 0.05) * pow(rim, 2.0) * 0.8;
        
        vec3 finalColor = surfaceColor * baseColor.rgb * 1.6 * pulse + rimColor;
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `
  })
}

// ── 构建太阳系 ──────────────────────────
function buildSolarSystem() {
  const textureLoader = new THREE.TextureLoader()

  // ── 太阳（Shader材质） ──
  const sunRadius = diameterToView(1392700)
  const sunGeo = new THREE.SphereGeometry(sunRadius, 80, 80)
  const sunTexture = textureLoader.load('/textures/sunmap.jpg')
  sunTexture.wrapS = THREE.RepeatWrapping
  sunTexture.wrapT = THREE.RepeatWrapping
  
  const sunMat = createSunShaderMaterial(sunTexture)
  sunMesh = new THREE.Mesh(sunGeo, sunMat)
  sunMesh.userData.body = { ...SUN }
  clickableMeshes.push(sunMesh)
  scene.add(sunMesh)

  // 太阳内光晕1
  sunGlow = new THREE.Mesh(
    new THREE.SphereGeometry(sunRadius * 1.15, 40, 40),
    new THREE.MeshBasicMaterial({
      color: '#ff8833', transparent: true, opacity: 0.12,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  )
  scene.add(sunGlow)

  // 太阳内光晕2（更大更淡）
  const sunGlow2 = new THREE.Mesh(
    new THREE.SphereGeometry(sunRadius * 1.3, 40, 40),
    new THREE.MeshBasicMaterial({
      color: '#ff6622', transparent: true, opacity: 0.06,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  )
  scene.add(sunGlow2)

  // 太阳外光晕（日冕效果 — sprite）
  const coronaCanvas = document.createElement('canvas')
  coronaCanvas.width = 512
  coronaCanvas.height = 512
  const cCtx = coronaCanvas.getContext('2d')
  const cGrad = cCtx.createRadialGradient(256, 256, 20, 256, 256, 256)
  cGrad.addColorStop(0, 'rgba(255, 210, 90, 0.8)')
  cGrad.addColorStop(0.15, 'rgba(255, 180, 60, 0.5)')
  cGrad.addColorStop(0.35, 'rgba(255, 140, 40, 0.2)')
  cGrad.addColorStop(0.6, 'rgba(255, 100, 20, 0.06)')
  cGrad.addColorStop(1, 'rgba(255, 80, 10, 0)')
  cCtx.fillStyle = cGrad
  cCtx.fillRect(0, 0, 512, 512)
  const coronaTexture = new THREE.CanvasTexture(coronaCanvas)

  sunCorona = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: coronaTexture, color: '#ffcc66',
      transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  )
  sunCorona.scale.setScalar(sunRadius * 6)
  scene.add(sunCorona)

  // 第二层日冕（更大更淡更红）
  const corona2Canvas = document.createElement('canvas')
  corona2Canvas.width = 256
  corona2Canvas.height = 256
  const c2Ctx = corona2Canvas.getContext('2d')
  const c2Grad = c2Ctx.createRadialGradient(128, 128, 10, 128, 128, 128)
  c2Grad.addColorStop(0, 'rgba(255, 160, 60, 0.3)')
  c2Grad.addColorStop(0.4, 'rgba(255, 100, 30, 0.1)')
  c2Grad.addColorStop(1, 'rgba(200, 60, 10, 0)')
  c2Ctx.fillStyle = c2Grad
  c2Ctx.fillRect(0, 0, 256, 256)
  const corona2Texture = new THREE.CanvasTexture(corona2Canvas)

  sunCorona2 = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: corona2Texture, color: '#ff8844',
      transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  )
  sunCorona2.scale.setScalar(sunRadius * 9)
  scene.add(sunCorona2)

  // 太阳标签
  const sunLabel = createLabel('太阳', '#ffb833')
  sunLabel.position.set(0, sunRadius + 2, 0)
  scene.add(sunLabel)
  labelObjects.push(sunLabel)

  // ── 行星 + 矮行星 ──
  ALL_BODIES.forEach((planet, index) => {
    const radius = diameterToView(planet.diameterKm)
    const orbitRadius = distanceToView(planet.distanceAU)

    const group = new THREE.Group()
    group.rotation.x = THREE.MathUtils.degToRad(planet.inclinationDeg)

    // 轨道线
    const orbit = createOrbitLine(orbitRadius, planet.type === '矮行星' ? '#6a5c80' : '#3f4d8a')
    group.add(orbit)
    orbitLines.push(orbit)

    // 行星材质
    const materialArgs = { roughness: 0.85, metalness: 0.05 }
    if (planet.map) {
      materialArgs.map = textureLoader.load(planet.map)
      materialArgs.color = '#ffffff'
    } else {
      materialArgs.color = planet.color
    }
    if (planet.bumpMap) {
      materialArgs.bumpMap = textureLoader.load(planet.bumpMap)
      materialArgs.bumpScale = planet.bumpScale || 1.0
    }
    if (planet.specularMap) {
      materialArgs.roughnessMap = textureLoader.load(planet.specularMap)
      materialArgs.roughness = 1.0
      materialArgs.metalness = 0.1
    }

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 64, 64),
      new THREE.MeshStandardMaterial(materialArgs)
    )

    // 云层
    if (planet.cloudMap) {
      const cloudGeo = new THREE.SphereGeometry(radius * 1.015, 64, 64)
      const cloudMat = new THREE.MeshStandardMaterial({
        map: textureLoader.load(planet.cloudMap),
        transparent: true, opacity: 0.8,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
      if (planet.cloudTransMap) {
        cloudMat.alphaMap = textureLoader.load(planet.cloudTransMap)
      }
      const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat)
      mesh.add(cloudMesh)
      mesh.userData.cloudMesh = cloudMesh
    }

    // 光环
    if (planet.ring) {
      if (planet.ringMap) {
        const ring = createSaturnRing(radius * planet.ring.inner, radius * planet.ring.outer, planet.ringMap)
        ring.rotation.y = THREE.MathUtils.degToRad(20)
        mesh.add(ring)
      } else {
        const ring = createRing(radius * planet.ring.inner, radius * planet.ring.outer, planet.ring.color)
        ring.rotation.x = -Math.PI / 2
        ring.rotation.y = THREE.MathUtils.degToRad(20)
        mesh.add(ring)
      }
    }

    // ── 卫星系统 ──
    if (planet.satellites && planet.satellites.length > 0) {
      planet.satellites.forEach((sat, si) => {
        const satRadius = radius * sat.sizeFactor
        const satOrbit = radius * sat.orbitFactor
        const satGeo = new THREE.SphereGeometry(Math.max(satRadius, 0.15), 24, 24)
        
        let satMat
        if (sat.map) {
          satMat = new THREE.MeshStandardMaterial({
            map: textureLoader.load(sat.map),
            color: '#ffffff', roughness: 0.9, metalness: 0
          })
        } else {
          satMat = new THREE.MeshStandardMaterial({
            color: sat.color, roughness: 0.9, metalness: 0
          })
        }
        
        const satMesh = new THREE.Mesh(satGeo, satMat)
        satMesh.userData.body = {
          key: `${planet.key}-sat-${si}`, name: sat.name, type: '卫星',
          color: sat.color, diameterKm: sat.diameterKm || 0,
          distanceAU: planet.distanceAU, orbitalDays: 0,
          desc: sat.desc || ''
        }
        mesh.add(satMesh)
        clickableMeshes.push(satMesh)

        // 卫星小标签
        const satLabel = createLabel(sat.name, sat.color)
        satLabel.position.set(0, Math.max(satRadius, 0.15) + 0.5, 0)
        satMesh.add(satLabel)
        labelObjects.push(satLabel)

        satelliteMeshes.push({
          mesh: satMesh, orbitRadius: satOrbit,
          speed: sat.speed, angleOffset: si * Math.PI * 0.7,
          parentKey: planet.key
        })
      })
    }

    // 行星标签
    const label = createLabel(planet.label, planet.color)
    label.position.set(0, radius + 1.5, 0)
    mesh.add(label)
    labelObjects.push(label)

    group.add(mesh)
    scene.add(group)

    const speed = Math.max(0.001, BASE_ORBIT_SPEED * (365 / planet.orbitalDays))
    const descriptor = { type: planet.type || '行星', ...planet }

    planetObjects.push({
      group, mesh, orbitRadius,
      angleOffset: (index / ALL_BODIES.length) * Math.PI * 2,
      speed, spin: planet.spin, descriptor
    })

    mesh.userData.body = descriptor
    clickableMeshes.push(mesh)
  })

  // ── 小行星带 ──
  asteroidBelt = createBelt({
    count: 3600, inner: distanceToView(2.1), outer: distanceToView(3.3),
    thickness: 2.5, color: '#b0ab9c', size: 0.16, opacity: 0.55
  })
  scene.add(asteroidBelt)

  // ── 柯伊伯带 ──
  kuiperBelt = createBelt({
    count: 4800, inner: distanceToView(30), outer: distanceToView(50),
    thickness: 5.8, color: '#8da7d9', size: 0.17, opacity: 0.35
  })
  scene.add(kuiperBelt)

  // ── 奥尔特云 ──
  oortCloud = createBelt({
    count: 8000, inner: distanceToView(100), outer: distanceToView(300),
    thickness: 0, color: '#c1d1f8', size: 0.15, opacity: 0.12, spherical: true
  })
  scene.add(oortCloud)
}

// ── 相机飞行动画 ──────────────────────────
let flyTarget = null
let flyStart = null
let flyDuration = 1.8

function flyToPlanet(key) {
  if (key === 'sun') {
    selectedBody.value = { ...SUN }
    flyTarget = { pos: new THREE.Vector3(0, 15, 35), lookAt: new THREE.Vector3(0, 0, 0) }
    flyStart = { pos: camera.position.clone(), lookAt: controls.target.clone(), time: clock.getElapsedTime() }
    return
  }

  const obj = planetObjects.find(p => p.descriptor.key === key)
  if (!obj) return

  selectedBody.value = obj.descriptor
  const pos = obj.mesh.getWorldPosition(new THREE.Vector3())
  const radius = diameterToView(obj.descriptor.diameterKm)
  const dist = Math.max(radius * 6, 8)

  flyTarget = {
    pos: new THREE.Vector3(pos.x + dist * 0.5, pos.y + dist * 0.6, pos.z + dist),
    lookAt: pos.clone()
  }
  flyStart = { pos: camera.position.clone(), lookAt: controls.target.clone(), time: clock.getElapsedTime() }
}

function updateFly(elapsed) {
  if (!flyTarget || !flyStart) return false
  const t = Math.min(1, (elapsed - flyStart.time) / flyDuration)
  const ease = 1 - Math.pow(1 - t, 3)

  camera.position.lerpVectors(flyStart.pos, flyTarget.pos, ease)
  controls.target.lerpVectors(flyStart.lookAt, flyTarget.lookAt, ease)

  if (t >= 1) {
    flyTarget = null
    flyStart = null
  }
  return true
}

// ── 动画循环 ──────────────────────────
function animate() {
  frameId = requestAnimationFrame(animate)
  if (!renderer || !scene || !camera) return

  const elapsed = clock.getElapsedTime()
  const sm = speedMultipliers[speedLevel.value]
  const dt = elapsed * sm

  updateFly(elapsed)

  // 太阳 shader 更新
  if (sunMesh && sunMesh.material.uniforms) {
    sunMesh.material.uniforms.uTime.value = elapsed
  }
  if (sunMesh) sunMesh.rotation.y += 0.001 * sm
  if (sunGlow) sunGlow.scale.setScalar(1 + Math.sin(elapsed * 1.2) * 0.03)
  if (sunCorona) {
    sunCorona.material.opacity = 0.45 + Math.sin(elapsed * 0.6) * 0.1
    sunCorona.material.rotation = elapsed * 0.015
  }
  if (sunCorona2) {
    sunCorona2.material.opacity = 0.25 + Math.sin(elapsed * 0.4 + 1) * 0.08
    sunCorona2.material.rotation = -elapsed * 0.01
  }

  // 行星公转/自转
  planetObjects.forEach((planet) => {
    const angle = dt * planet.speed + planet.angleOffset
    planet.mesh.position.set(
      Math.cos(angle) * planet.orbitRadius,
      0,
      Math.sin(angle) * planet.orbitRadius
    )
    planet.mesh.rotation.y += planet.spin * sm

    if (planet.mesh.userData.cloudMesh) {
      planet.mesh.userData.cloudMesh.rotation.y += planet.spin * sm * 1.3
    }
  })

  // 卫星公转
  satelliteMeshes.forEach((sat) => {
    const angle = dt * sat.speed + sat.angleOffset
    sat.mesh.position.set(
      Math.cos(angle) * sat.orbitRadius,
      0,
      Math.sin(angle) * sat.orbitRadius
    )
    sat.mesh.rotation.y += 0.005 * sm
  })

  // 粒子带旋转
  if (asteroidBelt) asteroidBelt.rotation.y += 0.00055 * sm
  if (kuiperBelt) kuiperBelt.rotation.y += 0.00016 * sm
  if (oortCloud) oortCloud.rotation.y += 0.00003 * sm

  controls.update()
  renderer.render(scene, camera)
  if (labelRenderer) labelRenderer.render(scene, camera)
}

// ── 轨道线显隐 ──────────────────────────
watch(showOrbits, (val) => {
  orbitLines.forEach(l => { l.visible = val })
})

// ── 标签显隐 ──────────────────────────
function toggleLabels() {
  showLabels.value = !showLabels.value
  labelObjects.forEach(l => { l.visible = showLabels.value })
}

// ── 交互事件 ──────────────────────────
function onPointerDown(event) {
  if (!renderer || !camera || !canvasRef.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(pointer, camera)
  const hit = raycaster.intersectObjects(clickableMeshes, false)
  if (hit.length > 0) {
    const body = hit[0].object.userData.body
    if (body) {
      selectedBody.value = body
      if (!body.key.includes('-sat-')) {
        flyToPlanet(body.key)
      }
    }
  }
}

function onResize() {
  if (!renderer || !camera || !canvasRef.value) return
  const w = canvasRef.value.clientWidth
  const h = canvasRef.value.clientHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  if (labelRenderer) {
    labelRenderer.setSize(w, h)
  }
}

function goBack() {
  router.push('/')
}

function disposeScene() {
  scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose()
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose())
      else obj.material.dispose()
    }
  })
}

// ── 初始化 ──────────────────────────
onMounted(() => {
  scene = new THREE.Scene()
  scene.background = new THREE.Color('#03060f')

  camera = new THREE.PerspectiveCamera(54, 1, 0.1, 2000)
  camera.position.set(0, 130, 270)

  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true, alpha: false })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1

  // CSS2D 标签渲染器
  labelRenderer = new CSS2DRenderer({ element: labelLayer.value })
  labelRenderer.setSize(window.innerWidth, window.innerHeight)
  labelRenderer.domElement.style.position = 'absolute'
  labelRenderer.domElement.style.top = '0'
  labelRenderer.domElement.style.left = '0'
  labelRenderer.domElement.style.pointerEvents = 'none'

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.enablePan = true
  controls.panSpeed = 0.5
  controls.minDistance = 5
  controls.maxDistance = 1800
  controls.target.set(0, 0, 0)

  const textureLoader = new THREE.TextureLoader()

  // 星空背景球
  const bgGeo = new THREE.SphereGeometry(1500, 64, 64)
  const bgMat = new THREE.MeshBasicMaterial({
    map: textureLoader.load('/textures/galaxy_starfield.png'),
    side: THREE.BackSide, transparent: true, opacity: 0.12
  })
  scene.add(new THREE.Mesh(bgGeo, bgMat))

  // 高清发光星星
  const starCanvas = document.createElement('canvas')
  starCanvas.width = 64; starCanvas.height = 64
  const sCtx = starCanvas.getContext('2d')
  const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32)
  sGrad.addColorStop(0, 'rgba(255,255,255,1)')
  sGrad.addColorStop(0.1, 'rgba(255,255,255,0.8)')
  sGrad.addColorStop(1, 'rgba(255,255,255,0)')
  sCtx.fillStyle = sGrad
  sCtx.fillRect(0, 0, 64, 64)
  const starTexture = new THREE.CanvasTexture(starCanvas)

  const starsCount = 18000
  const starsPos = new Float32Array(starsCount * 3)
  const starsColor = new Float32Array(starsCount * 3)
  for (let i = 0; i < starsCount; i++) {
    const r = 400 + Math.random() * 1200
    const theta = Math.random() * 2 * Math.PI
    const phi = Math.acos(Math.random() * 2 - 1)
    starsPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    starsPos[i * 3 + 1] = r * Math.cos(phi)
    starsPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    const temp = Math.random()
    const col = temp < 0.2 ? [0.7, 0.85, 1] : temp < 0.4 ? [1, 0.92, 0.8] : [1, 1, 1]
    starsColor[i * 3] = col[0]
    starsColor[i * 3 + 1] = col[1]
    starsColor[i * 3 + 2] = col[2]
  }
  const starsGeo = new THREE.BufferGeometry()
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starsPos, 3))
  starsGeo.setAttribute('color', new THREE.BufferAttribute(starsColor, 3))
  scene.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({
    size: 4.5, map: starTexture, blending: THREE.AdditiveBlending,
    depthWrite: false, transparent: true, vertexColors: true, sizeAttenuation: true
  })))

  // 灯光
  scene.add(new THREE.AmbientLight('#ffffff', 0.12))
  const sunLight = new THREE.PointLight('#fff8e8', 3.5, 1200)
  sunLight.position.set(0, 0, 0)
  scene.add(sunLight)

  // 补光（在远处给背面一点可见度）
  const fillLight = new THREE.DirectionalLight('#334466', 0.3)
  fillLight.position.set(-50, 30, -50)
  scene.add(fillLight)

  buildSolarSystem()
  clock = new THREE.Clock()

  onResize()
  animate()

  // 初始3秒后自动隐藏UI，营造沉浸感
  uiHideTimer = setTimeout(() => {
    uiVisible.value = false
  }, 4000)

  window.addEventListener('resize', onResize)
  canvasRef.value.addEventListener('pointerdown', onPointerDown)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  if (canvasRef.value) canvasRef.value.removeEventListener('pointerdown', onPointerDown)
  if (frameId) cancelAnimationFrame(frameId)
  if (controls) controls.dispose()
  if (renderer) { renderer.dispose(); renderer.forceContextLoss() }
  if (scene) disposeScene()
  planetObjects.length = 0
  satelliteMeshes.length = 0
  clickableMeshes.length = 0
  orbitLines.length = 0
  labelObjects.length = 0
  clearTimeout(uiHideTimer)
  scene = camera = renderer = labelRenderer = controls = clock = null
  sunMesh = sunGlow = sunCorona = sunCorona2 = asteroidBelt = kuiperBelt = oortCloud = null
})
</script>

<style scoped>
.solar-page {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: #03060f;
  cursor: default;
}

.solar-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.label-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
}

/* ─── 行星标签（CSS2D渲染） ─── */
:deep(.planet-label) {
  color: rgba(220, 230, 255, 0.85);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.5px;
  padding: 2px 8px;
  background: rgba(15, 20, 40, 0.55);
  border: 1px solid var(--lbl-color, rgba(100, 140, 220, 0.35));
  border-radius: 10px;
  backdrop-filter: blur(4px);
  white-space: nowrap;
  pointer-events: none;
  transform: translateY(-8px);
}

/* ─── UI 显隐动画 ─── */
.bar-fade-enter-active { transition: opacity 0.5s ease, transform 0.5s cubic-bezier(0.23, 1, 0.32, 1); }
.bar-fade-leave-active { transition: opacity 0.4s ease, transform 0.4s ease; }
.bar-fade-enter-from { opacity: 0; transform: translateY(-8px); }
.bar-fade-leave-to { opacity: 0; transform: translateY(-8px); }

/* ─── 顶部工具栏 ─── */
.top-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  background: linear-gradient(180deg, rgba(3, 6, 15, 0.85) 0%, transparent 100%);
  pointer-events: none;
  z-index: 10;
}

.top-bar > * { pointer-events: auto; }

.title-area {
  flex: 1;
  min-width: 0;
}

.title-area h1 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 600;
  color: rgba(230, 240, 255, 0.92);
  letter-spacing: 0.1em;
}

.sub-desc {
  margin: 3px 0 0;
  font-size: 0.72rem;
  color: rgba(160, 180, 220, 0.7);
  letter-spacing: 0.03em;
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid rgba(130, 160, 230, 0.3);
  border-radius: 10px;
  background: rgba(30, 45, 80, 0.35);
  color: rgba(200, 215, 255, 0.85);
  cursor: pointer;
  transition: all 0.25s;
  backdrop-filter: blur(6px);
  flex-shrink: 0;
}

.icon-btn:hover {
  background: rgba(50, 70, 120, 0.5);
  border-color: rgba(130, 160, 230, 0.55);
}

.icon-btn.active {
  background: rgba(60, 90, 180, 0.4);
  border-color: rgba(100, 150, 255, 0.6);
  color: #a0c4ff;
}

.controls-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.speed-control {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid rgba(130, 160, 230, 0.3);
  border-radius: 10px;
  background: rgba(30, 45, 80, 0.35);
  backdrop-filter: blur(6px);
}

.speed-label {
  font-size: 0.72rem;
  color: rgba(180, 200, 240, 0.8);
  min-width: 32px;
  text-align: center;
}

.speed-slider {
  width: 60px;
  height: 3px;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(100, 140, 220, 0.3);
  border-radius: 2px;
  outline: none;
  cursor: pointer;
}

.speed-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #7aa2f7;
  border: 2px solid rgba(255, 255, 255, 0.3);
  cursor: pointer;
}

/* ─── 行星快速导航 ─── */
.planet-nav {
  position: absolute;
  bottom: 70px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(8, 14, 30, 0.6);
  border: 1px solid rgba(100, 140, 220, 0.2);
  border-radius: 20px;
  backdrop-filter: blur(10px);
  z-index: 10;
  max-width: calc(100vw - 32px);
  overflow-x: auto;
  scrollbar-width: none;
}

.planet-nav::-webkit-scrollbar { display: none; }

.planet-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: transparent;
  color: rgba(200, 215, 245, 0.75);
  font-size: 0.72rem;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.25s;
}

.planet-chip:hover {
  background: rgba(60, 90, 160, 0.25);
  color: #c8d8ff;
}

.planet-chip.selected {
  background: rgba(60, 90, 160, 0.35);
  border-color: var(--planet-color);
  color: #e0eaff;
}

.chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--planet-color);
  flex-shrink: 0;
}

/* ─── 信息面板 ─── */
.info-panel {
  position: absolute;
  left: 18px;
  bottom: 120px;
  width: min(340px, calc(100vw - 36px));
  background: rgba(8, 14, 30, 0.72);
  border: 1px solid rgba(100, 140, 220, 0.25);
  border-radius: 16px;
  padding: 16px;
  box-sizing: border-box;
  backdrop-filter: blur(12px);
  z-index: 10;
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.planet-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 12px rgba(100, 160, 255, 0.2);
}

.panel-header h3 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
  color: #eef3ff;
}

.type-badge {
  display: inline-block;
  margin-top: 2px;
  padding: 1px 8px;
  font-size: 0.65rem;
  color: rgba(160, 190, 240, 0.8);
  border: 1px solid rgba(100, 140, 220, 0.3);
  border-radius: 8px;
  background: rgba(40, 60, 110, 0.3);
}

.panel-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 10px;
}

.stat-item {
  text-align: center;
  padding: 8px 4px;
  background: rgba(20, 35, 70, 0.4);
  border-radius: 10px;
  border: 1px solid rgba(80, 120, 200, 0.12);
}

.stat-val {
  display: block;
  font-size: 0.88rem;
  font-weight: 600;
  color: rgba(220, 235, 255, 0.92);
  font-variant-numeric: tabular-nums;
}

.stat-unit {
  display: block;
  font-size: 0.62rem;
  color: rgba(150, 175, 220, 0.7);
  margin-top: 2px;
}

.panel-desc {
  margin: 0 0 6px;
  font-size: 0.75rem;
  line-height: 1.55;
  color: rgba(180, 200, 240, 0.75);
}

.panel-desc strong {
  color: rgba(200, 220, 255, 0.9);
}

.panel-slide-enter-active { transition: all 0.4s cubic-bezier(0.23, 1, 0.32, 1); }
.panel-slide-leave-active { transition: all 0.25s ease; }
.panel-slide-enter-from { opacity: 0; transform: translateY(12px); }
.panel-slide-leave-to { opacity: 0; transform: translateY(8px); }

/* ─── 底部提示 ─── */
.bottom-hint {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.68rem;
  color: rgba(140, 165, 210, 0.45);
  z-index: 10;
  pointer-events: none;
  white-space: nowrap;
}

.dot-sep {
  font-size: 0.5rem;
  opacity: 0.5;
}

/* ─── 响应式 ─── */
@media (max-width: 768px) {
  .sub-desc { display: none; }
  .title-area h1 { font-size: 1rem; }

  .controls-group { gap: 5px; }
  .speed-control { padding: 3px 7px; }
  .speed-slider { width: 45px; }

  .info-panel {
    bottom: 110px;
    width: calc(100vw - 32px);
    left: 16px;
  }

  .planet-nav { bottom: 60px; }
  .bottom-hint { bottom: 10px; font-size: 0.6rem; }
}

@media (max-width: 480px) {
  .top-bar { padding: 10px 12px; gap: 8px; }
  .icon-btn { width: 32px; height: 32px; }
  .panel-stats { grid-template-columns: repeat(3, 1fr); gap: 5px; }
}
</style>
