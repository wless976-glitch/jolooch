// Camera-like finish: speed blur, lens fringing, colour grade, vignette and film grain.
export const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSpeed: { value: 0 },
    uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSpeed;
    uniform float uTime;
    varying vec2 vUv;

    float noise(vec2 point) {
      return fract(sin(dot(point, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 fromCenter = vUv - vec2(0.5, 0.56);
      float sceneMask = smoothstep(0.3, 0.48, vUv.y) * (1.0 - smoothstep(0.36, 0.5, abs(fromCenter.x)));
      float blur = uSpeed * 0.03 * sceneMask;

      vec3 color = vec3(0.0);
      for (int i = 0; i < 10; i++) {
        float step = float(i) / 9.0;
        color += texture2D(tDiffuse, vUv - fromCenter * blur * step).rgb;
      }
      color /= 10.0;

      float edge = dot(fromCenter, fromCenter);
      vec2 fringe = fromCenter * edge * 0.007;
      color.r = mix(color.r, texture2D(tDiffuse, vUv + fringe).r, 0.7);
      color.b = mix(color.b, texture2D(tDiffuse, vUv - fringe).b, 0.7);

      float luma = dot(color, vec3(0.299, 0.587, 0.114));
      color = mix(vec3(luma), color, 1.06);
      color = (color - 0.5) * 1.05 + 0.5;
      color *= vec3(1.02, 1.0, 0.97);

      float vignette = smoothstep(0.95, 0.3, length(fromCenter * vec2(1.0, 1.25)));
      color *= mix(0.62, 1.0, vignette);
      color += (noise(vUv * 900.0 + fract(uTime)) - 0.5) * 0.04;

      gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    }
  `,
};
