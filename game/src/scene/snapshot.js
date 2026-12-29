import {
  DepthTexture, FramebufferTexture, GLSL3, Mesh, MeshBasicMaterial, NearestFilter, NoBlending, OrthographicCamera,
  PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget,
} from 'three';

/**
 * Fotografia da cena parada. Enquanto só as luzes se mexem, cada imagem copia esta
 * fotografia em vez de voltar a desenhar a placa toda. Guarda também a profundidade,
 * para as luzes continuarem a passar por trás dos blocos e dos chips.
 */
export class Snapshot {
  constructor() {
    this.size = new Vector2();
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: { picture: { value: null }, depth: { value: null } },
      vertexShader: 'out vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        in vec2 at;
        out vec4 color;
        uniform sampler2D picture;
        uniform highp sampler2D depth;
        void main() {
          color = texture(picture, at);
          gl_FragDepth = texture(depth, at).r;
        }`,
      blending: NoBlending,
      toneMapped: false,
    });
    const sheet = new Mesh(new PlaneGeometry(2, 2), this.material);
    sheet.frustumCulled = false;
    this.scene = new Scene();
    this.scene.add(sheet);
    this.solid = new MeshBasicMaterial();
  }

  /** Copia o que acabou de ser desenhado no ecrã e mede a profundidade de cada ponto. */
  take(renderer, scene, camera) {
    const { width, height } = renderer.getDrawingBufferSize(this.size);
    if (!this.picture || this.picture.image.width !== width || this.picture.image.height !== height) {
      if (this.picture) {
        this.picture.dispose();
        this.target.dispose();
      }
      this.picture = new FramebufferTexture(width, height);
      this.target = new WebGLRenderTarget(width, height, {
        depthTexture: new DepthTexture(width, height), minFilter: NearestFilter, magFilter: NearestFilter,
      });
      this.material.uniforms.picture.value = this.picture;
      this.material.uniforms.depth.value = this.target.depthTexture;
    }
    renderer.copyFramebufferToTexture(this.picture);
    // Etiquetas, sombras e luzes são transparentes: não tapam nada.
    const hidden = [];
    scene.traverse((item) => {
      if (item.isMesh && item.visible && item.material.transparent) {
        hidden.push(item);
        item.visible = false;
      }
    });
    scene.overrideMaterial = this.solid;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    hidden.forEach((item) => { item.visible = true; });
  }

  show(renderer) {
    renderer.render(this.scene, this.camera);
  }
}
