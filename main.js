import './style.css'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import {
  createIcons,
  Hammer,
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
import { assemble, model, V } from './models.js'
import { presets, Flight, catalog, mounts, properties, DT, H, RAD, rotation } from './physics.js'
import { world } from './world.js'
import { Axis3d, Crosshair } from 'lucide'
const $ = (q) => document.querySelector(q),
  all = (q) => Array.from(document.querySelectorAll(q))
const icons = () =>
  createIcons({
    icons: {
      Axis3d,
      Crosshair,
      Hammer,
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
const key = 'flying-contraptions-v1',
  initial = { builds: [], log: [], current: 'p0', sound: true, count: 0 }
const newId = () =>
  crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
let db = initial
try {
  db = JSON.parse(localStorage.getItem(key)) || initial
} catch {
  toast('Local saves are unavailable')
}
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
let build = copy(lookup(db.current) || library[0]),
  selection = -1,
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
const gizmo = new TransformControls(camera, canvas),
  orbit = new OrbitControls(camera, canvas)
scene.add(gizmo.getHelper())
gizmo.setSize(0.79)
gizmo.setTranslationSnap(0.05)
gizmo.setRotationSnap(RAD * 2.5)
orbit.enablePan = false
orbit.maxPolarAngle = Math.PI * 0.497
orbit.minDistance = 3
orbit.maxDistance = 65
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
  forceColors = { Lift: '#46ffe2', Drag: '#ff936a', Thrust: '#ffdd54', Weight: '#f9faff' }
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
  const w = innerWidth,
    h = innerHeight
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
  const w = innerWidth,
    h = innerHeight,
    mobile = w <= 660
  const avail = w - (mobile || $('#parts').hidden ? 0 : $('#parts').getBoundingClientRect().right)
  const d = Math.max(14.38, (16.6 * h) / avail)
  orbit.target.set(-0.38, H + 1.72, 0)
  camera.position.set(0.587, 0.227, 0.81).normalize().multiplyScalar(d).add(orbit.target)
  orbit.update()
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
  previewCam.position.copy(center).addScaledVector(dir, 26)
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
    (el) => (el.hidden = category !== 'All parts' && catalog[el.dataset.id][4] !== category),
  )
}
for (const [id, [label, mass]] of Object.entries(catalog)) {
  const part = model({ id, p: [0, 0, 0], r: [0, 0, 0] })
  if (id === 'prop') part.rotation.x = -1.15
  const img = preview(
    part,
    { wing: 1.12, short: 1.12, tail: 1.13, struts: 1.14, wheels: 1.09, engine: 0.97, prop: 0.89 }[id] ??
      0.58,
  ).toDataURL()
  const el = document.createElement('button')
  el.className = 'part'
  el.dataset.id = id
  el.title = 'Add ' + label.toLowerCase() + ' · ' + mass + ' kg'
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
  if (build.type || db.log.some((f) => f.id === build.id)) {
    const { name, parts } = build
    build = {
      name: name.replace(/ Mk [0-9]+$/, '').slice(0, 26) + ' Mk ' + ++db.count,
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
  build = copy(b)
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
function fresh() {
  const b = { name: 'Prototype ' + ++db.count, parts: [], id: newId() }
  db.builds.unshift(copy(b))
  openBuild(b)
  toast('Choose a part to start building')
}
function addPart(id, pos) {
  edit(() => {
    const p = copy(mounts[id])
    if (pos) p.p = pos
    else if (!build.parts.length) p.p = [0, 0, 0]
    else if (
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
      build.parts.splice(selection, 1)
      selection = -1
    })
}
function duplicate() {
  if (selection >= 0)
    edit(() => {
      const p = copy(build.parts[selection])
      p.p[1] += 0.55
      selection = build.parts.push(p) - 1
    })
}
const toolList = [
  ['undo', 'undo-2', 'Undo (Ctrl+Z)', () => history(undo, redo)],
  ['redo', 'redo-2', 'Redo (Ctrl+Y)', () => history(redo, undo)],
  null,
  ['translate', 'move-3d', 'Move (G)', () => tool('translate')],
  ['rotate', 'rotate-3d', 'Rotate (R)', () => tool('rotate')],
  ['copy', 'copy', 'Duplicate (D)', duplicate],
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
  const { mass, area, com, power } = properties(build.parts)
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
  ]
    .map(([i, n, v]) => '<div>' + icon(i) + n + '<b>' + v + '</b></div>')
    .join('')
  $('#best').textContent = metres(best())
  $('#name span').textContent = build.name
  $('#launch').disabled = !build.parts.length
  $('#undo').disabled = !undo.length
  $('#redo').disabled = !redo.length
}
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
  stats()
  select(selection)
}
function select(i) {
  selection = i
  gizmo.detach()
  aircraft.children.forEach((m) => (m.material = normal(m)))
  function normal(m) {
    return m.userData.normal || m.material
  }
  const p = build.parts[i],
    el = $('#inspector')
  $('#copy').disabled = $('#remove').disabled = !p
  $('#translate').classList.toggle('active', mode === 'translate')
  $('#rotate').classList.toggle('active', mode === 'rotate')
  el.hidden = !p
  $('#stats').hidden = !!p
  if (p) {
    const m = aircraft.children[i]
    m.userData.normal = m.material
    if (!m.userData.highlight) {
      m.userData.highlight = m.material.clone()
      m.userData.highlight.emissive.setHex(0x674000)
    }
    m.material = m.userData.highlight
    gizmo.setMode(mode)
    gizmo.attach(m)
    const [label, mass] = catalog[p.id]
    el.innerHTML =
      '<div class="heading"><h3>' +
      label +
      '</h3>' +
      btn('deselect', 'x', 'Deselect') +
      '</div><span class="cap">' +
      mass +
      ' kg · ' +
      (mode === 'translate' ? 'Position (m)' : 'Rotation (°)') +
      '</span><div class="inputs"></div><p>Drag the ' +
      (mode === 'translate' ? 'arrows' : 'rings') +
      ' or enter values. All parts are rigidly joined.</p>'
    $('#deselect').onclick = () => select(-1)
    const move = mode === 'translate',
      values = move ? p.p : p.r
    values.forEach((v, j) => {
      const label = document.createElement('label')
      label.innerHTML =
        (move ? ['X', 'Y', 'Z'] : ['Roll', 'Yaw', 'Pitch'])[j] +
        '<input type="number" step="' +
        (move ? 0.05 : 1) +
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
        edit(() => (values[j] = T.MathUtils.clamp(n, -limit, limit)))
      }
      $('.inputs').append(label)
    })
  }
  icons()
}
let before
gizmo.addEventListener('dragging-changed', (e) => {
  orbit.enabled = !e.value
  if (e.value) {
    before = copy(build.parts)
    return
  }
  if (!before || selection < 0) return
  const p = build.parts[selection],
    obj = gizmo.object
  if (mode === 'translate')
    p.p = obj.position.toArray().map((n) => +T.MathUtils.clamp(n, -12, 12).toFixed(3))
  else {
    const q = obj.quaternion.clone()
    if (p.id === 'prop') q.multiply(new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), 1.06))
    p.r = new T.Euler()
      .setFromQuaternion(q, 'YXZ')
      .toArray()
      .slice(0, 3)
      .map((n) => +(n / RAD).toFixed(3))
  }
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
    { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 },
    camera,
  )
}
let click
canvas.addEventListener(
  'pointerdown',
  (e) => (click = gizmo.dragging || e.button !== 0 ? null : [e.clientX, e.clientY]),
)
canvas.addEventListener('pointerup', (e) => {
  if (!click || flight || Math.hypot(click[0] - e.clientX, click[1] - e.clientY) > 5) return
  cast(e)
  const hit = ray.intersectObjects(aircraft.children, false)[0]
  select(hit ? aircraft.children.indexOf(hit.object) : -1)
})
function fold(hidden) {
  $('#parts').hidden = hidden
  $('#expand').hidden = !hidden
  center()
}
$('#fold').onclick = () => fold(true)
$('#expand').onclick = () => fold(false)
$('#new').onclick = fresh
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
    if (b.type) {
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
  if (b.archived && b.id === build.id) openBuild(library[0])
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
  tab = which
  const tabs = ['All', 'My builds', 'Favorites', 'Premade', 'Archive']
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
  $('#create').onclick = fresh
  all('.tabs button').forEach((b) => (b.onclick = () => hangar(b.textContent)))
  const list = [...db.builds, ...library].filter((b) =>
    tab === 'Archive'
      ? b.archived
      : !b.archived &&
        (tab === 'All' || (tab === 'Premade' ? b.type : tab === 'Favorites' ? b.fav : !b.type)),
  )
  if (!list.length)
    $('.hgrid').innerHTML =
      '<p>' +
      {
        Favorites: 'Star a design to keep it here.',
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
      (b.type || b.parts.length + ' parts') +
      '</span>' +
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
                escape(lookup(f.id)?.name || f.name) +
                '</td><td>' +
                f.time.toFixed(1) +
                ' s</td><td>' +
                (f.distance === best() ? icon('trophy') + ' ' : '') +
                metres(f.distance) +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table>'
      : '<p>Your first launch will start the flight log. Each landing leaves a flat target on the water.</p>',
  )
}
$('#help').onclick = () =>
  modal(
    'How to fly',
    'circle-help',
    `
<p><b>1 · Choose a machine.</b> Open a premade design in the Hangar, modify this biplane or start a new build. Edits save automatically in this browser.</p>
<p><b>2 · Fit the parts.</b> Click to add at a standard mount or drag a part onto the center plane. Select any part, then use Move (G) or Rotate (R). Drag the colored handles or type exact values. D duplicates, Delete removes, F resets the view.</p>
<p><b>3 · Balance the aircraft.</b> Use the crosshair (M) to see the center of mass and check powered propellers. All parts act as one rigid body, even across gaps. X points forward, Y up and Z across the wings. Start with the wings slightly behind the center of mass and a level tailplane. Mount a propeller 0.56 m ahead of an aligned engine for 18 seconds of power.</p>
<p><b>4 · Launch.</b> Every design gets a 4 m/s push from the 120 m cliff. Watch it fly hands-free, toggle Forces, change camera or fast-forward. Straight-line horizontal distance to first contact counts. Edit after flight to save a new version.</p>`,
    true,
  )
$('#hangar').onclick = () => hangar()
$('#log').onclick = $('#record').onclick = log
$('#shop').onclick = () => {
  if (flight) workshop()
  else {
    select(-1)
    center()
  }
}

let ctx, hum, gain, noise, wind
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
  if (!ctx) return
  const playing = db.sound && flight && !paused && !flight.done && !dialog.open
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
  save()
}
let elapsed = 0
function launch() {
  if (!build.parts.length) return
  audio()
  select(-1)
  orbit.enabled = false
  flight = new Flight(build.parts)
  balance.visible = false
  $('#edit').hidden = true
  $('#flight').hidden = false
  $('#play').hidden = false
  $('#result').hidden = true
  $('#toast').hidden = true
  paused = false
  elapsed = 0
  speed = 1
  view = 0
  $('#speed').textContent = '1×'
  $('#pause').title = 'Pause'
  $('#pause').innerHTML = icon('pause')
  aircraft.position.copy(flight.com).negate()
  size()
  follow(1, true)
  icons()
}
function workshop() {
  flight = null
  vectors.visible = false
  orbit.enabled = true
  $('#edit').hidden = false
  $('#flight').hidden = true
  rebuild()
  center()
}
function follow(dt, instant = false) {
  const f = flight
  craft.position.copy(f.pos)
  craft.position.x += 6
  craft.quaternion.copy(f.q)
  for (let i = 0; i < build.parts.length; i++) {
    const p = build.parts[i]
    if (f.drivenProps.has(i))
      aircraft.children[i].quaternion
        .copy(rotation(p))
        .multiply(new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), -1.06 - Math.min(f.time, 18) * 86))
  }
  const offset = [
    [-8, 4, 16],
    [-16, 5, 1],
    [0, 20, 0.1],
    [7, 2.6, 12],
  ][view]
  const target = craft.position.clone()
  const desired = target.clone().addScaledVector(new V(...offset), Math.max(1, 1.35 / camera.aspect))
  if (f.done) desired.y = Math.max(desired.y, target.y + 6)
  camera.position.lerp(desired, instant ? 1 : 1 - Math.exp(-dt * 7 * speed))
  camera.lookAt(target)
  displayForces()
  $('#gauges').innerHTML = [
    ['Distance', metres(f.distance)],
    ['Altitude', metres(f.done ? 0 : f.pos.y)],
    ['Speed', f.vel.length().toFixed(1) + ' m/s'],
    ['Time', f.time.toFixed(1) + ' s'],
  ]
    .map(([n, v]) => '<div><span class="cap">' + n + '</span><b>' + v + '</b></div>')
    .join('')
}
function land() {
  const f = flight,
    record = f.distance > best()
  db.log.unshift({
    id: build.id,
    name: build.name,
    time: f.time,
    x: f.pos.x,
    z: f.pos.z,
    distance: f.distance,
  })
  save()
  env.markers(db.log)
  $('#best').textContent = metres(best())
  $('#play').hidden = true
  $('#result').hidden = false
  $('#result').innerHTML =
    '<div class="accent">' +
    (record ? icon('trophy') + ' New personal record!' : 'Flight complete') +
    '</div><h1>' +
    metres(f.distance) +
    '</h1><span>' +
    escape(build.name) +
    ' · ' +
    f.time.toFixed(1) +
    ' s airborne</span><div class="actions"><button id="again" class="secondary">' +
    icon('rotate-ccw') +
    'Retry</button><button id="return" class="primary">' +
    icon('hammer') +
    'Workshop</button></div>'
  $('#again').onclick = launch
  $('#return').onclick = workshop
  icons()
}
$('#launch').onclick = launch
$('#back').onclick = workshop
$('#pause').onclick = () => {
  paused = !paused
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
  follow(0, true)
}
onresize = () => (flight ? size() : center())
window.addEventListener('keydown', (e) => {
  if (dialog.open || e.target.matches('input,select') || gizmo.dragging) return
  const k = e.key.toLowerCase()
  if (flight) {
    if (k === ' ' && !flight.done) {
      e.preventDefault()
      $('#pause').click()
    }
    if (k === 'escape') workshop()
    return
  }
  if (e.ctrlKey || e.metaKey) {
    if (k === 'z' || k === 'y') {
      e.preventDefault()
      $(k === 'y' || e.shiftKey ? '#redo' : '#undo').click()
    }
    return
  }
  if (k === 'escape') select(-1)
  const id = {
    g: 'translate',
    r: 'rotate',
    d: 'copy',
    delete: 'remove',
    backspace: 'remove',
    f: 'focus',
    m: 'mass',
  }[k]
  if (id) $('#' + id).click()
})
env.markers(db.log)
rebuild()
center()
soundBtn()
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
        if (b.bottom < 0 || b.top > innerHeight || !obj.children.length) continue
        ctx.clearRect(0, 0, 420, 264)
        ctx.drawImage(preview(obj, now * 0.00049, true), 0, 0)
      }
    }
    sounds()
    return
  }
  if (flight && !paused) {
    if (!flight.done) {
      elapsed += dt * speed
      while (elapsed >= DT && !flight.done) {
        flight.step()
        elapsed -= DT
      }
      if (flight.done) land()
    }
    follow(dt)
  }
  sounds()
  env.update(camera, now / 1000, craft.position)
  renderer.render(scene, camera)
}
requestAnimationFrame(animate)
