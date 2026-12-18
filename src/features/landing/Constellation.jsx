import { useEffect, useRef } from 'react'

// A city seen at night: a sphere of points, a few of them green like the
// companies Stage Finder finds. Points near the cursor move aside and link up.
// Night: pale points that add up. Day: graphite points on white, brand green for companies.
const PALETTES = { dark:{ light:'223,231,240', mint:'48,209,88', blend:'lighter' }, light:{ light:'60,60,67', mint:'23,117,56', blend:'source-over' } }
const LINK_RADIUS = 150, LINK_DISTANCE = 52, PUSH = 28

export default function Constellation() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    let palette = scheme.matches ? PALETTES.dark : PALETTES.light
    const recolor = () => { palette = scheme.matches ? PALETTES.dark : PALETTES.light; if (still) draw() }
    let width = 0, height = 0, frame = 0, time = 0, fade = still ? 1 : 0, visible = true
    let points = [], stars = []
    const pointer = { x: -9999, y: -9999, tiltX: 0, tiltY: 0, smoothX: 0, smoothY: 0 }

    const build = () => {
      const small = width < 720
      const count = small ? 1500 : 2800
      const golden = Math.PI * (3 - Math.sqrt(5))
      points = Array.from({ length: count }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * golden
        return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, found: Math.random() < 0.035, ox: 0, oy: 0, px: 0, py: 0, depth: 0 }
      })
      stars = Array.from({ length: small ? 60 : 130 }, () => ({ x: Math.random(), y: Math.random(), size: Math.random() * 1.1 + 0.5, alpha: Math.random() * 0.3 + 0.08, ox: 0, oy: 0, px: 0, py: 0, depth: 0.4, found: false }))
    }
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      width = rect.width; height = rect.height
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      build()
      if (still) draw()
    }
    const layout = () => width >= 900
      ? { cx: width * 0.74, cy: height * 0.52, radius: Math.min(height * 0.34, width * 0.21) }
      : { cx: width * 0.5, cy: height * 0.82, radius: Math.min(width * 0.4, height * 0.21) }

    // Points that drift away from the cursor, easing back once it leaves.
    const push = (p, strength) => {
      const dx = p.px - pointer.x, dy = p.py - pointer.y, distance = Math.hypot(dx, dy)
      let tx = 0, ty = 0, near = 0
      if (distance < LINK_RADIUS && distance > 0.01) {
        near = (1 - distance / LINK_RADIUS) ** 2
        tx = (dx / distance) * near * PUSH * strength; ty = (dy / distance) * near * PUSH * strength
      }
      p.ox += (tx - p.ox) * 0.12; p.oy += (ty - p.oy) * 0.12
      p.px += p.ox; p.py += p.oy
      return near
    }

    const draw = () => {
      if (!still) time++
      fade = Math.min(1, fade + 0.02)
      pointer.smoothX += (pointer.tiltX - pointer.smoothX) * 0.04
      pointer.smoothY += (pointer.tiltY - pointer.smoothY) * 0.04
      ctx.clearRect(0, 0, width, height)
      const LIGHT = palette.light, MINT = palette.mint
      ctx.globalCompositeOperation = palette.blend
      const { cx, cy, radius } = layout()
      const turn = time * 0.0014 + pointer.smoothX * 0.7, tilt = -0.32 + pointer.smoothY * 0.45
      const cosY = Math.cos(turn), sinY = Math.sin(turn), cosX = Math.cos(tilt), sinX = Math.sin(tilt)
      const near = []

      ctx.fillStyle = `rgb(${LIGHT})`
      for (const s of stars) {
        s.px = s.x * width; s.py = s.y * height
        const close = push(s, 0.6)
        ctx.globalAlpha = (s.alpha + close * 0.5) * fade
        ctx.fillRect(s.px - s.size / 2, s.py - s.size / 2, s.size, s.size)
        if (close > 0.02) near.push(s)
      }

      const found = []
      for (const p of points) {
        // A slow interference wave over the surface, like the light of a city breathing.
        const wave = 1 + 0.045 * Math.sin(p.x * 5 + time * 0.011) * Math.sin(p.y * 6 - time * 0.008) + 0.02 * Math.sin(p.z * 9 + time * 0.013)
        const x = p.x * wave, y = p.y * wave, z = p.z * wave
        const x1 = x * cosY - z * sinY, z1 = x * sinY + z * cosY
        const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX
        const scale = 3.2 / (3.2 - z2)
        p.depth = (z2 + 1) / 2
        p.px = cx + x1 * radius * scale; p.py = cy + y2 * radius * scale
        const close = push(p, p.depth)
        if (p.found) { found.push(p); continue }
        const size = 0.8 + p.depth * 1.4
        ctx.globalAlpha = Math.min(1, 0.08 + p.depth ** 1.6 * 0.82 + close * 0.8) * fade
        ctx.fillRect(p.px - size / 2, p.py - size / 2, size, size)
        if (close > 0.02 && p.depth > 0.45) near.push(p)
      }

      ctx.fillStyle = `rgb(${MINT})`
      for (const p of found) {
        const size = 1.2 + p.depth * 1.8
        ctx.globalAlpha = (0.15 + p.depth ** 2 * 0.85) * fade
        ctx.beginPath(); ctx.arc(p.px, p.py, size / 2 + 0.4, 0, Math.PI * 2); ctx.fill()
        const dx = p.px - pointer.x, dy = p.py - pointer.y
        if (p.depth > 0.45 && dx * dx + dy * dy < LINK_RADIUS * LINK_RADIUS) near.push(p)
      }

      // The constellation: link points close to the cursor and to each other.
      ctx.lineWidth = 0.6
      const linked = near.slice(0, 90)
      for (let i = 0; i < linked.length; i++) {
        for (let j = i + 1; j < linked.length; j++) {
          const a = linked[i], b = linked[j], distance = Math.hypot(a.px - b.px, a.py - b.py)
          if (distance > LINK_DISTANCE) continue
          const toCursor = Math.hypot((a.px + b.px) / 2 - pointer.x, (a.py + b.py) / 2 - pointer.y)
          ctx.globalAlpha = (1 - distance / LINK_DISTANCE) * Math.max(0, 1 - toCursor / LINK_RADIUS) * 0.55 * fade
          ctx.strokeStyle = `rgb(${a.found || b.found ? MINT : LIGHT})`
          ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }

    const loop = () => {
      frame = requestAnimationFrame(loop)
      if (visible && !document.hidden) draw()
    }
    const move = (event) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left; pointer.y = event.clientY - rect.top
      pointer.tiltX = pointer.x / width - 0.5; pointer.tiltY = pointer.y / height - 0.5
      if (still) draw()
    }
    const leave = () => { pointer.x = pointer.y = -9999; pointer.tiltX = pointer.tiltY = 0 }

    resize()
    const resizer = new ResizeObserver(resize); resizer.observe(canvas)
    const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }); watcher.observe(canvas)
    window.addEventListener('pointermove', move, { passive: true })
    scheme.addEventListener('change', recolor)
    document.documentElement.addEventListener('pointerleave', leave)
    if (!still) frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame); resizer.disconnect(); watcher.disconnect()
      window.removeEventListener('pointermove', move)
      scheme.removeEventListener('change', recolor)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])
  return <canvas ref={ref} className="constellation" aria-hidden="true" />
}
