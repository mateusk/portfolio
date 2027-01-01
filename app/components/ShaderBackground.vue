<script setup lang="ts">
// Image URLs to cycle through, in random order. Ones that fail to load are
// skipped; with none left, the background stays a plain grainy gray.
const props = defineProps<{
  images: string[]
  /** Something opaque hides the background, so drawing it would be wasted. */
  covered?: boolean
}>()

const motionPaused = useMotionPaused()

// Timings in seconds.
const HOLD = 18
const TRANSITION = 14
const FIRST_FADE_IN = 4
// How long one image is visible, and so how long its drift lasts.
const LIFETIME = TRANSITION + HOLD + TRANSITION
const DIRECTIONS = [[0, 1], [0, -1], [-1, 0], [1, 0]] as const // up, down, left, right
// The motion is slow enough that 30fps looks the same as 60, at half the cost.
const FRAME_MS = 1000 / 30

const canvasEl = ref<HTMLCanvasElement | null>(null)
const rootEl = ref<HTMLDivElement | null>(null)

let rafId = 0
let resizeObserver: ResizeObserver | null = null
let disposed = false

const VERTEX_SRC = `#version 300 es
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}
`

// Shows one image in black & white, blurred by an amount that varies across
// the frame, under film grain. During a transition the current image blurs
// away while the next one comes into focus.
const FRAGMENT_SRC = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2 u_resolution;
uniform uint u_seed;       // random per page load, so the blobs differ each visit
uniform sampler2D u_from;
uniform sampler2D u_to;
uniform vec2 u_fromDrift;  // position along the drift, -0.5 to 0.5 per axis
uniform vec2 u_toDrift;
uniform float u_progress;  // 0 = only u_from, 1 = only u_to

// Look: tweak these.
const float BLUR_MIN = 0.003;      // blur radius in the sharpest areas (fraction of image width)
const float BLUR_MAX = 0.045;      // ...and in the softest areas
const float BLUR_TRANSITION = 0.08; // ...and midway between two images
const float BLOB_SPEED = 0.02;
const float DRIFT = 0.12;          // how far an image travels while visible (fraction of the screen)
const float BRIGHTNESS = 0.32;     // tone of pure white; above this, body text on a white image drops below 4.5:1 contrast
const float GRAIN = 0.075;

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

// 0 = sharpest, 1 = blurriest. Two noise layers drifting in different
// directions, so the blobs change shape as they move instead of just sliding.
float blurField(vec2 p) {
  float t = u_time * BLOB_SPEED;
  float a = valueNoise(p * 1.6 + vec2(t, t * 0.6), u_seed);
  vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p; // rotated to hide the noise grid
  float b = valueNoise(q * 2.7 - vec2(t * 0.7, t * 1.3), u_seed + 1u);
  return smoothstep(0.25, 0.75, a * 0.6 + b * 0.4);
}

// Cubic B-spline lookup in one mip level (4 bilinear taps). Plain bilinear
// sampling of a small mip shows up as diamond-shaped blocks.
vec3 sampleSmooth(sampler2D tex, vec2 uv, int lod) {
  vec2 size = vec2(textureSize(tex, lod));
  vec2 p = uv * size - 0.5;
  vec2 f = fract(p);
  vec2 base = floor(p) + 0.5;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 p0 = (base - 1.0 + w1 / g0) / size;
  vec2 p1 = (base + 1.0 + w3 / g1) / size;
  float l = float(lod);
  return g0.y * (g0.x * textureLod(tex, p0, l).rgb + g1.x * textureLod(tex, vec2(p1.x, p0.y), l).rgb)
       + g1.y * (g0.x * textureLod(tex, vec2(p0.x, p1.y), l).rgb + g1.x * textureLod(tex, p1, l).rgb);
}

// Black & white value of the image, scaled like CSS object-fit: cover.
// Zoomed in just enough that the drift never reveals an edge.
float imageTone(sampler2D tex, vec2 uv, vec2 drift, float blur) {
  vec2 size = vec2(textureSize(tex, 0));
  float ratio = (u_resolution.x / u_resolution.y) / (size.x / size.y);
  uv = ((uv - 0.5) * (1.0 - DRIFT) - drift * DRIFT) * vec2(min(ratio, 1.0), min(1.0 / ratio, 1.0)) + 0.5;
  uv.y = 1.0 - uv.y; // image rows run top to bottom

  float maxLod = floor(log2(max(size.x, size.y)));
  float lod = clamp(log2(blur * size.x), 0.0, maxLod);
  int lower = int(lod);
  int upper = min(lower + 1, int(maxLod));
  vec3 color = mix(sampleSmooth(tex, uv, lower), sampleSmooth(tex, uv, upper), fract(lod));
  return dot(color, vec3(0.2126, 0.7152, 0.0722));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float field = blurField((uv - 0.5) * vec2(u_resolution.x / u_resolution.y, 1.0));
  // Interpolated in log space, because blur is perceived by its ratio.
  float blur = BLUR_MIN * pow(BLUR_MAX / BLUR_MIN, field);

  // Blurry areas change over last, so the transition spreads across the
  // frame instead of happening everywhere at once.
  float p = clamp(u_progress * 1.5 - field * 0.5, 0.0, 1.0);
  float fade = smoothstep(0.25, 0.75, p);
  float tone = 0.0;
  if (fade < 1.0) tone += (1.0 - fade) * imageTone(u_from, uv, u_fromDrift, mix(blur, BLUR_TRANSITION, smoothstep(0.0, 0.6, p)));
  if (fade > 0.0) tone += fade * imageTone(u_to, uv, u_toDrift, mix(BLUR_TRANSITION, blur, smoothstep(0.4, 1.0, p)));

  float vignette = 1.0 - 0.35 * smoothstep(0.3, 0.8, length(uv - 0.5));
  tone *= BRIGHTNESS * vignette;

  // Organic grain, reseeded 8 times a second — slower than film's 24fps,
  // closer to a lazy, gentle shimmer.
  uint frameSeed = uint(u_time * 8.0);
  tone += (hash2(ivec2(gl_FragCoord.xy), frameSeed) - 0.5) * GRAIN;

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

async function loadImage(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} for ${url}`)
  // Decodes off the main thread, so a new image never causes a stutter.
  return createImageBitmap(await response.blob())
}

function createTexture(context: WebGL2RenderingContext, source: ImageBitmap | ImageData) {
  const texture = context.createTexture()
  context.bindTexture(context.TEXTURE_2D, texture)
  context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, source)
  context.generateMipmap(context.TEXTURE_2D)
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR_MIPMAP_NEAREST)
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE)
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE)
  return texture
}

interface Slide {
  texture: WebGLTexture
  direction: readonly [number, number]
  age: number
}

function createSlide(context: WebGL2RenderingContext, source: ImageBitmap | ImageData): Slide {
  return {
    texture: createTexture(context, source),
    direction: DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)]!,
    age: 0,
  }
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
    progress: context.getUniformLocation(program, 'u_progress'),
    fromDrift: context.getUniformLocation(program, 'u_fromDrift'),
    toDrift: context.getUniformLocation(program, 'u_toDrift'),
  }
  context.uniform1ui(context.getUniformLocation(program, 'u_seed'), Math.floor(Math.random() * 1e6))
  context.uniform1i(context.getUniformLocation(program, 'u_from'), 0)
  context.uniform1i(context.getUniformLocation(program, 'u_to'), 1)

  let time = 0
  let progress = 0
  // Starts as a single gray pixel that the first image fades in from.
  let from = createSlide(context, new ImageData(new Uint8ClampedArray([64, 64, 64, 255]), 1, 1))
  let to: Slide | null = null

  function bindSlide(unit: number, driftUniform: WebGLUniformLocation | null, { texture, direction, age }: Slide) {
    context.activeTexture(context.TEXTURE0 + unit)
    context.bindTexture(context.TEXTURE_2D, texture)
    const position = Math.min(age / LIFETIME, 1) - 0.5
    context.uniform2f(driftUniform, direction[0] * position, direction[1] * position)
  }

  function draw() {
    bindSlide(0, uniforms.fromDrift, from)
    bindSlide(1, uniforms.toDrift, to ?? from)
    context.uniform1f(uniforms.time, time)
    context.uniform1f(uniforms.progress, progress)
    context.uniform2f(uniforms.resolution, canvas.width, canvas.height)
    context.drawArrays(context.TRIANGLES, 0, 3)
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.round(root.clientWidth * dpr)
    const height = Math.round(root.clientHeight * dpr)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      context.viewport(0, 0, width, height)
      draw() // resizing clears the canvas
    }
  }

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(root)
  resize()

  let noImages = false
  const nextImage = createImageQueue(props.images, loadImage)

  async function loadNext() {
    const bitmap = await nextImage()
    noImages = !bitmap
    if (bitmap && !disposed) to = createSlide(context, bitmap)
    bitmap?.close()
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReducedMotion) {
    loadNext().then(() => {
      if (disposed) return
      if (to) to.age = LIFETIME / 2 // centered
      progress = 1
      draw()
    })
    return
  }

  let hold = 0
  let duration = FIRST_FADE_IN
  let lastMs = performance.now()
  let drawnTime = -1
  loadNext()

  function advance(delta: number) {
    time += delta
    from.age += delta

    if (hold > 0) {
      hold -= delta
    } else if (to) {
      to.age += delta
      progress = Math.min(progress + delta / duration, 1)
      if (progress === 1) {
        context.deleteTexture(from.texture)
        from = to
        to = null
        progress = 0
        hold = HOLD
        duration = TRANSITION
        loadNext()
      }
    }
  }

  function tick(nowMs: number) {
    rafId = requestAnimationFrame(tick)
    const elapsedMs = nowMs - lastMs
    if (elapsedMs < FRAME_MS - 2) return
    lastMs = nowMs
    // Capped, so coming back to a hidden tab resumes instead of jumping ahead.
    const delta = Math.min(elapsedMs / 1000, 0.1)
    // The first image still fades in while paused, so there is something to see.
    if (!motionPaused.value || (duration === FIRST_FADE_IN && !noImages)) advance(delta)
    if (!props.covered && time !== drawnTime) {
      draw()
      drawnTime = time
    }
  }

  rafId = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  disposed = true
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
