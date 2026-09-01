<template>
  <div class="threebody-page" ref="pageRef" @mousemove="onMouseMove">
    <!-- Three.js 容器 -->
    <div ref="threeContainer" class="three-container"></div>

    <!-- 标题区 -->
    <transition name="fade-down">
      <div class="page-header" v-show="uiVisible">
        <h1 class="title">
          <span class="title-zh">三 体</span>
          <span class="title-sub">人物关系图谱</span>
        </h1>
        <p class="subtitle">刘慈欣《三体》三部曲 · 全人物脉络 · 3D</p>
      </div>
    </transition>

    <!-- 部选择器 -->
    <transition name="fade-down2">
      <div class="book-selector" v-show="uiVisible">
        <button
          v-for="b in books"
          :key="b.id"
          :class="['book-btn', { active: activeBook === b.id }]"
          @click="setBook(b.id)"
        >
          <span class="book-num">{{ b.label }}</span>
          <span class="book-name">{{ b.name }}</span>
        </button>
        <button
          :class="['book-btn', { active: activeBook === 'all' }]"
          @click="setBook('all')"
        >
          <span class="book-num">全</span>
          <span class="book-name">三部曲</span>
        </button>
      </div>
    </transition>

    <!-- 分组图例 -->
    <transition name="fade-left">
      <div class="legend-panel" v-show="uiVisible">
        <div
          v-for="g in groupList"
          :key="g.id"
          :class="['legend-item', { dimmed: highlightGroup && highlightGroup !== g.id, active: highlightGroup === g.id }]"
          @mouseenter="setHighlightGroup(g.id)"
          @mouseleave="setHighlightGroup(null)"
          @click="toggleGroupFilter(g.id)"
        >
          <span class="legend-dot" :style="{ background: g.color }"></span>
          <span class="legend-label">{{ g.label }}</span>
        </div>
      </div>
    </transition>

    <!-- 人物详情面板 -->
    <transition name="slide-right">
      <div class="detail-panel" v-if="selectedNodeData">
        <button class="close-btn" @click="clearSelection">&times;</button>
        <div class="detail-header">
          <div class="detail-avatar" :style="{ background: getGroupColor(selectedNodeData.group) }">
            {{ selectedNodeData.name.charAt(0) }}
          </div>
          <div class="detail-title">
            <h2>{{ selectedNodeData.name }}</h2>
            <span class="detail-tag" :style="{
              background: getGroupColor(selectedNodeData.group) + '33',
              color: getGroupColor(selectedNodeData.group),
              borderColor: getGroupColor(selectedNodeData.group) + '66'
            }">
              {{ getGroupLabel(selectedNodeData.group) }}
            </span>
            <span v-if="selectedNodeData.bookLabel" class="detail-book">{{ selectedNodeData.bookLabel }}</span>
          </div>
        </div>
        <p class="detail-desc">{{ selectedNodeData.desc }}</p>
        <div class="detail-relations" v-if="selectedRelations.length > 0">
          <h3>人物关系</h3>
          <div
            class="relation-item"
            v-for="(rel, i) in selectedRelations"
            :key="i"
            @click="focusOnNode(rel.nodeId)"
          >
            <span class="rel-dot" :style="{ background: getGroupColor(rel.group) }"></span>
            <span class="rel-name">{{ rel.name }}</span>
            <span class="rel-label">{{ rel.label }}</span>
          </div>
        </div>
      </div>
    </transition>

    <!-- 搜索 -->
    <transition name="fade-right">
      <div class="search-bar" v-show="uiVisible">
        <input
          v-model="searchText"
          placeholder="搜索人物..."
          class="search-input"
          @input="onSearch"
        />
        <div class="search-results" v-if="searchResults.length > 0">
          <div
            class="search-item"
            v-for="r in searchResults"
            :key="r.id"
            @click="focusOnNode(r.id)"
          >
            <span class="sr-dot" :style="{ background: getGroupColor(r.group) }"></span>
            {{ r.name }}
          </div>
        </div>
      </div>
    </transition>

    <!-- 提示 -->
    <transition name="fade-up">
      <div class="hint-bar" v-show="uiVisible && !selectedNodeData">
        <span>🖱 左键拖拽旋转 · 滚轮缩放 · 点击节点查看详情 · 右键拖拽平移</span>
      </div>
    </transition>

    <!-- 底部导航按钮 -->
    <div class="bottom-nav" v-show="uiVisible">
      <router-link to="/bookshelf" class="back-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
        书架
      </router-link>
      <router-link to="/three-body/timeline" class="timeline-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="12" y1="2" x2="12" y2="22"></line>
          <circle cx="12" cy="6" r="2.5"></circle>
          <circle cx="12" cy="12" r="2.5"></circle>
          <circle cx="12" cy="18" r="2.5"></circle>
          <line x1="14.5" y1="6" x2="20" y2="6"></line>
          <line x1="4" y1="12" x2="9.5" y2="12"></line>
          <line x1="14.5" y1="18" x2="20" y2="18"></line>
        </svg>
        宇宙时间线
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick, shallowRef } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { bookApi } from '../api'

// ==================== 人物数据（从API加载） ====================
const allNodes = ref([])
const allEdges = ref([])
const groups = ref({})
const dataLoaded = ref(false)

const books = [
  { id: 1, label: '壹', name: '三体' },
  { id: 2, label: '贰', name: '黑暗森林' },
  { id: 3, label: '叁', name: '死神永生' },
]

async function loadData() {
  try {
    const data = await bookApi.getCharacters(1) // bookId=1 三体
    // 转换人物
    allNodes.value = (data.characters || []).map(c => ({
      id: c.charId,
      name: c.name,
      group: c.groupCode,
      importance: c.importance,
      books: c.books ? JSON.parse(c.books) : [],
      desc: c.description,
      bookLabel: c.bookLabel,
    }))
    // 转换关系
    allEdges.value = (data.relations || []).map(r => ({
      source: r.sourceCharId,
      target: r.targetCharId,
      label: r.label,
      type: r.type,
      books: r.books ? JSON.parse(r.books) : [],
    }))
    // 转换分组
    const grpObj = {}
    ;(data.groups || []).forEach(g => {
      grpObj[g.code] = { label: g.label, color: g.color }
    })
    groups.value = grpObj
    dataLoaded.value = true
  } catch (e) {
    console.error('加载人物数据失败，使用降级数据:', e)
    loadFallbackData()
  }
}

function loadFallbackData() {
  // 降级：如果API失败使用最简数据
  groups.value = {
    sci: { label: '科学家', color: '#4fc3f7' },
    pla: { label: '军方/警察', color: '#66bb6a' },
    eto: { label: 'ETO组织', color: '#ef5350' },
    wall: { label: '面壁者/破壁人', color: '#ffa726' },
    sword: { label: '执剑人', color: '#ffee58' },
    tri: { label: '三体文明/智子', color: '#ce93d8' },
    star: { label: '星环/星舰', color: '#26c6da' },
    cosmos: { label: '宇宙势力', color: '#8d6e63' },
    bronze: { label: '蓝色空间/青铜时代', color: '#78909c' },
    gov: { label: '政府/联合国', color: '#90a4ae' },
    other: { label: '其他', color: '#a1887f' },
  }
  dataLoaded.value = true
}

// ==================== 状态 ====================
const activeBook = ref('all')
const selectedNodeData = ref(null)
const highlightGroup = ref(null)
const searchText = ref('')
const searchResults = ref([])
const uiVisible = ref(true)
const threeContainer = ref(null)
const pageRef = ref(null)
let uiTimer = null

// Three.js 对象
let scene, camera, renderer, controls
let nodeObjects = [] // { mesh, sprite, data, pos, vel, ringMesh }
let edgeLines = [] // { line, sourceId, targetId, edgeData }
let particleSystem
let raycaster, mouse
let animFrameId
let selectedNodeId = null

// 3D 分组中心位置
const groupPositions3D = {
  sci: new THREE.Vector3(-120, 80, -60),
  pla: new THREE.Vector3(120, 60, -80),
  eto: new THREE.Vector3(-180, -40, 40),
  wall: new THREE.Vector3(0, 40, 0),
  sword: new THREE.Vector3(80, -60, 60),
  tri: new THREE.Vector3(200, 20, -40),
  star: new THREE.Vector3(60, -120, 100),
  cosmos: new THREE.Vector3(220, -100, 140),
  bronze: new THREE.Vector3(-100, -130, 80),
  gov: new THREE.Vector3(-40, 140, -40),
  other: new THREE.Vector3(-160, -80, 120),
}

const groupList = computed(() => Object.entries(groups.value).map(([id, g]) => ({ id, ...g })))

const selectedRelations = computed(() => {
  if (!selectedNodeData.value) return []
  const nodeId = selectedNodeData.value.id
  const rels = []
  const filteredE = getFilteredEdges()
  filteredE.forEach(e => {
    if (e.source === nodeId) {
      const t = allNodes.value.find(n => n.id === e.target)
      if (t) rels.push({ nodeId: t.id, name: t.name, label: e.label, group: t.group })
    } else if (e.target === nodeId) {
      const s = allNodes.value.find(n => n.id === e.source)
      if (s) rels.push({ nodeId: s.id, name: s.name, label: e.label, group: s.group })
    }
  })
  return rels
})

// ==================== 辅助函数 ====================
function getGroupColor(gid) { return groups.value[gid]?.color || '#888' }
function getGroupLabel(gid) { return groups.value[gid]?.label || '未知' }

function getFilteredNodes() {
  if (activeBook.value === 'all') return allNodes.value
  return allNodes.value.filter(n => n.books.includes(activeBook.value))
}
function getFilteredEdges() {
  const nodeIds = new Set(getFilteredNodes().map(n => n.id))
  let edges = allEdges.value.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target))
  if (activeBook.value !== 'all') {
    edges = edges.filter(e => e.books.includes(activeBook.value))
  }
  return edges
}

function getEdgeColor(type) {
  const colors = {
    love: 0xff6496,
    family: 0x64c8ff,
    ally: 0x64ff96,
    enemy: 0xff5050,
    conflict: 0xffb432,
    key: 0xc8b4ff,
    self: 0xffffff,
  }
  return colors[type] || 0x96b4ff
}

function getNodeSize(importance) {
  return importance >= 5 ? 5 : importance >= 4 ? 4 : importance >= 3 ? 3.2 : importance >= 2 ? 2.4 : 1.8
}

// ==================== 3D 力导向布局 ====================
function computeLayout(nodes, edges) {
  // 初始位置
  const groupCounters = {}
  const positions = {}

  nodes.forEach(node => {
    const gp = groupPositions3D[node.group] || new THREE.Vector3(0, 0, 0)
    if (!groupCounters[node.group]) groupCounters[node.group] = 0
    const idx = groupCounters[node.group]++
    const phi = idx * 2.4
    const theta = (idx * 1.3) % Math.PI
    const r = 25 + idx * 14
    positions[node.id] = new THREE.Vector3(
      gp.x + Math.sin(theta) * Math.cos(phi) * r,
      gp.y + Math.sin(theta) * Math.sin(phi) * r,
      gp.z + Math.cos(theta) * r
    )
  })

  const nodeMap = {}
  nodes.forEach(n => { nodeMap[n.id] = n })

  // 力导向迭代
  for (let iter = 0; iter < 150; iter++) {
    const alpha = 1 - iter / 150

    // 斥力
    const ids = Object.keys(positions)
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = positions[ids[i]]
        const b = positions[ids[j]]
        const diff = new THREE.Vector3().subVectors(b, a)
        const dist = diff.length() || 1
        const minDist = 30
        if (dist < minDist) {
          const force = ((minDist - dist) / dist) * alpha * 0.4
          const offset = diff.multiplyScalar(force)
          a.sub(offset)
          b.add(offset)
        }
      }
    }

    // 边引力
    edges.forEach(e => {
      const a = positions[e.source]
      const b = positions[e.target]
      if (!a || !b) return
      const diff = new THREE.Vector3().subVectors(b, a)
      const dist = diff.length() || 1
      const idealDist = (e.type === 'family' || e.type === 'love') ? 40 : 70
      const force = (dist - idealDist) / dist * alpha * 0.015
      const offset = diff.multiplyScalar(force)
      a.add(offset)
      b.sub(offset)
    })

    // 分组引力
    ids.forEach(id => {
      const node = nodeMap[id]
      if (!node) return
      const gp = groupPositions3D[node.group] || new THREE.Vector3(0, 0, 0)
      const pos = positions[id]
      pos.add(new THREE.Vector3().subVectors(gp, pos).multiplyScalar(0.004 * alpha))
    })
  }

  return positions
}

// ==================== 创建文字 Sprite ====================
function createTextSprite(text, color, size) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const fontSize = 48
  ctx.font = `bold ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
  const metrics = ctx.measureText(text)
  const textWidth = metrics.width
  canvas.width = Math.ceil(textWidth) + 20
  canvas.height = fontSize + 16

  ctx.font = `bold ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // 描边
  ctx.strokeStyle = 'rgba(0,0,0,0.9)'
  ctx.lineWidth = 5
  ctx.strokeText(text, canvas.width / 2, canvas.height / 2)

  ctx.fillStyle = color || '#ffffff'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearFilter
  const spriteMaterial = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    sizeAttenuation: true,
  })
  const sprite = new THREE.Sprite(spriteMaterial)
  const scale = size * 0.14
  sprite.scale.set(canvas.width / canvas.height * scale * 4, scale * 4, 1)
  return sprite
}

// ==================== 创建关系标签 Sprite ====================
function createEdgeLabelSprite(text) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const fontSize = 28
  ctx.font = `${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
  const metrics = ctx.measureText(text)
  canvas.width = Math.ceil(metrics.width) + 14
  canvas.height = fontSize + 10

  ctx.font = `${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(180,190,230,0.7)'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearFilter
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, sizeAttenuation: true })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(canvas.width / canvas.height * 2.5, 2.5, 1)
  sprite.visible = false // 默认隐藏
  return sprite
}

// ==================== 构建3D场景 ====================
function buildScene() {
  if (!threeContainer.value) return
  const container = threeContainer.value
  const width = container.clientWidth
  const height = container.clientHeight

  // 场景
  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x000008, 0.0015)

  // 相机
  camera = new THREE.PerspectiveCamera(55, width / height, 1, 5000)
  camera.position.set(0, 50, 350)

  // 渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000008, 1)
  container.appendChild(renderer.domElement)

  // 控制器
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.rotateSpeed = 0.6
  controls.zoomSpeed = 0.8
  controls.minDistance = 50
  controls.maxDistance = 800
  controls.enablePan = true

  // 光源
  const ambientLight = new THREE.AmbientLight(0x334466, 0.5)
  scene.add(ambientLight)
  const dirLight = new THREE.DirectionalLight(0x8888cc, 0.4)
  dirLight.position.set(100, 200, 100)
  scene.add(dirLight)

  // 背景星点
  createStarField()

  // raycaster
  raycaster = new THREE.Raycaster()
  raycaster.params.Points = { threshold: 3 }
  mouse = new THREE.Vector2()

  // 事件
  renderer.domElement.addEventListener('click', onCanvasClick)
  renderer.domElement.addEventListener('mousemove', onCanvasMouseMove)
  window.addEventListener('resize', onResize)

  // 初始构建图
  rebuildGraph()

  // 开始动画
  animate()
}

function createStarField() {
  const starGeometry = new THREE.BufferGeometry()
  const starCount = 3000
  const positions = new Float32Array(starCount * 3)
  const colors = new Float32Array(starCount * 3)

  for (let i = 0; i < starCount; i++) {
    const r = 800 + Math.random() * 1500
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
    positions[i * 3 + 2] = r * Math.cos(phi)

    const brightness = 0.3 + Math.random() * 0.7
    const hue = Math.random()
    if (hue < 0.1) {
      colors[i * 3] = brightness
      colors[i * 3 + 1] = brightness * 0.7
      colors[i * 3 + 2] = brightness * 0.5
    } else if (hue < 0.2) {
      colors[i * 3] = brightness * 0.6
      colors[i * 3 + 1] = brightness * 0.7
      colors[i * 3 + 2] = brightness
    } else {
      colors[i * 3] = brightness
      colors[i * 3 + 1] = brightness
      colors[i * 3 + 2] = brightness
    }
  }

  starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const starMaterial = new THREE.PointsMaterial({
    size: 1.5,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true,
  })
  particleSystem = new THREE.Points(starGeometry, starMaterial)
  scene.add(particleSystem)
}

// ==================== 构建/重建图 ====================
function rebuildGraph() {
  // 清除旧对象
  nodeObjects.forEach(obj => {
    scene.remove(obj.mesh)
    scene.remove(obj.sprite)
    if (obj.glowMesh) scene.remove(obj.glowMesh)
    if (obj.ringMesh) scene.remove(obj.ringMesh)
  })
  edgeLines.forEach(obj => {
    scene.remove(obj.line)
    if (obj.labelSprite) scene.remove(obj.labelSprite)
  })
  nodeObjects = []
  edgeLines = []

  const filteredN = getFilteredNodes()
  const filteredE = getFilteredEdges()
  const positions = computeLayout(filteredN, filteredE)

  // 创建节点
  filteredN.forEach(nodeData => {
    const pos = positions[nodeData.id]
    if (!pos) return
    const size = getNodeSize(nodeData.importance)
    const colorHex = getGroupColor(nodeData.group)
    const color = new THREE.Color(colorHex)

    // 主球体
    const geometry = new THREE.SphereGeometry(size, 24, 24)
    const material = new THREE.MeshPhongMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.9,
      shininess: 60,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.copy(pos)
    mesh.userData = { nodeId: nodeData.id }
    scene.add(mesh)

    // 发光球
    const glowGeometry = new THREE.SphereGeometry(size * 1.6, 16, 16)
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
    })
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial)
    glowMesh.position.copy(pos)
    scene.add(glowMesh)

    // 文字标签
    const sprite = createTextSprite(nodeData.name, colorHex, size)
    sprite.position.copy(pos)
    sprite.position.y += size + 3
    scene.add(sprite)

    nodeObjects.push({
      mesh,
      glowMesh,
      sprite,
      data: nodeData,
      pos: pos.clone(),
      baseOpacity: 0.9,
      ringMesh: null,
    })
  })

  // 创建边
  filteredE.forEach(edgeData => {
    const sPos = positions[edgeData.source]
    const tPos = positions[edgeData.target]
    if (!sPos || !tPos) return

    const edgeColor = getEdgeColor(edgeData.type)
    const points = [sPos, tPos]
    const geometry = new THREE.BufferGeometry().setFromPoints(points)

    let dashSize, gapSize
    if (edgeData.type === 'enemy') { dashSize = 3; gapSize = 2 }
    else if (edgeData.type === 'conflict') { dashSize = 2; gapSize = 1.5 }
    else { dashSize = 0; gapSize = 0 }

    let material
    if (dashSize > 0) {
      material = new THREE.LineDashedMaterial({
        color: edgeColor,
        transparent: true,
        opacity: 0.35,
        dashSize: dashSize,
        gapSize: gapSize,
        linewidth: 1,
      })
    } else {
      material = new THREE.LineBasicMaterial({
        color: edgeColor,
        transparent: true,
        opacity: 0.25,
        linewidth: 1,
      })
    }

    const line = new THREE.Line(geometry, material)
    if (dashSize > 0) line.computeLineDistances()
    scene.add(line)

    // 边标签
    const midPoint = new THREE.Vector3().addVectors(sPos, tPos).multiplyScalar(0.5)
    midPoint.y += 2
    const labelSprite = createEdgeLabelSprite(edgeData.label)
    labelSprite.position.copy(midPoint)
    scene.add(labelSprite)

    edgeLines.push({
      line,
      labelSprite,
      sourceId: edgeData.source,
      targetId: edgeData.target,
      edgeData,
      baseMaterial: material,
    })
  })
}

// ==================== 选择/高亮 ====================
function updateHighlight() {
  const sid = selectedNodeId
  const hGroup = highlightGroup.value

  nodeObjects.forEach(obj => {
    let dimmed = false
    if (hGroup && obj.data.group !== hGroup) dimmed = true
    if (sid) {
      if (obj.data.id === sid) {
        dimmed = false
      } else {
        const connected = edgeLines.some(e =>
          (e.sourceId === sid && e.targetId === obj.data.id) ||
          (e.targetId === sid && e.sourceId === obj.data.id)
        )
        if (!connected) dimmed = true
      }
    }

    const targetOpacity = dimmed ? 0.08 : 0.9
    obj.mesh.material.opacity = targetOpacity
    obj.mesh.material.emissiveIntensity = dimmed ? 0.05 : 0.4
    obj.glowMesh.material.opacity = dimmed ? 0.02 : 0.12
    obj.sprite.material.opacity = dimmed ? 0.08 : 1.0

    // 选中节点的光环
    if (obj.data.id === sid) {
      if (!obj.ringMesh) {
        const ringGeo = new THREE.RingGeometry(getNodeSize(obj.data.importance) + 2, getNodeSize(obj.data.importance) + 3, 32)
        const ringMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(getGroupColor(obj.data.group)),
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
        })
        obj.ringMesh = new THREE.Mesh(ringGeo, ringMat)
        obj.ringMesh.position.copy(obj.mesh.position)
        scene.add(obj.ringMesh)
      }
    } else if (obj.ringMesh) {
      scene.remove(obj.ringMesh)
      obj.ringMesh.geometry.dispose()
      obj.ringMesh.material.dispose()
      obj.ringMesh = null
    }
  })

  edgeLines.forEach(obj => {
    let dimmed = false
    let highlighted = false
    if (hGroup) {
      const sObj = nodeObjects.find(n => n.data.id === obj.sourceId)
      const tObj = nodeObjects.find(n => n.data.id === obj.targetId)
      if (sObj?.data.group !== hGroup && tObj?.data.group !== hGroup) dimmed = true
    }
    if (sid) {
      if (obj.sourceId === sid || obj.targetId === sid) {
        highlighted = true
        dimmed = false
      } else {
        dimmed = true
      }
    }

    obj.line.material.opacity = dimmed ? 0.03 : (highlighted ? 0.8 : 0.25)
    if (highlighted) {
      obj.line.material.color.set(0xffdc64)
    } else {
      obj.line.material.color.set(getEdgeColor(obj.edgeData.type))
    }

    // 显示/隐藏边标签
    if (obj.labelSprite) {
      obj.labelSprite.visible = highlighted
    }
  })
}

function selectNode(nodeId) {
  if (selectedNodeId === nodeId) {
    selectedNodeId = null
    selectedNodeData.value = null
  } else {
    selectedNodeId = nodeId
    selectedNodeData.value = allNodes.value.find(n => n.id === nodeId)
  }
  updateHighlight()
}

function clearSelection() {
  selectedNodeId = null
  selectedNodeData.value = null
  updateHighlight()
}

function focusOnNode(nodeId) {
  const obj = nodeObjects.find(n => n.data.id === nodeId)
  if (!obj) return
  selectedNodeId = nodeId
  selectedNodeData.value = allNodes.value.find(n => n.id === nodeId)
  updateHighlight()

  // 飞到节点
  const targetPos = obj.mesh.position.clone()
  const offset = new THREE.Vector3(0, 20, 60)
  const camTarget = targetPos.clone().add(offset)

  const startPos = camera.position.clone()
  const startTarget = controls.target.clone()
  const duration = 800
  const startTime = Date.now()

  function flyAnim() {
    const elapsed = Date.now() - startTime
    const t = Math.min(elapsed / duration, 1)
    const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t

    camera.position.lerpVectors(startPos, camTarget, ease)
    controls.target.lerpVectors(startTarget, targetPos, ease)
    controls.update()

    if (t < 1) requestAnimationFrame(flyAnim)
  }
  flyAnim()
}

// ==================== 交互事件 ====================
function onCanvasClick(event) {
  const rect = renderer.domElement.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(mouse, camera)
  const meshes = nodeObjects.map(o => o.mesh)
  const intersects = raycaster.intersectObjects(meshes)

  if (intersects.length > 0) {
    const hit = intersects[0].object
    const nodeId = hit.userData.nodeId
    selectNode(nodeId)
  }
}

let hoveredNodeId = null
function onCanvasMouseMove(event) {
  const rect = renderer.domElement.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(mouse, camera)
  const meshes = nodeObjects.map(o => o.mesh)
  const intersects = raycaster.intersectObjects(meshes)

  if (intersects.length > 0) {
    renderer.domElement.style.cursor = 'pointer'
    const newHover = intersects[0].object.userData.nodeId
    if (newHover !== hoveredNodeId) {
      hoveredNodeId = newHover
      // 放大悬停节点
      nodeObjects.forEach(obj => {
        const s = getNodeSize(obj.data.importance)
        if (obj.data.id === hoveredNodeId) {
          obj.mesh.scale.setScalar(1.3)
          obj.glowMesh.scale.setScalar(1.3)
        } else {
          obj.mesh.scale.setScalar(1)
          obj.glowMesh.scale.setScalar(1)
        }
      })
    }
  } else {
    renderer.domElement.style.cursor = 'grab'
    if (hoveredNodeId) {
      hoveredNodeId = null
      nodeObjects.forEach(obj => {
        obj.mesh.scale.setScalar(1)
        obj.glowMesh.scale.setScalar(1)
      })
    }
  }
}

function onResize() {
  if (!threeContainer.value || !renderer) return
  const w = threeContainer.value.clientWidth
  const h = threeContainer.value.clientHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}

// ==================== 动画循环 ====================
function animate() {
  animFrameId = requestAnimationFrame(animate)

  const time = Date.now() * 0.001

  // 节点微浮动
  nodeObjects.forEach((obj, i) => {
    const floatY = Math.sin(time * 0.5 + i * 0.7) * 0.5
    const floatX = Math.cos(time * 0.3 + i * 1.1) * 0.3
    obj.mesh.position.x = obj.pos.x + floatX
    obj.mesh.position.y = obj.pos.y + floatY
    obj.mesh.position.z = obj.pos.z + Math.sin(time * 0.4 + i * 0.5) * 0.2
    obj.glowMesh.position.copy(obj.mesh.position)
    obj.sprite.position.copy(obj.mesh.position)
    obj.sprite.position.y += getNodeSize(obj.data.importance) + 3

    if (obj.ringMesh) {
      obj.ringMesh.position.copy(obj.mesh.position)
      obj.ringMesh.lookAt(camera.position)
      obj.ringMesh.material.opacity = 0.4 + Math.sin(time * 3) * 0.3
    }

    // 发光脉冲
    if (obj.data.id === selectedNodeId) {
      obj.glowMesh.material.opacity = 0.15 + Math.sin(time * 2) * 0.08
    }
  })

  // 更新边位置（跟随浮动）
  edgeLines.forEach(obj => {
    const sObj = nodeObjects.find(n => n.data.id === obj.sourceId)
    const tObj = nodeObjects.find(n => n.data.id === obj.targetId)
    if (sObj && tObj) {
      const positions = obj.line.geometry.attributes.position
      positions.setXYZ(0, sObj.mesh.position.x, sObj.mesh.position.y, sObj.mesh.position.z)
      positions.setXYZ(1, tObj.mesh.position.x, tObj.mesh.position.y, tObj.mesh.position.z)
      positions.needsUpdate = true
      if (obj.line.computeLineDistances) obj.line.computeLineDistances()

      if (obj.labelSprite) {
        obj.labelSprite.position.set(
          (sObj.mesh.position.x + tObj.mesh.position.x) / 2,
          (sObj.mesh.position.y + tObj.mesh.position.y) / 2 + 2,
          (sObj.mesh.position.z + tObj.mesh.position.z) / 2
        )
      }
    }
  })

  // 星场微旋转
  if (particleSystem) {
    particleSystem.rotation.y += 0.00005
    particleSystem.rotation.x += 0.00002
  }

  controls.update()
  renderer.render(scene, camera)
}

// ==================== UI 交互 ====================
function setBook(bookId) {
  activeBook.value = bookId
  clearSelection()
  rebuildGraph()
}

function setHighlightGroup(gid) {
  highlightGroup.value = gid
  updateHighlight()
}

function toggleGroupFilter(gid) {
  // 双击可以清除
}

function onSearch() {
  if (!searchText.value.trim()) {
    searchResults.value = []
    return
  }
  searchResults.value = allNodes.value.filter(n =>
    n.name.includes(searchText.value) || n.desc?.includes(searchText.value)
  ).slice(0, 8)
}

function onMouseMove() {
  uiVisible.value = true
  clearTimeout(uiTimer)
  uiTimer = setTimeout(() => {
    if (!searchText.value && !selectedNodeData.value) {
      uiVisible.value = false
    }
  }, 5000)
}

// ==================== 生命周期 ====================
onMounted(async () => {
  await loadData()
  nextTick(() => {
    buildScene()
  })
})

onUnmounted(() => {
  clearTimeout(uiTimer)
  cancelAnimationFrame(animFrameId)
  if (renderer) {
    renderer.domElement.removeEventListener('click', onCanvasClick)
    renderer.domElement.removeEventListener('mousemove', onCanvasMouseMove)
    renderer.dispose()
  }
  window.removeEventListener('resize', onResize)

  // 清理Three.js资源
  nodeObjects.forEach(obj => {
    obj.mesh.geometry.dispose()
    obj.mesh.material.dispose()
    obj.glowMesh.geometry.dispose()
    obj.glowMesh.material.dispose()
    obj.sprite.material.map.dispose()
    obj.sprite.material.dispose()
    if (obj.ringMesh) {
      obj.ringMesh.geometry.dispose()
      obj.ringMesh.material.dispose()
    }
  })
  edgeLines.forEach(obj => {
    obj.line.geometry.dispose()
    obj.line.material.dispose()
    if (obj.labelSprite) {
      obj.labelSprite.material.map.dispose()
      obj.labelSprite.material.dispose()
    }
  })
})
</script>

<style scoped>
.threebody-page {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #000008;
  user-select: none;
}

.three-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

/* 标题 */
.page-header {
  position: fixed;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  text-align: center;
  pointer-events: none;
}

.title {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.title-zh {
  font-size: 2.2rem;
  font-weight: 900;
  letter-spacing: 0.5em;
  background: linear-gradient(135deg, #e0e0ff 0%, #8888cc 50%, #e0e0ff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 0 20px rgba(130,130,230,0.3));
}

.title-sub {
  font-size: 0.85rem;
  color: rgba(180, 190, 230, 0.7);
  font-weight: 400;
  letter-spacing: 0.3em;
}

.subtitle {
  font-size: 0.7rem;
  color: rgba(150, 160, 200, 0.5);
  margin-top: 2px;
  letter-spacing: 0.2em;
}

/* 部选择器 */
.book-selector {
  position: fixed;
  top: 100px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  gap: 8px;
}

.book-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 18px;
  border: 1px solid rgba(120, 130, 200, 0.2);
  border-radius: 12px;
  background: rgba(15, 15, 40, 0.7);
  backdrop-filter: blur(10px);
  cursor: pointer;
  transition: all 0.3s ease;
  color: rgba(180, 190, 230, 0.6);
}

.book-btn:hover {
  border-color: rgba(120, 130, 200, 0.5);
  color: rgba(220, 220, 255, 0.9);
  background: rgba(30, 30, 70, 0.8);
}

.book-btn.active {
  border-color: rgba(130, 140, 255, 0.8);
  color: #fff;
  background: rgba(50, 50, 120, 0.6);
  box-shadow: 0 0 20px rgba(100, 110, 255, 0.2);
}

.book-num { font-size: 1.1rem; font-weight: 800; }
.book-name { font-size: 0.65rem; margin-top: 2px; }

/* 图例 */
.legend-panel {
  position: fixed;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 100;
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: rgba(10, 10, 30, 0.6);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  padding: 10px;
  border: 1px solid rgba(100, 110, 180, 0.15);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.legend-item:hover, .legend-item.active {
  background: rgba(100, 110, 200, 0.15);
}

.legend-item.dimmed { opacity: 0.25; }

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-label {
  font-size: 0.7rem;
  color: rgba(200, 210, 240, 0.8);
  white-space: nowrap;
}

/* 详情面板 */
.detail-panel {
  position: fixed;
  right: 0;
  top: 0;
  width: 330px;
  height: 100vh;
  z-index: 200;
  background: rgba(8, 8, 30, 0.92);
  backdrop-filter: blur(20px);
  border-left: 1px solid rgba(100, 110, 200, 0.2);
  padding: 28px 22px;
  overflow-y: auto;
  box-shadow: -10px 0 40px rgba(0,0,0,0.5);
}

.close-btn {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 30px;
  height: 30px;
  border: none;
  background: rgba(100, 110, 200, 0.15);
  color: rgba(200, 210, 240, 0.8);
  border-radius: 8px;
  font-size: 1.2rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-btn:hover {
  background: rgba(255, 80, 80, 0.3);
  color: #fff;
}

.detail-header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
}

.detail-avatar {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  font-weight: 800;
  color: #fff;
  flex-shrink: 0;
}

.detail-title h2 {
  font-size: 1.2rem;
  color: #fff;
  margin: 0 0 6px 0;
  font-weight: 700;
}

.detail-tag {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 0.68rem;
  border: 1px solid;
  margin-right: 6px;
}

.detail-book {
  font-size: 0.68rem;
  color: rgba(180, 190, 230, 0.5);
}

.detail-desc {
  font-size: 0.82rem;
  color: rgba(200, 210, 240, 0.75);
  line-height: 1.7;
  margin-bottom: 18px;
}

.detail-relations h3 {
  font-size: 0.82rem;
  color: rgba(200, 210, 240, 0.6);
  margin-bottom: 8px;
  font-weight: 600;
}

.relation-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 3px;
}

.relation-item:hover {
  background: rgba(100, 110, 200, 0.12);
}

.rel-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.rel-name {
  font-size: 0.82rem;
  color: rgba(220, 225, 255, 0.9);
  font-weight: 500;
}

.rel-label {
  font-size: 0.68rem;
  color: rgba(180, 190, 230, 0.5);
  margin-left: auto;
}

/* 搜索 */
.search-bar {
  position: fixed;
  top: 16px;
  right: 20px;
  z-index: 100;
}

.search-input {
  width: 170px;
  padding: 8px 14px;
  border: 1px solid rgba(100, 110, 200, 0.2);
  border-radius: 10px;
  background: rgba(10, 10, 30, 0.7);
  backdrop-filter: blur(10px);
  color: rgba(220, 225, 255, 0.9);
  font-size: 0.82rem;
  outline: none;
  transition: all 0.3s;
}

.search-input:focus {
  border-color: rgba(130, 140, 255, 0.6);
  width: 220px;
}

.search-input::placeholder {
  color: rgba(150, 160, 200, 0.4);
}

.search-results {
  margin-top: 6px;
  background: rgba(10, 10, 30, 0.9);
  border: 1px solid rgba(100, 110, 200, 0.2);
  border-radius: 10px;
  overflow: hidden;
}

.search-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  cursor: pointer;
  font-size: 0.8rem;
  color: rgba(200, 210, 240, 0.8);
  transition: background 0.2s;
}

.search-item:hover {
  background: rgba(100, 110, 200, 0.15);
}

.sr-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* 提示条 */
.hint-bar {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  padding: 8px 20px;
  background: rgba(10, 10, 30, 0.6);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  border: 1px solid rgba(100, 110, 180, 0.12);
  color: rgba(180, 190, 230, 0.5);
  font-size: 0.72rem;
  white-space: nowrap;
}

/* 底部导航 */
.bottom-nav {
  position: fixed;
  bottom: 20px;
  left: 20px;
  z-index: 100;
  display: flex;
  gap: 8px;
}

.back-btn, .timeline-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 10px;
  background: rgba(10, 10, 30, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(100, 110, 180, 0.15);
  color: rgba(200, 210, 240, 0.8);
  font-size: 0.82rem;
  text-decoration: none;
  transition: all 0.3s;
  cursor: pointer;
}

.back-btn:hover, .timeline-btn:hover {
  background: rgba(30, 30, 70, 0.8);
  border-color: rgba(100, 110, 200, 0.4);
  color: #fff;
}

.timeline-btn {
  border-color: rgba(130, 100, 255, 0.2);
}

.timeline-btn:hover {
  border-color: rgba(130, 100, 255, 0.5);
  background: rgba(40, 30, 80, 0.8);
  box-shadow: 0 0 15px rgba(130, 100, 255, 0.15);
}

/* 过渡动画 */
.fade-down-enter-active, .fade-down-leave-active {
  transition: all 0.5s cubic-bezier(0.23, 1, 0.32, 1);
}
.fade-down-enter-from, .fade-down-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
}

.fade-down2-enter-active, .fade-down2-leave-active {
  transition: all 0.5s cubic-bezier(0.23, 1, 0.32, 1);
}
.fade-down2-enter-from, .fade-down2-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-15px);
}

.fade-left-enter-active, .fade-left-leave-active {
  transition: all 0.5s cubic-bezier(0.23, 1, 0.32, 1);
}
.fade-left-enter-from, .fade-left-leave-to {
  opacity: 0;
  transform: translateY(-50%) translateX(-30px);
}

.fade-right-enter-active, .fade-right-leave-active {
  transition: all 0.4s ease;
}
.fade-right-enter-from, .fade-right-leave-to {
  opacity: 0;
  transform: translateX(20px);
}

.fade-up-enter-active, .fade-up-leave-active {
  transition: all 0.4s ease;
}
.fade-up-enter-from, .fade-up-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(15px);
}

.slide-right-enter-active {
  transition: all 0.4s cubic-bezier(0.23, 1, 0.32, 1);
}
.slide-right-leave-active {
  transition: all 0.3s ease;
}
.slide-right-enter-from, .slide-right-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

/* 移动端 */
@media (max-width: 768px) {
  .detail-panel { width: 100%; }
  .legend-panel {
    left: 8px;
    transform: translateY(-50%) scale(0.8);
    transform-origin: left center;
  }
  .book-selector { gap: 4px; }
  .book-btn { padding: 6px 12px; }
  .search-input { width: 130px; }
}

/* 滚动条 */
.detail-panel::-webkit-scrollbar { width: 4px; }
.detail-panel::-webkit-scrollbar-track { background: transparent; }
.detail-panel::-webkit-scrollbar-thumb { background: rgba(100, 110, 200, 0.3); border-radius: 2px; }
</style>
