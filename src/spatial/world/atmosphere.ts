import * as THREE from 'three';

// Céu, névoa e luz: um sol coerente entre todas as vistas (oeste, baixo, âmbar).
// Natureza fria/suave; interiores quentes. Dia (fim de tarde) e noite.

export interface LightPreset {
  zenith: string;
  horizon: string;
  ground: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fog: string;
  fogDensity: number;
  exposure: number;
  interior: number; // fator de luz interna (emissivo)
  lamps: number;
  sunGlow: number;
}

export const PRESETS: Record<'day' | 'night', LightPreset> = {
  day: {
    zenith: '#8FA3A4',
    horizon: '#E3D6BC',
    ground: '#A9AE97',
    sunColor: '#FFD6A1',
    sunIntensity: 3.1,
    hemiSky: '#D4DDD8',
    hemiGround: '#6A6650',
    hemiIntensity: 0.78,
    fog: '#C9CABA',
    fogDensity: 0.00035,
    exposure: 1.0,
    interior: 0.55,
    lamps: 0.0,
    sunGlow: 1,
  },
  night: {
    zenith: '#0E1A22',
    horizon: '#2E3C44',
    ground: '#1B2226',
    sunColor: '#A9C1E0',
    sunIntensity: 0.32,
    hemiSky: '#3A4E5E',
    hemiGround: '#141A1C',
    hemiIntensity: 0.55,
    fog: '#25313A',
    fogDensity: 0.00052,
    exposure: 1.05,
    interior: 2.2,
    lamps: 2.6,
    sunGlow: 0.15,
  },
};

/** Direção do sol: oeste-sudoeste, elevação ~16°. */
export const SUN_DIR = new THREE.Vector3(-0.82, 0.29, 0.49).normalize();

export function buildSky() {
  const uniforms = {
    uZenith: { value: new THREE.Color(PRESETS.day.zenith) },
    uHorizon: { value: new THREE.Color(PRESETS.day.horizon) },
    uGround: { value: new THREE.Color(PRESETS.day.ground) },
    uSunDir: { value: SUN_DIR.clone() },
    uSunColor: { value: new THREE.Color('#FFD39A') },
    uSunGlow: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGround; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSunGlow; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 sky = mix(uHorizon, uZenith, pow(smoothstep(-0.02, 0.55, h), 0.75));
        sky = mix(uGround, sky, smoothstep(-0.08, 0.0, h));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        sky += uSunColor * (pow(s, 7.0) * 0.28 + pow(s, 90.0) * 0.6 + pow(s, 1800.0) * 2.5) * uSunGlow;
        // faixa de bruma quente junto ao horizonte
        sky = mix(sky, uHorizon * 1.04, exp(-abs(h) * 24.0) * 0.35);
        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(5200, 48, 24), mat);
  mesh.name = 'sky';
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms, material: mat };
}

export interface LightRig {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  fog: THREE.FogExp2;
  apply(t: number, sky: ReturnType<typeof buildSky>, renderer: THREE.WebGLRenderer): LightPreset;
}

const lerpC = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);

export function buildLights(shadowSize: number): LightRig {
  const sun = new THREE.DirectionalLight(PRESETS.day.sunColor, PRESETS.day.sunIntensity);
  sun.position.copy(SUN_DIR).multiplyScalar(900);
  sun.target.position.set(0, 0, 40);
  sun.castShadow = shadowSize > 0;
  if (shadowSize > 0) {
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    const c = sun.shadow.camera;
    c.left = -360;
    c.right = 360;
    c.top = 330;
    c.bottom = -330;
    c.near = 200;
    c.far = 1800;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.6;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
  }
  const hemi = new THREE.HemisphereLight(PRESETS.day.hemiSky, PRESETS.day.hemiGround, PRESETS.day.hemiIntensity);
  const fog = new THREE.FogExp2(PRESETS.day.fog, PRESETS.day.fogDensity);
  return {
    sun,
    hemi,
    fog,
    apply(t, sky, renderer) {
      const A = PRESETS.day, B = PRESETS.night;
      const n = (a: number, b: number) => a + (b - a) * t;
      sun.color.copy(lerpC(A.sunColor, B.sunColor, t));
      sun.intensity = n(A.sunIntensity, B.sunIntensity);
      hemi.color.copy(lerpC(A.hemiSky, B.hemiSky, t));
      hemi.groundColor.copy(lerpC(A.hemiGround, B.hemiGround, t));
      hemi.intensity = n(A.hemiIntensity, B.hemiIntensity);
      fog.color.copy(lerpC(A.fog, B.fog, t));
      fog.density = n(A.fogDensity, B.fogDensity);
      sky.uniforms.uZenith.value.copy(lerpC(A.zenith, B.zenith, t));
      sky.uniforms.uHorizon.value.copy(lerpC(A.horizon, B.horizon, t));
      sky.uniforms.uGround.value.copy(lerpC(A.ground, B.ground, t));
      sky.uniforms.uSunGlow.value = n(A.sunGlow, B.sunGlow);
      renderer.toneMappingExposure = n(A.exposure, B.exposure);
      return {
        ...A,
        interior: n(A.interior, B.interior),
        lamps: n(A.lamps, B.lamps),
      };
    },
  };
}
