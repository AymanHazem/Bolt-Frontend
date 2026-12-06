import { useEffect, useRef } from 'react'

interface Star {
  x: number
  y: number
  r: number
  alpha: number
  phase: number
  gold: boolean
}

const BASE_REF_HEIGHT = 560
const HORIZON_Y = Math.round(BASE_REF_HEIGHT * 0.56) // 314px: preserves exact original scale
const REF_PLANE_SPAN = BASE_REF_HEIGHT - HORIZON_Y // 246px: reference perspective unit
const BASE_ROW_DENSITY = 11

/**
 * Full-viewport 60fps Midnight Dark-Blue Synthwave Horizon backdrop.
 * Preserves the exact original 560px horizon/sun/grid scale while extending
 * the perspective rails and moving waves across the full screen height.
 */
export function SynthHorizon() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const stars: Star[] = Array.from({ length: 48 }, (_, idx) => {
      const seed = Math.sin(idx * 127.1 + 311.7) * 43758.5453
      const rx = seed - Math.floor(seed)
      const seed2 = Math.sin(idx * 269.5 + 183.3) * 43758.5453
      const ry = seed2 - Math.floor(seed2)
      return {
        x: rx,
        y: ry * 0.46,
        r: idx % 4 === 0 ? 1.45 : 0.9,
        alpha: 0.25 + (idx % 5) * 0.12,
        phase: idx * 0.7,
        gold: idx % 7 === 0,
      }
    })

    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0
    let wavePhase = 0
    let lastTime = performance.now()
    let isTabVisible = !document.hidden

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(BASE_REF_HEIGHT, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const drawFrame = (now: number) => {
      const horizonY = HORIZON_Y
      const centerX = width * 0.5

      ctx.clearRect(0, 0, width, height)

      // 1. Deep Midnight Dark-Blue sky gradient (anchored to original horizonY)
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 120)
      sky.addColorStop(0, '#040814')
      sky.addColorStop(0.45, '#081530')
      sky.addColorStop(0.78, '#102754')
      sky.addColorStop(1, '#050a18')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, width, height)

      // 2. Subtle Bolt-gold & sapphire edge gleams along left/right sides
      const leftGleam = ctx.createRadialGradient(
        0,
        horizonY * 0.85,
        10,
        0,
        horizonY * 0.85,
        width * 0.38,
      )
      leftGleam.addColorStop(0, 'rgba(255, 208, 59, 0.11)')
      leftGleam.addColorStop(1, 'rgba(5, 10, 24, 0)')
      ctx.fillStyle = leftGleam
      ctx.fillRect(0, 0, width * 0.45, height)

      const rightGleam = ctx.createRadialGradient(
        width,
        horizonY * 0.85,
        10,
        width,
        horizonY * 0.85,
        width * 0.38,
      )
      rightGleam.addColorStop(0, 'rgba(56, 226, 255, 0.12)')
      rightGleam.addColorStop(1, 'rgba(5, 10, 24, 0)')
      ctx.fillStyle = rightGleam
      ctx.fillRect(width * 0.55, 0, width * 0.45, height)

      // 3. Twinkling starfield (anchored to original BASE_REF_HEIGHT band)
      for (const s of stars) {
        const twinkle = 0.62 + 0.38 * Math.sin(now * 0.0014 + s.phase)
        const a = (s.alpha * twinkle).toFixed(3)
        ctx.fillStyle = s.gold ? `rgba(255, 224, 112, ${a})` : `rgba(216, 232, 255, ${a})`
        ctx.beginPath()
        ctx.arc(s.x * width, s.y * BASE_REF_HEIGHT, s.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // 4. Bolt-light sun bloom on horizon (exact same radius & center)
      const sunRadius = Math.min(width * 0.14, 118)
      const sunCenterX = width > 640 ? width * 0.8 : width * 0.82
      const sunCenterY = horizonY - sunRadius * 0.22

      const bloom = ctx.createRadialGradient(
        sunCenterX,
        sunCenterY,
        sunRadius * 0.2,
        sunCenterX,
        sunCenterY,
        sunRadius * 3.1,
      )
      bloom.addColorStop(0, 'rgba(255, 208, 59, 0.26)')
      bloom.addColorStop(0.4, 'rgba(56, 226, 255, 0.14)')
      bloom.addColorStop(1, 'rgba(5, 10, 24, 0)')
      ctx.fillStyle = bloom
      ctx.fillRect(0, 0, width, horizonY + 180)

      // 5. Segmented Bolt-gold sun perched on horizon
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, width, horizonY)
      ctx.clip()

      const sunGrad = ctx.createLinearGradient(
        sunCenterX,
        sunCenterY - sunRadius,
        sunCenterX,
        sunCenterY + sunRadius,
      )
      sunGrad.addColorStop(0, '#fff2a6')
      sunGrad.addColorStop(0.55, '#ffd03b')
      sunGrad.addColorStop(1, '#ff881f')

      ctx.globalAlpha = 0.55
      ctx.fillStyle = sunGrad
      ctx.beginPath()
      ctx.arc(sunCenterX, sunCenterY, sunRadius, 0, Math.PI * 2)
      ctx.fill()

      ctx.globalAlpha = 1
      ctx.fillStyle = '#0d2147'
      const slices = [0.06, 0.2, 0.36, 0.54, 0.72]
      slices.forEach((offset, i) => {
        const y = sunCenterY + sunRadius * offset
        const h = 2.5 + i * 1.4
        ctx.fillRect(sunCenterX - sunRadius - 2, y, sunRadius * 2 + 4, h)
      })
      ctx.restore()

      // 6. Extended perspective grid plane from horizonY all the way down to viewport bottom
      const planeHeight = height - horizonY
      if (planeHeight > 10) {
        const planeGrad = ctx.createLinearGradient(0, horizonY, 0, height)
        planeGrad.addColorStop(0, 'rgba(56, 226, 255, 0.11)')
        planeGrad.addColorStop(0.28, 'rgba(8, 20, 46, 0.78)')
        planeGrad.addColorStop(0.75, 'rgba(5, 10, 24, 0.92)')
        planeGrad.addColorStop(1, '#050a18')
        ctx.fillStyle = planeGrad
        ctx.fillRect(0, horizonY, width, planeHeight)

        // Glowing Bolt-gold & cyan horizon line
        const lineGrad = ctx.createLinearGradient(0, horizonY, width, horizonY)
        lineGrad.addColorStop(0, 'rgba(255, 208, 59, 0.18)')
        lineGrad.addColorStop(0.3, 'rgba(56, 226, 255, 0.42)')
        lineGrad.addColorStop(0.75, 'rgba(255, 208, 59, 0.55)')
        lineGrad.addColorStop(1, 'rgba(56, 226, 255, 0.2)')
        ctx.strokeStyle = lineGrad
        ctx.lineWidth = 1.25
        ctx.beginPath()
        ctx.moveTo(0, horizonY)
        ctx.lineTo(width, horizonY)
        ctx.stroke()

        // Radiating perspective rails: exact same angle at y=560, extended straight to bottom
        const extensionRatio = planeHeight / REF_PLANE_SPAN
        const railCount = 16
        ctx.lineWidth = 1
        for (let i = -railCount; i <= railCount; i++) {
          const spread = i / railCount
          const topX = centerX + spread * 24
          const refBottomX = centerX + spread * width * 1.45
          const extendedBottomX = topX + (refBottomX - topX) * extensionRatio

          const railGrad = ctx.createLinearGradient(topX, horizonY, extendedBottomX, height)
          railGrad.addColorStop(0, 'rgba(56, 226, 255, 0.24)')
          railGrad.addColorStop(0.45, 'rgba(255, 208, 59, 0.1)')
          railGrad.addColorStop(0.85, 'rgba(56, 226, 255, 0.06)')
          railGrad.addColorStop(1, 'rgba(5, 10, 24, 0)')
          ctx.strokeStyle = railGrad
          ctx.beginPath()
          ctx.moveTo(topX, horizonY)
          ctx.lineTo(extendedBottomX, height)
          ctx.stroke()
        }

        // Moving horizontal waves: exact same u-scale (y = horizonY + u^3 * 246), traveling all the way to bottom
        const uMax = Math.cbrt(extensionRatio)
        const totalWaveSteps = Math.ceil(uMax * BASE_ROW_DENSITY) + 1
        for (let k = 0; k < totalWaveSteps; k++) {
          const u = (k + wavePhase) / BASE_ROW_DENSITY
          if (u <= 0 || u > uMax) continue

          const y = horizonY + u * u * u * REF_PLANE_SPAN
          const distRatio = (y - horizonY) / planeHeight

          // Smooth fade-in from horizon, sustained across full travel, soft fade near bottom edge
          const fadeIn = Math.min(1, u / 0.28)
          const fadeOut = distRatio > 0.88 ? Math.max(0, 1 - (distRatio - 0.88) / 0.12) : 1
          const alpha = 0.27 * fadeIn * fadeOut

          ctx.strokeStyle = `rgba(56, 226, 255, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(width, y)
          ctx.stroke()
        }
      }

      // Soft bottom vignette into midnight-blue canvas
      const bottomFade = ctx.createLinearGradient(0, height - 56, 0, height)
      bottomFade.addColorStop(0, 'rgba(5, 10, 24, 0)')
      bottomFade.addColorStop(1, '#050a18')
      ctx.fillStyle = bottomFade
      ctx.fillRect(0, height - 56, width, 56)
    }

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      if (isTabVisible) {
        // Exact same wave speed as before (scrollOffset + dt * 0.52)
        wavePhase = (wavePhase + dt * 0.52) % 1
        drawFrame(now)
        rafId = requestAnimationFrame(tick)
      }
    }

    const onVisibility = () => {
      isTabVisible = !document.hidden
      if (isTabVisible) {
        lastTime = performance.now()
        cancelAnimationFrame(rafId)
        rafId = requestAnimationFrame(tick)
      }
    }

    resize()
    rafId = requestAnimationFrame(tick)

    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-screen w-full overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}
