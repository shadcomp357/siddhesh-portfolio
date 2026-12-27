// The drawn look: flat colour in two or three clean steps, coloured shade, and thin dark lines.
import { BackSide, Color, MeshLambertMaterial, ShaderMaterial, type Side, type Texture } from 'three'

/** Shared by everything drawn, so the light changes everywhere at once as the road climbs. */
export const light = {
  /** What a colour is multiplied by in the light, and in the shade. */
  sun: { value: new Color(1.06, 1.02, 0.94) },
  shade: { value: new Color(0.5, 0.55, 0.8) },
  time: { value: 0 },
}
export const wind = /* glsl */ `
  uniform float uTime;
  vec2 windAt(vec3 p) { float a = uTime * 1.15 + p.x * .22 - p.z * .17; return vec2(sin(a) + .45 * sin(a * 2.3 + p.z), cos(a * .8) * .5) * .5; }`

type Options = {
  /** Where light turns to shade: 0 is a quarter turn away from the sun. */
  cut?: number
  soft?: number
  /** How strong the brightest step is. 0 leaves it out. */
  glow?: number
  side?: Side
  /** The guide's face picture. Shapes then carry an "extra" attribute: u, v and kind (0 cloth, 1 face, 2 hair). */
  face?: { map: { value: Texture | null }; frame: { value: number }; mood: { value: number } }
  /** Extra GLSL for the vertex and the colour. */
  vertexHead?: string
  vertex?: string
  colourHead?: string
  colour?: string
  uniforms?: Record<string, { value: unknown }>
  key?: string
  alphaTest?: number
}
export function cel({ cut = 0.08, soft = 0.02, glow = 0.1, side, face, vertexHead = '', vertex = '', colourHead = '', colour = '', uniforms = {}, key = '', alphaTest }: Options = {}) {
  const m = new MeshLambertMaterial({ vertexColors: true, ...(side !== undefined && { side }), ...(alphaTest && { alphaTest }) })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { uSun: light.sun, uShade: light.shade, uTime: light.time }, face && { uFace: face.map, uFrame: face.frame, uMood: face.mood })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${wind}\n${face ? 'attribute vec3 extra; varying vec3 vExtra;' : ''}\n${vertexHead}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${face ? 'vExtra = extra;' : ''}\n${vertex}`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uSun, uShade; uniform float uTime; float celN = -1., celS = 1.;\n${face ? 'uniform sampler2D uFace; uniform float uFrame, uMood; varying vec3 vExtra;' : ''}\n${colourHead}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${face ? 'if (vExtra.z > .5 && vExtra.z < 1.5) diffuseColor.rgb = texture2D(uFace, vec2((uFrame + clamp(vExtra.x, .004, .996)) / 3., (1. - uMood + clamp(vExtra.y, .004, .996)) * .5)).rgb;' : ''}\n${colour}`)
      .replace('#include <lights_lambert_pars_fragment>', /* glsl */ `#include <lights_lambert_pars_fragment>
        void RE_Direct_Cel(const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 c, const in LambertMaterial m, inout ReflectedLight r) {
          celN = dot(n, l.direction); celS = l.color.r / max(directionalLights[0].color.r, 1e-4);
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Cel`)
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', /* glsl */ `
        float lit = smoothstep(${(cut - soft).toFixed(3)}, ${(cut + soft).toFixed(3)}, celN) * smoothstep(.32, .68, celS);
        vec3 inLight = diffuseColor.rgb * uSun, inShade = diffuseColor.rgb * uShade;
        // Even in the shade, what faces the sky is a little lighter.
        float sky = dot(normal, viewMatrix[1].xyz);
        inShade *= .9 + .22 * smoothstep(.28, .36, sky);
        vec3 outgoingLight = mix(inShade, inLight, lit);
        outgoingLight += diffuseColor.rgb * uSun * ${glow.toFixed(3)} * lit * smoothstep(.76, .8, celN);
        ${face ? `if (vExtra.z > 1.5 && vExtra.z < 2.5) {
          // Hair: its own dark and light, and a broken band of shine towards the sky.
          outgoingLight = mix(diffuseColor.rgb * vec3(.5, .48, .6), diffuseColor.rgb * uSun, lit);
          float across = abs(vExtra.y - .5) * 4., strand = abs(fract(vExtra.y * 9. + vExtra.x * .7) - .5);
          outgoingLight *= 1. - .3 * smoothstep(.44, .47, strand) * step(across, .95) * step(.02, vExtra.x);
          float gloss = dot(normal, normalize(normalize(vViewPosition) + vec3(-.3, 1., 0.)));
          float shine = step(abs(vExtra.x - .33), .105 * (1. - across * .9) + .02 * sin(vExtra.y * 60.)) * step(.02, vExtra.x);
          outgoingLight = mix(outgoingLight, vec3(.17, .165, .29), shine * smoothstep(.6, .62, gloss) * lit);
        }` : ''}`)
  }
  m.customProgramCacheKey = () => `cel${cut}${soft}${glow}${face ? 'f' : ''}${key}`
  return m
}

/** Thin dark lines: the same shape once more, a little bigger, seen from the inside. */
export const line = { px: { value: 1 } }
export function inkLine(width = 1, colour = '#2a1c2a', keep = 0.16, kind: 'plain' | 'bricks' | 'guide' = 'plain') {
  return new ShaderMaterial({
    defines: kind === 'bricks' ? { BRICKS: '' } : kind === 'guide' ? { GUIDE: '' } : {},
    side: BackSide,
    uniforms: { uPx: line.px, uWide: { value: width }, uInk: { value: new Color(colour) }, uKeep: { value: keep } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec3 color; varying vec3 vC; uniform float uPx, uWide;
      #ifdef BRICKS
        attribute vec3 lean;
      #endif
      #ifdef GUIDE
        attribute vec3 extra;
      #endif
      void main() {
        vC = color;
        #include <beginnormal_vertex>
        #ifdef BRICKS
          objectNormal = lean;
        #endif
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 at = vec4(transformed, 1.); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          at = instanceMatrix * at; n = mat3(instanceMatrix) * n;
        #endif
        at = modelViewMatrix * at; n = normalize(normalMatrix * n);
        // Even on screen up close, thinner further away.
        float far = max(-at.z, .1);
        float w = uPx * uWide * min(far, 3.4 * pow(far, .32));
        #ifdef GUIDE
          // Fine things like the glasses go without a line; the face gets a thinner one.
          w *= extra.z > 2.5 ? 0. : extra.z > .5 && extra.z < 1.5 ? .8 : 1.;
        #endif
        at.xyz += n * w;
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; uniform vec3 uInk; uniform float uKeep;
      void main() { gl_FragColor = vec4(mix(uInk, vC, uKeep), 1.);
        #include <colorspace_fragment>
      }`,
  })
}
