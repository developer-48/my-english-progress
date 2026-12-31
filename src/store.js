import { blank, normalizeProgress } from './engine.js'
const key = 'english-v1-'
const head = 'eng1_head'
const parse = (v) => {
  if (!v) return null
  const p = JSON.parse(v)
  if (p.version !== 1 || !p.days || !p.words || !p.custom || !p.runs) throw Error('version')
  return normalizeProgress(p)
}
const operation = (cloud, method, ...args) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('timeout')), 5500)
    cloud[method](...args, (err, value) => {
      clearTimeout(timer)
      if (err || value === false) reject(Error('storage'))
      else resolve(value)
    })
  })
const clone = (v) => JSON.parse(JSON.stringify(v))
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const idOf = (s) => s?._sync?.id || null
const history = (s) => s?._sync?.parents || []
const extendsCopy = (a, b) => idOf(b) && history(a).includes(idOf(b))
const uniqueId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(36)).join('-')
export function portable(s) {
  const { _sync, ...data } = s
  return data
}
function dataOnly(s) {
  const { modified, ...data } = portable(s)
  return data
}
const equivalent = (a, b) => same(dataOnly(a), dataOnly(b))

// Only revisions actually read can be superseded. Time is a display value, not evidence of ancestry.
function revision(data, parents, anchor) {
  const ids = [...new Set([...parents.map(idOf), ...parents.flatMap(history)].filter(Boolean))]
  const bounded = ids.slice(0, 40)
  if (anchor && ids.includes(anchor) && !bounded.includes(anchor)) bounded.push(anchor)
  return {
    ...clone(data),
    modified: Math.max(Date.now(), ...parents.map((p) => p.modified + 1)),
    _sync: { id: uniqueId(), parents: bounded },
  }
}
function frontier(states) {
  const unique = []
  for (const s of states.filter(Boolean)) {
    if (!unique.some((x) => (idOf(x) && idOf(x) === idOf(s)) || (!idOf(x) && !idOf(s) && same(x, s))))
      unique.push(s)
  }
  return unique.filter((s) => !unique.some((x) => x !== s && extendsCopy(x, s)))
}
// Three-way merge for independent preferences. Never guess which of two lesson sessions to lose.
function combine(a, b, base, anchor) {
  if (equivalent(a, b)) return revision(a, [a, b], anchor)
  if (!base) return null
  if (idOf(base) && [a, b].some((s) => !extendsCopy(s, base) && idOf(s) !== idOf(base))) return null
  const prefs = ['theme', 'goal', 'favorites']
  const study = (s) => Object.fromEntries(Object.entries(dataOnly(s)).filter(([k]) => !prefs.includes(k)))
  const left = study(a),
    right = study(b),
    old = study(base)
  if (!same(left, right) && !same(old, left) && !same(old, right)) return null
  const result = clone(same(left, old) ? b : a)
  for (const k of prefs) {
    if (same(a[k], b[k]) || same(base[k], b[k])) result[k] = a[k]
    else if (same(base[k], a[k])) result[k] = b[k]
    else if (k === 'favorites') {
      const kept = base[k].filter((id) => a[k].includes(id) && b[k].includes(id))
      result[k] = [
        ...new Set([
          ...kept,
          ...a[k].filter((id) => !base[k].includes(id)),
          ...b[k].filter((id) => !base[k].includes(id)),
        ]),
      ]
    } else return null
  }
  return revision(result, [a, b], anchor)
}

const manifestPrefix = 'eng2_h_'
const validId = (id) => typeof id === 'string' && /^[a-z0-9-]{4,48}$/.test(id)
function unpack(raw) {
  if (!raw) return null
  const h = JSON.parse(raw)
  if (!Number.isInteger(h.n) || h.n < 1 || h.n > 400) throw Error('head')
  if (h.id ? !validId(h.id) : ![0, 1].includes(h.slot)) throw Error('head')
  return h
}
const partKeys = (h) =>
  Array.from({ length: h.n }, (_, i) => (h.id ? 'eng2_' + h.id + '_' + i : 'eng1_' + h.slot + '_' + i))
async function readBody(cloud, h) {
  const keys = partKeys(h)
  const values = await operation(cloud, 'getItems', keys)
  if (keys.some((k) => !values[k])) throw Error('partial')
  const state = parse(keys.map((k) => values[k]).join(''))
  if (!state || state.modified !== h.time || (h.id && idOf(state) !== h.id)) throw Error('stale')
  return state
}
async function cloudHeads(cloud) {
  // An interrupted write leaves only unreferenced parts. Never accept an incomplete profile.
  if (cloud.getKeys) {
    const keys = (await operation(cloud, 'getKeys')).filter((k) => k.startsWith(manifestPrefix))
    if (keys.length) {
      const raw = await operation(cloud, 'getItems', keys)
      return Promise.all(
        keys.map(async (key) => {
          const h = unpack(raw[key])
          if (!h?.id || key !== manifestPrefix + h.id) throw Error('stale')
          return { key, h, state: await readBody(cloud, h) }
        }),
      )
    }
  }
  const h = unpack(await operation(cloud, 'getItem', head))
  return h ? [{ key: head, h, state: await readBody(cloud, h) }] : []
}
async function readCloud(cloud) {
  try {
    return await cloudHeads(cloud)
  } catch (err) {
    if (!['partial', 'stale'].includes(err.message)) throw err
    return cloudHeads(cloud)
  }
}
async function publish(cloud, value, observed) {
  const id = idOf(value)
  if (!validId(id)) throw Error('invalid revision')
  const parts = JSON.stringify(value).match(/[\s\S]{1,1900}/gu)
  if (parts.length > 400) throw Error('capacity')
  const h = { id, n: parts.length, time: value.modified },
    keys = partKeys(h)
  // Without enumeration it is impossible to discover another writer reliably.
  if (!cloud.getKeys) throw Error('listing unavailable')
  const key = manifestPrefix + id
  if (!observed.some((x) => x.h.id === id)) {
    for (let i = 0; i < keys.length; i++) await operation(cloud, 'setItem', keys[i], parts[i])
    await operation(cloud, 'setItem', key, JSON.stringify(h))
  }
  // A different device can publish at the same instant. Its new key is never on this deletion list.
  if (cloud.removeItems) {
    for (const old of observed) {
      if (old.h.id === id || !old.h.id || !extendsCopy(value, old.state)) continue
      await operation(cloud, 'removeItems', [old.key])
      await operation(cloud, 'removeItems', partKeys(old.h))
    }
  }
}
export async function telegram() {
  if (!location.hash.includes('tgWebApp') && !location.search.includes('tgWebApp') && !window.Telegram)
    return null
  if (!window.Telegram?.WebApp)
    await new Promise((resolve) => {
      const sdk = document.createElement('script')
      sdk.src = 'https://telegram.org/js/telegram-web-app.js?65'
      sdk.onload = sdk.onerror = resolve
      setTimeout(resolve, 4800)
      document.head.append(sdk)
    })
  const tg = window.Telegram?.WebApp
  if (!tg) throw Error('Telegram')
  tg.ready()
  tg.expand()
  return tg
}
export async function openStore(tg, notify, changed = () => {}, storage) {
  let localStorage = storage
  if (!storage)
    try {
      localStorage = globalThis.localStorage
    } catch {}
  const user = tg?.initDataUnsafe?.user?.id
  const localKey = key + (user || 'web')
  const cloud = tg?.isVersionAtLeast?.('6.9') && tg.CloudStorage
  const branch = localKey + ':revision:'
  const checkpoint = localKey + ':cloud'
  const backupKey = localKey + ':recovery'
  let localOK = !!localStorage && (!tg || !!user),
    remoteOK = false,
    initialized = false
  let base = null,
    knownLegacy = null,
    last = null,
    candidates = [],
    backups = []
  let timer,
    busy = null,
    queued = false
  const state = blank()
  function status() {
    notify(
      candidates.length
        ? 'conflict'
        : remoteOK
          ? queued || busy
            ? 'sync'
            : 'cloud'
          : localOK
            ? tg
              ? 'offline'
              : 'local'
            : 'memory',
    )
  }
  function localReads() {
    if (!localOK) return []
    try {
      const keys = []
      for (let i = 0; i < localStorage.length; i++) {
        const name = localStorage.key(i)
        if (name?.startsWith(branch)) keys.push(name)
      }
      const states = keys.map((k) => parse(localStorage.getItem(k))).filter(Boolean)
      if (states.length) return states
      const old = parse(localStorage.getItem(localKey))
      return old ? [old] : []
    } catch {
      localOK = false
      return []
    }
  }
  function writeLocal(value, observed) {
    if (!localOK) return
    try {
      // Add before removing known parents. Independent writers always get different keys.
      if (idOf(value)) localStorage.setItem(branch + idOf(value), JSON.stringify(value))
      localStorage.setItem(localKey, JSON.stringify(value))
      for (const a of observed) if (extendsCopy(value, a)) localStorage.removeItem?.(branch + idOf(a))
    } catch {
      localOK = false
    }
  }
  function recordBase(value) {
    base = clone(value)
    if (localOK)
      try {
        localStorage.setItem(checkpoint, JSON.stringify(base))
      } catch {
        localOK = false
      }
  }
  function setActive(value, observed) {
    const copy = clone(value)
    const different = initialized && (candidates.length > 0 || !equivalent(state, copy))
    for (const k of Object.keys(state)) if (!Object.hasOwn(copy, k)) delete state[k]
    Object.assign(state, copy)
    last = clone(copy)
    candidates = []
    if (copy.modified || idOf(copy)) writeLocal(copy, observed)
    if (different) queueMicrotask(() => changed())
  }
  function reconcile(items, common) {
    const group = frontier(items)
    if (!group.length) return blank()
    let merged = group[0]
    for (const other of group.slice(1)) {
      // A previous single-copy installation may still have the exact last acknowledged state.
      if (common && same(common, other) && (!idOf(common) || extendsCopy(merged, common))) continue
      if (common && same(common, merged) && (!idOf(common) || extendsCopy(other, common))) {
        merged = other
        continue
      }
      const value = combine(merged, other, common, idOf(base))
      if (!value) {
        candidates = group.map(clone)
        // Keep both copies across a reload, even while the network is down.
        if (localOK)
          try {
            for (const c of candidates) if (idOf(c)) localStorage.setItem(branch + idOf(c), JSON.stringify(c))
          } catch {
            localOK = false
          }
        status()
        return null
      }
      merged = value
    }
    return merged
  }
  function localUpdate() {
    if (!localOK) return
    const related = localReads()
    if (candidates.length) {
      // Another tab may already have confirmed a choice. Only follow a decision
      // that includes all revisions displayed in this tab.
      const all = [...candidates, ...related]
      const latest = frontier(all)
      if (latest.length === 1 && candidates.every((c) => extendsCopy(latest[0], c))) {
        try {
          backups = JSON.parse(localStorage.getItem(backupKey) || '[]')
        } catch {}
        setActive(latest[0], all)
        status()
      }
      return
    }
    const all = [last, ...related]
    const next = reconcile(all, idOf(last) ? null : last)
    if (next && !same(last, next)) setActive(next, all)
  }
  function queue() {
    if (!cloud || !remoteOK || candidates.length) {
      status()
      return
    }
    queued = true
    clearTimeout(timer)
    timer = setTimeout(push, 400)
    status()
  }
  function save(force = false) {
    if (candidates.length) return false
    if (!force && equivalent(state, last)) {
      localUpdate()
      return !candidates.length
    }
    const observed = localReads()
    const mine = revision(state, [last], idOf(base))
    const items = [mine, ...observed]
    const value = reconcile(items, last)
    if (!value) return false
    setActive(value, items)
    queue()
    return true
  }
  async function sync() {
    let races = 0
    while (queued && !candidates.length) {
      queued = false
      const entries = await readCloud(cloud)
      const remote = entries.map((e) => e.state)
      knownLegacy = remote.find((x) => !idOf(x))
      const all = [last, ...localReads(), ...remote]
      const value = reconcile(all, base)
      if (!value) return
      if (!same(last, value)) setActive(value, all)
      if (!idOf(value) && !value.modified && remote.length === 0) continue
      if (remote.length === 1 && same(remote[0], value)) {
        recordBase(value)
        continue
      }
      const outgoing = idOf(value) ? value : revision(value, [value], idOf(base))
      if (outgoing !== value) setActive(outgoing, all)
      const common = base
      await publish(cloud, outgoing, entries)
      // A final scan detects a sibling even when both writers observed the same starting revision.
      const after = await readCloud(cloud)
      if (after.length !== 1 || idOf(after[0].state) !== idOf(outgoing)) {
        const check = [last, ...localReads(), ...after.map((e) => e.state)]
        const combined = reconcile(check, common)
        if (!combined) return
        if (!same(last, combined)) setActive(combined, check)
        if (after.length === 1 && same(after[0].state, combined)) recordBase(combined)
        else if (!after.length) throw Error('missing cloud revision')
        else if (++races > 2) throw Error('concurrent writes')
        else queued = true
      } else {
        recordBase(outgoing)
        races = 0
      }
    }
  }
  function push() {
    clearTimeout(timer)
    if (busy) return busy
    if (!cloud || !remoteOK || candidates.length || !queued) return Promise.resolve()
    busy = sync()
      .catch(() => {
        remoteOK = false
        queued = false
      })
      .finally(() => {
        busy = null
        status()
        if (queued && !candidates.length) queue()
      })
    status()
    return busy
  }
  function resolve(index) {
    if (!candidates.length) return false
    localUpdate()
    if (!candidates.length) return true
    if (!candidates[index]) return false
    const choices = candidates
    const value = revision(choices[index], choices, idOf(base))
    const all = choices.concat(localReads())
    const latest = frontier([value, ...all.filter((a) => !choices.some((c) => same(c, a)))])
    if (latest.length !== 1) {
      candidates = frontier(all)
      status()
      return false
    }
    if (localOK) {
      try {
        const recovery = [...choices.filter((_, i) => i !== index), ...backups].slice(0, 5)
        localStorage.setItem(backupKey, JSON.stringify(recovery))
        backups = recovery
      } catch {
        return false
      }
    }
    const legacy = choices.find((c) => !idOf(c) && same(c, knownLegacy))
    if (legacy) recordBase(legacy)
    setActive(value, all)
    queue()
    return true
  }
  async function refresh() {
    localUpdate()
    if (cloud && !candidates.length) {
      remoteOK = true
      queued = true
      await push()
    }
  }
  const local = localReads()
  if (localOK)
    try {
      base = parse(localStorage.getItem(checkpoint))
      backups = JSON.parse(localStorage.getItem(backupKey) || '[]')
    } catch {
      base = null
      backups = []
    }
  let remote = []
  if (cloud)
    try {
      remote = (await readCloud(cloud)).map((e) => e.state)
      remoteOK = true
    } catch {}
  knownLegacy = remote.find((x) => !idOf(x))
  // An untouched first launch is not a competing lesson, even if the initial
  // cloud read failed. A local lesson and a remote lesson still require a choice.
  if (!base && !local.length && !remote.length) base = blank()
  const items = [...local, ...remote, ...(cloud ? localReads() : [])]
  const value = reconcile(items, base)
  if (value) {
    setActive(value, items)
    if (remoteOK && remote.length === 1 && same(remote[0], value)) recordBase(value)
    else if (remoteOK && (value.modified || idOf(value) || remote.length)) {
      queued = true
      push()
    }
  } else {
    last = clone(candidates[0])
    Object.assign(state, clone(last))
  }
  initialized = true
  status()
  function observe(event) {
    if (event.key?.startsWith(branch) && event.newValue) localUpdate()
  }
  globalThis.addEventListener?.('storage', observe)
  return {
    state,
    save,
    push,
    resolve,
    refresh,
    get choices() {
      return candidates
    },
    get recovery() {
      return backups
    },
  }
}
