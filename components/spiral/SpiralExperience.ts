import * as THREE from "three";
import { getMuxPoster, type SpiralProject } from "@/lib/spiral-projects";

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, min: number, max: number): number =>
  Math.min(Math.max(v, min), max);

const vertexShader = /* glsl */ `
varying vec2 vUv;
varying float vScreenY;
#define PI 3.14159265359

uniform float uScrollSpeed;

void main() {
  vec3 worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 newPosition = position;
  newPosition.z = sin(uv.x * PI) * 0.2;

  vec4 modelPosition = modelMatrix * vec4(newPosition, 1.0);
  vec4 viewPosition = viewMatrix * modelPosition;
  viewPosition.x += pow(worldPosition.y, 2.0) * 0.1;
  viewPosition.x += sin(uv.y * PI) * uScrollSpeed * 2.0;

  vec4 projectedPosition = projectionMatrix * viewPosition;
  gl_Position = projectedPosition;

  vUv = uv;
  vScreenY = (projectedPosition.y / projectedPosition.w) * 0.5 + 0.5;
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D uTexture;
uniform float uColorStrength;
uniform float uZoom;
uniform vec2 uPlaneSizes;
uniform vec2 uImageSizes;
uniform float uRevealProgress;
uniform vec3 uBgColor;

varying vec2 vUv;
varying float vScreenY;

float roundedRectSDF(vec2 uv, vec2 size, float radius) {
  vec2 d = abs(uv - 0.5) - size * 0.5 + radius;
  return length(max(d, 0.0)) - radius;
}

float remap(float value, float min1, float max1, float min2, float max2) {
  return min2 + (value - min1) * (max2 - min2) / (max1 - min1);
}

void main() {
  vec2 ratio = vec2(
    min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
    min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
  );

  vec2 uv = vec2(
    vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
    vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
  );

  vec2 zoomedUv = (uv - 0.5) / uZoom + 0.5;
  vec4 color;

  if (gl_FrontFacing) {
    color = texture2D(uTexture, zoomedUv);
    color = mix(color, vec4(0.0, 0.0, 0.0, 1.0), uColorStrength);
  } else {
    float offset = 40.0 / 1024.0;
    vec4 c = vec4(0.0);

    c += texture2D(uTexture, uv + vec2(-offset, -offset)) * 1.0;
    c += texture2D(uTexture, uv + vec2( 0.0,    -offset)) * 2.0;
    c += texture2D(uTexture, uv + vec2( offset, -offset)) * 1.0;
    c += texture2D(uTexture, uv + vec2(-offset,  0.0))    * 2.0;
    c += texture2D(uTexture, uv)                          * 4.0;
    c += texture2D(uTexture, uv + vec2( offset,  0.0))    * 2.0;
    c += texture2D(uTexture, uv + vec2(-offset,  offset)) * 1.0;
    c += texture2D(uTexture, uv + vec2( 0.0,     offset)) * 2.0;
    c += texture2D(uTexture, uv + vec2( offset,  offset)) * 1.0;
    c /= 16.0;

    color = mix(c, vec4(0.04, 0.04, 0.04, 1.0), 0.18);
  }

  float reveal = clamp(uRevealProgress, 0.0, 1.0);
  vec2 revealSize = vec2(reveal);
  float baseRadius = 0.05;
  float radius = baseRadius * reveal;

  float sdf = roundedRectSDF(vUv, revealSize, radius);
  float edge = 0.0025;
  float alpha = 1.0 - smoothstep(0.0, edge, sdf);
  alpha *= smoothstep(0.1, 1.0, uRevealProgress);

  float fadeBottom = clamp(remap(vScreenY, 0.0, 0.18, 0.0, 1.0), 0.0, 1.0);
  float fadeTop = clamp(remap(vScreenY, 0.82, 1.0, 1.0, 0.0), 0.0, 1.0);
  float edgeFade = fadeBottom * fadeTop;

  vec3 finalRgb = mix(uBgColor, color.rgb, mix(0.25, 1.0, edgeFade));
  gl_FragColor = vec4(finalRgb, alpha * mix(0.15, 1.0, edgeFade));
}
`;

function createFallbackTexture(project: SpiralProject): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 380;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 640, 380);
    grad.addColorStop(0, "#141418");
    grad.addColorStop(0.6, project.accent || "#21ffc0");
    grad.addColorStop(1, "#0a0a0a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 380);

    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "600 32px 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(project.title, 320, 190);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

interface PlaneUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTexture: THREE.Uniform<THREE.Texture>;
  uColorStrength: THREE.Uniform<number>;
  uZoom: THREE.Uniform<number>;
  uPlaneSizes: THREE.Uniform<THREE.Vector2>;
  uImageSizes: THREE.Uniform<THREE.Vector2>;
  uRevealProgress: THREE.Uniform<number>;
  uScrollSpeed: THREE.Uniform<number>;
  uBgColor: THREE.Uniform<THREE.Color>;
}

class ProjectPlane extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  public readonly experience: SpiralExperience;
  public readonly project: SpiralProject;
  public readonly index: number;
  public readonly projectsCount: number;
  public readonly centerIndex: number;

  public isHovered = false;
  public hoverProgress = 0;
  public hoverTarget = 0;

  public readonly baseScaleX = 1.7;
  public readonly baseScaleY = 1.0;

  public isHidden = true;
  public hiddenProgress = 1;
  public hiddenTarget = 1;

  public readonly verticalGap = 0.5;
  public readonly angleGap = 0.85;
  public readonly baseRadius = 2.0;

  private readonly planeUniforms: PlaneUniforms;

  constructor(
    experience: SpiralExperience,
    index: number,
    project: SpiralProject,
    projectsCount: number,
    geometry: THREE.PlaneGeometry,
    texture: THREE.Texture
  ) {
    const img = texture.image as { width?: number; height?: number } | undefined;
    const imgW = img?.width || 640;
    const imgH = img?.height || 380;

    const uniforms: PlaneUniforms = {
      uTexture: new THREE.Uniform(texture),
      uColorStrength: new THREE.Uniform(0),
      uZoom: new THREE.Uniform(1),
      uPlaneSizes: new THREE.Uniform(new THREE.Vector2(1.7, 1.0)),
      uImageSizes: new THREE.Uniform(new THREE.Vector2(imgW, imgH)),
      uRevealProgress: new THREE.Uniform(0),
      uScrollSpeed: new THREE.Uniform(0),
      uBgColor: new THREE.Uniform(new THREE.Color(0x0a0a0a)),
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: true,
    });

    super(geometry, material);

    this.planeUniforms = uniforms;
    this.experience = experience;
    this.project = project;
    this.index = index;
    this.projectsCount = projectsCount;
    this.centerIndex = Math.floor(this.projectsCount / 2);

    this.scale.set(this.baseScaleX, this.baseScaleY, 1);
    this.update(16);
  }

  public setTexture(texture: THREE.Texture): void {
    this.planeUniforms.uTexture.value = texture;
    const img = texture.image as { width?: number; height?: number } | undefined;
    if (img) {
      this.planeUniforms.uImageSizes.value.set(
        img.width || 640,
        img.height || 380
      );
    }
  }

  public reveal(): void {
    this.isHidden = false;
    this.hiddenTarget = 0;
  }

  public hide(): void {
    this.isHidden = true;
    this.hiddenTarget = 1;
  }

  public setHovered(state: boolean): void {
    this.isHovered = state;
    this.hoverTarget = state ? 1 : 0;
  }

  public setBgColor(hex: number): void {
    this.planeUniforms.uBgColor.value.setHex(hex);
  }

  public update(delta: number): void {
    const dir = this.isHidden ? 1.5 : -1.5;
    const hoverLerpSpeed = this.isHovered ? 0.09 : 0.07;
    const hFactor = 1 - Math.pow(1 - hoverLerpSpeed, delta * 0.2);
    this.hoverProgress = lerp(this.hoverProgress, this.hoverTarget, hFactor);

    const hideFactor = 1 - Math.pow(1 - 0.05, delta * 0.15);
    this.hiddenProgress = lerp(this.hiddenProgress, this.hiddenTarget, hideFactor);

    let wrapped = this.index - this.experience.scrollOffset;
    wrapped =
      ((wrapped % this.projectsCount) + this.projectsCount) % this.projectsCount;

    const rel = wrapped - this.centerIndex;
    const y = rel * this.verticalGap - 0.8 - this.hiddenProgress * dir;
    const radius = this.baseRadius * (1 - this.hiddenProgress / 2);
    const angle = rel * this.angleGap;

    this.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    this.rotation.y = -angle + Math.PI / 2;

    this.planeUniforms.uColorStrength.value = 0.55 * this.hoverProgress;
    this.planeUniforms.uZoom.value = 1 + 0.05 * this.hoverProgress;
    this.planeUniforms.uRevealProgress.value =
      (1 - this.hoverProgress * 0.05) * (1 - this.hiddenProgress);
    this.planeUniforms.uScrollSpeed.value = this.experience.wheelDeltaY;
  }
}

export interface SpiralCallbacks {
  onHover?: (project: SpiralProject | null) => void;
  onSelect?: (project: SpiralProject) => void;
  onReady?: () => void;
}

export class SpiralExperience {
  public readonly canvas: HTMLCanvasElement;
  public readonly projects: SpiralProject[];
  private readonly onHover: (project: SpiralProject | null) => void;
  private readonly onSelect: (project: SpiralProject) => void;
  private readonly onReady: () => void;

  private width = 1;
  private height = 1;
  private pixelRatio = 1;

  public isActive = true;
  public isPaused = false;
  public menuOpened = false;
  private isDestroyed = false;
  private readyFired = false;
  private rafId: number | null = null;
  private lastTime = 0;

  // Scroll & drift physics
  private readonly easing = 0.1;
  public wheelDeltaY = 0;
  private targetWheelDeltaY = 0;
  private readonly minWheelSpeed = 0.002;
  private wheelDirection = 1;
  public scrollOffset = 2.6;

  // Pointer / drag state
  private readonly mouse = new THREE.Vector2(-99, -99);
  private readonly tempNormal = new THREE.Vector3();
  private readonly isTouchDevice: boolean;
  private pausedByVisibility = false;
  private pointerDown = false;
  private isDragging = false;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private dragVelocity = 0;
  private readonly DRAG_THRESHOLD = 8;

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private raycaster!: THREE.Raycaster;
  private renderer!: THREE.WebGLRenderer;
  private sharedGeometry!: THREE.PlaneGeometry;
  private readonly allocatedTextures = new Set<THREE.Texture>();
  private readonly timers = new Set<number>();
  private resizeObserver: ResizeObserver | null = null;

  private hoveredPlane: ProjectPlane | null = null;
  private projectPlanes: ProjectPlane[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    projects: SpiralProject[],
    callbacks: SpiralCallbacks = {}
  ) {
    this.canvas = canvas;
    this.projects = projects;
    this.onHover = callbacks.onHover ?? (() => {});
    this.onSelect = callbacks.onSelect ?? (() => {});
    this.onReady = callbacks.onReady ?? (() => {});

    const dims = this.measureContainer();
    this.width = dims.width;
    this.height = dims.height;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.lastTime = performance.now();
    this.isTouchDevice =
      "ontouchstart" in window || navigator.maxTouchPoints > 0;

    this.initScene();
    this.initPlanes();
    this.bindEvents();
    this.loop();
  }

  private measureContainer(): { width: number; height: number } {
    const target = this.canvas.parentElement ?? this.canvas;
    const rect = target.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || window.innerWidth || 1));
    const height = Math.max(
      1,
      Math.round(rect.height || window.innerHeight || 1)
    );
    return { width, height };
  }

  private updateMouseNDC(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width || this.width || 1;
    const h = rect.height || this.height || 1;
    this.mouse.x = ((clientX - rect.left) / w) * 2 - 1;
    this.mouse.y = -((clientY - rect.top) / h) * 2 + 1;
  }

  private scheduleTimeout(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (!this.isDestroyed) fn();
    }, ms);
    this.timers.add(id);
  }

  private fireReadyOnce(): void {
    if (this.readyFired || this.isDestroyed) return;
    this.readyFired = true;
    this.onReady();
  }

  private initScene(): void {
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      this.width < 900 ? 45 : 35,
      this.width / this.height,
      0.1,
      100
    );
    this.camera.position.set(0, 0, 8);
    this.scene.add(this.camera);

    this.raycaster = new THREE.Raycaster();

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      stencil: false,
    });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = false;
    this.renderer.setClearColor(0x0a0a0a, 0);
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.pixelRatio);
  }

  private initPlanes(): void {
    this.sharedGeometry = new THREE.PlaneGeometry(1, 1, 8, 8);
    const doubled = [...this.projects, ...this.projects];
    const total = doubled.length;

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    const textureMap = new Map<string, THREE.Texture>();
    let loadedCount = 0;
    const totalUnique = this.projects.length;

    this.projects.forEach((p) => {
      const fallback = createFallbackTexture(p);
      this.allocatedTextures.add(fallback);
      textureMap.set(p.slug, fallback);
    });

    doubled.forEach((project, idx) => {
      const tex = textureMap.get(project.slug)!;
      const plane = new ProjectPlane(
        this,
        idx,
        project,
        total,
        this.sharedGeometry,
        tex
      );
      this.projectPlanes.push(plane);
      this.scene.add(plane);
    });

    this.projects.forEach((project) => {
      const url =
        project.imageUrl ||
        getMuxPoster(project.playbackId, project.thumbTime, 768, 452);

      loader.load(
        url,
        (tex) => {
          if (this.isDestroyed) {
            tex.dispose();
            return;
          }
          this.allocatedTextures.add(tex);
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;

          this.projectPlanes.forEach((plane) => {
            if (plane.project.slug === project.slug) {
              plane.setTexture(tex);
            }
          });

          loadedCount++;
          if (loadedCount === totalUnique) {
            this.fireReadyOnce();
          }
        },
        undefined,
        () => {
          loadedCount++;
          if (loadedCount === totalUnique) {
            this.fireReadyOnce();
          }
        }
      );
    });

    this.scheduleTimeout(() => this.fireReadyOnce(), 900);
  }

  private handleResize = (): void => {
    if (this.isDestroyed) return;
    const dims = this.measureContainer();
    this.width = dims.width;
    this.height = dims.height;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.camera.aspect = this.width / this.height;
    this.camera.fov = this.width < 900 ? 45 : 35;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.pixelRatio);
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.isPaused || this.menuOpened || !this.isActive) return;
    this.targetWheelDeltaY += e.deltaY * 0.00015;
    this.targetWheelDeltaY = clamp(this.targetWheelDeltaY, -2, 2);
    this.wheelDirection = e.deltaY >= 0 ? 1 : -1;
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.isPaused || this.isDestroyed) return;
    this.updateMouseNDC(e.clientX, e.clientY);

    if (this.pointerDown && !this.menuOpened && this.isActive) {
      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;
      if (!this.isDragging && Math.hypot(dx, dy) > this.DRAG_THRESHOLD) {
        this.isDragging = true;
      }
      if (this.isDragging) {
        const move =
          (e.clientY - this.lastY) * 0.65 - (e.clientX - this.lastX) * 0.45;
        this.targetWheelDeltaY -= move * 0.0022;
        this.targetWheelDeltaY = clamp(this.targetWheelDeltaY, -2, 2);
        if (Math.abs(move) > 0.1) this.wheelDirection = move < 0 ? 1 : -1;
        this.dragVelocity = move;
      }
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.isPaused || this.menuOpened || !this.isActive) return;
    this.pointerDown = true;
    this.isDragging = false;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.dragVelocity = 0;
  };

  private handleMouseUp = (): void => {
    if (!this.pointerDown) return;
    if (this.isDragging) {
      this.targetWheelDeltaY -= this.dragVelocity * 0.0015;
      this.targetWheelDeltaY = clamp(this.targetWheelDeltaY, -2, 2);
      this.scheduleTimeout(() => {
        this.isDragging = false;
      }, 40);
    }
    this.pointerDown = false;
  };

  private handleClick = (): void => {
    if (
      this.isPaused ||
      this.menuOpened ||
      !this.isActive ||
      this.isDragging
    ) {
      return;
    }
    if (this.hoveredPlane && this.hoveredPlane.hiddenProgress < 0.05) {
      const selected = this.hoveredPlane.project;
      this.canvas.style.cursor = "default";
      this.onSelect(selected);
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (this.isPaused || this.menuOpened || !this.isActive) return;
    const t = e.touches[0];
    if (!t) return;
    this.startX = t.clientX;
    this.startY = t.clientY;
    this.lastX = t.clientX;
    this.lastY = t.clientY;
    this.dragVelocity = 0;
    this.isDragging = false;
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.isPaused || this.menuOpened || !this.isActive) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - this.startX;
    const dy = t.clientY - this.startY;
    if (!this.isDragging && Math.hypot(dx, dy) > this.DRAG_THRESHOLD) {
      this.isDragging = true;
    }
    if (this.isDragging) {
      e.preventDefault();
      const move =
        -(t.clientX - this.lastX) * 0.5 + (t.clientY - this.lastY) * 0.5;
      this.targetWheelDeltaY -= move * 0.003;
      this.targetWheelDeltaY = clamp(this.targetWheelDeltaY, -2, 2);
      this.wheelDirection = move < 0 ? 1 : -1;
      this.dragVelocity = move;
    }
    this.lastX = t.clientX;
    this.lastY = t.clientY;
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (this.isPaused || this.menuOpened || !this.isActive) return;
    if (this.isDragging) {
      this.targetWheelDeltaY -= this.dragVelocity * 0.002;
      this.targetWheelDeltaY = clamp(this.targetWheelDeltaY, -2, 2);
    } else {
      const t = e.changedTouches[0];
      if (t) {
        this.updateMouseNDC(t.clientX, t.clientY);
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const hits = this.raycaster.intersectObjects<ProjectPlane>(
          this.projectPlanes
        );
        if (hits.length > 0) {
          const hit = hits[0];
          const plane = hit.object;
          if (hit.face) {
            const normal = hit.face.normal
              .clone()
              .transformDirection(plane.matrixWorld);
            if (
              plane.hiddenProgress < 0.05 &&
              normal.dot(this.raycaster.ray.direction) < 0
            ) {
              this.onSelect(plane.project);
            }
          }
        }
      }
    }
    this.isDragging = false;
    this.dragVelocity = 0;
  };

  private bindEvents(): void {
    const observeTarget = this.canvas.parentElement ?? this.canvas;
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize();
      });
      this.resizeObserver.observe(observeTarget);
    }

    window.addEventListener("resize", this.handleResize);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.canvas.addEventListener("wheel", this.handleWheel, { passive: true });
    window.addEventListener("mousemove", this.handleMouseMove, {
      passive: true,
    });
    this.canvas.addEventListener("mousedown", this.handleMouseDown);
    window.addEventListener("mouseup", this.handleMouseUp);
    this.canvas.addEventListener("click", this.handleClick);
    this.canvas.addEventListener("touchstart", this.handleTouchStart, {
      passive: true,
    });
    this.canvas.addEventListener("touchmove", this.handleTouchMove, {
      passive: false,
    });
    this.canvas.addEventListener("touchend", this.handleTouchEnd);
  }

  private handleVisibilityChange = (): void => {
    if (this.isDestroyed) return;
    if (document.hidden) {
      if (this.isActive && !this.isPaused) {
        this.pausedByVisibility = true;
        this.pause();
      }
    } else if (this.pausedByVisibility) {
      this.pausedByVisibility = false;
      this.resume();
    }
  };

  private checkHover(): void {
    if (
      this.isTouchDevice ||
      this.menuOpened ||
      !this.isActive ||
      this.isDragging ||
      this.mouse.x < -1.5
    ) {
      if (this.hoveredPlane) {
        this.hoveredPlane.setHovered(false);
        this.hoveredPlane = null;
        this.canvas.style.cursor = "default";
        this.onHover(null);
      }
      return;
    }

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const hits = this.raycaster.intersectObjects<ProjectPlane>(
      this.projectPlanes
    );

    if (hits.length > 0) {
      const hit = hits[0];
      const plane = hit.object;
      if (hit.face) {
        this.tempNormal
          .copy(hit.face.normal)
          .transformDirection(plane.matrixWorld);
        const isFrontFacing =
          this.tempNormal.dot(this.raycaster.ray.direction) < 0;

        if (isFrontFacing && plane.hiddenProgress < 0.05) {
          if (this.hoveredPlane !== plane) {
            this.hoveredPlane?.setHovered(false);
            this.hoveredPlane = plane;
            this.hoveredPlane.setHovered(true);
            this.canvas.style.cursor = "pointer";
            this.onHover(plane.project);
          }
          return;
        }
      }
    }

    if (this.hoveredPlane) {
      this.hoveredPlane.setHovered(false);
      this.hoveredPlane = null;
      this.canvas.style.cursor = "default";
      this.onHover(null);
    }
  }

  public revealProjects(): void {
    if (this.isDestroyed) return;
    this.resume();
    this.projectPlanes.forEach((plane, idx) => {
      this.scheduleTimeout(() => plane.reveal(), (idx % 4) * 50);
    });
  }

  public hideProjects(): void {
    if (this.isDestroyed) return;
    if (this.hoveredPlane) {
      this.hoveredPlane.setHovered(false);
      this.hoveredPlane = null;
      this.canvas.style.cursor = "default";
      this.onHover(null);
    }
    this.projectPlanes.forEach((plane, idx) => {
      this.scheduleTimeout(() => plane.hide(), (idx % 4) * 30);
    });
  }

  public setMenuOpened(opened: boolean): void {
    this.menuOpened = opened;
    if (opened && this.hoveredPlane) {
      this.hoveredPlane.setHovered(false);
      this.hoveredPlane = null;
      this.canvas.style.cursor = "default";
      this.onHover(null);
    }
  }

  public setTheme(isDark: boolean): void {
    if (this.isDestroyed) return;
    const bgHex = isDark ? 0x0a0a0a : 0xf3f2ee;
    this.renderer.setClearColor(bgHex, 0);
    this.projectPlanes.forEach((plane) => {
      plane.setBgColor(bgHex);
    });
  }

  public pause(): void {
    this.isActive = false;
    this.isPaused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resume(): void {
    if (this.isDestroyed) return;
    this.isActive = true;
    this.isPaused = false;
    if (this.rafId === null) {
      this.lastTime = performance.now();
      this.loop();
    }
  }

  private loop = (): void => {
    if (!this.isActive || this.isDestroyed) return;
    const now = performance.now();
    const delta = Math.min(now - this.lastTime, 50);
    this.lastTime = now;

    this.wheelDeltaY +=
      (this.targetWheelDeltaY - this.wheelDeltaY) * this.easing;
    this.scrollOffset += this.wheelDeltaY;
    if (Math.abs(this.targetWheelDeltaY) < this.minWheelSpeed) {
      this.targetWheelDeltaY = this.wheelDirection * this.minWheelSpeed;
    }
    this.targetWheelDeltaY *= 0.9;

    this.checkHover();

    for (let i = 0; i < this.projectPlanes.length; i++) {
      this.projectPlanes[i].update(delta);
    }

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.loop);
  };

  public destroy(): void {
    if (this.isDestroyed) return;
    this.isDestroyed = true;
    this.pause();

    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();

    window.removeEventListener("resize", this.handleResize);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    window.removeEventListener("mousemove", this.handleMouseMove);
    window.removeEventListener("mouseup", this.handleMouseUp);
    this.canvas.removeEventListener("wheel", this.handleWheel);
    this.canvas.removeEventListener("mousedown", this.handleMouseDown);
    this.canvas.removeEventListener("click", this.handleClick);
    this.canvas.removeEventListener("touchstart", this.handleTouchStart);
    this.canvas.removeEventListener("touchmove", this.handleTouchMove);
    this.canvas.removeEventListener("touchend", this.handleTouchEnd);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.canvas.style.cursor = "default";

    this.projectPlanes.forEach((plane) => {
      this.scene.remove(plane);
      plane.material.dispose();
    });
    this.projectPlanes = [];

    this.allocatedTextures.forEach((tex) => {
      tex.dispose();
    });
    this.allocatedTextures.clear();

    this.sharedGeometry?.dispose();
    this.renderer.dispose();
  }
}
