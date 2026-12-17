// Builds src/assets/3d/home-button.glb, the object on the Home page.
//
//   node 3d/build-home-button.mjs
//
// 1. Takes the covered button (Body, Button, Cover) out of the purchased
//    "Industrial Control Buttons and Switches" pack.
// 2. Gives each part its own material, so colors can change independently.
// 3. Adds the R from monogram.svg as raised geometry on top of the button.
// 4. Builds the stand (post, bracket, bolts, base plate) and tilts the button
//    on it. Its worn steel is cut from the pack's texture, so the two match.
// 5. Blanks the parts of the shared texture this object doesn't use, then
//    shrinks it for the web.
//
// Running this replaces home-button.glb, including edits made in a 3D app.
import { readFileSync, mkdirSync, statSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { prune, unpartition } from '@gltf-transform/functions'
import sharp from 'sharp'
import { CylinderGeometry, ExtrudeGeometry, MathUtils, Shape } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const PACK =
  'src/assets/Industrial_Control_Buttons_and_Switches_Pack/Industrial_Control_Buttons_and_Switches_Pack.glb'
const OUT = 'src/assets/3d/home-button.glb'
const TEXTURE_SIZE = 2048
const UV_PADDING = 12 // px kept around each used texture area

// Logo, in model units. The button's flat top is 0.038 in radius, at y 0.055.
const LOGO = { height: 0.05, depth: 0.0035, bevel: 0.0006, top: 0.0545 }
// Stand, in model units (the button's housing is 0.244 wide and 0.317 deep)
const STAND = {
  tilt: 38, // degrees the button leans toward the viewer
  post: { width: 0.135, length: 1.7, corner: 0.012 },
  bracket: { width: 0.165, depth: 0.175, skirt: 0.06 },
  plate: { width: 0.2, depth: 0.27, thickness: 0.018 },
  base: { width: 0.34, thickness: 0.02 },
}
// Tint over the steel texture: light for the post, dark for the other parts
const STEEL = [0.95, 0.95, 0.97, 1]
const DARK_STEEL = [0.2, 0.2, 0.21, 1]
// The steel patch in the 4096px pack texture, and the size one tile covers
const STEEL_PATCH = { left: 2345, top: 1526, width: 168, height: 620 }
const STEEL_TILE = { width: 0.3, height: 1.1 }

const LOGO_COLOR = [0.92, 0.895, 0.82, 1] // Floral White #f6f3ea, linear

// Each part and the tint over its texture [r, g, b, opacity]
const TINTS = {
  Body: [0.66, 0.66, 0.69, 1],
  Button: [1, 0.8, 0.8, 1],
  Cover: [1, 0.62, 0.62, 0.8], // see-through red plastic
}
const PARTS = Object.keys(TINTS)

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(PACK)
const root = doc.getRoot()
const scene = root.listScenes()[0]
const buffer = root.listBuffers()[0]

/* ---------- 1 + 2: parts and materials ---------- */
const group = doc.createNode('HomeButton')
const baseMaterial = root.listMaterials()[0]
const parts = {}
for (const name of PARTS) {
  const node = root.listNodes().find((n) => n.getName() === `CoveredButton_${name}`)
  const [x, y, z] = node.getTranslation()
  node.setName(name).setTranslation([x - 1, y, z])
  const material = baseMaterial.clone().setName(`M_${name}`).setBaseColorFactor(TINTS[name])
  if (TINTS[name][3] < 1) material.setAlphaMode('BLEND')
  node.getMesh().setName(name).listPrimitives()[0].setMaterial(material)
  group.addChild(node)
  parts[name] = node
}
for (const child of scene.listChildren()) scene.removeChild(child)
for (const node of root.listNodes()) {
  if (node !== group && !Object.values(parts).includes(node)) node.dispose()
}
scene.addChild(group)

/* ---------- 3: the R ---------- */
// The letterform is the first path in monogram.svg: M c s h v Z only.
function pathToShape(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g)
  const shape = new Shape()
  let i = 0
  let cmd = ''
  let [x, y, cx, cy] = [0, 0, 0, 0]
  const num = () => Number(tokens[i++])
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++]
    if (cmd === 'Z' || cmd === 'z') {
      shape.closePath()
    } else if (cmd === 'M') {
      ;[x, y] = [num(), num()]
      shape.moveTo(x, -y)
    } else if (cmd === 'h') {
      x += num()
      shape.lineTo(x, -y)
    } else if (cmd === 'v') {
      y += num()
      shape.lineTo(x, -y)
    } else if (cmd === 'c' || cmd === 's') {
      const c1 = cmd === 'c' ? [x + num(), y + num()] : [2 * x - cx, 2 * y - cy]
      ;[cx, cy] = [x + num(), y + num()]
      const end = [x + num(), y + num()]
      shape.bezierCurveTo(c1[0], -c1[1], cx, -cy, end[0], -end[1])
      ;[x, y] = end
      continue
    } else {
      throw new Error(`Unsupported path command "${cmd}" in monogram.svg`)
    }
    ;[cx, cy] = [x, y]
  }
  return shape
}

const svg = readFileSync('src/assets/monogram.svg', 'utf8')
const shape = pathToShape(/<path[^>]* d="([^"]+)"/.exec(svg)[1])
const points = shape.getPoints(8)
const xs = points.map((p) => p.x)
const ys = points.map((p) => p.y)
const scale = LOGO.height / (Math.max(...ys) - Math.min(...ys))
const logo = new ExtrudeGeometry(shape, {
  depth: LOGO.depth / scale,
  bevelEnabled: true,
  bevelSize: LOGO.bevel / scale,
  bevelThickness: LOGO.bevel / scale,
  bevelSegments: 2,
  curveSegments: 8,
})
  .translate(
    -(Math.max(...xs) + Math.min(...xs)) / 2,
    -(Math.max(...ys) + Math.min(...ys)) / 2,
    0,
  )
  .scale(scale, scale, scale)
  .rotateX(-Math.PI / 2) // lie flat, top of the letter toward the hinge
  .translate(0, LOGO.top, 0)

const accessor = (array, type) =>
  doc.createAccessor().setType(type).setArray(new Float32Array(array)).setBuffer(buffer)

function addMesh(parent, name, geometry, material, uv) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const primitive = doc
    .createPrimitive()
    .setAttribute('POSITION', accessor(flat.attributes.position.array, 'VEC3'))
    .setAttribute('NORMAL', accessor(flat.attributes.normal.array, 'VEC3'))
    .setMaterial(material)
  if (uv) primitive.setAttribute('TEXCOORD_0', accessor(uv(flat), 'VEC2'))
  const node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive))
  parent.addChild(node)
  return node
}

addMesh(
  parts.Button,
  'Logo',
  logo,
  doc
    .createMaterial('M_Logo')
    .setBaseColorFactor(LOGO_COLOR)
    .setRoughnessFactor(0.6)
    .setMetallicFactor(0),
)

/* ---------- 4: the stand ---------- */
const tilt = MathUtils.degToRad(STAND.tilt)
const head = doc
  .createNode('Head')
  .setRotation([Math.sin(tilt / 2), 0, 0, Math.cos(tilt / 2)])
for (const node of Object.values(parts)) head.addChild(node)
const stand = doc.createNode('Stand')
group.addChild(head).addChild(stand)

// A seamless steel tile: the patch, mirrored in both directions
async function steelTexture(source, name, isNormal) {
  const patch = await sharp(Buffer.from(source.getImage())).extract(STEEL_PATCH).png().toBuffer()
  // A mirrored normal map also needs its mirrored axis inverted
  const mirror = async (input, axis) => {
    const flipped = sharp(input)[axis === 'x' ? 'flop' : 'flip']().removeAlpha()
    if (!isNormal) return flipped.png().toBuffer()
    const sign = axis === 'x' ? [-1, 1, 1] : [1, -1, 1]
    return flipped
      .linear(sign, sign.map((v) => (v < 0 ? 255 : 0)))
      .png()
      .toBuffer()
  }
  const { width, height } = STEEL_PATCH
  const canvas = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#000' } })
  const wide = await canvas(width * 2, height)
    .composite([
      { input: patch, left: 0, top: 0 },
      { input: await mirror(patch, 'x'), left: width, top: 0 },
    ])
    .png()
    .toBuffer()
  const tile = await canvas(width * 2, height * 2)
    .composite([
      { input: wide, left: 0, top: 0 },
      { input: await mirror(wide, 'y'), left: 0, top: height },
    ])
    .webp({ quality: 88 })
    .toBuffer()
  return doc.createTexture(name).setImage(new Uint8Array(tile)).setMimeType('image/webp')
}
const steelMaps = {
  color: await steelTexture(baseMaterial.getBaseColorTexture(), 'Steel_BaseColor'),
  normal: await steelTexture(baseMaterial.getNormalTexture(), 'Steel_Normal', true),
  roughness: await steelTexture(baseMaterial.getMetallicRoughnessTexture(), 'Steel_MetallicRoughness'),
}
const steel = (name, tint) =>
  doc
    .createMaterial(name)
    .setBaseColorFactor(tint)
    .setBaseColorTexture(steelMaps.color)
    .setNormalTexture(steelMaps.normal)
    .setMetallicRoughnessTexture(steelMaps.roughness)
const postSteel = steel('M_Post', STEEL)
const darkSteel = steel('M_Bracket', DARK_STEEL)

// Projects the steel from whichever side each triangle faces
function steelUv(geometry) {
  const { position, normal } = geometry.attributes
  const uv = []
  for (let i = 0; i < position.count; i += 3) {
    const n = [0, 1, 2].map((axis) =>
      Math.abs(normal.getComponent(i, axis) + normal.getComponent(i + 1, axis) + normal.getComponent(i + 2, axis)),
    )
    const facing = n.indexOf(Math.max(...n))
    for (let k = i; k < i + 3; k++) {
      const [x, y, z] = [position.getX(k), position.getY(k), position.getZ(k)]
      const [u, v] = facing === 0 ? [z, y] : facing === 1 ? [x, z] : [x, y]
      // Offset so the tile's mirror line falls on the post's edges, not its faces
      uv.push(u / STEEL_TILE.width + 0.25, -v / STEEL_TILE.height)
    }
  }
  return uv
}

const { post, bracket, plate, base } = STAND
const box = (w, h, d, corner) => new RoundedBoxGeometry(w, h, d, 3, corner)

// Plate under the housing, tilted with it
addMesh(
  head,
  'MountPlate',
  box(plate.width, plate.thickness, plate.depth, 0.005).translate(0, -plate.thickness / 2, 0),
  darkSteel,
  steelUv,
)

// Bracket: level at the post, sloped at the top to meet the plate
const slopeAt = (z) => -z * Math.tan(tilt) - plate.thickness / Math.cos(tilt)
const half = bracket.depth / 2
const bracketBottom = slopeAt(half) - bracket.skirt
const bevel = 0.006
const side = new Shape()
side.moveTo(-half + bevel, bracketBottom + bevel)
side.lineTo(half - bevel, bracketBottom + bevel)
side.lineTo(half - bevel, slopeAt(-half + bevel) - bevel)
side.lineTo(-half + bevel, slopeAt(half - bevel) - bevel)
side.closePath()
addMesh(
  stand,
  'Bracket',
  new ExtrudeGeometry(side, {
    depth: bracket.width - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
  })
    .translate(0, 0, -bracket.width / 2 + bevel)
    .rotateY(Math.PI / 2),
  darkSteel,
  steelUv,
)

// Post: starts inside the bracket and runs down out of the picture
const postTop = bracketBottom + 0.03
addMesh(
  stand,
  'Post',
  box(post.width, post.length, post.width, post.corner).translate(0, postTop - post.length / 2, 0),
  postSteel,
  steelUv,
)
const floor = postTop - post.length
addMesh(
  stand,
  'BasePlate',
  box(base.width, base.thickness, base.width, 0.006).translate(0, floor + base.thickness / 2, 0),
  darkSteel,
  steelUv,
)

// Hex bolts: two on each side of the bracket, four on the base plate
const bolt = () => new CylinderGeometry(0.0095, 0.0105, 0.009, 6)
let boltCount = 0
const addBolt = (geometry) =>
  addMesh(stand, `Bolt_${++boltCount}`, geometry, postSteel, steelUv)
for (const x of [-1, 1]) {
  for (const z of [-0.045, 0.045]) {
    addBolt(
      bolt()
        .rotateZ(Math.PI / 2)
        .translate(x * (bracket.width / 2 + 0.003), bracketBottom + 0.034, z),
    )
    addBolt(bolt().translate(x * 0.135, floor + base.thickness + 0.003, z * 3))
  }
}

await doc.transform(prune())

/* ---------- 5: textures ---------- */
const triangles = []
for (const name of PARTS) {
  const primitive = parts[name].getMesh().listPrimitives()[0]
  const uv = primitive.getAttribute('TEXCOORD_0')
  const indices = primitive.getIndices()
  for (let i = 0; i < indices.getCount(); i += 3) {
    triangles.push(
      [0, 1, 2]
        .map((k) => uv.getElement(indices.getScalar(i + k), []))
        .map(([u, v]) => `${(u * TEXTURE_SIZE).toFixed(1)},${(v * TEXTURE_SIZE).toFixed(1)}`)
        .join(' '),
    )
  }
}
const mask = await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TEXTURE_SIZE}" height="${TEXTURE_SIZE}">` +
      `<g fill="#fff" stroke="#fff" stroke-width="${UV_PADDING * 2}" stroke-linejoin="round">` +
      triangles.map((t) => `<polygon points="${t}"/>`).join('') +
      '</g></svg>',
  ),
)
  .png()
  .toBuffer()

doc.createExtension(EXTTextureWebP).setRequired(true)
for (const texture of root.listTextures()) {
  if (texture.getName().startsWith('Steel_')) continue
  const isNormal = /normal/i.test(texture.getName())
  const masked = await sharp(Buffer.from(texture.getImage()))
    .resize(TEXTURE_SIZE, TEXTURE_SIZE)
    .ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer()
  const image = await sharp(masked)
    .flatten({ background: isNormal ? '#8080ff' : '#4a4a4a' })
    .webp({ quality: isNormal ? 88 : 82 })
    .toBuffer()
  texture.setImage(new Uint8Array(image)).setMimeType('image/webp')
}

await doc.transform(unpartition())
mkdirSync('src/assets/3d', { recursive: true })
await io.write(OUT, doc)
console.log(`${OUT}  ${(statSync(OUT).size / 1024).toFixed(0)} KB`)
