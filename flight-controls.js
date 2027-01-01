import { Vector3 } from 'three'
import { ENGINE_SECONDS, ROCKET_SECONDS } from './physics.js'

const fuel = document.querySelector('#fuel')
const bar = document.querySelector('#fuel-bar')
const reading = document.querySelector('#fuel-time')
const panel = document.querySelector('#rockets')
const heat = document.querySelector('#heat')
const clockwork = document.querySelector('#clockwork')
const stamina = document.querySelector('#stamina')
const energy = document.querySelector('#energy')
const springs = document.querySelector('#springs')
const wind = document.querySelector('#wind')
const temperature = document.querySelector('#temperature')
const burner = document.querySelector('#burner')
const deploy = document.querySelector('#deploy')
const engines = document.querySelector('#engines')
const triggers = document.querySelector('#triggers')
const labels = document.querySelector('#rocket-labels')
const view = document.querySelector('#view')
const point = new Vector3()
const remotes = []
const engineTags = new Map()

// The markers are projected from the same meshes used for picking and editing.
// Keep them out of the model bounds and the pointer ray used to move parts.
export function markControls(aircraft, { channels, engines }) {
  labels.replaceChildren()
  remotes.length = 0
  engineTags.clear()
  if (engines.size > 1)
    for (const [index, engine] of engines) {
      const tag = document.createElement('span')
      tag.className = 'engine-tag'
      tag.textContent = 'E' + engine.number
      labels.append(tag)
      engineTags.set(engine.number, { mesh: aircraft.children[index], tag })
    }
  for (const [index, channel] of channels) {
    const tag = document.createElement('span')
    tag.textContent = channel
    labels.append(tag)
    remotes.push({ mesh: aircraft.children[index], channel, tag })
  }
}

export function positionLabels(camera, hidden) {
  labels.hidden = hidden
  if (hidden) return
  const placed = []
  for (const { mesh, tag } of [...remotes, ...engineTags.values()]) {
    point.setFromMatrixPosition(mesh.matrixWorld).project(camera)
    tag.hidden = Math.abs(point.z) > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1
    if (tag.hidden) continue
    const x = ((point.x + 1) * view.clientWidth) / 2,
      y = ((1 - point.y) * view.clientHeight) / 2
    let offset = 35
    while (placed.some((p) => Math.abs(p.x - x) < 28 && Math.abs(p.y - y - offset) < 28)) offset += 29
    placed.push({ x, y: y + offset })
    tag.style.transform = 'translate(' + x + 'px,' + (y + offset) + 'px) translate(-50%, -50%)'
    tag.style.setProperty('--stem', offset + 'px')
  }
}

export function setupControls(flight, fire, switchEngine) {
  engines.hidden = !flight.engines.size
  engines.replaceChildren()
  for (const { number } of flight.engines.values()) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.engine = number
    button.setAttribute('aria-label', 'Engine ' + number)
    button.title =
      'Engine ' + number + (number <= 9 ? ' · Shift + ' + number : '') + (number === 1 ? ' or E' : '')
    if (number <= 9)
      button.setAttribute('aria-keyshortcuts', (number === 1 ? 'E ' : '') + 'Shift+' + number)
    button.innerHTML = '<b>E' + number + '</b> Engine <span></span>'
    button.onclick = () => switchEngine(number)
    engines.append(button)
  }
  panel.scrollTop = 0
  heat.hidden = !flight.envelopes.length
  deploy.hidden = !flight.chutes.size
  clockwork.hidden = !flight.clockwork
  document.querySelector('#devices').hidden =
    heat.hidden && deploy.hidden && engines.hidden && clockwork.hidden
  document.querySelector('#rocket-title').hidden = !remotes.length
  fuel.hidden = !flight.consumers
  fuel.title = 'Seconds remaining with all connected engines and burners running'
  bar.replaceChildren()
  if (flight.consumers) {
    bar.setAttribute('aria-valuemax', flight.fuelCapacity)
    for (let i = 0; i <= flight.tanks; i++) {
      const segment = document.createElement('span')
      const duration = i === 0 ? ENGINE_SECONDS : ENGINE_SECONDS / flight.consumers
      segment.style.flexGrow = duration
      segment.title =
        (i === 0 ? 'Built-in supply' : 'Tank ' + i) + ' · ' + Number(duration.toFixed(1)) + ' s'
      segment.append(document.createElement('i'))
      bar.append(segment)
    }
  }
  triggers.replaceChildren()
  for (const remote of remotes) {
    const { channel } = remote
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.channel = channel
    button.setAttribute('aria-label', 'Fire rocket ' + channel)
    if (channel <= 9) button.setAttribute('aria-keyshortcuts', channel)
    button.innerHTML = '<b>' + channel + '</b><span>Fire</span>'
    button.onclick = () => fire(channel)
    triggers.append(button)
    remote.button = button
  }
  triggers.scrollTop = 0
}

export function updateControls(flight, intro, paused) {
  panel.hidden =
    (!remotes.length && heat.hidden && deploy.hidden && engines.hidden && clockwork.hidden) ||
    !!intro ||
    flight.done
  if (flight.clockwork) {
    const c = flight.clockwork,
      t = flight.time
    stamina.value = c.stamina
    energy.textContent = Math.floor(c.stamina) + '%'
    const seconds = (end) => Math.max(0, end - t).toFixed(1) + ' s'
    springs.textContent = [
      c.fanEnd !== null && 'Fan ' + seconds(c.fanEnd),
      c.wingEnd !== null && 'Wings ' + seconds(c.wingEnd),
    ]
      .filter(Boolean)
      .join(' · ')
    wind.disabled = paused || panel.hidden || !c.canWind(t)
    wind.lastElementChild.textContent =
      t < c.restUntil
        ? 'Rest ' + Math.ceil(c.restUntil - t) + ' s'
        : c.stamina < 10
          ? 'Recovering'
          : c.canWind(t)
            ? 'Wind up'
            : 'Fully wound'
  }
  for (const { number, prop, on } of flight.engines.values()) {
    const button = engines.children[number - 1]
    button.disabled = paused || panel.hidden || prop < 0 || !flight.fuelRemaining
    button.setAttribute('aria-pressed', on)
    button.lastElementChild.textContent =
      prop < 0 ? 'No prop' : !flight.fuelRemaining ? 'Empty' : on ? 'On' : 'Off'
    const marker = engineTags.get(number)
    if (marker) marker.tag.dataset.state = on ? 'on' : 'off'
  }
  if (!heat.hidden) {
    temperature.textContent = Math.round(15 + flight.rise) + ' °C'
    burner.disabled = paused || panel.hidden || !flight.fuelRemaining || !flight.burners.size
    burner.setAttribute('aria-pressed', flight.burnerOn)
    burner.lastElementChild.textContent = !flight.burners.size
      ? 'Unheated'
      : !flight.fuelRemaining
        ? 'Empty'
        : flight.burnerOn
          ? 'Burner on'
          : 'Burner off'
  }
  if (!deploy.hidden) {
    deploy.disabled = paused || panel.hidden || flight.deployedAt !== null
    deploy.lastElementChild.textContent =
      flight.deployedAt === null ? 'Parachute' : flight.inflation() < 1 ? 'Opening…' : 'Open'
  }
  if (flight.consumers) {
    const remaining = flight.fuelRemaining
    const seconds = remaining.toFixed(1)
    bar.setAttribute('aria-valuenow', seconds)
    bar.setAttribute('aria-valuetext', seconds + ' seconds')
    reading.textContent = seconds + ' s'
    fuel.classList.toggle('reserve', remaining < 4)
    let left = remaining
    for (const segment of bar.children) {
      const duration = Number(segment.style.flexGrow)
      segment.firstElementChild.style.transform =
        'scaleX(' + Math.min(1, Math.max(0, left / duration)) + ')'
      left -= duration
    }
  }
  for (const { tag, button, channel } of remotes) {
    const burn = flight.burnRemaining(channel)
    const fired = flight.ignitions.has(channel)
    const state = !fired ? 'ready' : burn > 0 ? 'burning' : 'spent'
    tag.dataset.state = button.dataset.state = state
    button.disabled = fired || paused || panel.hidden
    button.lastElementChild.textContent = !fired ? 'Fire' : burn > 0 ? burn.toFixed(1) + ' s' : 'Spent'
    button.style.setProperty('--burn', (100 * burn) / ROCKET_SECONDS + '%')
  }
}
