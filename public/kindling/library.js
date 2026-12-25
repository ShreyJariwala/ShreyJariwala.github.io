const examples = [
  [
    'The power of a walking meeting',
    'Take the next one-on-one outside. A change of scenery can change the conversation.',
    'https://www.youtube.com/watch?v=iE9HMudybyc',
    ['Mindset', 'Productivity'],
    2,
  ],
  [
    'Bauhaus color studies',
    'Try building a poster with just three shapes, two primary colors and a little texture.',
    'https://www.instagram.com/bauhaus_archiv/',
    ['Design', 'Inspiration'],
    5,
  ],
  [
    'A workspace built for focus',
    'Keep the desk clear, bring in natural light and give everything a place to go.',
    'https://www.reddit.com/r/Workspaces/',
    ['Workspace', 'Productivity'],
    24,
  ],
  [
    'Getting into a flow state',
    'Find a challenge just beyond my current skill level. Block out interruptions for an hour.',
    'https://en.wikipedia.org/wiki/Flow_(psychology)',
    ['Mindset', 'Psychology'],
    48,
  ],
  [
    'Architecture in light and shadow',
    'Look for the negative space between buildings on my next photo walk.',
    'https://www.instagram.com/archdigest/',
    ['Design', 'Photography'],
    72,
  ],
  [
    'A morning without a screen',
    'Leave a notebook by the window and write down one idea before checking my phone.',
    '',
    ['Habits', 'Mindset'],
    120,
  ],
]
function samples() {
  return examples.map(([title, note, url, tags, hours], art) => ({
    id: crypto.randomUUID(),
    created: Date.now() - hours * 3600000,
    title,
    note,
    url,
    tags,
    art,
    sample: true,
    favorite: art === 0 || art === 4,
  }))
}
export function normalize(value) {
  if (!value.trim()) return ''
  const url = new URL(
    /^https?:\/\//i.test(value.trim())
      ? value.trim()
      : 'https://' + value.trim(),
  )
  if (
    !url.hostname.includes('.') ||
    url.username ||
    url.password ||
    !/^https?:$/.test(url.protocol)
  )
    throw Error('Check the web address.')
  return url.href
}
export function source(url) {
  if (!url) return 'Notes'
  const host = new URL(url).hostname
  const is = (domain) => host === domain || host.endsWith('.' + domain)
  if (is('youtube.com') || is('youtu.be') || is('youtube-nocookie.com'))
    return 'YouTube'
  if (is('instagram.com')) return 'Instagram'
  if (is('reddit.com') || is('redd.it')) return 'Reddit'
  return 'Web'
}
export function thumbnail(url) {
  if (source(url) !== 'YouTube') return ''
  const u = new URL(url)
  const id =
    u.searchParams.get('v') || u.pathname.split('/').filter(Boolean).pop()
  return /^[\w-]{11}$/.test(id)
    ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'
    : ''
}
export function validate(x) {
  return (
    x &&
    typeof x.id === 'string' &&
    /^[\da-f-]{36}$/i.test(x.id) &&
    typeof x.title === 'string' &&
    !!x.title.trim() &&
    typeof x.note === 'string' &&
    typeof x.url === 'string' &&
    normalize(x.url) === x.url &&
    Number.isFinite(new Date(x.created).getTime()) &&
    typeof x.created === 'number' &&
    Array.isArray(x.tags) &&
    x.tags.every((s) => typeof s === 'string') &&
    (x.art == null || (Number.isInteger(x.art) && x.art >= 0 && x.art < 6)) &&
    (x.photo == null ||
      /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.photo))
  )
}
let db
export async function connect() {
  db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('kindling-library', 1)
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore('ideas', { keyPath: 'id' })
      samples().forEach((item) => store.add(item))
    }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
}
export function library(put = [], remove = []) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      'ideas',
      put.length || remove.length ? 'readwrite' : 'readonly',
    )
    const store = tx.objectStore('ideas')
    remove.forEach((id) => store.delete(id))
    put.forEach((item) => store.put(item))
    const all = store.getAll()
    tx.oncomplete = () => resolve(all.result)
    tx.onabort = () => reject(tx.error)
  })
}
