import { useEffect, useRef, useState } from "react";
import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Dome } from "../core/dome";
import { Cell } from "../core/grid";
import { useDarkMode } from "../lib/hooks";
import { readPalette } from "../plan/plan";

interface Stage {
  scene: Scene;
  camera: PerspectiveCamera;
  controls: OrbitControls;
  render: () => void;
}

function createStage(host: HTMLElement): Stage & { dispose: () => void } {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.append(renderer.domElement);

  const scene = new Scene();
  const sun = new DirectionalLight("#ffffff", 2.4);
  sun.position.set(0.5, 1, 0.8);
  scene.add(new AmbientLight("#ffffff", 1.5), sun);

  const camera = new PerspectiveCamera(35, 1, 0.1, 2000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.6;

  const render = () => renderer.render(scene, camera);
  controls.addEventListener("change", render);

  const observer = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    render();
  });
  observer.observe(host);

  return {
    scene,
    camera,
    controls,
    render,
    dispose() {
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/** The whole dome in 3D, with the chosen level picked out. */
export default function DomeModel({ dome, level }: { dome: Dome; level: number }) {
  const host = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [failed, setFailed] = useState(false);
  const [model, setModel] = useState<{ mesh: InstancedMesh; levels: number[] } | null>(null);
  const dark = useDarkMode();

  useEffect(() => {
    try {
      const next = createStage(host.current!);
      setStage(next);
      return next.dispose;
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!stage) return;
    const { diameter, layers, totalBlocks } = dome;
    // Slightly undersized cubes, so the gaps show where one block ends and the next begins.
    const mesh = new InstancedMesh(new BoxGeometry(0.93, 0.93, 0.93), new MeshLambertMaterial(), totalBlocks);
    const matrix = new Matrix4();
    const levels: number[] = [];
    layers.forEach((layer, z) => {
      layer.forEach((cell, i) => {
        if (cell !== Cell.block) return;
        const x = (i % diameter) - (diameter - 1) / 2;
        const y = Math.floor(i / diameter) - (diameter - 1) / 2;
        mesh.setMatrixAt(levels.length, matrix.makeTranslation(x, z + 0.5, y));
        levels.push(z + 1);
      });
    });
    stage.scene.add(mesh);
    setModel({ mesh, levels });

    const reach = Math.max(diameter, 3);
    stage.controls.target.set(0, dome.levels / 2.4, 0);
    stage.camera.position.set(reach * 1.1, reach * 1.05, reach * 1.6);
    stage.controls.minDistance = reach * 0.6;
    stage.controls.maxDistance = reach * 4;
    stage.controls.update();

    return () => {
      stage.scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as MeshLambertMaterial).dispose();
      mesh.dispose();
    };
  }, [stage, dome]);

  useEffect(() => {
    if (!stage || !model) return;
    const css = getComputedStyle(host.current!);
    const chosen = new Color(readPalette(host.current!).block);
    const rest = new Color(css.getPropertyValue("--model-rest").trim());
    model.levels.forEach((l, i) => model.mesh.setColorAt(i, l === level ? chosen : rest));
    if (model.mesh.instanceColor) model.mesh.instanceColor.needsUpdate = true;
    stage.render();
  }, [stage, model, level, dark]);

  return (
    <div className="board model" ref={host} role="img" aria-label={`3D model of the dome with level ${level} highlighted`}>
      {failed && <p>This browser can't show 3D. The plan and build views still work.</p>}
    </div>
  );
}
