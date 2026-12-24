(() => {
  'use strict'
  const Audio = window.AudioContext || window.webkitAudioContext
  const button = document.querySelector('#sound')
  if (!Audio) { button.remove(); return }

  const files = new Map(), tracks = new Map()
  let ctx, master, enabled = true, lastGlint = -1
  let current, version = 0, timer, resumePending = false

  // Download the small cues first. No audio request blocks the encrypted album.
  function fetchClip(name) {
    if (!files.has(name)) {
      const job = fetch(name + '.mp3' + (name === 'glint' ? '' : '?v=softstrings2')).then(r => {
        if (!r.ok) throw Error(name)
        return r.arrayBuffer()
      }).catch(() => { files.delete(name); return null })
      files.set(name, job)
    }
    return files.get(name)
  }
  function decode(name) {
    if (!tracks.has(name)) {
      const job = fetchClip(name).then(data => {
        if (!data) throw Error(name)
        files.delete(name)
        return new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail))
      }).catch(() => { tracks.delete(name); return null })
      tracks.set(name, job)
    }
    return tracks.get(name)
  }
  function resume() {
    if (!ctx || document.hidden || ctx.state === 'running' || resumePending) return
    resumePending = true
    ctx.resume().catch(() => {}).finally(() => { resumePending = false })
  }
  function activate() {
    try {
      if (!ctx) {
        ctx = new Audio()
        master = ctx.createGain()
        master.gain.value = 0.88
        master.connect(ctx.destination)
      }
      resume()
      for (const name of ['opening','finale','glint']) decode(name)
    } catch { button.remove() }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx?.suspend().catch(() => {})
    else resume()
  })
  window.addEventListener('pageshow', resume)
  document.addEventListener('click', resume, true)
  button.onclick = () => {
    if (!ctx) return
    enabled = !enabled
    button.setAttribute('aria-pressed', String(enabled))
    button.title = enabled ? '静音' : '开启声音'
    master.gain.setTargetAtTime(enabled ? 0.88 : 0, ctx.currentTime, 0.035)
  }

  function cue(buffer, bus, when, fade, offset=0) {
    const source = ctx.createBufferSource(), level = ctx.createGain()
    source.buffer = buffer
    source.connect(level).connect(bus)
    if (fade) {
      level.gain.setValueAtTime(0, when)
      level.gain.linearRampToValueAtTime(1, when + fade)
    }
    source.onended = () => { source.disconnect(); level.disconnect() }
    source.start(when, offset)
    return {source, level, ends: when + buffer.duration - offset}
  }
  function fadeOut(track, when, duration) {
    track.level.gain.setValueAtTime(1, when)
    track.level.gain.linearRampToValueAtTime(0, when + duration)
  }
  function change(fade) {
    clearTimeout(timer)
    ++version
    const old = current
    if (old) {
      const now = ctx.currentTime
      old.bus.gain.setValueAtTime(1, now)
      old.bus.gain.linearRampToValueAtTime(0, now + fade)
      for (const part of old.parts) part.source.stop(now + fade + 0.03)
    }
    current = {bus: ctx.createGain(), parts: new Set(), id: version}
    current.bus.connect(master)
    return current
  }
  function add(group, buffer, when, fade, offset=0) {
    const part = cue(buffer, group.bus, when, fade, offset)
    group.parts.add(part)
    part.source.addEventListener('ended', () => {
      group.parts.delete(part)
      if (!group.parts.size && group !== current) group.bus.disconnect()
    })
    return part
  }

  // The first two clips share two seconds of the same recording.
  // Subsequent passes crossfade the album alone, leaving the finale for the lake.
  function album(group, buffer, when, fade) {
    if (group !== current) return
    const track = add(group, buffer, when, fade)
    const overlap = 2.6
    function plan() {
      if (group !== current) return
      const remaining = track.ends - ctx.currentTime
      if (remaining > overlap + 0.6) {
        timer = setTimeout(plan, (remaining - overlap - 0.5) * 1000)
        return
      }
      // Avoid beginning another phrase during the last automatic photograph.
      if (typeof auto !== 'undefined' && auto && ((mode === 'photo' && index === 23) || finished)) {
        if (remaining > 0.1) timer = setTimeout(plan, 150)
        else timer = setTimeout(() => album(group, buffer, ctx.currentTime, 1), 1100)
        return
      }
      const cross = Math.max(0.06, Math.min(overlap, remaining))
      const next = Math.max(ctx.currentTime, track.ends - cross)
      fadeOut(track, next, cross)
      album(group, buffer, next, cross)
    }
    plan()
  }
  async function start(skip=false) {
    if (!ctx) return
    const group = change(0.45)
    const body = decode('album')
    const opening = skip ? null : await decode('opening')
    if (group !== current) return
    const first = opening && add(group, opening, ctx.currentTime, 0.15)
    const buffer = await body
    if (group !== current || !buffer) return
    const next = Math.max(ctx.currentTime, first ? first.ends - 2 : 0)
    const fade = first ? Math.max(0.12, first.ends - next) : 0.8
    if (first) fadeOut(first, next, fade)
    album(group, buffer, next, fade)
  }
  async function finish() {
    if (!ctx) return
    const token = version, at = ctx.currentTime
    const buffer = await decode('finale')
    if (token !== version) return
    const group = change(1.65)
    const offset = ctx.currentTime - at
    if (buffer && offset < buffer.duration - 0.5) add(group, buffer, ctx.currentTime, 0.55, offset)
  }
  async function glint() {
    if (!ctx || !enabled || ctx.currentTime - lastGlint < 0.48) return
    const at = lastGlint = ctx.currentTime, token = version
    const buffer = await decode('glint')
    if (buffer && version === token && ctx.currentTime - at < 0.2) cue(buffer, master, ctx.currentTime, 0)
  }
  window.winterSound = {
    preload() { fetchClip('opening'); fetchClip('finale') },
    activate, start, browse: () => start(true), finish, glint
  }
})()
