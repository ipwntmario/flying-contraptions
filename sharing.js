import { encodeBuild, decodeBuild, codeLimit, shareURL } from './build-code.js'
import { postcard } from './postcard.js'
const $ = (q) => document.querySelector(q)

export async function share(b, modal, render) {
  modal(
    'Share contraption',
    'share-2',
    `
    <div class="sharing">
      <canvas width="1440" height="850" id="ticket" aria-label="Contraption picture" hidden></canvas>
      <p role="status">Preparing picture…</p>
      <section hidden>
        <label>Build code<input aria-label="Build code" readonly></label>
        <div class="actions">
          <button id="download" class="secondary"><i data-lucide="download"></i>Save picture</button>
          <button id="link" class="secondary"><i data-lucide="link"></i>Copy link</button>
          <button id="copy-code" class="primary"><i data-lucide="copy"></i>Copy code</button>
        </div>
      </section>
    </div>`,
  )
  const panel = $('.sharing'),
    canvas = $('#ticket'),
    message = panel.querySelector('p')
  let code
  try {
    code = await encodeBuild(b)
  } catch {
    message.textContent =
      b.parts.length > 256
        ? 'Share up to 256 parts at once.'
        : 'Could not generate this code. Try a recent browser.'
    return
  }
  if (!panel.isConnected) return
  const input = panel.querySelector('input')
  input.value = code
  input.onclick = () => input.select()
  panel.querySelector('section').hidden = false
  const copyText = async (link) => {
    const value = link ? shareURL + code : code
    try {
      await navigator.clipboard.writeText(value)
      message.textContent = link
        ? 'Link copied. Your friend can review the build before saving.'
        : 'Code copied. Paste it into Import code in the workshop.'
    } catch {
      input.value = value
      input.previousSibling.textContent = link ? 'Build link' : 'Build code'
      input.select()
      message.textContent = 'Copy the selected text using your device’s Copy command.'
    }
  }
  $('#copy-code').onclick = () => copyText(false)
  $('#link').onclick = () => copyText(true)
  const download = $('#download')
  download.disabled = true
  try {
    await Promise.all(
      ['700 42px "Barlow Condensed"', '500 26px "IBM Plex Mono"'].map((font) =>
        document.fonts.load(font),
      ),
    )
    if (!panel.isConnected) return
    const qr = render(b, (model) => postcard(canvas, b, model, code))
    canvas.hidden = false
    message.textContent = qr
      ? 'Scan the picture to open this build, or send a link or code.'
      : 'This build is too large for the QR code. Send the code separately.'
    download.disabled = false
    download.onclick = () => {
      const a = document.createElement('a')
      a.download = b.name.replace(/[^\p{L}\p{N} _-]/gu, '_') + '.png'
      a.href = canvas.toDataURL()
      a.click()
    }
  } catch {
    message.textContent = 'Picture unavailable. You can still copy the code or link.'
  }
}

export function importBuild(initial, modal, accept) {
  modal(
    'Import contraption',
    'clipboard-paste',
    `
    <form class="sharing">
      <p>Paste a build code or link. A new copy will be saved in Hangar → Imported.</p>
      <textarea aria-label="Build code or link" maxlength="${codeLimit}" placeholder="FC1-…" spellcheck="false" required></textarea>
      <p role="status"></p>
      <div class="actions"><button class="primary" disabled>Save &amp; open</button></div>
    </form>`,
    true,
  )
  const form = $('.sharing'),
    field = form.querySelector('textarea'),
    button = form.querySelector('button'),
    status = form.querySelector('[role=status]')
  let design
  field.oninput = async () => {
    const value = field.value
    button.disabled = true
    design = null
    status.textContent = ''
    if (!value.trim()) return
    try {
      const decoded = await decodeBuild(value)
      if (field.value !== value) return
      design = decoded
      const count = design.parts.length
      status.textContent = design.name + ' · ' + count + (count === 1 ? ' part' : ' parts')
      button.disabled = false
    } catch {
      if (field.value === value)
        status.textContent = 'Invalid or incomplete build. Paste the entire FC1 code or share link.'
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    if (design && !button.disabled) accept(design)
  }
  if (initial) {
    field.value = initial
    field.oninput()
  } else field.focus()
}
