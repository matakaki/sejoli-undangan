import * as T from "three";

// Project the illustrated foreground over the live aisle. The centre of the
// innermost arch is at (180, 177) on the 360 x 640 reference frame.
export function makeTakdirGate(image: T.Texture) {
  const uniforms = {
    picture: { value: image },
    aspect: { value: 9 / 16 },
    travel: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 screenUV;
      void main() {
        screenUV = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D picture;
      uniform float travel;
      uniform float aspect;
      varying vec2 screenUV;
      void main() {
        float ratio = aspect / (9. / 16.);
        vec2 crop = min(vec2(ratio, 1. / ratio), vec2(1.));
        vec2 gate = vec2(.5, .7234);
        vec2 centre = (gate - vec2(.5, .55) * (1. - crop)) / crop;
        centre.y = mix(centre.y, .53, smoothstep(0., .88, travel));
        float zoom = 1. + 3.4 * travel * travel;
        vec2 p = (screenUV - centre) * crop / zoom;
        vec2 uv = gate + p;
        // Reveal the real venue through the arch first. Its soft edge grows
        // past the frame while the couple in the foreground moves offscreen.
        float aperture = length(p / vec2(.149, .122));
        float edge = mix(-.48, 2.6, smoothstep(.22, 1., travel));
        float alpha = smoothstep(edge - .36, edge + .36, aperture);
        alpha *= 1. - smoothstep(.68, 1., travel);
        gl_FragColor = vec4(texture2D(picture, uv).rgb, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 100;
  return {
    mesh,
    update(z: number, aspect: number) {
      uniforms.aspect.value = aspect;
      uniforms.travel.value = T.MathUtils.clamp((12.6 - z) / 3.65, 0, 1);
      mesh.visible = uniforms.travel.value < 1;
    },
  };
}
