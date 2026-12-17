import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Group,
  MathUtils,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createDepthOfField } from './depthOfField.js'
import modelUrl from '../assets/3d/home-button.glb?url'

/* ---------- Tuning ---------- */
// Where the camera stands, in degrees around and above the button. `span` is
// how much of the object, in model units, fits the height of the click area:
// smaller is a tighter close-up. A shorter `distance` exaggerates perspective.
const VIEW = { azimuth: 19, elevation: 32, distance: 1.05, span: 0.47 }
// The point the camera looks at, measured from the button
const AIM = { x: 0, y: 0.035, z: -0.04 }
// Soft focus, in model units from the button: sharp within `range`, fully
// blurred `falloff` further on. `blur` is a share of the click area's height.
const FOCUS = { range: 0.1, falloff: 0.5, blur: 0.045 }
// How far the camera drifts as the pointer crosses the window, in degrees
const DRIFT = { azimuth: 9, elevation: 6 }
// Lid angle in degrees: 0 is as modeled (upright), 90 is flat over the button
const LID = { closed: 88, open: -4, solid: 45 }
// Button travel, in model units (the button stands 0.055 above its collar)
const TRAVEL = { raised: 0, half: -0.009, pressed: -0.022 }

// Springs: higher stiffness is faster, lower damping bounces more
// `max` is a hard stop: the lid lands on the box and bounces instead of
// passing through it.
const SPRINGS = {
  lid: { stiffness: 90, damping: 11, max: LID.closed },
  press: { stiffness: 420, damping: 26 },
  azimuth: { stiffness: 30, damping: 11 },
  elevation: { stiffness: 30, damping: 11 },
}

const MAX_STEP = 1 / 60
const MAX_PIXELS = 4_000_000

// Draws the Home object on `canvas`, centered on and sized to match
// `frameElement`, the element people click. Renders only while something is moving.
export async function createHomeObject(canvas, frameElement, { reduceMotion = false } = {}) {
  const gltf = await new GLTFLoader().loadAsync(modelUrl)

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const environment = pmrem.fromScene(room, 0.04)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.55
  room.dispose()
  pmrem.dispose()

  const key = new DirectionalLight('#fff4e2', 3.2)
  key.position.set(-0.7, 1.5, 0.5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 6
  key.shadow.normalBias = 0.002
  Object.assign(key.shadow.camera, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5, near: 0.5, far: 3 })
  scene.add(key)

  const object = new Group()
  object.add(gltf.scene)
  scene.add(object)
  object.traverse((node) => {
    if (!node.isMesh) return
    node.castShadow = true
    node.receiveShadow = true
    // Keeps the see-through lid from drawing its far side over its near side
    node.material.depthWrite = true
  })

  const button = object.getObjectByName('Button')
  const lid = object.getObjectByName('Cover')
  const lidMaterial = lid.material
  const openOpacity = lidMaterial.opacity
  const buttonY = button.position.y
  const buttonAt = button.getWorldPosition(new Vector3())
  const aim = buttonAt.clone().add(AIM)

  const camera = new PerspectiveCamera(40, 1, 0.1, 10)
  const depthOfField = createDepthOfField(renderer)
  const focus = new Vector3(VIEW.distance, FOCUS.range, FOCUS.falloff)
  let frameHeight = 1

  const state = {}
  const spring = (name, value) => {
    state[name] = { value, target: value, velocity: 0, ...SPRINGS[name] }
  }
  spring('lid', LID.closed)
  spring('press', TRAVEL.raised)
  spring('azimuth', VIEW.azimuth)
  spring('elevation', VIEW.elevation)

  const draw = () => {
    lid.rotation.x = MathUtils.degToRad(state.lid.value)
    // See-through while open, solid by the time it covers the button, so the
    // logo never shows through the closed lid
    lidMaterial.opacity = MathUtils.mapLinear(
      MathUtils.clamp(state.lid.value, LID.open, LID.solid),
      LID.open,
      LID.solid,
      openOpacity,
      1,
    )
    button.position.y = buttonY + state.press.value
    const azimuth = MathUtils.degToRad(state.azimuth.value)
    const elevation = MathUtils.degToRad(state.elevation.value)
    camera.position
      .set(
        Math.sin(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(azimuth) * Math.cos(elevation),
      )
      .multiplyScalar(VIEW.distance)
      .add(aim)
    camera.lookAt(aim)
    focus.x = camera.position.distanceTo(buttonAt)
    depthOfField.render(scene, camera, focus, frameHeight * FOCUS.blur)
  }

  let frame = 0
  let last = 0
  const tick = (now) => {
    let elapsed = last ? Math.min((now - last) / 1000, 0.1) : MAX_STEP
    last = now
    let moving = false
    while (elapsed > 0) {
      const dt = Math.min(elapsed, MAX_STEP)
      elapsed -= dt
      for (const s of Object.values(state)) {
        s.velocity += (s.stiffness * (s.target - s.value) - s.damping * s.velocity) * dt
        s.value += s.velocity * dt
        if (s.max !== undefined && s.value > s.max) {
          s.value = s.max
          s.velocity *= -0.2
        }
      }
    }
    for (const [name, s] of Object.entries(state)) {
      const rest = name === 'press' ? 1e-5 : 1e-2
      if (Math.abs(s.target - s.value) > rest || Math.abs(s.velocity) > rest * 10) moving = true
      else Object.assign(s, { value: s.target, velocity: 0 })
    }
    draw()
    frame = moving ? requestAnimationFrame(tick) : 0
    if (!moving) last = 0
  }

  const moveTo = (targets) => {
    for (const [name, target] of Object.entries(targets)) {
      state[name].target = target
      if (reduceMotion) Object.assign(state[name], { value: target, velocity: 0 })
    }
    if (reduceMotion) draw()
    else if (!frame) frame = requestAnimationFrame(tick)
  }

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    // Sharp on high-density screens, capped so large windows stay smooth
    const budget = Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.max(1, budget)))
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    frameHeight = Math.min(frameElement.clientWidth, frameElement.clientHeight)
    const visibleHeight = (VIEW.span * clientHeight) / frameHeight
    camera.fov = MathUtils.radToDeg(2 * Math.atan(visibleHeight / 2 / VIEW.distance))
    // Slides the picture so the object sits where the click area is
    const view = canvas.getBoundingClientRect()
    const area = frameElement.getBoundingClientRect()
    camera.setViewOffset(
      clientWidth,
      clientHeight,
      view.left + view.width / 2 - (area.left + area.width / 2),
      view.top + view.height / 2 - (area.top + area.height / 2),
      clientWidth,
      clientHeight,
    )
    camera.updateProjectionMatrix()
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  observer.observe(frameElement)
  resize()

  return {
    setLid: (open) => moveTo({ lid: open ? LID.open : LID.closed }),
    setPress: (position) => moveTo({ press: TRAVEL[position] }),
    // x and y run from -1 to 1 across the window
    setPointer: (x, y) => {
      if (reduceMotion) return
      moveTo({
        azimuth: VIEW.azimuth + x * DRIFT.azimuth,
        elevation: VIEW.elevation - y * DRIFT.elevation,
      })
    },
    dispose: () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      scene.traverse((node) => {
        node.geometry?.dispose()
        if (!node.material) return
        for (const value of Object.values(node.material)) if (value?.isTexture) value.dispose()
        node.material.dispose()
      })
      key.shadow.map?.dispose()
      depthOfField.dispose()
      environment.dispose()
      renderer.dispose()
    },
  }
}
