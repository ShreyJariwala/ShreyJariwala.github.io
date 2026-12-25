import { icon } from './icons.js'
import {
  connect,
  library,
  normalize,
  source,
  thumbnail,
  validate,
} from './library.js'
const $ = (q) => document.querySelector(q)
const dialog = $('dialog'),
  cards = $('#cards'),
  search = $('#search')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const filters = [
  'All ideas',
  'Favorites',
  'YouTube',
  'Instagram',
  'Reddit',
  'Web',
  'Notes',
]
const orders = ['Newest', 'Oldest', 'Title A–Z']
let ideas = [],
  visible = [],
  filter = filters[0],
  topic = '',
  order = 0,
  list = false,
  timer
const palette = [
  ['#e4efe4', '#376044'],
  ['#eae7f9', '#60518e'],
  ['#fbe9da', '#95592c'],
  ['#f7e4ed', '#8a4266'],
  ['#e2eef9', '#395e80'],
  ['#faf0cf', '#795b21'],
]
function tint(s) {
  const n = [
    'Mindset',
    'Productivity',
    'Design',
    'Inspiration',
    'Workspace',
  ].indexOf(s)
  const [bg, fg] =
    palette[
      n >= 0 ? n : Array.from(s).reduce((v, c) => v + c.charCodeAt(0), 0) % 6
    ]
  return 'style="--tint:' + bg + ';--tone:' + fg + '"'
}
function when(created) {
  const minutes = Math.max(0, Math.floor((Date.now() - created) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return minutes + 'm ago'
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago'
  if (minutes < 10080) return Math.floor(minutes / 1440) + 'd ago'
  return new Date(created).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
function cover(x) {
  const thumb = x.photo || thumbnail(x.url)
  let img = ''
  if (x.art != null) {
    img = `<img alt="" class="sheet" src="covers.png" style="--x:${x.art % 2 ? -75 : -25}%;--y:-${((Math.floor(x.art / 2) + 0.5) * 100) / 3}%">`
  } else if (thumb) img = `<img alt="" loading="lazy" src="${esc(thumb)}">`
  return `<div class="cover" ${tint(x.title)}>${icon(source(x.url))}${img}</div>`
}
document.addEventListener(
  'error',
  (e) => {
    if (e.target.matches?.('.cover img')) e.target.remove()
  },
  true,
)
function meta(x) {
  const name = source(x.url)
  return `<div class="meta">${icon(name)}<b>${name}</b><time>${when(x.created)}</time></div>`
}
function tags(x, all = false) {
  return (
    '<div class="tags">' +
    x.tags
      .slice(0, all ? undefined : 3)
      .map((t) => `<button data-tag="${esc(t)}" ${tint(t)}>${esc(t)}</button>`)
      .join('') +
    '</div>'
  )
}
function render() {
  const q = search.value.trim().toLowerCase()
  visible = ideas
    .filter(
      (x) =>
        (filter === filters[0] ||
          (filter === filters[1] ? x.favorite : filter === source(x.url))) &&
        (!topic || x.tags.includes(topic)) &&
        [x.title, x.url, x.note, source(x.url), ...x.tags]
          .join(' ')
          .toLowerCase()
          .includes(q),
    )
    .sort((a, b) =>
      order === 2
        ? a.title.localeCompare(b.title)
        : order === 1
          ? a.created - b.created
          : b.created - a.created,
    )
  $('#count').textContent = visible.length
  $('#random').disabled = !visible.length
  $('#sort span').textContent = orders[order]
  $('#grid').setAttribute('aria-pressed', !list)
  $('#list').setAttribute('aria-pressed', list)
  cards.classList.toggle('list', list)
  for (const btn of $('nav').children)
    btn.setAttribute('aria-pressed', btn.dataset.filter === filter)
  $('#topics').innerHTML = topic
    ? `<button id="clearTopic">${esc(topic)} ${icon('close')}</button>`
    : ''
  cards.innerHTML =
    visible
      .map(
        (x) => `<article data-id="${x.id}">
  ${cover(x)}
  <div class="copy">${meta(x)}
   <h3><button data-view><span>${esc(x.title)}</span></button></h3>
   <p>${esc(x.note || x.url)}</p>${tags(x)}
  </div>
  <button class="star" aria-label="Favorite ${esc(x.title)}" aria-pressed="${!!x.favorite}">${icon('star')}</button>
 </article>`,
      )
      .join('') ||
    `<div class="empty"><h2>${ideas.length ? 'No matches' : 'What caught your eye?'}</h2>
 <button id="reset" class="secondary">${ideas.length ? 'Clear filters' : 'Add your first idea'}</button></div>`
  $('footer').innerHTML = ideas.some((x) => x.sample)
    ? 'Includes sample ideas. <button id="remove">Remove samples</button>'
    : ''
}
function reset() {
  filter = filters[0]
  topic = ''
  search.value = ''
  order = 0
  $('header').classList.remove('active')
  $('nav').scrollLeft = 0
  scrollTo(0, 0)
  render()
}
function toast(message) {
  clearTimeout(timer)
  $('#toast').textContent = message
  timer = setTimeout(() => ($('#toast').textContent = ''), 3200)
}
async function change(put, remove) {
  try {
    ideas = await library(put, remove)
    render()
    return true
  } catch {
    alert('Could not save changes. Check device storage and try again.')
    return false
  }
}
function show(title, html) {
  dialog.innerHTML =
    `<div class="row"><h2 id="heading">${title}</h2><button aria-label="Close" id="close">${icon('close')}</button></div>` +
    html
  dialog.setAttribute('aria-labelledby', 'heading')
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('#close').onclick = () => dialog.close()
}
function detail(x, shuffle = false) {
  show(
    x.sample ? 'Sample idea' : 'Idea',
    `${cover(x)}${meta(x)}<h2>${esc(x.title)}</h2><p>${esc(x.note)}</p>${tags(x, true)}
 ${x.url ? `<p><small>${esc(x.url)}</small></p>` : ''}
 <div class="actions"><button id="edit" class="secondary">Edit</button>
 ${shuffle && visible.length > 1 ? '<button class="secondary" id="again">' + icon('shuffle') + 'Next</button>' : ''}
 ${x.url ? `<a class="primary" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Open link ${icon('open')}</a>` : ''}</div>`,
  )
  $('#edit').onclick = () => edit(x)
  if ($('#again')) $('#again').onclick = () => random(x)
}
function random(skip) {
  const options = visible.filter((x) => x !== skip)
  if (options.length)
    detail(options[Math.floor(Math.random() * options.length)], true)
}
function edit(x = {}) {
  show(
    x.id ? 'Edit idea' : 'New idea',
    `<form>
 <label>Link<input id="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="Paste a link or leave blank for a note"></label>
 <label>Title<input id="title" placeholder="Give your idea a name"></label>
 <label>What stood out?<textarea id="note" rows="4" placeholder="A takeaway, quote or thought…"></textarea></label>
 <label>Tags<input id="labels" placeholder="Design, books, habits"></label>
 <input type="file" id="photo" accept="image/*" hidden>
 <button type="button" id="attach" class="option">Choose a cover photo ＋</button>
 <div class="actions">${x.id ? '<button type="button" class="danger" id="delete">Delete</button>' : ''}
 <button class="primary" type="submit">Save idea</button></div></form>`,
  )
  for (const id of ['url', 'title', 'note']) $('#' + id).value = x[id] || ''
  $('#labels').value = (x.tags || []).join(', ')
  let photo = x.photo,
    art = x.art
  const attach = $('#attach'),
    file = $('#photo'),
    form = $('form')
  const status = () =>
    (attach.textContent =
      photo || art != null ? 'Remove cover ×' : 'Choose a cover photo ＋')
  status()
  attach.onclick = () => {
    if (photo || art != null) {
      photo = null
      art = null
      file.value = ''
      status()
    } else file.click()
  }
  file.onchange = async () => {
    if (!file.files.length) return
    const img = new Image()
    img.src = URL.createObjectURL(file.files[0])
    attach.disabled = form.querySelector('[type=submit]').disabled = true
    try {
      await img.decode()
      const canvas = document.createElement('canvas'),
        scale = Math.min(1, 960 / Math.max(img.width, img.height))
      canvas.width = img.width * scale
      canvas.height = img.height * scale
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      photo = canvas.toDataURL('image/jpeg', 0.82)
      status()
    } catch {
      alert('This photo could not be opened. Try a JPEG or PNG.')
    } finally {
      URL.revokeObjectURL(img.src)
      attach.disabled = form.querySelector('[type=submit]').disabled = false
    }
  }
  if (x.id)
    $('#delete').onclick = async () => {
      if (confirm('Delete this idea?') && (await change([], [x.id]))) {
        dialog.close()
        toast('Idea deleted')
      }
    }
  form.onsubmit = async (e) => {
    e.preventDefault()
    let url
    try {
      url = normalize($('#url').value)
    } catch {
      alert('Enter a valid web link or leave it blank.')
      return
    }
    const note = $('#note').value.trim()
    const title =
      $('#title').value.trim() ||
      (url ? new URL(url).hostname.replace(/^www\./, '') : note.slice(0, 65))
    if (!title) {
      alert('Add a link, title or thought first.')
      return
    }
    const duplicate = url && ideas.find((y) => y.url === url && y.id !== x.id)
    if (
      duplicate &&
      !confirm('Already saved as “' + duplicate.title + '”. Save another copy?')
    )
      return
    const tags = [
      ...new Set(
        $('#labels')
          .value.split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ]
    const item = {
      id: x.id || crypto.randomUUID(),
      created: x.created || Date.now(),
      favorite: !!x.favorite,
      title,
      note,
      tags,
      url,
      photo,
      art,
    }
    if (await change([item])) {
      dialog.close()
      reset()
      toast('Idea saved')
    }
  }
  if (!x.id) $('#url').focus()
}
function settings() {
  show(
    'Library settings',
    `<p>Ideas are stored in this browser or Home Screen app. Export a backup before switching devices or clearing website data.</p>
 <button class="option" id="export">Export backup ↓</button>
 <button class="option" id="restore">Import backup ↑</button>
 <input type="file" id="backup" accept=".json,application/json" hidden>
 ${ideas.some((x) => x.sample) ? '<button class="option" id="removeSettings">Remove sample ideas</button>' : ''}
 <h2>On your iPhone</h2>
 <p>In Safari, tap Share → Add to Home Screen. Open Kindling from its icon before saving ideas.</p>
 <p>Copy a link from any app, then tap Add idea and paste. YouTube thumbnails load from YouTube. For other links, choose a photo or screenshot.</p>`,
  )
  $('#export').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, ideas })], {
        type: 'application/json',
      }),
    )
    a.download = 'kindling-' + new Date().toISOString().slice(0, 10) + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  }
  $('#restore').onclick = () => $('#backup').click()
  $('#backup').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (
        data.version !== 1 ||
        !Array.isArray(data.ideas) ||
        !data.ideas.every(validate)
      )
        throw Error()
      const newIdeas = data.ideas.filter(
        (x) => !ideas.some((y) => y.id === x.id),
      )
      if (await change(newIdeas)) {
        dialog.close()
        reset()
        toast(newIdeas.length + ' imported · existing ideas kept')
      }
    } catch {
      alert('Choose a valid Kindling backup file.')
    }
  }
}
document
  .querySelectorAll('[data-icon]')
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
$('nav').innerHTML = filters
  .map(
    (name, i) =>
      `<button data-filter="${name}">${i ? icon(i === 1 ? 'star' : name) : ''}${name}</button>`,
  )
  .join('')
$('nav').onclick = (e) => {
  const btn = e.target.closest('button')
  if (btn) {
    filter = btn.dataset.filter
    render()
    btn.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}
$('#home').onclick = reset
$('#find').onclick = () => {
  if ($('header').classList.toggle('active')) search.focus()
  else {
    search.value = ''
    render()
  }
}
search.oninput = render
$('#grid').onclick = () => {
  list = false
  render()
}
$('#list').onclick = () => {
  list = true
  render()
}
$('#settings').onclick = settings
$('#sort').onclick = () => {
  show(
    'Sort ideas',
    orders
      .map(
        (s, i) =>
          `<button class="option" data-order="${i}">${s}${order === i ? ' ✓' : ''}</button>`,
      )
      .join(''),
  )
  dialog.querySelectorAll('[data-order]').forEach(
    (btn) =>
      (btn.onclick = () => {
        order = Number(btn.dataset.order)
        dialog.close()
        render()
      }),
  )
}
$('#add').onclick = () => edit()
$('#random').onclick = () => random()
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('button')
  if (!btn) return
  if (
    (btn.id === 'remove' || btn.id === 'removeSettings') &&
    confirm('Remove all sample ideas? Your saved ideas will stay.')
  ) {
    if (
      await change(
        [],
        ideas.filter((x) => x.sample).map((x) => x.id),
      )
    ) {
      dialog.close()
      reset()
    }
  }
  if (btn.id === 'reset') {
    if (ideas.length) reset()
    else edit()
  }
  if (btn.id === 'clearTopic') {
    topic = ''
    render()
  }
  if (btn.dataset.tag) {
    dialog.close()
    reset()
    topic = btn.dataset.tag
    render()
  }
  const card = btn.closest('article')
  if (card) {
    const x = ideas.find((x) => x.id === card.dataset.id)
    if (btn.classList.contains('star'))
      await change([{ ...x, favorite: !x.favorite }])
    else if (btn.hasAttribute('data-view')) detail(x)
  }
})
try {
  await connect()
  await change()
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !dialog.open) change()
  })
} catch {
  alert(
    'Device storage is unavailable. Enable website data and reload Kindling.',
  )
}
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(console.warn)

// A Shortcut can open #save=<URL-encoded link>. Never save without review.
function captureLink() {
  if (!location.hash.startsWith('#save=')) return
  const encoded = location.hash.slice(6)
  history.replaceState(null, '', location.pathname)
  if (dialog.open) return
  try {
    const url = normalize(decodeURIComponent(encoded))
    if (url) edit({ url })
  } catch {
    toast('Copy the link and paste it into Add idea.')
  }
}
window.addEventListener('hashchange', captureLink)
captureLink()
