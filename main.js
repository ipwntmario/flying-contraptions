import './style.css'
import { nextName } from './build-names.js'
import { FIRST, isParis, heightFor } from './physics.js'
import { HEADWIND, LAUNCH_X } from './sand.js'
import {
  angles,
  duplicateParts,
  groupParts,
  members,
  moveStep,
  placeGroup,
  turnStep,
  ungroup,
} from './groups.js'
import { share as shareDialog, importBuild as importDialog } from './sharing.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import {
  createIcons,
  Group,
  Ungroup,
  FlipHorizontal2,
  Share2,
  ClipboardPaste,
  Download,
  Link,
  MapPin,
  Check,
  Hammer,
  PersonStanding,
  Flame,
  Warehouse,
  BookOpen,
  Trophy,
  CircleHelp,
  Boxes,
  PanelLeftClose,
  ListFilter,
  ChevronDown,
  Plus,
  Pencil,
  Mouse,
  MousePointer2,
  Scan,
  PlaneTakeoff,
  ArrowLeft,
  Camera,
  Volume2,
  VolumeX,
  Weight,
  Layers,
  Undo2,
  Redo2,
  Move3d,
  Rotate3d,
  Copy,
  Trash2,
  Focus,
  X,
  Star,
  Archive,
  ArchiveRestore,
  Pause,
  Play,
  Plane,
  RotateCcw,
} from 'lucide'
import { assemble, model, V, chuteModel } from './models.js'
import {
  presets,
  Flight,
  catalog,
  mounts,
  properties,
  rocketChannels,
  H,
  RAD,
  rotation,
} from './physics.js'
import { world } from './world.js'
import { mountsOnPilot, defaultMount, snapToPilot } from './pilot.js'
import { parisScene } from './paris.js'
import { Axis3d, Crosshair, Waves, Wheat, Sunset, Film, Fuel, Rocket } from 'lucide'
import { partNotes, screwAngle } from './physics.js'
import { markControls, positionLabels, setupControls, updateControls } from './flight-controls.js'
import { FlightView, volunteer, filmGrain } from './presentation.js'
import pianoURL from './ragtime.mp3?inline'
const $ = (q) => document.querySelector(q),
  all = (q) => Array.from(document.querySelectorAll(q))
const icons = () =>
  createIcons({
    icons: {
      Group,
      Ungroup,
      FlipHorizontal2,
      Share2,
      ClipboardPaste,
      Download,
      Link,
      Axis3d,
      Waves,
      Wheat,
      Sunset,
      Film,
      Fuel,
      Rocket,
      Crosshair,
      MapPin,
      Check,
      Hammer,
      PersonStanding,
      Flame,
      Warehouse,
      BookOpen,
      Trophy,
      CircleHelp,
      Boxes,
      PanelLeftClose,
      ListFilter,
      ChevronDown,
      Plus,
      Pencil,
      Mouse,
      MousePointer2,
      Scan,
      PlaneTakeoff,
      ArrowLeft,
      Camera,
      Volume2,
      VolumeX,
      Weight,
      Layers,
      Undo2,
      Redo2,
      Move3d,
      Rotate3d,
      Copy,
      Trash2,
      Focus,
      X,
      Star,
      Archive,
      ArchiveRestore,
      Pause,
      Play,
      Plane,
      RotateCcw,
    },
  })
const icon = (name) => '<i data-lucide="' + name + '"></i>'
const btn = (id, i, title, cl = 'icon') =>
  '<button class="' +
  cl +
  '" id="' +
  id +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(i) +
  '</button>'
const copy = structuredClone,
  escape = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
const metres = (n) =>
  n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m'
let timer
function toast(msg) {
  clearTimeout(timer)
  $('#toast').hidden = false
  $('#toast').textContent = msg
  timer = setTimeout(() => ($('#toast').hidden = true), 2600)
}
const key = 'flying-contraptions-v1'
const newId = () =>
  crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
const db = { builds: [], log: [], current: null, sound: true, film: true }
const courses = ['Meadow', 'Ocean', 'Dunes', FIRST, 'Paris']
const courseName = (c) => (c === 'Paris' ? 'Eiffel Tower (top)' : c)
// Older saves and log entries store a two-way terrain flag.
const courseOf = (entry) =>
  courses.includes(entry.course) ? entry.course : entry.dry === false ? 'Ocean' : 'Meadow'
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved) Object.assign(db, saved, { course: courseOf(saved) })
} catch {
  toast('Local saves are unavailable')
}
db.course ??= 'Paris'
delete db.dry
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db))
  } catch {
    toast('Storage unavailable. This session is in memory only.')
  }
}
const library = presets.map((p, i) => ({ ...p, id: 'p' + i, fav: !!db.stars?.['p' + i] }))
const lookup = (id) => [...library, ...db.builds].find((p) => p.id === id)
const best = () => db.log.reduce((b, f) => Math.max(b, f.distance), 0)
// Keep a fresh hangar empty until the starter is edited, named or flown.
const starter = () => ({ id: null, name: nextName(db, 'Daredevil'), parts: [copy(mounts.pilot)] })
let build = copy(lookup(db.current)) ?? starter(),
  selection = -1,
  picking = null,
  undo = [],
  redo = [],
  mode = 'translate'
let flight = null,
  aircraft,
  paused = false,
  speed = 1,
  view = 0
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(34, 1, 0.12, 3400)
const canvas = $('#view'),
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const env = world(scene)
let paris
const gizmo = new TransformControls(camera, canvas),
  orbit = new OrbitControls(camera, canvas)
scene.add(gizmo.getHelper())
gizmo.setSize(0.79)
gizmo.setTranslationSnap(moveStep)
gizmo.setRotationSnap(RAD * turnStep)
orbit.enablePan = false
orbit.maxPolarAngle = Math.PI * 0.497
orbit.minDistance = 3
orbit.maxDistance = 65
const buildBounds = new T.Box3()
function clearWorkshopView() {
  if (!flight) env.clearOrbit(orbit.target, orbit.maxDistance, camera.position, buildBounds)
}
orbit.addEventListener('change', clearWorkshopView)
const ray = new T.Raycaster(),
  craft = new T.Group()
scene.add(craft)
const balance = new T.Group()
const marker = (radius, c, order) => {
  const dot = new T.Mesh(
    new T.SphereGeometry(radius, 20, 12),
    new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }),
  )
  dot.renderOrder = order
  balance.add(dot)
}
marker(0.135, 0x102031, 4)
marker(0.105, 0xffce42, 5)
marker(0.044, 0x102031, 6)
balance.visible = false
craft.add(balance)
const vectors = new T.Group(),
  forceColors = {
    Lift: '#46ffe2',
    Drag: '#ff936a',
    Thrust: '#ffdd54',
    Weight: '#f9faff',
    Buoyancy: '#ffae53',
  }
for (const color of Object.values(forceColors)) {
  const arrow = new T.ArrowHelper(new V(0, 1, 0), new V(), 1, color)
  for (const m of arrow.children) {
    m.material.depthTest = false
    m.material.transparent = true
    m.renderOrder = 8
  }
  arrow.line.visible = false
  const shaft = new T.Mesh(new T.CylinderGeometry(0.033, 0.033, 1, 9), arrow.cone.material)
  shaft.renderOrder = 8
  arrow.add(shaft)
  vectors.add(arrow)
}
vectors.visible = false
scene.add(vectors)
let showBalance = false,
  showForces = false
function displayForces() {
  const visible = showForces && flight && !flight.done
  vectors.visible = !!visible
  $('#loads').hidden = !visible
  if (!visible) return
  vectors.position.copy(craft.position)
  vectors.children.forEach((arrow) => (arrow.visible = false))
  $('#loads').innerHTML = Object.entries(flight.loads)
    .map(([name, value], i) => {
      const mag = value.length(),
        arrow = vectors.children[i],
        shaft = arrow.children[2]
      arrow.visible = mag > 0.01
      if (arrow.visible) {
        const len = Math.min(4.4, 2.35 * Math.sqrt(mag / (9.80665 * flight.mass)))
        arrow.setDirection(value.clone().normalize())
        arrow.setLength(len, 0.29, 0.19)
        shaft.scale.y = Math.max(0.01, len - 0.25)
        shaft.position.y = shaft.scale.y / 2
      }
      return (
        '<div style="color:' +
        forceColors[name] +
        '">' +
        name +
        ' <b>' +
        Math.round(mag) +
        ' N</b></div>'
      )
    })
    .join('')
}
$('#forces').onclick = () => {
  showForces = !showForces
  $('#forces').classList.toggle('active', showForces)
  displayForces()
}
function size() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  let off = 0,
    dy = 0
  if (!flight) {
    const mobile = w <= 660
    off = mobile || $('#parts').hidden ? 0 : $('#parts').getBoundingClientRect().right * 0.5
    dy = mobile ? ($('#parts').hidden ? -10 : 80) : -h * 0.038
    document.documentElement.style.setProperty('--mid', w / 2 + off + 'px')
  }
  camera.setViewOffset(w, h, -off, dy, w, h)
  camera.updateProjectionMatrix()
}
function center() {
  size()
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    mobile = w <= 660
  const avail = w - (mobile || $('#parts').hidden ? 0 : $('#parts').getBoundingClientRect().right)
  const withSign = db.log.some((f) => f.crash && f.pilot)
  let d = Math.max(14.38, ((withSign ? 19.9 : 16.6) * h) / avail)
  orbit.target.set(withSign && avail / h < 1.4 ? -0.96 : -0.38, H + 1.72, 0)
  if (build.parts.some((p) => p.id === 'balloon' || p.id === 'soarer')) {
    aircraft.updateWorldMatrix(true, false)
    const bounds = new T.Box3().setFromObject(aircraft, true)
    const extent = bounds.getSize(new V())
    bounds.getCenter(orbit.target)
    d = Math.max(d, extent.y * 2.9, (extent.z * 2.25 * h) / avail)
  }
  if (isSolo()) {
    aircraft.updateWorldMatrix(true, false)
    const bounds = new T.Box3().setFromObject(aircraft, true)
    const extent = bounds.getSize(new V())
    bounds.getCenter(orbit.target)
    d = Math.max(5.9, extent.y * 2.92, ((extent.z + 0.45 * extent.x) * 2.2 * h) / avail, extent.x * 1.45)
    camera.position.set(0.94, 0.165, 0.43)
  } else camera.position.set(0.587, 0.227, 0.81)
  camera.position.normalize().multiplyScalar(d).add(orbit.target)
  orbit.update()
  clearWorkshopView()
}
const previewScene = new T.Scene(),
  previewCam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100)
const previewRenderer = new T.WebGLRenderer({ alpha: true, antialias: true })
previewRenderer.setSize(420, 264)
const light = new T.DirectionalLight(0xffedd1, 2.24)
light.position.set(5, 9, 4)
previewScene.add(light, new T.HemisphereLight(0xfff9ea, 0xdbe8ff, 2))
function preview(obj, a, spinning = false) {
  const box = new T.Box3().setFromObject(obj, true),
    center = box.getCenter(new V())
  const dir = new V(Math.sin(a), spinning ? 0.35 : 0.48, Math.cos(a))
  const distance = Math.max(26, box.getSize(new V()).length())
  previewCam.far = distance * 3
  previewCam.position.copy(center).addScaledVector(dir, distance)
  previewCam.lookAt(center)
  previewCam.updateMatrixWorld()
  let extent
  if (spinning) extent = Math.max(1, box.getSize(new V()).length() * 0.37)
  else {
    const frame = new T.Box3()
    obj.traverse((m) => {
      if (!m.isMesh) return
      const attr = m.geometry.attributes.position
      for (let i = 0; i < attr.count; i++)
        frame.expandByPoint(
          new V()
            .fromBufferAttribute(attr, i)
            .applyMatrix4(m.matrixWorld)
            .applyMatrix4(previewCam.matrixWorldInverse),
        )
    })
    const c = frame.getCenter(new V())
    previewCam.translateX(c.x)
    previewCam.translateY(c.y)
    const dims = frame.getSize(new V())
    extent = Math.max(dims.y * 0.56, dims.x * 0.349)
  }
  previewCam.top = extent
  previewCam.bottom = -extent
  previewCam.right = (extent * 420) / 264
  previewCam.left = -previewCam.right
  previewCam.updateProjectionMatrix()
  previewScene.add(obj)
  previewRenderer.render(previewScene, previewCam)
  previewScene.remove(obj)
  return previewRenderer.domElement
}
function partsGrid() {
  const category = $('#category').value
  all('.part').forEach(
    (el) =>
      (el.hidden =
        category !== 'All parts' &&
        catalog[el.dataset.id][4] !== category &&
        !(category === 'Balloon' && el.dataset.id === 'tank')),
  )
}
for (const [id, [label, mass]] of Object.entries(catalog)) {
  if (id === 'pilot') continue
  const part = model({ id, p: [0, 0, 0], r: [0, 0, 0] })
  if (id === 'prop') part.rotation.x = -1.15
  const img = preview(
    part,
    {
      wing: 1.12,
      short: 1.12,
      tail: 1.13,
      struts: 1.14,
      wheels: 1.09,
      engine: 0.97,
      prop: 0.89,
      cage: 1.25,
      bat: 1.16,
      soarer: 1.12,
      flapper: 1.12,
      fan: 1.05,
    }[id] ?? 0.58,
  ).toDataURL()
  const el = document.createElement('button')
  el.className = 'part'
  el.dataset.id = id
  el.title = 'Add ' + label.toLowerCase() + ' · ' + mass + ' kg'
  if (partNotes[id]) el.title += ' · ' + partNotes[id]
  el.innerHTML = icon('plus') + '<img draggable="false" alt="" src="' + img + '">' + label
  el.onclick = () => addPart(id)
  el.draggable = true
  el.ondragstart = (e) => e.dataTransfer.setData('text/plain', id)
  $('#grid').append(el)
}
$('#category').onchange = partsGrid
canvas.ondragover = (e) => e.preventDefault()
canvas.ondrop = (e) => {
  e.preventDefault()
  const id = e.dataTransfer.getData('text/plain')
  if (!Object.hasOwn(catalog, id) || flight) return
  cast(e)
  const point = ray.ray.intersectPlane(new T.Plane(new V(0, 0, 1), 0), new V())
  if (point)
    addPart(
      id,
      aircraft
        .worldToLocal(point)
        .toArray()
        .map((n) => Math.round(n * 20) / 20),
    )
}
function persist() {
  if (build.id === null) {
    build.id = newId()
  } else if (build.type || db.log.some((f) => f.id === build.id)) {
    const { name, parts } = build
    build = {
      name: nextName(db, name, true),
      parts,
      id: newId(),
    }
  }
  const idx = db.builds.findIndex((b) => b.id === build.id)
  if (idx >= 0) db.builds.splice(idx, 1)
  db.builds.unshift(copy(build))
  db.current = build.id
  save()
}
function checkpoint() {
  undo.push(copy(build.parts))
  if (undo.length > 100) undo.shift()
  redo = []
}
function edit(fn) {
  checkpoint()
  fn()
  persist()
  rebuild()
}
function history(from, to) {
  if (!from.length) return
  to.push(build.parts)
  build.parts = from.pop()
  selection = -1
  persist()
  rebuild()
}
function openBuild(b) {
  if (flight) return
  build = copy(b)
  $('#attach').value = ''
  db.current = build.id
  save()
  undo = []
  redo = []
  selection = -1
  mode = 'translate'
  rebuild()
  center()
  close()
}
function isSolo() {
  return build.parts[0]?.id === 'pilot'
}
const mountOptions = Object.entries(mountsOnPilot)
  .map(([key, site]) => '<option value="' + key + '">' + site.label + '</option>')
  .join('')
$('#attach').innerHTML = '<option value="">Automatic</option>' + mountOptions
$('#attach').onchange = () => select(-1)
function fresh(solo = false) {
  const b = {
    name: nextName(db, solo ? 'Daredevil' : 'Prototype'),
    parts: solo ? [copy(mounts.pilot)] : [],
    id: newId(),
  }
  db.builds.unshift(copy(b))
  openBuild(b)
  if (solo) {
    $('#category').value = 'All parts'
    partsGrid()
    $('#grid').scrollTop = $('#grid').scrollLeft = 0
  }
  toast(
    solo ? 'Click the pilot or use Attach to, then choose a part' : 'Choose a part to start building',
  )
}
function matchEngine(key) {
  const engine = [...properties(build.parts).engines.values()].find(
    (e) => e.prop < 0 && (!key || build.parts[e.index].mount === key),
  )
  return engine && build.parts[engine.index]
}
function attachPropeller(p, motor) {
  p.r = motor.r.slice()
  p.p = new V(0.56, 0, 0)
    .applyQuaternion(rotation(motor))
    .add(new V(...motor.p))
    .toArray()
  if (motor.mount) p.mount = motor.mount
}
function remount(index, key) {
  edit(() => {
    const p = build.parts[index]
    const prop = properties(build.parts).engines.get(index)?.prop
    snapToPilot(p, key)
    if (p.group) {
      const ids = members(build.parts, index)
      for (const i of ids) build.parts[i].mount = key
      placeGroup(build.parts, ids)
    } else if (prop >= 0 && !build.parts[prop].group) attachPropeller(build.parts[prop], p)
  })
}
function addPart(id, pos) {
  if (id === 'pilot') return
  edit(() => {
    const p = copy(mounts[id])
    const key = isSolo() ? $('#attach').value : ''
    const motor = !pos && id === 'prop' && matchEngine(key)
    if (motor) attachPropeller(p, motor)
    else if (isSolo()) {
      snapToPilot(p, key || defaultMount(id, build.parts))
      if (pos) p.p = pos
    } else if (pos) p.p = pos
    else if (id === 'balloon' || id === 'burner') {
      const counterpart = build.parts.find((t) => t.id === (id === 'balloon' ? 'burner' : 'balloon'))
      if (counterpart) {
        p.r = counterpart.r.slice()
        p.p = new V(0, id === 'balloon' ? 8.05 : -8.05, 0)
          .applyQuaternion(rotation(p))
          .add(new V(...counterpart.p))
          .toArray()
      }
    } else if (!build.parts.length) p.p = [0, 0, 0]
    else if (id === 'gondola' && build.parts.some((t) => t.id === 'fuselage')) p.p = [0, -1.04, 0]
    else if (id === 'tank' && build.parts.some((t) => t.id === 'gondola')) {
      p.p = [-0.96, 0, 0]
      p.r[2] = 90
    } else if (id === 'fan' && build.parts.some((t) => t.id === 'gondola')) p.p[0] = 1.1
    else if (id === 'remote') {
      // Alternate sides under the wing so a pair balances at its default mounts.
      const count = rocketChannels(build.parts).size
      const hasWing = build.parts.some((t) => catalog[t.id][5] === 1)
      if (!hasWing) p.p[1] = 0
      p.p[2] = (count % 2 ? -1 : 1) * ((hasWing ? p.p[2] : 0.67) + 0.55 * (Math.floor(count / 2) % 5))
    } else if (
      id === 'wing' &&
      !build.parts.some((b) => b.id === 'wing' && b.p[1] > 1) &&
      build.parts.some((b) => b.id === 'wing')
    )
      Object.assign(p, copy(presets[0].parts[2]))
    if (!pos)
      while (build.parts.some((t) => t.id === id && t.p.every((v, i) => Math.abs(p.p[i] - v) < 0.05)))
        p.p[1] += 0.55
    mode = 'translate'
    selection = build.parts.push(p) - 1
  })
}
function remove() {
  if (selection >= 0)
    edit(() => {
      const remove = new Set(members(build.parts, selection))
      build.parts = build.parts.filter((_, i) => !remove.has(i))
      selection = -1
    })
}
function duplicate(mirror = false) {
  if (selection >= 0)
    edit(() => {
      selection = duplicateParts(build.parts, selection, mirror)
    })
}
const toolList = [
  ['undo', 'undo-2', 'Undo (Ctrl+Z)', () => history(undo, redo)],
  ['redo', 'redo-2', 'Redo (Ctrl+Y)', () => history(redo, undo)],
  null,
  ['translate', 'move-3d', 'Move (G)', () => tool('translate')],
  ['rotate', 'rotate-3d', 'Rotate (R)', () => tool('rotate')],
  ['copy', 'copy', 'Duplicate (D)', () => duplicate()],
  ['remove', 'trash-2', 'Remove (Delete)', remove],
  null,
  [
    'mass',
    'crosshair',
    'Center of mass (M)',
    () => {
      showBalance = !showBalance
      stats()
      icons()
    },
  ],
  ['focus', 'focus', 'Reset view (F)', center],
]
for (const item of toolList) {
  $('#tools').insertAdjacentHTML('beforeend', item ? btn(...item) : '<span class="sep"></span>')
  if (item) $('#' + item[0]).onclick = item[3]
}
function tool(m) {
  mode = m
  select(selection)
  if (selection < 0)
    toast('Select a part on your machine to ' + (m === 'rotate' ? 'rotate' : 'move') + ' it')
}
function stats() {
  const info = properties(build.parts)
  const { mass, area, com, power, fuelCapacity, burners, envelopes } = info
  markControls(aircraft, info)
  $('#mass').classList.toggle('active', showBalance)
  $('#balance').hidden = !showBalance || !mass
  $('#balance').innerHTML =
    '<b>Center of mass</b> · XYZ in meters<br>' +
    com
      .toArray()
      .map((n) => n.toFixed(2))
      .join(' / ') +
    '<br>' +
    power +
    ' powered propeller' +
    (power === 1 ? '' : 's')
  balance.visible = !!(mass && showBalance && !flight)
  balance.position.copy(com)
  $('#stats').innerHTML = [
    ['layers', 'Parts', build.parts.length],
    ['weight', 'Mass', mass + ' kg'],
    ['plane', 'Wing area', area.toFixed(1) + ' m²'],
    ...(fuelCapacity ? [['fuel', 'Fuel', Number(fuelCapacity.toFixed(1)) + ' s']] : []),
    ...(envelopes.length ? [['flame', 'Heated', burners.size + ' / ' + envelopes.length]] : []),
  ]
    .map(([i, n, v]) => '<div>' + icon(i) + n + '<b>' + v + '</b></div>')
    .join('')
  $('#best').textContent = metres(best())
  $('#name span').textContent = build.name
  $('#launch').disabled = !build.parts.length
  $('#share').disabled = !build.parts.length
  $('#undo').disabled = !undo.length
  $('#redo').disabled = !redo.length
}
let largeParts = 0,
  previousCount = 0
function rebuild() {
  gizmo.detach()
  craft.clear()
  aircraft = assemble(build.parts)
  craft.add(aircraft, balance)
  craft.quaternion.identity()
  craft.position.setScalar(0)
  craft.updateMatrixWorld(true)
  const bounds = new T.Box3().setFromObject(aircraft, true)
  craft.position.y = H + (build.parts.length ? -bounds.min.y : 1.5)
  buildBounds.copy(bounds).translate(craft.position)
  clearWorkshopView()
  const large = build.parts.filter((p) => p.id === 'balloon' || p.id === 'soarer').length
  if (largeParts !== large || (isSolo() && aircraft.children.length !== previousCount)) center()
  previousCount = aircraft.children.length
  $('#mount-choice').hidden = !isSolo()
  largeParts = large
  stats()
  select(selection)
}
function startPicking() {
  if (selection >= 0) select(selection, new Set(members(build.parts, selection)))
}
function toggleMember(i) {
  if (i < 0 || build.parts[i].id === 'pilot') return
  const ids = members(build.parts, i)
  if (ids[0] === selection) return
  const chosen = picking ?? new Set(members(build.parts, selection))
  const remove = chosen.has(i)
  for (const j of ids)
    if (remove) chosen.delete(j)
    else chosen.add(j)
  const scroll = $('#choices')?.scrollTop || 0
  select(selection, chosen)
  $('#choices').scrollTop = scroll
}
function groupPicker(locked, el) {
  const pivot = build.parts[selection]
  el.innerHTML =
    '<div class="heading"><h3>Group parts</h3>' +
    btn('deselect', 'x', 'Cancel grouping') +
    '</div><div class="pivot-label">Pivot · ' +
    catalog[pivot.id][0] +
    '</div>' +
    '<div class="note">Pick parts here or on the model.</div><div id="choices"></div>' +
    '<button class="primary" id="join">Group ' +
    picking.size +
    ' parts</button>'
  $('#deselect').onclick = () => select(selection)
  const choices = $('#choices')
  build.parts.forEach((p, i) => {
    if (p.id === 'pilot' || locked.includes(i) || p.local) return
    const row = document.createElement('button')
    row.setAttribute('aria-pressed', picking.has(i))
    row.innerHTML =
      '<span>' +
      (picking.has(i) ? '✓' : '+') +
      '</span><div>' +
      catalog[p.id][0] +
      (p.group ? ' × ' + members(build.parts, i).length : '') +
      '<small>' +
      (p.mount ? mountsOnPilot[p.mount].label + ' · ' : '') +
      p.p.map((n) => +n.toFixed(2)).join(' / ') +
      '</small></div>'
    row.onclick = () => toggleMember(i)
    choices.append(row)
  })
  if (!choices.childElementCount) choices.textContent = 'Add another part first.'
  $('#join').disabled = picking.size <= locked.length
  $('#join').onclick = () => edit(() => groupParts(build.parts, [...picking]))
}
const inspector = $('#inspector')
let inspectorPart = -1
let inspectorManuallyExpanded = false
let dragInspector
const moveInspector = (x, y) => {
  inspector.style.left =
    T.MathUtils.clamp(x, 4, Math.max(4, canvas.clientWidth - inspector.offsetWidth - 4)) + 'px'
  inspector.style.top =
    T.MathUtils.clamp(y, 4, Math.max(4, canvas.clientHeight - inspector.offsetHeight - 4)) + 'px'
  inspector.style.right = 'auto'
}
function collapseInspector(collapsed) {
  inspector.classList.toggle('collapsed', collapsed)
  const toggle = $('#collapse-inspector')
  if (!toggle) return
  toggle.setAttribute('aria-expanded', String(!collapsed))
  toggle.title = collapsed ? 'Expand part controls' : 'Collapse part controls'
  toggle.setAttribute('aria-label', toggle.title)
}
function fitInspector(reset) {
  if (inspector.hidden || picking || !gizmo.object) return
  if (reset) {
    inspectorManuallyExpanded = false
    inspector.removeAttribute('style')
    collapseInspector(false)
  }
  // Opening the phone keyboard can resize the viewport several times.
  // Hiding the active input would blur it and dismiss the keyboard.
  if (inspector.matches(':has(input:focus)')) return
  gizmo.getHelper().updateMatrixWorld(true)
  const handles = gizmo._gizmo.gizmo[mode]
  const bounds = new T.Box2()
  for (const mesh of handles.children) {
    if (!mesh.visible) continue
    const vertices = mesh.geometry.attributes.position
    const point = new V()
    const screen = new T.Vector2()
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).project(camera)
      if (Math.abs(point.z) <= 1)
        bounds.expandByPoint(
          screen.set(
            ((1 + point.x) * canvas.clientWidth) / 2,
            ((1 - point.y) * canvas.clientHeight) / 2,
          ),
        )
    }
  }
  const obstacles = [
    '#parts',
    '#expand',
    '#mount-choice',
    '#titlebar',
    '#tools',
    '#options',
    '#launch',
    'header',
  ]
    .map((q) => $(q).getBoundingClientRect())
    .filter((r) => r.width && r.height)
  if (!bounds.isEmpty()) {
    obstacles.push({
      left: bounds.min.x - 8,
      top: bounds.min.y - 8,
      right: bounds.max.x + 8,
      bottom: bounds.max.y + 8,
    })
  }
  const origin = inspector.getBoundingClientRect()
  function place() {
    const { width, height } = inspector.getBoundingClientRect()
    const xs = [origin.left, 4, canvas.clientWidth - width - 4]
    const ys = [origin.top, 4, canvas.clientHeight - height - 4]
    for (const r of obstacles) {
      xs.push(r.left - width - 4, r.right + 4)
      ys.push(r.top - height - 4, r.bottom + 4)
    }
    let best,
      distance = Infinity
    for (const x of xs)
      for (const y of ys) {
        if (x < 4 || y < 4 || x + width > canvas.clientWidth - 4 || y + height > canvas.clientHeight - 4)
          continue
        if (
          obstacles.some((r) => x < r.right && x + width > r.left && y < r.bottom && y + height > r.top)
        )
          continue
        const d = Math.hypot(x - origin.left, y - origin.top)
        if (d < distance) {
          best = [x, y]
          distance = d
        }
      }
    if (best && distance) moveInspector(...best)
    return !!best
  }
  if (!place() && !inspectorManuallyExpanded && !inspector.classList.contains('collapsed')) {
    collapseInspector(true)
    place()
  }
}
inspector.onpointerdown = (e) => {
  if (e.button !== 0 || !e.target.closest('.heading') || e.target.closest('button') || picking) return
  const rect = inspector.getBoundingClientRect()
  dragInspector = { id: e.pointerId, x: e.clientX - rect.left, y: e.clientY - rect.top }
  inspector.setPointerCapture(e.pointerId)
  e.preventDefault()
}
inspector.onpointermove = (e) => {
  if (dragInspector?.id === e.pointerId)
    moveInspector(e.clientX - dragInspector.x, e.clientY - dragInspector.y)
}
inspector.onlostpointercapture = () => {
  dragInspector = null
}
function select(index, selected = null, resetInspector = false) {
  const ids = members(build.parts, index)
  const i = ids[0] ?? -1
  const reset = resetInspector || inspectorPart !== i
  inspectorPart = i
  selection = i
  picking = selected
  gizmo.detach()
  aircraft.children.forEach((m) => (m.material = normal(m)))
  function normal(m) {
    return m.userData.normal || m.material
  }
  const p = build.parts[i],
    el = $('#inspector')
  $('#copy').disabled = $('#remove').disabled = !p || !!picking
  $('#translate').classList.toggle('active', mode === 'translate')
  $('#rotate').classList.toggle('active', mode === 'rotate')
  el.hidden = !p
  if (!p) el.replaceChildren()
  $('#stats').hidden = !!p
  if (p) {
    for (const j of picking || ids) {
      const m = aircraft.children[j]
      m.userData.normal = m.material
      if (!m.userData.highlight) {
        m.userData.highlight = m.material.clone()
      }
      m.material = m.userData.highlight
      m.material.emissive.setHex(j === i ? 0x674000 : 0x126468)
    }
    if (picking) {
      el.removeAttribute('style')
      collapseInspector(false)
      groupPicker(ids, el)
      icons()
      return
    }
    gizmo.setMode(mode)
    gizmo.attach(aircraft.children[i])
    const [label, mass] = catalog[p.id]
    const burnerStatus =
      p.id === 'burner'
        ? properties(build.parts).burners.has(i)
          ? 'Connected. '
          : 'No balloon above. '
        : ''
    el.innerHTML =
      '<div class="heading"><h3>' +
      label +
      (p.id === 'remote' ? ' #' + rocketChannels(build.parts).get(i) : '') +
      (p.id === 'engine' ? ' E' + properties(build.parts).engines.get(i).number : '') +
      '</h3>' +
      btn('collapse-inspector', 'chevron-down', 'Collapse part controls') +
      btn('deselect', 'x', 'Deselect') +
      '</div><span class="cap">' +
      (p.group
        ? 'Pivot · ' +
          ids.length +
          ' parts · ' +
          ids.reduce((sum, k) => sum + catalog[build.parts[k].id][1], 0)
        : mass) +
      ' kg' +
      (p.group ? '' : mode === 'translate' ? ' · Position (m)' : ' · Rotation (°)') +
      '</span><div class="inputs"></div><p>Drag the ' +
      (mode === 'translate' ? 'arrows' : 'rings') +
      ' or enter values. ' +
      burnerStatus +
      (p.group
        ? 'The gold part is the pivot. Ungroup to edit parts separately.'
        : partNotes[p.id] ||
          (p.mount ? 'This part moves with its mount.' : 'All parts are rigidly joined.')) +
      '</p>'
    $('.inputs').insertAdjacentHTML(
      'afterend',
      '<div class="assembly-actions">' +
        (p.group
          ? '<button class="secondary" id="ungroup" title="Ungroup (Ctrl+Shift+G)">' +
            icon('ungroup') +
            'Ungroup</button>'
          : '<button class="secondary" id="group" title="Choose parts to group (Ctrl+G)">' +
            icon('group') +
            'Group…</button>') +
        '<button class="secondary" id="mirror" title="Duplicate on the opposite side (Shift+D)">' +
        icon('flip-horizontal-2') +
        'Mirror</button></div>',
    )
    if (p.group) $('#ungroup').onclick = () => edit(() => ungroup(build.parts, ids))
    else $('#group').onclick = () => startPicking()
    $('#mirror').onclick = () => duplicate(true)
    if (isSolo()) {
      $('.inputs').insertAdjacentHTML(
        'afterend',
        '<label class="mount-field">' +
          (p.group ? 'Group mount' : 'Mounted on') +
          '<select id="mount">' +
          mountOptions +
          '</select></label>',
      )
      $('#mount').value = p.mount
      if (ids.some((k) => build.parts[k].mount !== p.mount)) {
        $('#mount').insertAdjacentHTML('afterbegin', '<option disabled value="">Mixed</option>')
        $('#mount').value = ''
      }
      $('#mount').onchange = (e) => remount(i, e.target.value)
    }
    $('#deselect').onclick = () => select(-1)
    $('#collapse-inspector').onclick = () => {
      inspectorManuallyExpanded = el.classList.contains('collapsed')
      collapseInspector(!inspectorManuallyExpanded)
      const rect = el.getBoundingClientRect()
      if (rect.bottom > canvas.clientHeight - 4 || rect.right > canvas.clientWidth - 4)
        moveInspector(rect.left, rect.top)
    }
    const move = mode === 'translate',
      values = move ? p.p : p.r
    values.forEach((v, j) => {
      const label = document.createElement('label')
      label.innerHTML =
        (move ? ['X', 'Y', 'Z'] : ['Roll', 'Yaw', 'Pitch'])[j] +
        '<input type="number" step="' +
        (move ? moveStep : p.group ? turnStep : 1) +
        '" value="' +
        +v.toFixed(3) +
        '">'
      const input = label.querySelector('input')
      input.onchange = () => {
        const n = parseFloat(input.value),
          limit = move ? 12 : 360
        if (!Number.isFinite(n)) {
          input.value = v
          return
        }
        edit(() => {
          values[j] = T.MathUtils.clamp(n, -limit, limit)
          if (p.group) placeGroup(build.parts, ids)
        })
      }
      $('.inputs').append(label)
    })
  }
  icons()
  if (p) {
    collapseInspector(el.classList.contains('collapsed'))
    if (reset || !el.style.left) fitInspector(reset)
  }
}
let before
// Keep the preview and the saved transforms on the same grid while dragging.
function dragPose() {
  const p = build.parts[selection],
    obj = gizmo.object
  if (mode === 'translate')
    p.p = obj.position.toArray().map((n) => +T.MathUtils.clamp(n, -12, 12).toFixed(3))
  else {
    const q = obj.quaternion.clone()
    if (p.id === 'prop') q.multiply(new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), 1.06))
    p.r = angles(q).map((n) => +n.toFixed(3))
  }
  if (!p.group) return
  const ids = members(build.parts, selection)
  placeGroup(build.parts, ids)
  for (const i of ids) {
    const part = build.parts[i],
      mesh = aircraft.children[i]
    mesh.position.fromArray(part.p)
    mesh.quaternion.copy(rotation(part))
    if (part.id === 'prop') mesh.rotateX(-1.06)
  }
  const values = mode === 'translate' ? p.p : p.r
  all('.inputs input').forEach((el, j) => (el.value = values[j]))
}
gizmo.addEventListener('objectChange', () => {
  if (before && build.parts[selection]?.group) dragPose()
})
gizmo.addEventListener('dragging-changed', (e) => {
  orbit.enabled = !e.value
  if (e.value) {
    before = copy(build.parts)
    return
  }
  if (!before || selection < 0) return
  if (!build.parts[selection].group) dragPose()
  if (JSON.stringify(before) !== JSON.stringify(build.parts)) {
    undo.push(before)
    redo = []
    persist()
  }
  before = null
  rebuild()
})
function cast(e) {
  ray.setFromCamera(
    { x: (e.clientX / canvas.clientWidth) * 2 - 1, y: 1 - (e.clientY / canvas.clientHeight) * 2 },
    camera,
  )
}
let click
canvas.addEventListener(
  'pointerdown',
  (e) => (click = gizmo.dragging || e.button !== 0 ? null : [e.clientX, e.clientY]),
)
// Shift-picking must reach a part even if it sits behind a transform handle.
canvas.addEventListener(
  'pointerdown',
  (e) => {
    if (flight || e.button !== 0 || !e.shiftKey || selection < 0 || gizmo.dragging) return
    e.stopImmediatePropagation()
    click = [e.clientX, e.clientY]
    if (!picking) startPicking()
  },
  true,
)
canvas.addEventListener('pointerup', (e) => {
  if (!click || flight || Math.hypot(click[0] - e.clientX, click[1] - e.clientY) > 5) return
  cast(e)
  const hit = ray.intersectObjects(aircraft.children, true).find((h) => h.object.visible)
  let part = hit?.object
  while (part && part.parent !== aircraft) part = part.parent
  if (picking || (e.shiftKey && selection >= 0)) {
    toggleMember(aircraft.children.indexOf(part))
    return
  }
  if (isSolo() && part === aircraft.children[0]) {
    const local = part.worldToLocal(hit.point.clone())
    const key =
      hit.object.name === 'pilot-head'
        ? 'head'
        : mountsOnPilot[hit.object.name]
          ? hit.object.name
          : local.y < 0.04
            ? 'belt'
            : local.x > 0
              ? 'chest'
              : 'back'
    $('#attach').value = key
    select(-1)
    return
  }
  select(aircraft.children.indexOf(part), null, true)
})
function fold(hidden) {
  $('#parts').hidden = hidden
  $('#expand').hidden = !hidden
  center()
}
$('#fold').onclick = () => fold(true)
$('#expand').onclick = () => fold(false)
$('#new').onclick = () => fresh()
$('#solo').onclick = () => fresh(true)
$('#share').onclick = () => share(build)
$('#import').onclick = () => importBuild()
$('#name').onclick = () => rename(build)
let previews = [],
  tab = 'All'
const dialog = $('dialog')
function close() {
  dialog.close()
  previews = []
}
dialog.onclose = () => {
  if (!dialog.open) previews = []
}
dialog.onclick = (e) => {
  if (e.target === dialog) close()
}
function modal(title, i, html, compact = false) {
  previews = []
  dialog.classList.toggle('compact', compact)
  $('#modal').innerHTML =
    '<div class="heading">' +
    icon(i) +
    '<h2>' +
    title +
    '</h2>' +
    btn('close', 'x', 'Close') +
    '</div>' +
    html
  $('#close').onclick = close
  icons()
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('#close').blur()
}
function share(b) {
  if (flight || !b.parts.length) return
  shareDialog(b, modal, (design, draw) => {
    previewRenderer.setSize(1260, 792)
    try {
      return draw(preview(assemble(design.parts), design.parts[0].id === 'pilot' ? 1.14 : 0.83))
    } finally {
      previewRenderer.setSize(420, 264)
    }
  })
}
function importBuild(initial = '') {
  if (flight) return
  importDialog(initial, modal, (design) => {
    const entry = { ...design, id: newId(), imported: true }
    db.builds.unshift(entry)
    openBuild(entry)
  })
}
function rename(b, returnToList = false) {
  modal(
    'Name contraption',
    'pencil',
    '<form><p>Give this design a name in your local hangar.</p><input aria-label="Name" maxlength="38" required value="' +
      escape(b.name) +
      '"><div class="actions"><button class="primary">Save name</button></div></form>',
    true,
  )
  $('form input').select()
  $('form').onsubmit = (e) => {
    e.preventDefault()
    const name = $('form input').value.trim()
    if (!name) return
    if (b.id === null) {
      build.name = name
      persist()
    } else if (b.type) {
      const custom = { parts: copy(b.parts), name, id: newId() }
      db.builds.unshift(custom)
      if (b.id === build.id) {
        build = copy(custom)
        db.current = build.id
      }
    } else {
      lookup(b.id).name = name
      if (b.id === build.id) build.name = name
    }
    save()
    stats()
    icons()
    if (returnToList) hangar('All')
    else close()
  }
}
function favorite(b) {
  b.fav = !b.fav
  if (b.type) {
    db.stars ??= {}
    db.stars[b.id] = b.fav
  }
  if (b.id === build.id) build.fav = b.fav
  save()
  hangar(tab)
}
function archive(b) {
  b.archived = !b.archived
  if (b.archived && b.id === build.id) openBuild(starter())
  save()
  hangar(tab)
}
function destroy(b) {
  modal(
    'Delete design?',
    'trash-2',
    '<p>Permanently delete <b>' +
      escape(b.name) +
      '</b> from this browser? Past flight records will remain.</p><div class="actions"><button id="cancel">Cancel</button><button class="secondary danger" id="confirm">Delete permanently</button></div>',
    true,
  )
  $('#cancel').onclick = () => hangar('Archive')
  $('#confirm').onclick = () => {
    db.builds = db.builds.filter((t) => t !== b)
    save()
    hangar('Archive')
  }
}
function hangar(which = 'All') {
  if (flight) return
  tab = which
  const tabs = ['All', 'My builds', 'Imported', 'Favorites', 'Premade', 'Archive']
  modal(
    'Hangar',
    'warehouse',
    '<div class="tabs">' +
      tabs
        .map((t) => '<button class="' + (t === tab ? 'active' : '') + '">' + t + '</button>')
        .join('') +
      '</div><div class="hgrid"></div><div class="actions"><span class="note">Saved on this browser</span><button class="primary" id="create">' +
      icon('plus') +
      'New build</button></div>',
  )
  $('#create').onclick = () => fresh()
  all('.tabs button').forEach((b) => (b.onclick = () => hangar(b.textContent)))
  const list = [...db.builds, ...library].filter((b) => {
    if (tab === 'Archive') return b.archived
    if (b.archived) return false
    if (tab === 'Premade') return b.type
    if (tab === 'Favorites') return b.fav
    if (tab === 'Imported') return b.imported
    if (tab === 'My builds') return !b.type && !b.imported
    return true
  })
  if (!list.length)
    $('.hgrid').innerHTML =
      '<p>' +
      {
        Favorites: 'Star a design to keep it here.',
        Imported: 'Paste a friend’s code using Import code in the workshop.',
        Archive: 'Archived contraptions will appear here.',
        'My builds': 'Modify a premade machine or start a new build to save it here.',
      }[tab] +
      '</p>'
  list.forEach((b, j) => {
    const el = document.createElement('article')
    const fav = b.fav
    const id = 'c' + j
    el.className = 'card'
    el.innerHTML =
      '<button class="preview" aria-label="Preview ' +
      escape(b.name) +
      '"><canvas width="420" height="264"></canvas></button><div class="info"><div class="row"><h3 title="' +
      escape(b.name) +
      '">' +
      escape(b.name) +
      '</h3>' +
      (b.archived
        ? ''
        : btn(id + 'n', 'pencil', 'Rename') +
          btn(id + 'f', 'star', 'Favorite', 'icon ' + (fav ? 'selected' : ''))) +
      '</div><div class="row"><span class="note">' +
      (b.type || b.parts.length + (b.parts.length === 1 ? ' part' : ' parts')) +
      '</span>' +
      (!b.archived && b.parts.length ? btn(id + 's', 'share-2', 'Share contraption') : '') +
      (b.type
        ? ''
        : b.archived
          ? btn(id + 'd', 'trash-2', 'Delete permanently', 'icon danger')
          : btn(id + 'a', 'archive', 'Archive')) +
      '<button class="secondary">' +
      (b.archived ? 'Restore' : 'Open') +
      '</button></div></div>'
    $('.hgrid').append(el)
    const use = () => (b.archived ? archive(b) : openBuild(b))
    el.querySelector('.secondary').onclick = use
    el.querySelector('.preview').onclick = b.archived ? null : use
    if (b.archived) $('#' + id + 'd').onclick = () => destroy(b)
    else {
      if (b.parts.length) $('#' + id + 's').onclick = () => share(b)
      $('#' + id + 'n').onclick = () => rename(b, true)
      $('#' + id + 'f').onclick = () => favorite(b)
      if (!b.type) $('#' + id + 'a').onclick = () => archive(b)
    }
    previews.push({ obj: assemble(b.parts), ctx: el.querySelector('canvas').getContext('2d') })
  })
  icons()
}
function log() {
  modal(
    'Flight Log',
    'book-open',
    db.log.length
      ? '<table><thead><tr><th>Flight</th><th>Machine</th><th>Time</th><th>Distance</th></tr></thead><tbody>' +
          db.log
            .map(
              (f, i) =>
                '<tr><td>#' +
                (db.log.length - i) +
                '</td><td>' +
                escape(f.name || lookup(f.id)?.name) +
                (f.landing
                  ? '<br><span class="note">' +
                    escape(f.crew?.join(' · ') || f.pilot || 'Uncrewed') +
                    ' · ' +
                    escape(f.landing) +
                    ' · ' +
                    courseName(courseOf(f)) +
                    '</span>'
                  : '') +
                '</td><td>' +
                f.time.toFixed(1) +
                ' s</td><td>' +
                (f.distance === best() ? icon('trophy') + ' ' : '') +
                metres(f.distance) +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table>'
      : '<p>Your first launch will start the flight log. Each landing leaves a flat target on the course.</p>',
  )
}
function confirmReset() {
  if (flight) return
  modal(
    'Reset Flying Contraptions?',
    'trash-2',
    `
    <p>This permanently erases your builds, favorites, archive, flight log, records, landing markers, memorials and settings for this game in this browser.</p>
    <p>You’ll start again with a solo pilot, Eiffel Tower (top) and Film. The premade machines will still be in the Hangar.</p>
    <p><b>This cannot be undone.</b></p>
    <div class="actions"><button id="cancel-reset" class="secondary">Cancel</button>
    <button id="confirm-reset" class="secondary danger">Erase game data</button></div>
    <p id="reset-error" role="alert" hidden></p>`,
    true,
  )
  $('#cancel-reset').onclick = close
  $('#cancel-reset').focus()
  $('#confirm-reset').onclick = () => {
    try {
      localStorage.removeItem(key)
    } catch {
      $('#reset-error').textContent =
        'The browser could not erase the save. Your current game is still open.'
      $('#reset-error').hidden = false
      return
    }
    location.reload()
  }
}
$('#help').onclick = () => {
  modal(
    'How to fly',
    'circle-help',
    `
<p><b>1 · Choose a machine.</b> Equip your solo pilot, open a premade design in the Hangar or use New build to start empty. Edits save automatically in this browser.</p>
<p><b>Trade designs.</b> Use Share beside the name to download a picture or copy a code or link. Choose Import code beside New build to paste a friend’s design. Find it in Hangar → Imported.</p>
<p><b>2 · Fit the parts.</b> Click to add at a standard mount or drag a part onto the center plane. Select any part, then use Move (G) or Rotate (R). Drag the colored handles or type exact values. D duplicates, Delete removes, F resets the view.</p>
<p><b>Group parts.</b> Select the pivot first, choose Group and pick more parts on the model or in the list. Shift-click also adds parts. Confirm with Group. The gold pivot moves the whole group on a 0.05 m and 2.5° grid. Ungroup keeps the snapped positions.</p>
<p><b>Mirror.</b> Press Shift+D or choose Mirror to duplicate a part or group across the centerline. This reverses Z, roll and yaw and swaps left and right body mounts. Centered parts can overlap their copies.</p>
<p><b>Solo pilot.</b> Start with just the pilot. Click his body or choose Attach to before adding parts. Change Mounted on in the inspector to move a part. The equipment swings with his joints. Try a helmet parachute and press P.</p>
<p><b>3 · Balance the aircraft.</b> Use the crosshair (M) to see the center of mass and check powered propellers. X points forward, Y up and Z across the wings. Start with the wings slightly behind the center of mass and a level tailplane. Mount a propeller 0.56 m ahead of an aligned engine for 18 seconds of power.</p>
<p><b>Rotary engines.</b> Each has its own switch. Press E for the first or Shift + 1–9 for a numbered engine. Switching off saves fuel and lets its propeller coast. In a solo build, fit the engine and propeller on the same mount.</p>
<p><b>Fuel and remote rockets.</b> Under Power, add a 12 kg fuel tank for 18 extra seconds shared across working engines. Each tank adds a segment to the fuel bar. Fit RC rockets and press the matching Fire button or key 1–9 in flight. Each burns once for 3 seconds. Regular Skyrockets fire at launch.</p>
<p><b>4 · Launch.</b> Click the location above Launch to choose the 120 m cliff (Meadow or Ocean), Dunes or the Eiffel Tower’s first platform (57 m) or top (300 m). Each starts with a 4 m/s push. On Dunes, try Sea Swallow in the ${HEADWIND} m/s headwind over Big Kill Devil Hill. Straight-line horizontal distance to first contact counts. Switch off Film for the chase camera.</p>
<p><b>Clockwork.</b> Tap Wind up or press W repeatedly to recharge fans and flapping wings together. Each turn adds 0.8 seconds. Stamina recovers more slowly as the flight goes on. Exhaustion forces a three-second rest before recovery starts.</p>
<p><b>5 · Ballooning.</b> Start with a fuselage or wicker gondola. Click Hot air balloon and Burner to pair them. Press B to turn all connected burners off or on. Each adds 18 seconds of fuel. Engines and burners share the supply. The gauge shows seconds at full use. Heat takes time to build and fades after cutoff.</p>
<p><b>6 · Meet the volunteers.</b> Each fuselage and gondola brings a pilot. A crash leaves a memorial for the whole crew. After a rough landing, look for the survivors on the back deck. Under Oddities, try a parachute and press P in flight to open it before impact.</p>
${flight ? '' : '<details id="save-options"><summary>Saved game data</summary><p>Reset this game to its starting state on this browser.</p><button id="reset-game" class="secondary danger">Reset game…</button></details>'}`,
    true,
  )
  if (!flight) $('#reset-game').onclick = confirmReset
}
$('#hangar').onclick = () => hangar()
$('#log').onclick = $('#record').onclick = log
$('#shop').onclick = () => {
  if (flight) workshop()
  else {
    select(-1)
    center()
  }
}

const piano = $('#piano')
piano.src = pianoURL
piano.volume = 0.48
const grain = filmGrain($('#grain'))
function locationScene() {
  const inParis = isParis(db.course)
  env.terrain(db.course, !!flight)
  if (inParis) paris ??= parisScene(scene, $('#spectators'))
  paris?.setStage(inParis, !!flight, db.course)
  document.body.classList.toggle('paris', inParis)
}
function courseIcon(course) {
  if (isParis(course))
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 1v3m-1 0h2c0 9 3 14 8 18h-5a4 4 0 0 0-8 0H3c5-4 8-9 8-18ZM5 16h14M8 11h8"/></svg>'
  return icon({ Meadow: 'wheat', Ocean: 'waves', Dunes: 'sunset' }[course])
}
function options() {
  locationScene()
  $('#terrain').innerHTML =
    '<span class="option-copy"><small>Environment</small><span class="option-row">' +
    courseIcon(db.course) +
    '<span class="option-value">' +
    courseName(db.course) +
    '</span></span></span>'
  $('#terrain').title = 'Choose environment'
  $('#terrain').setAttribute('aria-haspopup', 'dialog')
  $('#terrain').setAttribute('aria-label', 'Choose environment · ' + courseName(db.course))
  $('#film').innerHTML =
    '<span class="option-copy"><small>Camera</small><span class="option-row">' +
    icon('film') +
    '<span class="option-value">' +
    (db.film ? 'Film' : 'Chase') +
    '</span></span></span>'
  $('#film').setAttribute('aria-label', 'Film camera')
  $('#film').title = db.film ? 'Return to the chase camera' : 'Watch a sepia newsreel with ragtime piano'
  $('#film').setAttribute('aria-pressed', !!db.film)
  icons()
}
$('#terrain').onclick = () => {
  if (flight) return
  const details = {
    Meadow: '120 m cliff · Farmland',
    Ocean: '120 m cliff · Open water',
    Dunes: 'Big Kill Devil Hill · ' + HEADWIND + ' m/s headwind',
    [FIRST]: 'Paris · 57 m above the boulevard',
    Paris: 'Paris · 300 m above the boulevard',
  }
  modal(
    'Choose environment',
    'map-pin',
    '<div id="courses">' +
      courses
        .map(
          (c) =>
            `<button data-course="${c}" aria-pressed="${db.course === c}">${courseIcon(c)}<span>${courseName(c)}<small>${details[c]}</small></span>${db.course === c ? icon('check') : ''}</button>`,
        )
        .join('') +
      '</div>',
    true,
  )
  for (const button of all('#courses button'))
    button.onclick = () => {
      db.course = button.dataset.course
      close()
      save()
      options()
    }
}
$('#film').onclick = () => {
  if (!flight) {
    db.film = !db.film
    save()
    options()
    toast(db.film ? 'Newsreel · Sepia film with ragtime piano' : 'Chase camera')
  }
}
let ctx,
  hum,
  gain,
  noise,
  wind,
  musicPlaying = false
function audio() {
  if (ctx || !db.sound || !window.AudioContext) return
  ctx = new AudioContext()
  hum = ctx.createOscillator()
  hum.type = 'triangle'
  gain = ctx.createGain()
  gain.gain.value = 0
  hum.connect(gain).connect(ctx.destination)
  hum.start()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
    data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = last * 0.93 + 0.07 * (Math.random() * 2 - 1)
    data[i] = last
  }
  noise = ctx.createBufferSource()
  noise.loop = true
  noise.buffer = buffer
  wind = ctx.createGain()
  wind.gain.value = 0
  noise.connect(wind).connect(ctx.destination)
  noise.start()
}
function sounds() {
  const live = db.sound && flight && !paused && !flight.done && !dialog.open && !document.hidden
  const music = !!(live && flight.film)
  if (music !== musicPlaying) {
    musicPlaying = music
    if (music)
      piano.play().catch((e) => {
        if (e.name !== 'AbortError') toast('Piano unavailable. Try toggling sound.')
      })
    else piano.pause()
  }
  if (!ctx) return
  const playing = live && !flight.film
  gain.gain.setTargetAtTime(playing && flight.thrust ? 0.087 : 0, ctx.currentTime, 0.08)
  hum.frequency.value = playing ? 63 + flight.vel.length() : 65
  wind.gain.setTargetAtTime(
    playing ? Math.min(0.68, flight.vel.length() * 0.014) : 0,
    ctx.currentTime,
    0.11,
  )
}
function soundBtn() {
  $('#sound').innerHTML = icon(db.sound ? 'volume-2' : 'volume-x')
  $('#sound').title = db.sound ? 'Mute sound' : 'Enable sound'
  icons()
}
$('#sound').onclick = () => {
  db.sound = !db.sound
  audio()
  soundBtn()
  sounds()
  save()
}
document.addEventListener('visibilitychange', sounds)
let director
const readings = all('#gauges b')
function fireRocket(channel) {
  if (!flight || paused || director.intro || dialog.open || !flight.fireRocket(channel)) return
  follow()
}
function launch() {
  if (!build.parts.length) return
  if (build.id === null) persist()
  audio()
  select(-1)
  orbit.enabled = false
  const snapshot = copy(build)
  const heads = aircraft.children.map((part) => part.getObjectByName('pilot-head')).filter(Boolean)
  $('#crew').hidden = true
  for (const head of heads) head.parent.visible = true
  flight = new Flight(snapshot.parts, db.course)
  const dunes = db.course === 'Dunes'
  $('#speed-label').textContent = dunes ? 'Airspeed' : 'Speed'
  $('#postcard').lang = dunes ? 'en' : 'fr'
  $('#postcard span').textContent = dunes ? 'Dunes' : 'Paris'
  $('#postcard small').textContent = dunes
    ? 'Big Kill Devil Hill · 1902'
    : (db.course === FIRST ? 'Premier étage' : 'Sommet') + ' · ' + heightFor(db.course) + ' m'
  env.clearOrbit(orbit.target, orbit.maxDistance, null, buildBounds)
  for (const [i, pack] of flight.chutes) {
    const holder = aircraft.children[i]
    pack.silk = holder.children[0] ?? chuteModel()
    pack.silk.visible = false
    holder.add(pack.silk)
  }
  locationScene()
  flight.design = snapshot
  flight.crew = []
  while (flight.crew.length < heads.length) {
    const name = volunteer(db.log[0]?.pilot)
    let unique = name
    for (let n = 2; flight.crew.includes(unique); n++) unique = name + ' ' + n
    flight.crew.push(unique)
  }
  flight.pilot = flight.crew[0] ?? null
  flight.film = !!db.film
  director = new FlightView(flight, flight.film, heads)
  setupControls(flight, fireRocket, switchEngine)
  $('#hangar').disabled = true
  $('#hangar').title = 'Return to the workshop to change machines'
  $('#reel').hidden = !flight.film
  document.body.classList.toggle('showFilm', flight.film)
  const quote = flight.rig
    ? 'I’ve dispensed with the aeroplane!'
    : snapshot.parts.some((p) => p.id === 'rocket')
      ? 'I’ve already lit the fuse!'
      : snapshot.parts.some((p) => p.id === 'parasol')
        ? 'And we’re ready for rain!'
        : !flight.area
          ? 'Wings would only add weight!'
          : snapshot.parts.some((p) => p.id === 'crate')
            ? 'I’ve packed for a long journey!'
            : 'What could possibly go wrong?'
  flight.quote = quote
  $('#crew').textContent = flight.crew.join(' · ') || 'Uncrewed'
  $('#cam').hidden = flight.film
  if (flight.film) piano.currentTime = 0
  camera.zoom = 1
  balance.visible = false
  $('#edit').hidden = true
  $('#flight').hidden = false
  $('#play').hidden = false
  $('#result').hidden = true
  $('#toast').hidden = true
  paused = false
  speed = 1
  view = 0
  $('#speed').textContent = '1×'
  $('#pause').title = 'Pause'
  $('#pause').innerHTML = icon('pause')
  aircraft.position.copy(flight.com).negate()
  size()
  follow()
  sounds()
  icons()
}
function workshop() {
  flight = null
  locationScene()
  director = null
  sounds()
  camera.zoom = 1
  $('#hangar').disabled = false
  $('#hangar').title = ''
  $('#reel').hidden = true
  document.body.classList.remove('showFilm')
  vectors.visible = false
  orbit.enabled = true
  $('#edit').hidden = false
  $('#flight').hidden = true
  rebuild()
  center()
}
function follow() {
  const f = flight
  const { time, intro } = director
  craft.position.copy(director.pos)
  craft.position.x += LAUNCH_X
  craft.quaternion.copy(director.q)
  for (let i = 0; i < f.design.parts.length; i++) {
    const p = f.design.parts[i]
    const mesh = aircraft.children[i]
    if (p.mount) mesh.quaternion.copy(rotation(p))
    if (p.id === 'burner') {
      mesh.children[0].visible = !intro && !f.done && f.burnerOn && f.burners.has(i)
      mesh.children[0].scale.y = 0.93 + 0.09 * Math.sin(time * 23)
    }
    if (p.id === 'fan') mesh.children[0].rotation.x = f.clockwork.fanAngle(time)
    if (p.id === 'flapper') {
      mesh.children[0].rotation.x = f.clockwork.beatAngle(time)
      mesh.children[1].rotation.x = -mesh.children[0].rotation.x
    }
    if (p.id === 'screw')
      aircraft.children[i].quaternion
        .copy(rotation(p))
        .multiply(new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), screwAngle(time)))
    if (p.id === 'rocket' || p.id === 'remote') {
      const channel = f.channels.get(i) ?? 0
      aircraft.children[i].children[0].visible = !intro && !f.done && f.burnRemaining(channel) > 0
    }
    const prop = director.propellers.get(i)
    if (prop)
      aircraft.children[i].quaternion
        .copy(rotation(p))
        .multiply(new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), -1.06 - prop.display))
  }
  f.rig?.render(aircraft, director.blend)
  // Orient silk after applying the limb pose, so it trails the local airflow.
  for (const [i, { silk, flow }] of f.chutes) {
    silk.visible = f.inflation() > 0
    if (silk.visible) {
      const trail = flow
        .clone()
        .negate()
        .applyQuaternion(aircraft.children[i].quaternion.clone().invert())
        .normalize()
      silk.quaternion.setFromUnitVectors(new V(0, 1, 0), trail)
      silk.scale.setScalar(f.inflation())
    }
  }
  director.frame(camera, craft.position, view)
  // Keep improvised attachments from blocking the volunteer's portrait.
  if (intro && !director.establishing) {
    const seat = director.seat
    if (director.credited !== seat) {
      director.credited = seat
      $('#credit').innerHTML =
        '<small>' +
        (seat ? 'And co-pilot № ' + seat : 'Introducing the intrepid') +
        '</small>' +
        escape(f.crew[seat]) +
        '<em>“' +
        (seat
          ? [
              'I was told this was a train.',
              'I thought you were steering!',
              'My luggage is already aboard.',
            ][(seat - 1) % 3]
          : f.quote) +
        '”</em>'
    }
    const head = director.head
    for (const other of director.heads) other.parent.visible = other === head
    const subject = head.parent.parent
    const eye = head.getWorldPosition(new V())
    const sight = new T.Raycaster(
      camera.position,
      eye.clone().sub(camera.position).normalize(),
      0,
      camera.position.distanceTo(eye),
    )
    aircraft.updateWorldMatrix(true, true)
    for (const m of aircraft.children) {
      m.visible = m === subject || !sight.intersectObject(m, true).length
    }
  } else if (f.film) {
    if (!f.done) for (const head of director.heads) head.parent.visible = true
    for (const m of aircraft.children) m.visible = true
  }
  $('#postcard').hidden = !director.establishing
  $('#credit').hidden = !intro || director.establishing
  $('#gauges').hidden = !!intro || (f.done && isParis(f.course))
  $('#crew').hidden = !!intro || f.done
  updateControls(f, intro, paused)
  $('#forces').disabled = !!intro
  if (intro) {
    vectors.visible = false
    $('#loads').hidden = true
    return
  }
  displayForces()
  readings[0].textContent = metres(f.distance)
  readings[1].textContent = metres(f.done ? 0 : Math.max(0, f.altitude))
  readings[2].textContent = f.airVelocity().length().toFixed(1) + ' m/s'
  readings[3].textContent = f.time.toFixed(1) + ' s'
}
function land() {
  const f = flight,
    record = f.distance > best()
  const injuries = []
  if (f.landing.label.startsWith('Rough')) {
    // Draw without replacement so crews show a mix of treatments.
    const bag = []
    while (injuries.length < f.crew.length) {
      if (!bag.length) bag.push(0, 1, 2)
      injuries.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0])
    }
  }
  db.log.unshift({
    id: f.design.id,
    name: f.design.name,
    pilot: f.pilot,
    crew: f.crew,
    injuries,
    crash: f.landing.crash,
    landing: f.landing.label,
    course: f.course,
    ...(isParis(f.course) ? { markerHeight: heightFor(f.course) } : {}),
    sink: f.landing.sink,
    time: f.time,
    x: f.pos.x,
    z: f.pos.z,
    distance: f.distance,
  })
  save()
  env.markers(db.log)
  if (f.landing.crash)
    for (const head of director.heads) if (head.parent.name === 'pilot') head.parent.visible = false
  env.remember(db.log)
  $('#best').textContent = metres(best())
  $('#play').hidden = true
  $('#result').hidden = false
  $('#result').innerHTML =
    '<div class="accent">' +
    (record ? icon('trophy') + ' New personal record!' : 'Flight complete') +
    '</div><h1>' +
    metres(f.distance) +
    '</h1><span>' +
    escape(f.design.name) +
    ' · ' +
    f.time.toFixed(1) +
    ' s airborne</span><p class="outcome">' +
    f.landing.label +
    ' · ' +
    f.landing.sink.toFixed(1) +
    ' m/s descent</p><span class="note">' +
    escape(f.crew.join(' · ') || 'Uncrewed') +
    '</span><div class="actions"><button id="again" class="secondary">' +
    icon('rotate-ccw') +
    'Retry</button><button id="return" class="primary">' +
    icon('hammer') +
    'Workshop</button></div>'
  $('#again').onclick = launch
  $('#return').onclick = workshop
  icons()
}
$('#launch').onclick = launch
function switchEngine(number) {
  if (!flight || dialog.open || paused || director.intro || !flight.toggleEngine(number)) return
  updateControls(flight, false, paused)
}
function device(action) {
  if (!flight || dialog.open || paused || director.intro || flight.done) return
  if (action === 'burner') flight.toggleBurner()
  else if (action === 'wind') flight.clockwork?.wind(flight.time)
  else flight.deployChute()
  updateControls(flight, false, paused)
}
$('#burner').onclick = () => device('burner')
$('#wind').onclick = () => device('wind')
$('#deploy').onclick = () => device('chute')
$('#back').onclick = workshop
$('#pause').onclick = () => {
  paused = !paused
  updateControls(flight, director.intro, paused)
  sounds()
  $('#pause').innerHTML = icon(paused ? 'play' : 'pause')
  $('#pause').title = paused ? 'Resume' : 'Pause'
  icons()
}
$('#speed').onclick = () => {
  speed = speed === 8 ? 1 : speed * 2
  $('#speed').textContent = speed + '×'
}
$('#cam').onclick = () => {
  view = (view + 1) % 4
  follow()
}
function resizeView() {
  if (!flight) {
    center()
    if (!inspector.hidden && inspector.style.left) {
      const { left, top } = inspector.getBoundingClientRect()
      moveInspector(left, top)
    }
    fitInspector(false)
    return
  }
  size()
  if (flight.film) director.origin = null
  follow()
}
// Orientation changes can update the responsive layout after the window event.
// Use the canvas's final CSS dimensions for both rendering and picking.
let resizeFrame
function scheduleResize() {
  cancelAnimationFrame(resizeFrame)
  resizeFrame = requestAnimationFrame(resizeView)
}
window.addEventListener('resize', scheduleResize)
new ResizeObserver(scheduleResize).observe(canvas)
window.addEventListener('keydown', (e) => {
  if (dialog.open || e.target.matches('input,select') || gizmo.dragging) return
  const k = e.key.toLowerCase()
  if (flight) {
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
      if (k === 'e') switchEngine(1)
      if (k === 'w') device('wind')
      if (e.shiftKey && /^Digit[1-9]$/.test(e.code)) {
        switchEngine(Number(e.code.slice(-1)))
        return
      }
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && (k === 'b' || k === 'p'))
      device(k === 'b' ? 'burner' : 'chute')
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && /^[1-9]$/.test(k)) fireRocket(Number(k))
    if (k === ' ' && !flight.done) {
      e.preventDefault()
      $('#pause').click()
    }
    if (k === 'escape') workshop()
    return
  }
  if (e.ctrlKey || e.metaKey) {
    if (k === 'g') {
      e.preventDefault()
      if (e.shiftKey) $('#ungroup')?.click()
      else if (picking) $('#join').click()
      else startPicking()
    }
    if (k === 'z' || k === 'y') {
      e.preventDefault()
      $(k === 'y' || e.shiftKey ? '#redo' : '#undo').click()
    }
    return
  }
  if (k === 'escape') select(picking ? selection : -1)
  if (k === 'enter' && picking && !e.target.matches('button')) {
    e.preventDefault()
    $('#join').click()
  }
  const id = {
    g: 'translate',
    r: 'rotate',
    d: e.shiftKey ? 'mirror' : 'copy',
    delete: 'remove',
    backspace: 'remove',
    f: 'focus',
    m: 'mass',
  }[k]
  if (id) $('#' + id)?.click()
})
env.markers(db.log)
env.remember(db.log)
options()
rebuild()
center()
soundBtn()
function readShareLink() {
  if (flight || !location.hash.startsWith('#build=')) return
  const code = location.hash.slice(7)
  window.history.replaceState(null, '', location.href.split('#')[0])
  importBuild(code)
}
window.addEventListener('hashchange', readShareLink)
readShareLink()
let previous = performance.now(),
  lastPreview = 0
function animate(now) {
  requestAnimationFrame(animate)
  const dt = Math.min(0.15, (now - previous) / 1000)
  previous = now
  if (dialog.open) {
    if (now - lastPreview > 50) {
      lastPreview = now
      for (const { obj, ctx } of previews) {
        const b = ctx.canvas.getBoundingClientRect()
        if (b.bottom < 0 || b.top > canvas.clientHeight || !obj.children.length) continue
        ctx.clearRect(0, 0, 420, 264)
        ctx.drawImage(preview(obj, now * 0.00049, true), 0, 0)
      }
    }
    sounds()
    return
  }
  if (flight && !paused && !flight.done) {
    director.advance(dt, speed)
    if (flight.done) {
      director.acc = 0
      land()
    }
    follow()
  } else if (flight?.done && director.settle(dt)) follow()
  if (flight?.film && !paused) grain(now)
  sounds()
  env.update(camera, now / 1000, craft.position, director?.establishing)
  if (isParis(flight?.course)) paris.update(camera, craft.position, flight, director.time, dt)
  renderer.render(scene, camera)
  positionLabels(camera, !!director?.intro || !!flight?.done)
  const site = !flight && isSolo() && mountsOnPilot[build.parts[selection]?.mount || $('#attach').value]
  const socket = $('#socket')
  socket.hidden = !site
  if (site) {
    const point = aircraft.localToWorld(new V(...site.point)).project(camera)
    socket.style.left = (1 + point.x) * 50 + '%'
    socket.style.top = (1 - point.y) * 50 + '%'
  }
}
requestAnimationFrame(animate)
