import * as THREE from 'three';
import { assetUrl } from '../data/asset-url';
import { catalog, findItem } from '../data/catalog';
import type { Order } from '../state/order';
import { createAnimator, dropAnimation } from './animations';
import { scatterPieces } from './placement';
import { PIZZA_TOP } from './pizza';

/** How far from the centre pieces may land (inside the cheese). */
const SPREAD_RADIUS = 1.05;
/** Each new topping sits a hair higher than the last, so layers don't flicker into each other. */
const LAYER_GAP = 0.012;

interface PieceStyle {
  readonly count: number;
  readonly minDistance: number;
  readonly geometry: () => THREE.BufferGeometry;
  readonly surfaceOffset?: number;
}

// Each transparent cutout represents one piece viewed from above.
function cutout(count: number, minDistance: number, size: number): PieceStyle {
  return {
    count,
    minDistance,
    geometry: () => flat(new THREE.PlaneGeometry(size, size)),
    surfaceOffset: 0.005,
  };
}

const styles: Record<string, PieceStyle> = {
  pepperoni: cutout(10, 0.32, 0.32),
  ham: cutout(10, 0.3, 0.27),
  mushrooms: cutout(10, 0.28, 0.31),
  olives: cutout(14, 0.2, 0.18),
  peppers: cutout(9, 0.3, 0.34),
  'red-onion': cutout(10, 0.26, 0.29),
  pineapple: cutout(10, 0.24, 0.24),
  rocket: cutout(12, 0.22, 0.36),
};

const fallbackStyle: PieceStyle = {
  count: 10,
  minDistance: 0.24,
  geometry: () => new THREE.SphereGeometry(0.07, 12, 8).scale(1, 0.5, 1),
};

export interface ToppingsView {
  /** Adds and removes toppings so the pizza matches the order. Never changes the order. */
  update(order: Order): void;
  /** Moves running animations forward; call once per frame. */
  tick(deltaSeconds: number): void;
}

export function createToppings(parent: THREE.Object3D, prefersReducedMotion: () => boolean): ToppingsView {
  const onPizza = new Map<string, THREE.InstancedMesh>();
  const animator = createAnimator();

  const add = (id: string, layer: number) => {
    const style = styleFor(id);
    const mesh = buildMesh(id);
    const baseY = PIZZA_TOP + layer * LAYER_GAP + restingOffset(mesh.geometry) + (style.surfaceOffset ?? 0);
    const placements = scatterPieces(id, mesh.count, SPREAD_RADIUS, style.minDistance);
    const helper = new THREE.Object3D();

    const setLift = (index: number, lift: number) => {
      const place = placements[index];
      if (!place) return;
      helper.position.set(place.x, baseY + lift, place.z);
      helper.rotation.set(0, place.rotation, 0);
      helper.updateMatrix();
      mesh.setMatrixAt(index, helper.matrix);
    };
    const commit = () => {
      mesh.instanceMatrix.needsUpdate = true;
    };

    if (prefersReducedMotion()) {
      placements.forEach((_, index) => setLift(index, 0));
      commit();
    } else {
      animator.add(dropAnimation({ count: mesh.count, setLift, commit, isAlive: () => onPizza.get(id) === mesh }));
    }

    parent.add(mesh);
    onPizza.set(id, mesh);
  };

  const remove = (id: string) => {
    const mesh = onPizza.get(id);
    if (!mesh) return;
    parent.remove(mesh);
    // Free the GPU memory used by this topping.
    mesh.geometry.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of new Set(materials)) {
      if (material instanceof THREE.MeshStandardMaterial) {
        material.map?.dispose();
      }
      material.dispose();
    }
    mesh.dispose();
    onPizza.delete(id);
  };

  return {
    update(order) {
      for (const id of [...onPizza.keys()]) {
        if (!order.toppingIds.includes(id)) remove(id);
      }
      order.toppingIds.forEach((id, layer) => {
        if (!onPizza.has(id)) add(id, layer);
      });
    },
    tick(deltaSeconds) {
      animator.tick(deltaSeconds);
    },
  };
}

function buildMesh(id: string): THREE.InstancedMesh {
  const style = styleFor(id);
  const item = findItem(catalog.toppings, id);
  const texturePath = item?.texture;
  const texture = texturePath
    ? new THREE.TextureLoader().load(
      assetUrl(texturePath),
      undefined,
      undefined,
      (error) => console.error(`Failed to load topping texture "${texturePath}".`, error),
    )
    : null;
  if (texture) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  const color = item?.color ?? '#999999';
  const material = texture
    ? new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: texture,
      alphaTest: 0.4,
      roughness: 0.6,
    })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const mesh = new THREE.InstancedMesh(style.geometry(), material, style.count);
  mesh.name = `topping:${id}`;
  return mesh;
}

function styleFor(id: string): PieceStyle {
  return styles[id] ?? fallbackStyle;
}

/** How much to lift a shape so its bottom touches the cheese instead of sinking into it. */
function restingOffset(geometry: THREE.BufferGeometry): number {
  geometry.computeBoundingBox();
  return -(geometry.boundingBox?.min.y ?? 0);
}

/** Torus shapes are made standing up; lay them flat like rings on the pizza. */
function flat(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  return geometry.rotateX(-Math.PI / 2);
}
