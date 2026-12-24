(() => {
  'use strict'
  const Audio = window.AudioContext || window.webkitAudioContext
  const button = document.querySelector('#sound')
  const tracks = new Map()
  let ctx, master, enabled = true, lastGlint = -1
  let current, version = 0, timer, resumePending = false

  async function preload(assets) {
    if (!Audio) throw Error('audio')
    // Decode the original MP3s at their native rate before the first gesture.
    // The live output context is opened only from the invitation click.
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext
    const decoder = Offline ? new Offline(2, 1, 32000) : new Audio()
    try {
      await Promise.all(['album','opening','finale','glint'].map(async name => {
        const bytes = await assets[name]
        delete assets[name]
        if (!bytes) throw Error('network')
        const buffer = await new Promise((resolve, reject) =>
          decoder.decodeAudioData(bytes, resolve, () => reject(Error('audio'))))
        tracks.set(name, buffer)
      }))
    } finally {
      if (!Offline) decoder.close?.()?.catch(() => {})
    }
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
  function start(skip=false) {
    if (!ctx) return
    const group = change(0.45)
    const now = ctx.currentTime
    const first = !skip && add(group, tracks.get('opening'), now, 0.15)
    const next = first ? first.ends - 2 : now
    if (first) fadeOut(first, next, 2)
    album(group, tracks.get('album'), next, first ? 2 : 0.8)
  }
  function finish() {
    if (!ctx) return
    const group = change(1.65)
    add(group, tracks.get('finale'), ctx.currentTime, 0.55)
  }
  function glint() {
    if (!ctx || !enabled || ctx.currentTime - lastGlint < 0.48) return
    lastGlint = ctx.currentTime
    cue(tracks.get('glint'), master, lastGlint, 0)
  }
  window.winterSound = {preload, activate, start, browse: () => start(true), finish, glint}
})()
