<script setup lang="ts">
const canvasEl = ref<HTMLCanvasElement | null>(null)
const rootEl = ref<HTMLDivElement | null>(null)

let rafId = 0
let resizeObserver: ResizeObserver | null = null

const VERTEX_SRC = `#version 300 es
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}
`

// Purely procedural — no source images. A neutral-gray field with a soft
// central vignette, fine organic grain reseeded at ~24fps (real film's
// frame rate, not a continuous 60fps shimmer — that reads as digital
// noise, not grain), and a slow drifting variation underneath for depth.
const FRAGMENT_SRC = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2 u_resolution;

out vec4 fragColor;

// Integer hash (Thomas Wang / Bob Jenkins style, all bitwise ops on uint) —
// deliberately NOT a sin()-based float hash. Those are notorious for
// visible directional banding/lines once coordinates get into the hundreds
// or thousands, which is exactly the pixel-coordinate range a full-viewport
// canvas hits — this hash stays clean at any resolution.
uint hashUint(uint x) {
  x += (x << 10u);
  x ^= (x >>  6u);
  x += (x <<  3u);
  x ^= (x >> 11u);
  x += (x << 15u);
  return x;
}

float hash2(ivec2 p, uint seed) {
  uint h = hashUint(uint(p.x) * 1973u + uint(p.y) * 9277u + seed * 26699u + 1u);
  return float(h) / 4294967295.0;
}

float valueNoise(vec2 p, uint seed) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  ivec2 ip = ivec2(i);
  float a = hash2(ip, seed);
  float b = hash2(ip + ivec2(1, 0), seed);
  float c = hash2(ip + ivec2(0, 1), seed);
  float d = hash2(ip + ivec2(1, 1), seed);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p, uint seed) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * valueNoise(p, seed);
    p *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;

  // Slow-drifting soft variation underneath — barely perceptible, gives
  // the field some depth without ever reading as "a picture of something."
  vec2 driftUv = uv * 1.4 + vec2(u_time * 0.01, u_time * 0.006);
  float clouds = fbm(driftUv, 0u);

  // Neutral gray base, brighter toward the centre and darker at the edges.
  float vig = 1.0 - smoothstep(0.15, 1.0, length(uv - 0.5));
  float tone = mix(0.05, 0.2, vig) + (clouds - 0.5) * 0.025;

  // Fine organic grain, reseeded ~8 times a second — slower than real
  // film's 24fps, closer to a lazy, gentle shimmer.
  uint frameSeed = uint(u_time * 8.0);
  float grain = hash2(ivec2(gl_FragCoord.xy), frameSeed) - 0.5;
  tone += grain * 0.05;

  fragColor = vec4(vec3(clamp(tone, 0.0, 1.0)), 1.0);
}
`

function compileShader(context: WebGL2RenderingContext, type: number, source: string) {
  const shader = context.createShader(type)
  if (!shader) throw new Error('Failed to create shader')
  context.shaderSource(shader, source)
  context.compileShader(shader)
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    const info = context.getShaderInfoLog(shader)
    context.deleteShader(shader)
    throw new Error(`Shader compile error: ${info}`)
  }
  return shader
}

function createProgram(context: WebGL2RenderingContext) {
  const vertexShader = compileShader(context, context.VERTEX_SHADER, VERTEX_SRC)
  const fragmentShader = compileShader(context, context.FRAGMENT_SHADER, FRAGMENT_SRC)
  const program = context.createProgram()
  if (!program) throw new Error('Failed to create program')
  context.attachShader(program, vertexShader)
  context.attachShader(program, fragmentShader)
  context.linkProgram(program)
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    const info = context.getProgramInfoLog(program)
    throw new Error(`Program link error: ${info}`)
  }
  return program
}

onMounted(() => {
  const canvasOrNull = canvasEl.value
  const rootOrNull = rootEl.value
  if (!canvasOrNull || !rootOrNull) return
  // Bound to explicitly non-null variables so nested functions (resize,
  // tick) don't hit "possibly null" typechecking errors that plain
  // control-flow narrowing doesn't survive into.
  const canvas: HTMLCanvasElement = canvasOrNull
  const root: HTMLDivElement = rootOrNull

  const webglContext = canvas.getContext('webgl2', { antialias: false, alpha: false })
  if (!webglContext) return
  const context: WebGL2RenderingContext = webglContext

  const program = createProgram(context)
  context.useProgram(program)

  // A VAO with no attributes is still required to be bound before drawArrays
  // in WebGL2 — the vertex shader builds its positions from gl_VertexID alone.
  const vao = context.createVertexArray()
  context.bindVertexArray(vao)

  const uniforms = {
    time: context.getUniformLocation(program, 'u_time'),
    resolution: context.getUniformLocation(program, 'u_resolution'),
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.round(root.clientWidth * dpr)
    const height = Math.round(root.clientHeight * dpr)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      context.viewport(0, 0, width, height)
    }
  }

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(root)
  resize()

  function drawFrame(elapsedSeconds: number) {
    context.uniform1f(uniforms.time, elapsedSeconds)
    context.uniform2f(uniforms.resolution, canvas.width, canvas.height)
    context.drawArrays(context.TRIANGLES, 0, 3)
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReducedMotion) {
    drawFrame(0)
    return
  }

  function tick(nowMs: number) {
    drawFrame(nowMs / 1000)
    rafId = requestAnimationFrame(tick)
  }

  rafId = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  resizeObserver?.disconnect()
})
</script>

<template>
  <div ref="rootEl" class="shader-background" aria-hidden="true">
    <canvas ref="canvasEl" class="shader-background__canvas" />
  </div>
</template>

<style scoped>
.shader-background {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.shader-background__canvas {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
