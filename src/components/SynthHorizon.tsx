import { useEffect, useRef } from 'react'
import type { ThemeMode } from '../lib/theme'

interface SynthHorizonProps {
  theme: ThemeMode
  paused: boolean
}

interface Star {
  x: number
  y: number
  r: number
  alpha: number
  phase: number
}

/**
 * Lightweight 60fps Canvas Synthwave Horizon backdrop:
 * twilight sky, sliced sun on the horizon line, and smoothly gliding perspective grid.
 * Automatically renders a static frame when paused or prefers-reduced-motion is enabled.
 */
export function SynthHorizon({ theme, paused }: SynthHorizonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stars: Star[] = Array.from({ length: 42 }, (_, idx) => {
      // Deterministic pseudo-random spread so layout never flickers across rerenders
      const seed = Math.sin(idx * 127.1 + 311.7) * 43758.5453
      const rx = seed - Math.floor(seed)
      const seed2 = Math.sin(idx * 269.5 + 183.3) * 43758.5453
      const ry = seed2 - Math.floor(seed2)
      return {
        x: rx,
        y: ry * 0.44,
        r: (idx % 3 === 0 ? 1.4 : 0.9),
        alpha: 0.25 + (idx % 5) * 0.12,
        phase: idx * 0.7,
      }
    })

    let width = 0
    let height = 0
    let dpr = 1
    let rafId = 0
    let scrollOffset = 0
    let lastTime = performance.now()
    let isTabVisible = !document.hidden

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const drawFrame = (now: number) => {
      const isDark = theme === 'dark'
      const horizonY = Math.round(height * 0.56)
      const centerX = width * 0.5

      ctx.clearRect(0, 0, width, height)

      // 1. Atmospheric sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 120)
      if (isDark) {
        sky.addColorStop(0, '#07060d')
        sky.addColorStop(0.45, '#120b22')
        sky.addColorStop(0.76, '#26102b')
        sky.addColorStop(1, '#07060d')
      } else {
        sky.addColorStop(0, '#f7f2ea')
        sky.addColorStop(0.5, '#f6e7df')
        sky.addColorStop(0.8, '#f5d9cf')
        sky.addColorStop(1, '#f7f2ea')
      }
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, width, height)

      // 2. Subtle starfield in dark mode
      if (isDark) {
        for (const s of stars) {
          const twinkle = paused || reducedMotion.matches
            ? 1
            : 0.65 + 0.35 * Math.sin(now * 0.0012 + s.phase)
          ctx.fillStyle = `rgba(247, 244, 255, ${(s.alpha * twinkle).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // 3. Horizon ambient sun bloom (offset right to keep left hero copy at high contrast)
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
      if (isDark) {
        bloom.addColorStop(0, 'rgba(255, 184, 48, 0.24)')
        bloom.addColorStop(0.35, 'rgba(255, 59, 127, 0.16)')
        bloom.addColorStop(1, 'rgba(7, 6, 13, 0)')
      } else {
        bloom.addColorStop(0, 'rgba(240, 152, 34, 0.22)')
        bloom.addColorStop(0.4, 'rgba(214, 38, 99, 0.1)')
        bloom.addColorStop(1, 'rgba(247, 242, 234, 0)')
      }
      ctx.fillStyle = bloom
      ctx.fillRect(0, 0, width, horizonY + 140)

      // 4. Segmented retro sun perched on horizon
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
      sunGrad.addColorStop(0, isDark ? '#ffe07d' : '#ffcf5c')
      sunGrad.addColorStop(0.5, isDark ? '#ffb02e' : '#ee8c24')
      sunGrad.addColorStop(1, isDark ? '#ff3b7f' : '#d62a68')

      ctx.globalAlpha = isDark ? 0.55 : 0.42
      ctx.fillStyle = sunGrad
      ctx.beginPath()
      ctx.arc(sunCenterX, sunCenterY, sunRadius, 0, Math.PI * 2)
      ctx.fill()

      // Clean horizon scan slices across lower half of sun
      ctx.globalAlpha = 1
      ctx.fillStyle = isDark ? '#1a0e25' : '#f5ddd3'
      const slices = [0.06, 0.2, 0.36, 0.54, 0.72]
      slices.forEach((offset, i) => {
        const y = sunCenterY + sunRadius * offset
        const h = 2.5 + i * 1.4
        ctx.fillRect(sunCenterX - sunRadius - 2, y, sunRadius * 2 + 4, h)
      })
      ctx.restore()

      // 5. Perspective horizon grid plane below horizonY
      const planeHeight = height - horizonY
      if (planeHeight > 10) {
        const planeGrad = ctx.createLinearGradient(0, horizonY, 0, height)
        if (isDark) {
          planeGrad.addColorStop(0, 'rgba(255, 59, 127, 0.09)')
          planeGrad.addColorStop(0.4, 'rgba(7, 6, 13, 0.85)')
          planeGrad.addColorStop(1, '#07060d')
        } else {
          planeGrad.addColorStop(0, 'rgba(214, 38, 99, 0.08)')
          planeGrad.addColorStop(0.45, 'rgba(247, 242, 234, 0.85)')
          planeGrad.addColorStop(1, '#f7f2ea')
        }
        ctx.fillStyle = planeGrad
        ctx.fillRect(0, horizonY, width, planeHeight)

        // Glowing horizon line
        const lineGrad = ctx.createLinearGradient(0, horizonY, width, horizonY)
        lineGrad.addColorStop(0, 'rgba(46, 230, 214, 0)')
        lineGrad.addColorStop(0.25, isDark ? 'rgba(46, 230, 214, 0.35)' : 'rgba(11, 114, 106, 0.26)')
        lineGrad.addColorStop(0.55, isDark ? 'rgba(255, 59, 127, 0.52)' : 'rgba(191, 26, 84, 0.3)')
        lineGrad.addColorStop(0.8, isDark ? 'rgba(255, 184, 48, 0.45)' : 'rgba(194, 101, 0, 0.28)')
        lineGrad.addColorStop(1, 'rgba(255, 184, 48, 0)')
        ctx.strokeStyle = lineGrad
        ctx.lineWidth = 1.25
        ctx.beginPath()
        ctx.moveTo(0, horizonY)
        ctx.lineTo(width, horizonY)
        ctx.stroke()

        // Vertical perspective rails radiating from vanishing point
        const railCount = 16
        ctx.lineWidth = 1
        for (let i = -railCount; i <= railCount; i++) {
          const spread = i / railCount
          const bottomX = centerX + spread * width * 1.45
          const railGrad = ctx.createLinearGradient(centerX, horizonY, bottomX, height)
          if (isDark) {
            railGrad.addColorStop(0, 'rgba(255, 59, 127, 0.22)')
            railGrad.addColorStop(0.6, 'rgba(46, 230, 214, 0.08)')
            railGrad.addColorStop(1, 'rgba(7, 6, 13, 0)')
          } else {
            railGrad.addColorStop(0, 'rgba(191, 26, 84, 0.16)')
            railGrad.addColorStop(0.6, 'rgba(11, 114, 106, 0.06)')
            railGrad.addColorStop(1, 'rgba(247, 242, 234, 0)')
          }
          ctx.strokeStyle = railGrad
          ctx.beginPath()
          ctx.moveTo(centerX + spread * 24, horizonY)
          ctx.lineTo(bottomX, height)
          ctx.stroke()
        }

        // Exponentially spaced horizontal grid lines moving smoothly forward
        const rowCount = 11
        for (let r = 0; r < rowCount; r++) {
          const progress = ((r + scrollOffset) % rowCount) / rowCount
          const eased = progress * progress * progress
          const y = horizonY + eased * planeHeight
          const alpha = Math.sin(progress * Math.PI) * (isDark ? 0.26 : 0.17)
          ctx.strokeStyle = isDark
            ? `rgba(46, 230, 214, ${alpha.toFixed(3)})`
            : `rgba(11, 114, 106, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(width, y)
          ctx.stroke()
        }
      }

      // Bottom fade seamlessly into page ground
      const bottomFade = ctx.createLinearGradient(0, height - 110, 0, height)
      bottomFade.addColorStop(0, isDark ? 'rgba(7, 6, 13, 0)' : 'rgba(247, 242, 234, 0)')
      bottomFade.addColorStop(1, isDark ? '#07060d' : '#f7f2ea')
      ctx.fillStyle = bottomFade
      ctx.fillRect(0, height - 110, width, 110)
    }

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      if (!paused && !reducedMotion.matches && isTabVisible) {
        scrollOffset = (scrollOffset + dt * 0.48) % 1
      }

      drawFrame(now)

      if (!paused && !reducedMotion.matches && isTabVisible) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const onVisibility = () => {
      isTabVisible = !document.hidden
      if (isTabVisible && !paused && !reducedMotion.matches) {
        lastTime = performance.now()
        cancelAnimationFrame(rafId)
        rafId = requestAnimationFrame(tick)
      }
    }

    resize()
    drawFrame(performance.now())
    if (!paused && !reducedMotion.matches) {
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibility)
    reducedMotion.addEventListener('change', onVisibility)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
      reducedMotion.removeEventListener('change', onVisibility)
    }
  }, [theme, paused])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[560px] overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}
