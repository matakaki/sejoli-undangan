import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { textile } from "./fabric";
import { traditions, type Tradition } from "./styles";

type Point = [number, number, number];
type Surface = T.MeshStandardMaterial;
const gold = "#edb34d";
const hair = "#21181a";

function surface(color: string, map: T.Texture | null = null) {
  return new T.MeshStandardMaterial({
    color, map, roughness: color === gold ? .36 : .74, metalness: color === gold ? .32 : 0,
  });
}

// Batch the small ornaments of each moving part into one draw per material.
function batch(group: T.Group) {
  const buckets = new Map<Surface, T.BufferGeometry[]>();
  for (const child of [...group.children]) {
    if (!(child instanceof T.Mesh)) continue;
    child.updateMatrix();
    const geometry = child.geometry as T.BufferGeometry;
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.applyMatrix4(child.matrix);
    const entries = buckets.get(child.material) ?? [];
    entries.push(part);
    buckets.set(child.material, entries);
    group.remove(child);
    if (part !== geometry) geometry.dispose();
  }
  for (const [material, geometries] of buckets) {
    group.add(new T.Mesh(mergeGeometries(geometries), material));
    geometries.forEach((geometry) => geometry.dispose());
  }
}

export function makeCouple(style: Tradition) {
  const fabrics = new Map<string, Surface>();
  const woven = surface("#ffffff", textile(style));
  const root = new T.Group();
  const solo = style === "solo-putri";
  const sunda = style === "sunda-siger";
  const minang = style === "minang-pesisir";
  const bugis = style === "bugis-sabbe";

  function add(parent: T.Group, geometry: T.BufferGeometry, color: string | Surface, position: Point) {
    if (typeof color === "string" && !fabrics.has(color)) fabrics.set(color, surface(color));
    const mesh = new T.Mesh(geometry, typeof color === "string" ? fabrics.get(color)! : color);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  }

  function oval(parent: T.Group, color: string | Surface, position: Point, radii: Point, segments = 12) {
    const mesh = add(parent, new T.SphereGeometry(1, segments, Math.max(6, segments / 2)), color, position);
    mesh.scale.set(...radii);
    return mesh;
  }

  function line(parent: T.Group, color: string, radius: number, ...points: Point[]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(parent, new T.TubeGeometry(path, 12, radius, 6, false), color, [0, 0, 0]);
  }

  function dress(parent: T.Group, color: string | Surface, depth: number, ...profile: [number, number][]) {
    const geometry = new T.LatheGeometry(profile.map(([y, radius]) => new T.Vector2(radius, y)), 40);
    const mesh = add(parent, geometry, color, [0, 0, 0]);
    mesh.scale.z = depth;
    return mesh;
  }

  function flower(parent: T.Group, x: number, y: number, z: number, size: number) {
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4;
      oval(parent, gold, [x + Math.sin(a) * size, y + Math.cos(a) * size, z],
        [size * .64, size, size * .5], 8).rotation.z = -a;
    }
    oval(parent, "#fff1b0", [x, y, z + .01], [size * .65, size * .65, size * .6], 8);
  }

  function figure(bride: boolean) {
    const person = new T.Group();
    const torso = new T.Group();
    const head = new T.Group();
    const eyes = new T.Group();
    root.add(person);
    person.position.x = (bride ? 1 : -1) * (minang ? .78 : .695);
    person.scale.setScalar(bride ? .947 : 1);
    person.rotation.y = bride ? -.16 : .16;
    person.add(torso);
    torso.position.y = 1.36;
    torso.add(head);
    head.position.y = 1.61;
    head.add(eyes);
    eyes.position.y = -.04;
    const skin = bride ? "#d89569" : "#bd7950";
    const suit = bugis && bride ? "#bc4326" : traditions[style].cloth;
    const trim = sunda ? "#e5d5b4" : gold;
    const broad = bride && (minang || bugis);
    const waist = bride ? .34 : .42;

    for (const side of [-1, 1]) {
      oval(person, "#332425", [side * .22, .095, .085], [.16, .105, .28]);
      if (!bride && (minang || bugis)) {
        oval(person, suit, [side * .21, .57, 0], [.19, .54, .21]);
      }
    }
    const hem = !bride && (minang || bugis) ? .69 : .16;
    dress(person, woven, .72, [hem, 0], [hem, .495], [.98, .452], [1.37, waist + .025], [1.38, 0]);
    if (minang || bugis) {
      for (const height of [hem + .015, hem + .065]) {
        dress(person, gold, .73, [height, .501], [height + .017, .501]);
      }
    }
    dress(torso, suit, .75, [-.18, 0], [-.18, broad ? .52 : .46], [.05, broad ? .48 : waist],
      [.69, .48], [.89, .51], [1, .32], [1.04, .18], [1.05, 0]);
    oval(torso, skin, [0, 1.08, 0], [.184, .28, .18]);
    dress(torso, suit, .94, [.98, .235], [1.12, .211], [1.125, .18]);
    if (!broad) dress(torso, trim, .77, [-.036, waist + .045], [.04, waist + .033]);
    for (let i = 0; i < 5; i++) {
      oval(torso, gold, [0, .86 - i * .16, .38 - i * .018], [.031, .031, .023]);
    }
    for (const s of [-1, 1]) {
      const arm = oval(torso, suit, [s * .493, .59, .022], [broad ? .237 : .15, .438, .174]);
      arm.rotation.z = s * .16;
      if (bugis && bride) {
        dress(torso, suit, .94, [.24, .251], [.78, .187], [.87, 0]).position.x = s * .488;
      }
      line(torso, bugis && bride ? skin : suit, .126, [s * .55, .29, .04], [s * .431, .23, .25], [s * .14, .26, .426]);
      oval(torso, trim, [s * .19, .26, .41], [.055, .139, .132]).rotation.y = s * .42;
      oval(torso, skin, [s * .065, .262 + s * .04, .475], [.16, .088, .086]);
      if (solo || sunda) {
        line(torso, trim, .017, [s * .18, .98, .235], [s * .09, .72, .358], [s * .055, .38, .329], [s * .11, -.15, .333]);
        for (let i = 0; i < 6; i++) flower(torso, s * .14, .78 - i * .14, .356 - i * .009, .024);
      }
    }
    if (minang) {
      for (const s of [-1, 1]) {
        if (!bride && s === 1) continue;
        const sash = oval(torso, woven, [s * .114, .596, .343], [.139, .51, .047], 24);
        sash.rotation.z = -s * .49;
        line(torso, gold, .012, [s * .453, .98, .322], [s * .249, .6, .393], [s * .017, .159, .376]);
      }
      for (let i = 0; i < 12; i++) {
        flower(torso, (i - 5.5) * .077, -.113, .399 * Math.sqrt(1 - ((i - 5.5) * .146) ** 2), .03);
      }
    }
    if (bride) {
      for (let i = 0; i < 3; i++) {
        const y = .81 - i * .115;
        line(torso, gold, .018, [-.29, .975, .2], [0, y, .39], [.29, .975, .2]);
        flower(torso, 0, y, .41, .037);
      }
    }

    oval(head, skin, [0, 0, 0], [.466, .533, .45], 40);
    oval(head, hair, [0, .152, -.075], [.492, .456, .471], 32);
    oval(head, skin, [0, -.112, .447], [.048, .056, .036]);
    line(head, bride ? "#a0383e" : "#71392e", .016, [-.119, -.216, .397], [0, -.249, .405], [.119, -.216, .397]);
    for (const s of [-1, 1]) {
      oval(head, skin, [s * .457, -.061, -.008], [.077, .107, .063]);
      oval(eyes, hair, [s * .174, 0, .411], [.052, .071, .028], 16);
      oval(eyes, "#fff9ef", [s * .165, .024, .438], [.014, .016, .006]);
      line(head, hair, bride ? .014 : .02, [s * .082, .077, .437], [s * .174, .105, .405], [s * .265, .073, .36]);
      if (bride) {
        flower(head, s * .468, -.156, .097, .036);
        oval(head, gold, [s * .468, -.232, .097], [.033, .061, .028]);
      }
    }
    if (!bride) {
      if (bugis) {
        dress(head, "#241e1c", .94, [.27, .502], [.592, .473], [.603, 0]);
        dress(head, gold, .94, [.28, .51], [.382, .503]);
        for (let i = -6; i <= 6; i++) flower(head, .49 * Math.sin(i / 5), .437, .465 * Math.cos(i / 5), .019);
      } else {
        oval(head, woven, [0, .408, -.026], [.527, .298, .52], 32);
        for (const s of [-1, 1]) {
          oval(head, woven, [s * .218, .353, .255], [.322, .103, .231], 24).rotation.z = s * .32;
        }
        if (minang) {
          for (let i = 0; i < 3; i++) {
            oval(head, woven, [0, .485 + i * .072, .112], [.556, .121, .423], 28).rotation.z = .17;
          }
        }
      }
    } else {
      oval(head, hair, [0, .155, -.45], [.446, .39, .31], 28);
      if (solo) {
        for (let i = -2; i <= 2; i++) {
          oval(head, hair, [i * .151, .295, .342 - i * i * .027], [i ? .063 : .1, .16, .07]).rotation.z = i * .2;
        }
        for (let i = -3; i <= 3; i++) {
          const x = i * .139;
          const y = .825 - i * i * .021;
          line(head, gold, .009, [x * .63, .45, -.16], [x, y, -.13]);
          flower(head, x, y, -.12, .048);
        }
      }
      if (sunda) {
        const shape = new T.Shape();
        shape.moveTo(-.49, .27);
        for (const [x, y] of [[-.5,.59],[-.32,.45],[-.21,.61],[0,.79],[.21,.61],[.32,.45],[.5,.59],[.49,.27],[0,.169]]) shape.lineTo(x, y);
        shape.closePath();
        const crown = new T.ExtrudeGeometry(shape, { depth: .035, bevelThickness: .01, bevelSize: .009, bevelSegments: 2 });
        const vertices = crown.getAttribute("position");
        for (let i = 0; i < vertices.count; i++) {
          const x = vertices.getX(i);
          vertices.setZ(i, vertices.getZ(i) + .412 - 1.04 * x * x);
        }
        crown.computeVertexNormals();
        add(head, crown, "#ebcf88", [0, 0, .028]);
        for (let i = -4; i <= 4; i++) flower(head, i * .102, .331 + Math.abs(i) * .012, .5 - .011 * i * i, .043);
        flower(head, 0, .532, .5, .068);
      }
      if (solo || sunda) {
        for (const s of [-1, 1]) {
          for (let i = 0; i < (s === 1 ? 24 : 14); i++) {
            oval(head, "#fff5d2", [s * (.431 + .036 * Math.sin(i * .32)), .23 - i * .046, .203 + .009 * i], [.043, .042, .039], 8);
          }
        }
      }
      if (minang) {
        for (let layer = 0; layer < 4; layer++) {
          const radius = .515 + layer * .104;
          for (let i = -7; i <= 7; i++) {
            const angle = (i + layer % 2 * .35) * .191;
            const x = radius * Math.sin(angle);
            const y = .23 + radius * Math.cos(angle);
            line(head, gold, .011, [x * .43, .29, -.112], [x, y, -.12]);
            flower(head, x, y, -.087, .06);
          }
        }
        for (const s of [-1, 1]) {
          for (let i = 0; i < 9; i++) flower(head, s * .603, .345 - i * .084, .123, .038);
        }
      }
      if (bugis) {
        for (let i = -5; i <= 5; i++) {
          const angle = i * .255;
          flower(head, .47 * Math.sin(angle), .208 + .344 * Math.cos(angle), .272 * Math.cos(angle) + .034, .059);
        }
        for (const s of [-1, 1]) flower(head, s * .46, .302, .094, .09);
      }
    }
    [eyes, head, torso, person].forEach(batch);
    return { head, eyes, torso };
  }
  const people = [figure(false), figure(true)];
  return { root, people };
}

