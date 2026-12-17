import {
  DepthTexture,
  HalfFloatType,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three'

// Camera-style soft focus: sharp at the focus distance, softer with distance
// from it. One gather pass (after Dennis Gustafsson's single-pass bokeh) that
// also blurs the edges into the transparent page behind the object.
const fragmentShader = /* glsl */ `
  #include <common>
  #include <packing>
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform vec2 texel;
  uniform vec2 planes;
  uniform vec3 focus; // distance, sharp range, falloff
  uniform float maxBlur;
  varying vec2 vUv;

  float distanceAt(vec2 uv) {
    float depth = texture2D(tDepth, uv).r;
    return depth >= 1.0 ? planes.y : -perspectiveDepthToViewZ(depth, planes.x, planes.y);
  }

  float blurAt(float d) {
    return clamp((abs(d - focus.x) - focus.y) / focus.z, 0.0, 1.0) * maxBlur;
  }

  #define SEARCH_SAMPLES 128
  const float GOLDEN_ANGLE = 2.39996323;

  void main() {
    float centerDistance = distanceAt(vUv);
    bool centerEmpty = centerDistance >= planes.y;
    float centerBlur = centerEmpty ? 0.0 : blurAt(centerDistance);
    vec4 color = texture2D(tColor, vUv);

    // First find the widest blur that reaches this pixel, so the samples can
    // be packed into exactly that circle.
    float reach = centerBlur;
    float angle = 0.0;
    for (int i = 0; i < SEARCH_SAMPLES; i++) {
      float radius = maxBlur * (float(i) + 0.5) / float(SEARCH_SAMPLES);
      float d = distanceAt(vUv + vec2(cos(angle), sin(angle)) * texel * radius);
      if (d < centerDistance) {
        float blur = blurAt(d);
        if (blur + 1.0 >= radius) reach = max(reach, blur);
      }
      angle += GOLDEN_ANGLE;
    }
    // The empty page has no blur of its own: it takes the blur of the object
    // reaching it, so a soft edge fades evenly on both sides.
    if (centerEmpty) centerBlur = reach;

    float total = 1.0;
    float spacing = max(0.35, reach * reach / 260.0);
    float radius = spacing;
    angle = 0.0;
    for (int i = 0; i < 180; i++) {
      if (reach < 0.5 || radius >= reach) break;
      vec2 uv = vUv + vec2(cos(angle), sin(angle)) * texel * radius;
      float d = distanceAt(uv);
      float blur = d >= planes.y ? centerBlur : blurAt(d);
      // Things behind a sharp edge must not smear over it
      if (d > centerDistance) blur = min(blur, centerBlur * 2.0);
      float weight = smoothstep(radius - 0.5, radius + 0.5, blur);
      color += mix(color / total, texture2D(tColor, uv), weight);
      total += 1.0;
      angle += GOLDEN_ANGLE;
      radius += spacing / radius;
    }
    color /= total;

    // Tone-map the straight color, then return to premultiplied alpha
    gl_FragColor = vec4(color.rgb / max(color.a, 1e-4), color.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`

export function createDepthOfField(renderer) {
  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    samples: 4,
    depthTexture: new DepthTexture(1, 1),
  })
  const material = new ShaderMaterial({
    uniforms: {
      tColor: { value: target.texture },
      tDepth: { value: target.depthTexture },
      texel: { value: new Vector2() },
      planes: { value: new Vector2() },
      focus: { value: null },
      maxBlur: { value: 0 },
    },
    vertexShader:
      'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const quadScene = new Scene()
  quadScene.add(quad)
  const quadCamera = new OrthographicCamera()
  const size = new Vector2()

  return {
    // `focus` is a Vector3: distance, sharp range, falloff. `maxBlur` is in px.
    render(scene, camera, focus, maxBlur) {
      renderer.getDrawingBufferSize(size)
      target.setSize(size.x, size.y)
      material.uniforms.texel.value.set(1 / size.x, 1 / size.y)
      material.uniforms.planes.value.set(camera.near, camera.far)
      material.uniforms.focus.value = focus
      material.uniforms.maxBlur.value = maxBlur * renderer.getPixelRatio()
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(quadScene, quadCamera)
    },
    dispose() {
      target.depthTexture.dispose()
      target.dispose()
      material.dispose()
      quad.geometry.dispose()
    },
  }
}
