// 原创量子节点拓扑粒子与数据脉冲网络背景（替代默认主题地球仪）
export interface MeshStats {
  nodes: number
  links: number
  pulses: number
}

interface Node {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  phase: number
  hub: boolean
}

interface Pulse {
  a: number
  b: number
  t: number
  speed: number
  colorIdx: 0 | 1
}

export function createCyberMesh(
  canvas: HTMLCanvasElement,
  opts: {
    reducedMotion?: boolean
    accent?: () => string
    accent2?: () => string
    onStats?: (s: MeshStats) => void
  } = {},
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { destroy() {} }

  let width = 0
  let height = 0
  let dpr = 1
  let raf = 0
  let last = performance.now()
  let statsTimer = 0
  const pointer = { x: -9999, y: -9999, active: false }
  let nodes: Node[] = []
  let pulses: Pulse[] = []

  function hexToRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
    const clean = hex.trim().replace('#', '')
    if (clean.length === 3) {
      return [parseInt(clean[0] + clean[0], 16), parseInt(clean[1] + clean[1], 16), parseInt(clean[2] + clean[2], 16)]
    }
    if (clean.length === 6) {
      const n = parseInt(clean, 16)
      if (!Number.isNaN(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    return fallback
  }

  function initNodes() {
    const area = width * height
    const count = Math.max(26, Math.min(72, Math.round(area / 22000)))
    nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 28,
      vy: (Math.random() - 0.5) * 28,
      r: i % 7 === 0 ? 3.2 : 1.6 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      hub: i % 7 === 0,
    }))
    pulses = []
  }

  function resize() {
    const rect = canvas.getBoundingClientRect()
    width = Math.max(1, rect.width)
    height = Math.max(1, rect.height)
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    initNodes()
  }

  function onPointerMove(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    pointer.x = e.clientX - r.left
    pointer.y = e.clientY - r.top
    pointer.active = true
  }

  function onPointerLeave() {
    pointer.active = false
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now

    const c1 = hexToRgb(opts.accent?.() || '#06b6d4', [6, 182, 212])
    const c2 = hexToRgb(opts.accent2?.() || '#3b82f6', [59, 130, 246])
    const linkDist = Math.min(185, Math.max(120, Math.min(width, height) * 0.24))

    ctx!.clearRect(0, 0, width, height)

    if (!opts.reducedMotion) {
      for (const n of nodes) {
        n.x += n.vx * dt
        n.y += n.vy * dt
        n.phase += dt * 2.2
        if (n.x < 0 || n.x > width) n.vx *= -1
        if (n.y < 0 || n.y > height) n.vy *= -1
        n.x = Math.max(0, Math.min(width, n.x))
        n.y = Math.max(0, Math.min(height, n.y))

        // 鼠标柔和引力微调
        if (pointer.active) {
          const dx = pointer.x - n.x
          const dy = pointer.y - n.y
          const d = Math.hypot(dx, dy)
          if (d > 24 && d < 180) {
            n.x += (dx / d) * dt * 14
            n.y += (dy / d) * dt * 14
          }
        }
      }
    }

    // 绘制拓扑连线并收集活跃链路
    const pairs: [number, number][] = []
    ctx!.lineWidth = 1
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        if (dist > linkDist) continue
        pairs.push([i, j])
        const alpha = (1 - dist / linkDist) * (a.hub || b.hub ? 0.34 : 0.18)
        const rgb = (i + j) % 2 === 0 ? c1 : c2
        ctx!.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`
        ctx!.beginPath()
        ctx!.moveTo(a.x, a.y)
        ctx!.lineTo(b.x, b.y)
        ctx!.stroke()
      }

      // 鼠标磁力连线
      if (pointer.active) {
        const md = Math.hypot(a.x - pointer.x, a.y - pointer.y)
        if (md < linkDist * 1.15) {
          const alpha = (1 - md / (linkDist * 1.15)) * 0.45
          ctx!.strokeStyle = `rgba(${c1[0]},${c1[1]},${c1[2]},${alpha.toFixed(3)})`
          ctx!.beginPath()
          ctx!.moveTo(a.x, a.y)
          ctx!.lineTo(pointer.x, pointer.y)
          ctx!.stroke()
        }
      }
    }

    // 生成与推进数据光脉冲
    if (!opts.reducedMotion) {
      if (pairs.length > 0 && pulses.length < 18 && Math.random() < 0.22) {
        const [a, b] = pairs[(Math.random() * pairs.length) | 0]
        pulses.push({
          a,
          b,
          t: 0,
          speed: 0.75 + Math.random() * 0.9,
          colorIdx: Math.random() > 0.5 ? 0 : 1,
        })
      }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i]
        p.t += p.speed * dt
        if (p.t >= 1) {
          pulses.splice(i, 1)
          continue
        }
        const a = nodes[p.a]
        const b = nodes[p.b]
        if (!a || !b) continue
        const px = a.x + (b.x - a.x) * p.t
        const py = a.y + (b.y - a.y) * p.t
        const rgb = p.colorIdx === 0 ? c1 : c2
        const grad = ctx!.createRadialGradient(px, py, 0, px, py, 8)
        grad.addColorStop(0, `rgba(255,255,255,0.95)`)
        grad.addColorStop(0.35, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.85)`)
        grad.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`)
        ctx!.fillStyle = grad
        ctx!.beginPath()
        ctx!.arc(px, py, 8, 0, Math.PI * 2)
        ctx!.fill()
      }
    }

    // 绘制节点微光核心
    for (const n of nodes) {
      const rgb = n.hub ? c1 : c2
      const glow = 0.55 + Math.sin(n.phase) * 0.25
      if (n.hub) {
        ctx!.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(glow * 0.25).toFixed(3)})`
        ctx!.beginPath()
        ctx!.arc(n.x, n.y, n.r * 3.4, 0, Math.PI * 2)
        ctx!.fill()
      }
      ctx!.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${glow.toFixed(3)})`
      ctx!.beginPath()
      ctx!.arc(n.x, n.y, n.r, 0, Math.PI * 2)
      ctx!.fill()
    }

    if (opts.onStats && now - statsTimer > 450) {
      statsTimer = now
      opts.onStats({ nodes: nodes.length, links: pairs.length, pulses: pulses.length })
    }

    if (!opts.reducedMotion) raf = requestAnimationFrame(frame)
  }

  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerleave', onPointerLeave)
  raf = requestAnimationFrame(frame)

  return {
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
    },
  }
}
