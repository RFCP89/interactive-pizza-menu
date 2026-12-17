import * as THREE from 'three';
import { assetUrl } from '../data/asset-url';
import { catalog, findItem, type CatalogItem } from '../data/catalog';
import type { Order } from '../state/order';

export const PIZZA_RADIUS = 1.5;
const CHEESE_RADIUS = PIZZA_RADIUS - 0.3;
const CHEESE_WAVE_SIZE = 0.06;
/** Height of the top of the cheese, where toppings will sit. */
export const PIZZA_TOP = 0.15;

export interface PizzaView {
  readonly group: THREE.Group;
  /** Repaints the base, sauce and cheese to match the order. Never changes the order. */
  update(order: Order): void;
}

export function createPizza(): PizzaView {
  const group = new THREE.Group();

  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(PIZZA_RADIUS + 0.3, PIZZA_RADIUS + 0.2, 0.06, 64),
    new THREE.MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.4 }),
  );
  plate.position.y = -0.03;

  const doughMaterial = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(PIZZA_RADIUS, PIZZA_RADIUS, 0.1, 64), doughMaterial);
  base.position.y = 0.05;

  // A ring around the edge, so it reads as a pizza and not a flat coin.
  const crust = new THREE.Mesh(new THREE.TorusGeometry(PIZZA_RADIUS - 0.08, 0.1, 16, 64), doughMaterial);
  crust.rotation.x = -Math.PI / 2;
  crust.position.y = 0.1;

  // Match the disc coordinates used by the extruded sauce and cheese.
  projectDoughUVs(base.geometry, false);
  projectDoughUVs(crust.geometry, true);

  const sauceMaterial = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const sauceSide = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const sauce = new THREE.Mesh(wavyDisc(PIZZA_RADIUS - 0.2, 0.025, 9, 0.03), [sauceMaterial, sauceSide]);
  sauce.position.y = 0.1;

  const cheeseSideMaterial = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const cheeseMaterial = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const cheese = new THREE.Mesh(
    wavyDisc(CHEESE_RADIUS, 0.025, 14, CHEESE_WAVE_SIZE),
    [cheeseMaterial, cheeseSideMaterial],
  );
  cheese.position.y = 0.125;

  group.add(plate, base, crust, sauce, cheese);
  let doughTexturePath: string | undefined;
  let sauceTexturePath: string | undefined;
  let cheeseTexturePath: string | undefined;

  return {
    group,
    update(order) {
      doughTexturePath = applyLayerLook(
        doughMaterial, findItem(catalog.doughs, order.doughId), doughTexturePath, PIZZA_RADIUS * 1.09,
      );
      sauceTexturePath = applyLayerLook(
        sauceMaterial, findItem(catalog.sauces, order.sauceId), sauceTexturePath, PIZZA_RADIUS - 0.17, sauceSide,
      );
      cheeseTexturePath = applyLayerLook(
        cheeseMaterial,
        findItem(catalog.cheeses, order.cheeseId),
        cheeseTexturePath,
        CHEESE_RADIUS + CHEESE_WAVE_SIZE,
        cheeseSideMaterial,
      );
    },
  };
}

function projectDoughUVs(geometry: THREE.BufferGeometry, isRing: boolean): void {
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i++) {
    // The ring is rotated into the horizontal plane after projection.
    uv.setXY(i, position.getX(i), isRing ? position.getY(i) : -position.getZ(i));
  }
}

function applyLayerLook(
  topMaterial: THREE.MeshStandardMaterial,
  item: CatalogItem | undefined,
  currentTexturePath: string | undefined,
  extent: number,
  sideMaterial?: THREE.MeshStandardMaterial,
): string | undefined {
  if (!item) return currentTexturePath;

  sideMaterial?.color.set(item.color);
  if (item.texture) {
    if (item.texture !== currentTexturePath) {
      topMaterial.map?.dispose();
      const texture = new THREE.TextureLoader().load(
        assetUrl(item.texture),
        undefined,
        undefined,
        (error) => console.error(`Failed to load pizza texture "${item.texture}".`, error),
      );
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.repeat.set(1 / (2 * extent), 1 / (2 * extent));
      texture.offset.set(0.5, 0.5);
      topMaterial.map = texture;
      topMaterial.needsUpdate = true;
    }
    topMaterial.color.set('#ffffff');
    topMaterial.alphaTest = sideMaterial ? 0.4 : 0;
    return item.texture;
  }

  if (currentTexturePath) {
    topMaterial.map?.dispose();
    topMaterial.map = null;
    topMaterial.needsUpdate = true;
  }
  topMaterial.color.set(item.color);
  topMaterial.alphaTest = 0;
  return undefined;
}

/** A thin flat disc with a gently wavy edge, lying on the table (facing up). */
function wavyDisc(radius: number, thickness: number, waves: number, waveSize: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const points = 96;
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const r = radius + Math.sin(angle * waves) * waveSize;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  // Shapes are drawn standing up; turn it so it lies flat with its thickness going up.
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}
