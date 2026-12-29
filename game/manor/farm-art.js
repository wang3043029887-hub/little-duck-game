import * as T from 'three'

// Local sculpting tools. Each finished piece uses a single indexed mesh.
// Colours are baked in linear space so the town's sunlight still shapes the clay.
const pi = Math.PI, half = pi / 2, tau = pi * 2, sides = [-1, 1]
const milk = 0xfff2cf, shell = 0xffdd98, sun = 0xffbc36, orange = 0xff842c
const ink = 0x573435, bark = 0x894534, oak = 0xbd6b3c, honey = 0xe79950
const rose = 0xe84e47, wine = 0x9e353d, pine = 0x286565, jade = 0x35a396
const mint = 0x8bdab4, leaf = 0x69ac3d, darkLeaf = 0x328249, lime = 0xa6d94a
const sky = 0x80dfec, glass = 0xffcd60
const clay = new T.MeshStandardMaterial({vertexColors: true, roughness: .72, metalness: .015})
const ball = new T.SphereGeometry(1, 12, 8)
const seed = new T.SphereGeometry(1, 7, 4)
const dot = new T.IcosahedronGeometry(1)
const block = new T.BoxGeometry(1, 1, 1, 3, 3, 3)
const tube = new T.CylinderGeometry(1, 1, 1, 10)
const disc = new T.CylinderGeometry(1, 1, 1, 28)
const up = new T.Vector3(0, 1, 0)

function transform(x, y, z, yaw = 0, roll = 0, pitch = 0, scale = 1) {
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YZX'))
    .scale(new T.Vector3(scale, scale, scale)).setPosition(x, y, z)
}

function batch() {
  const positions = [], normals = [], colors = [], indices = [], panes = []
  const v = new T.Vector3(), n = new T.Vector3(), tint = new T.Color()
  const normal = new T.Matrix3()
  function pen(frame) {
    function add(geo, color, matrix, w = 1, h = 1, d = 1, round = 0) {
      const base = positions.length / 3
      const {position: p, normal: norm} = geo.attributes
      if(color===glass||color===sky)panes.push([base,p.count])
      matrix.premultiply(frame)
      if (!round) matrix.scale(v.set(w, h, d))
      normal.getNormalMatrix(matrix)
      tint.set(color)
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        if (round) {
          // Map each corner onto an octant, keeping the flat spans full-size.
          const {x, y, z} = v
          n.set(Math.abs(x) > .4 ? x : 0, Math.abs(y) > .4 ? y : 0, Math.abs(z) > .4 ? z : 0).normalize()
          v.set(Math.sign(x) * (w / 2 - round), Math.sign(y) * (h / 2 - round),
            Math.sign(z) * (d / 2 - round)).addScaledVector(n, round)
        } else n.fromBufferAttribute(norm, i)
        v.applyMatrix4(matrix)
        n.applyNormalMatrix(normal)
        positions.push(v.x, v.y, v.z)
        normals.push(n.x, n.y, n.z)
        const shade = .94 + .06 * n.y - .20 * Math.max(0, -n.y)
        const boost = color === glass ? 1.55 : 1
        colors.push(tint.r * shade * boost, tint.g * shade * boost, tint.b * shade * boost)
      }
      if (geo.index) {
        for (const idx of geo.index.array) indices.push(base + idx)
      } else {
        for (let i = 0; i < p.count; i++) indices.push(base + i)
      }
    }
    return {
      shape(geo, color, x, y, z) {
        add(geo, color, transform(x, y, z))
      },
      at(x, y, z, yaw, roll, pitch, scale) {
        return pen(frame.clone().multiply(transform(x, y, z, yaw, roll, pitch, scale)))
      },
      box(c, x, y, z, w, h, d, r = .035, roll = 0, pitch = 0) {
        add(block, c, transform(x, y, z, 0, roll, pitch), w, h, d, Math.min(r, w*.48, h*.48, d*.48))
      },
      oval(c, x, y, z, w, h = w, d = w, roll = 0, pitch = 0) {
        add(w*h + h*d + d*w < .058 ? seed : ball, c, transform(x, y, z, 0, roll, pitch), w, h, d)
      },
      pip(c, x, y, z, w, h = w, d = w, roll = 0) {
        add(dot, c, transform(x, y, z, 0, roll), w, h, d)
      },
      cyl(c, x, y, z, r, h, pitch = 0, roll = 0) {
        add(r > .14 ? disc : tube, c, transform(x, y, z, 0, roll, pitch), r, h, r)
      },
      stick(c, a, b, r) {
        const start = new T.Vector3(...a), end = new T.Vector3(...b)
        const axis = end.clone().sub(start)
        const length = axis.length()
        const q = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
        add(tube, c, new T.Matrix4().makeRotationFromQuaternion(q).setPosition(start.lerp(end, .5)), r, length, r)
      },
      ring(c, x, y, z, radius, thickness, horizontal = false) {
        add(new T.TorusGeometry(radius, thickness, 6, radius > .7 ? 36 : 20), c,
          transform(x, y, z, 0, 0, horizontal ? half : 0))
      },
      lathe(c, profile, count = 32, start = 0, arc = tau) {
        add(new T.LatheGeometry(profile.map(([x,y]) => new T.Vector2(x,y)), count, start, arc), c, new T.Matrix4())
      },
      panel(c, points, depth, bevel = .025) {
        const shape = new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)))
        const geo = new T.ExtrudeGeometry(shape, {depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2})
        add(geo, c, transform(0, 0, -depth/2))
      },
      mesh(name) {
        const g = new T.BufferGeometry()
        for (const [key, data] of [['position', positions], ['normal', normals], ['color', colors]]) {
          g.setAttribute(key, new T.Float32BufferAttribute(data, 3))
        }
        g.setIndex(indices)
        if(panes.length)g.userData.panes=panes
        g.computeBoundingBox()
        g.computeBoundingSphere()
        const mesh = new T.Mesh(g, clay)
        mesh.name = name
        mesh.castShadow = mesh.receiveShadow = true
        return mesh
      }
    }
  }
  return pen(new T.Matrix4())
}

// Clone the hierarchy only. A field full of identical crops shares GPU buffers.
const models = new Map()
// Geometry is shared between identical buildings. Recolour only the glass
// vertices on a light change, leaving the timber and roof under the sun.
const windows=new WeakMap()
export function lightWindows(home,mode){
 for(const piece of home.children){
  const g=piece.geometry
  if(!g?.userData.panes)continue
  const attr=g.attributes.color
  let state=windows.get(g)
  if(state?.mode===mode)continue
  if(!state){
   const panes=g.userData.panes.map(([base,count])=>[base,attr.array.slice(base*3,(base+count)*3)])
   state={panes,mode:'day'};windows.set(g,state)
   if(mode==='day')continue
  }
  for(const [start,original] of state.panes){
   if(mode==='day')attr.array.set(original,start*3)
   else{
    const night=mode==='night'
    for(let i=0;i<original.length/3;i++)attr.setXYZ(start+i,night?5.7:2.14,night?2.32:1.16,night?.38:.22)
   }
  }
  state.mode=mode
  attr.needsUpdate=true
 }
}
function model(key, make) {
  if (!models.has(key)) {
    const group = new T.Group(), k = batch()
    group.name = key
    group.castShadow = group.receiveShadow = true
    make(k, group)
    group.add(k.mesh(key + '-body'))
    // Include overhanging eaves, steps and trim in the placement footprint.
    // Move all parts together, preserving the axle's local pivot.
    const bounds = new T.Box3().setFromObject(group)
    const pivot = bounds.getCenter(new T.Vector3())
    pivot.y = bounds.min.y
    for (const piece of group.children) piece.position.sub(pivot)
    models.set(key, group)
  }
  return models.get(key).clone()
}

function radial(k, angle, radius, y) {
  return k.at(Math.sin(angle)*radius, y, Math.cos(angle)*radius, angle)
}

function blossom(k, c, r) {
  for (let i = 0; i < 5; i++) {
    const a = i*tau/5
    k.pip(c, -Math.sin(a)*r*.57, Math.cos(a)*r*.57, 0, r*.41, r*.57, r*.3, a)
  }
  k.oval(sun, 0, 0, r*.18, r*.39, r*.39, r*.28)
}

// A continuous, slightly uneven crest runs down each row, rounded at both ends.
function furrow(row) {
  const ridge = new T.PlaneGeometry(2, 2, 8, 18).rotateX(-half)
  const p = ridge.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i), a = v*15.7
    const end = Math.max(0, 1 - Math.max(0, (Math.abs(v)-.72)/.28)**2)
    const x = u*(.251+.011*Math.cos(a+row)) + .013*Math.sin(a*.5+row)
    const z = v*(.852 - .113*u*u*Math.abs(v)**3)
    const y = (.107+.012*Math.cos(a+u+row*.38)) * Math.sqrt(Math.max(0, 1-u*u)*end)
    p.setXYZ(i, x, y, z)
  }
  ridge.computeVertexNormals()
  return ridge
}

// Raised rows run along Z. Small clods break the outline without crossing the plot edge.
function soil(k, wet) {
  const [edge, earth, light, fleck] = wet
    ? [0x583332, 0x784336, 0x91543e, 0xa76a4a]
    : [0x945133, 0xb96d43, 0xd68550, 0xeca563]
  k.box(edge, 0, .077, 0, 1.76, .154, 1.76, .072)
  k.box(earth, 0, .115, 0, 1.74, .14, 1.74, .067)
  for (let row = -1; row <= 1; row++) {
    const x = row*.54
    k.shape(furrow(row), light, x, .16, 0)
    for (let i = 0; i < 5; i++) {
      const z = (i-2)*.31 + .028*Math.cos(3*row+i*4)
      const s = (i+row)%2 ? 1 : -1
      k.pip(fleck, x + s*.159, .237, z+.054, .047, .028, .037)
      k.pip(earth, x - s*.203, .219, z-.071, .041, .033, .048)
    }
  }
}

function grain(k, ripe) {
  k.stick(ripe ? 0xe5a23a : leaf, [0,0,0], [0,.59,0], .021)
  for (const s of sides) {
    k.oval(ripe ? 0xeab83a : lime, s*.076, .24+s*.046, 0, .043, .16, .033, -s*.57)
  }
  if (!ripe) {
    k.oval(leaf, 0, .505, 0, .051, .17, .045)
    return
  }
  const head = k.at(0, .449, 0, 0, .16)
  for (let i = 0; i < 3; i++) {
    for (const s of sides) {
      head.oval(i === 2 ? 0xffdc58 : s > 0 ? 0xffbd23 : 0xffcc35,
        s*.039, .045 + i*.076, 0, .047, .076, .056, -s*.5)
    }
  }
  head.oval(0xffe480, 0, .276, 0, .045, .092, .048)
}

function carrot(k, ripe) {
  if (ripe) {
    k.lathe(orange, [[0,-.11],[.103,-.06],[.145,.096],[.135,.16],[.098,.205],[0,.217]], 12)
    for (let i = 0; i < 3; i++) {
      const sliver = k.at(0, .045+i*.053, 0, i%2 ? .46 : -.35)
      sliver.pip(i === 2 ? 0xffbd53 : 0xdb5522, 0, 0, .14, .073-i*.01, .014, .012, .08)
    }
  } else k.oval(orange, 0, 0, 0, .09, .068, .09)
  for (let i = 0; i < 5; i++) {
    const frond = k.at(0, ripe ? .173 : .016, 0, i*2.4, 0, i === 4 ? .08 : .48 + (i%2)*.27)
    frond.oval([leaf,lime,darkLeaf][i%3], 0, .153, 0, .074, .194, .052)
    for (const s of sides) frond.pip(i%2 ? leaf : lime, s*.054, .214, 0, .051, .086, .045, -s*.5)
  }
}

function corn(k, ripe) {
  k.cyl(darkLeaf, 0, .344, 0, .036, .69)
  for (let i = 0; i < 5; i++) {
    const blade = k.at(0, .085+i*.11, 0, i*2.56)
    blade.oval(i%2 ? leaf : lime, 0, .155, .096, .074, .205, .043, 0, .59)
  }
  if (!ripe) return
  const cob = k.at(0, .326, .034, 0, -.23, .18)
  cob.oval(0xffb41c, 0, .246, 0, .124, .258, .122)
  for (let j = 0; j < 5; j++) {
    const row = radial(cob, (j-2)*.696, 0, 0)
    for (let i = 0; i < 5; i++) {
      row.pip((i+j)%3 ? 0xffda3f : 0xffeb76, 0, .184+i*.067, .109-.006*(i-1)**2, .046, .046, .043)
    }
  }
  for (const s of sides) cob.oval(s > 0 ? leaf : lime, s*.092, .14, .04, .074, .213, .083, -s*.45)
  cob.oval(0xf28b2f, 0, .498, 0, .045, .071, .036, .23)
}

function strawberry(k, c) {
  k.lathe(c, [[0,-.161],[.065,-.12],[.128,-.018],[.142,.065],[.105,.119],[0,.134]], 12)
  for (let i = 0; i < 5; i++) {
    const crown = radial(k, i*tau/5, 0, .12)
    crown.oval(darkLeaf, 0, 0, .052, .038, .026, .082, 0, .25)
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 5; i++) {
      radial(k, (i-2)*.69+j*.32, [.094,.137,.141][j], -.074+j*.064)
        .pip(0xffe397, 0, 0, 0, .014, .021, .012)
    }
  }
}

function berry(k, ripe, i) {
  for (let j = 0; j < 6; j++) {
    const bud = radial(k, j*2.4, 0, .026)
    bud.oval([darkLeaf,leaf,0x87c938][j%3], 0, .092, .091, .107, .061, .156, 0, -.57-j*.096)
  }
  if (ripe) {
    k.stick(darkLeaf, [0,.094,0], [0,.362,.064], .021)
    strawberry(k.at(0, .247, .097, 0, -.23, -.43), i%3 ? 0xef3747 : 0xff5043)
  }
  if (!ripe || i%2 === 0) {
    k.stick(leaf, [0,.083,0], [-.117,.31,-.06], .015)
    blossom(k.at(-.117, .31, -.06, -.45, 0, -.73), milk, .099)
  }
}

export function plotModel(stage, crop, wet = false) {
  const ripe = stage === 3
  const type = stage === 0 ? 'soil' : stage === 1 ? 'sprout' : crop
  return model('plot-' + stage + '-' + type + (wet ? '-wet' : ''), k => {
    soil(k, wet)
    if (!stage) return
    for (let i = 0; i < 9; i++) {
      const x = (i%3-1)*.54, z = (Math.floor(i/3)-1)*.54
      const phase = Math.sin(i*13.9+1), size = .944 + .055*phase
      const plant = k.at(x, .235, z+.018*phase, phase*.43, 0, 0, size*(stage === 2 ? .75 : 1))
      if (stage === 1) {
        plant.cyl(darkLeaf, 0, .067, 0, .018, .134)
        for (const s of sides) plant.oval(s > 0 ? lime : leaf, s*.068, .14+s*.016, 0, .103, .046, .063, s*.55)
      } else if (crop === 'corn') corn(plant, ripe)
      else if (crop === 'carrot') carrot(plant, ripe)
      else if (crop === 'berry') berry(plant, ripe, i)
      else {
        grain(plant.at(-.072, 0, .04, .23, .122), ripe)
        grain(plant.at(.066, 0, -.066, -.42, -.103, 0, .92-phase*.115), ripe)
      }
    }
  })
}

// Architecture. Front-facing details are built on a local +Z facade and
// reused on the other walls so the models read from every side.
function porthole(k, r, trim = oak, inside = glass) {
  k.cyl(ink, 0, 0, 0, r+.064, .102, half)
  k.cyl(inside, 0, 0, .054, r, .043, half)
  k.ring(trim, 0, 0, .081, r+.013, .049)
  k.box(trim, 0, 0, .086, r*2, .044, .05)
  k.box(trim, 0, 0, .087, .044, r*2, .05)
  k.oval(milk, -.39*r, .47*r, .079, .029, .046, .012, -.55)
}

function windowBox(k, trim = jade, flowers = false) {
  k.box(bark, 0, 0, 0, .74, .88, .136, .066)
  k.box(milk, 0, .012, .057, .693, .835, .097)
  k.box(glass, 0, .013, .116, .55, .662, .06)
  k.box(oak, 0, 0, .139, .054, .7, .061)
  k.box(oak, 0, .039, .141, .569, .05, .065)
  k.box(honey, 0, -.433, .095, .86, .083, .225)
  for (const s of sides) {
    k.box(trim, s*.446, .025, .025, .151, .727, .102)
    for (let j = -1; j < 2; j++) k.box(pine, s*.446, .028+j*.201, .081, .114, .043, .025)
  }
  if (!flowers) return
  k.box(bark, 0, -.501, .16, .792, .197, .253)
  k.box(oak, 0, -.423, .16, .858, .083, .294)
  for (let i = 0; i < 5; i++) {
    const x = (i-2)*.153
    k.oval(i%2 ? leaf : darkLeaf, x, -.338, .202, .117, .123, .104, x)
    blossom(k.at(x, -.265+(i%2)*.061, .284, x, 0, -.34), [milk, rose, 0xff9ab0][i%3], .097)
  }
}

function arch(k, color) {
  // A round-crowned doorway with inset planks and a brass knob.
  for (const [c,r,z] of [[bark,.551,0], [shell,.504,.051], [pine,.446,.095], [color,.419,.13]]) {
    k.cyl(c, 0, 1.055, z, r, .13, half)
    k.box(c, 0, .586, z+.001, r*2, .975, .131, .017)
  }
  for (let i = -2; i <= 2; i++) k.box(pine, i*.156, .474, .197, .012, .718, .012)
  k.box(pine, 0, .175, .2, .82, .067, .047)
  porthole(k.at(0, 1.111, .193, 0, 0, 0, .74), .27, milk)
  k.cyl(bark, .277, .691, .201, .086, .049, half)
  k.oval(sun, .277, .691, .255, .069)
  k.box(oak, 0, .064, .167, 1.297, .128, .714, .051)
  k.box(shell, 0, .112, .222, 1.198, .061, .568)
}

function lantern(k) {
  k.box(bark, 0, .144, .063, .07, .066, .217)
  k.oval(glass, 0, 0, .14, .102, .15, .102)
  for (const s of sides) k.cyl(pine, 0, .125*s, .14, s > 0 ? .124 : .09, .055)
  k.oval(sun, 0, -.161, .14, .04)
}

function duckFace(k, r = 1) {
  const face = k.at(0, 0, 0, 0, 0, 0, r)
  for (const s of sides) {
    face.oval(ink, s*.367, .064, .03, .078, .104, .061)
    face.oval(0xffffff, s*.367-.021, .105, .085, .021)
    face.oval(0xff9872, s*.52, -.081, .026, .116, .056, .028)
  }
  face.oval(0xdc572a, 0, -.173, .118, .235, .084, .154)
  face.oval(orange, 0, -.113, .138, .274, .094, .199)
  for (const s of sides) face.oval(0xb85624, s*.074, -.05, .256, .022, .013, .016)
}

function cottageRoof(k) {
  const slope = Math.atan2(1.52, 2.19), len = Math.hypot(2.19,1.52)
  for (const s of sides) {
    const roof = k.at(s*1.095, 2.798, 0, 0, -s*slope)
    roof.box(bark, 0, 0, 0, len+.065, .205, 3.487, .095)
    for (const end of sides) roof.box(shell, 0, .009, 1.737*end, len+.07, .167, .118, .057)
    for (let row = 0; row < 4; row++) {
      const count = row%2 ? 7 : 8, pitch = 3.58/count
      const x = s*((row+.5)*len/4 - len*.5)
      for (let i = 0; i < count; i++) {
        const c = [0xff9136, 0xffa336, 0xf87b31, 0xff9136][(i+row*2)%4]
        const z = pitch*(i-(count-1)/2)
        roof.box(c, x, .173, z, len/4+.135, .191, pitch+.018, .091, s*.095)
      }
    }
  }
  for (let i = -3; i <= 3; i++) {
    k.cyl(i%2 ? 0xe96b31 : 0xf87b31, 0, 3.682, i*.519, .164, .515, half)
  }
  k.oval(sun, 0, 3.69, 1.809, .148, .148, .06)
}

function awning(k, width, count, accent) {
  const pitch = width/count
  for (let i = 0; i < count; i++) {
    const x = pitch*(i-(count-1)/2), c = i%2 ? milk : accent
    k.box(c, x, 0, 0, pitch+.008, .106, 1.046, .046, 0, .255)
    k.box(c, x, -.154, .487, pitch+.009, .157, .097)
    k.oval(c, x, -.213, .487, pitch*.51, .112, .054)
  }
}

function house(k, level) {
  k.box(oak, 0, .157, 0, 3.806, .314, 2.99, .112)
  k.box(milk, 0, 1.227, 0, 3.675, 2.081, 2.899, .144)
  k.panel(0xffda73, [[-1.83,2.139],[-1.83,2.251],[0,3.54],[1.83,2.251],[1.83,2.139]], 2.87)
  k.box(honey, 0, 2.134, 0, 3.713, .112, 2.975)
  for (const s of sides) {
    for (const end of sides) k.box(honey, 1.742*s, 1.191, end*1.358, .19, 1.915, .197, .057)
    windowBox(k.at(1.188*s, 1.146, 1.436, 0, 0, 0, .893), jade, true)
    const side = k.at(s*1.834, 1.111, 0, s*half)
    windowBox(side.at(0, 0, .002), jade, level > 1)
    porthole(k.at(s*.844, 1.244, -1.439, pi), .343, oak)
  }
  arch(k.at(0, 0, 1.449), jade)
  lantern(k.at(-.635, 1.503, 1.444))
  duckFace(k.at(0, 2.674, 1.46), 1.21)
  cottageRoof(k)
  for (const s of sides) k.oval(sun, s*.095, 3.948, 1.014, .115, .285, .109, -s*.51)
  const chimney = k.at(-1.141, 0, -.776)
  chimney.box(0xc86041, 0, 3.416, 0, .462, 1.263, .484, .062)
  chimney.box(bark, 0, 4.008, 0, .57, .215, .591, .058)
  chimney.box(shell, 0, 4.097, 0, .585, .103, .605)
  chimney.box(ink, 0, 4.145, 0, .395, .021, .413)
  for (let i = 0; i < 3; i++) chimney.box(honey, (i%2-.5)*.18, 3.461+i*.17, .237, .184, .093, .043)
  if (level >= 2) {
    awning(k.at(0, 1.893, 1.773, 0, 0, 0, .806), 2.081, 7, jade)
    k.box(oak, 0, .061, 1.848, 1.704, .122, .812, .046)
    for (const s of sides) {
      k.cyl(milk, s*.739, .927, 2.087, .06, 1.722)
      for (const y of [.195,1.562]) k.cyl(jade, s*.739, y, 2.087, .095, .164)
    }
  }
  if (level >= 3) {
    for (const s of sides) {
      const attic = k.at(s*1.431, 3.148, .243, s*half)
      attic.box(shell, 0, -.113, -.323, .894, .66, .73, .05)
      attic.cyl(shell, 0, .076, -.336, .448, .739, half)
      attic.cyl(jade, 0, .103, -.332, .495, .841, half)
      for (const z of [-.43,-.168,.075]) attic.ring(pine, 0, .103, z, .491, .031)
      attic.cyl(shell, 0, .103, -.3, .47, .861, half)
      porthole(attic.at(0, .09, .131), .276, milk)
    }
    const mail = k.at(1.62, 0, 1.927)
    mail.cyl(bark, 0, .403, 0, .063, .806)
    mail.box(rose, 0, .831, 0, .414, .298, .433, .071)
    mail.cyl(rose, 0, .942, 0, .205, .431, half)
    mail.box(wine, 0, .934, .222, .271, .047, .033)
    mail.oval(sun, 0, .797, .218, .031)
    mail.stick(pine, [.21,.869,0], [.21,1.263,0], .023)
    mail.box(sun, .285, 1.238, 0, .157, .104, .042)
  }
}

// Gambrel roof with folded tin seams, a cream verge and a continuous ridge.
function barnRoof(k) {
  const line = [[0,3.709],[1.276,3.102],[2.061,1.947]]
  for (const s of sides) {
    for (let i = 0; i < 2; i++) {
      const [x,y] = line[i], [u,v] = line[i+1]
      const roof = k.at((x+u)*s*.5, (y+v)*.5, 0, 0, s*Math.atan2(v-y,u-x))
      const length = Math.hypot(u-x,v-y)
      roof.box(wine, 0, 0, 0, length+.124, .229, 3.452, .065)
      roof.box(rose, 0, .109, 0, length+.145, .142, 3.474, .058)
      for (let j = -3; j <= 3; j++) roof.box(0xff7160, 0, .179, j*.512, length+.096, .062, .064)
      for (const end of sides) roof.box(milk, 0, -.012, end*1.728, length+.108, .177, .096, .042)
    }
    k.cyl(0xd5393a, s*1.34, 3.202, 0, .099, 3.53, half)
  }
  k.cyl(wine, 0, 3.785, 0, .128, 3.564, half)
}

function hay(k) {
  k.box(0xe59a2f, 0, .177, 0, .723, .354, .493, .093)
  for (const s of sides) k.box(bark, s*.212, .184, 0, .047, .366, .518)
  for (let i = 0; i < 4; i++) k.box(0xffce51, 0, .088+i*.058, .239, .56-i*.021, .026, .035)
}

function barn(root, level) {
  const k = root.at(level > 1 ? -.238 : 0, 0, 0)
  k.box(bark, 0, .158, 0, 3.715, .316, 2.958, .073)
  k.box(0xb53538, 0, 1.208, 0, 3.568, 2.062, 2.82, .072)
  k.panel(0xdd4939, [[-1.79,2.16],[-1.79,2.31],[-1.217,3.084],[0,3.66],[1.217,3.084],[1.79,2.31],[1.79,2.16]], 2.768)
  for (const s of sides) {
    const wall = k.at(1.767*s, 0, 0, s*half)
    for (let i = -4; i <= 4; i++) wall.box(i%2 ? rose : 0xd9433c, i*.301, 1.181, 0, .286, 1.96, .087)
    for (const x of [-.687,.687]) windowBox(wall.at(x, 1.166, .034, 0, 0, 0, .85), milk)
    const front = k.at(0, 0, 1.403*s, s < 0 ? pi : 0)
    for (let i = -5; i <= 5; i++) front.box(i%2 ? rose : 0xd9433c, .307*i, 1.18, 0, .291, 1.983, .081)
    for (const end of sides) {
      front.box(milk, end*1.713, 1.2, 0, .182, 2.191, .155)
      front.box(milk, end*1.193, 2.578, 0, .116, 1.103, .132, .03, -.57*end)
    }
    front.box(milk, 0, 2.174, .021, 3.526, .136, .15)
    front.box(bark, 0, .851, .064, 1.913, 1.701, .139)
    for (const end of sides) {
      const door = front.at(end*.423, .793, .151)
      door.box(0xb33132, 0, 0, 0, .818, 1.443, .076)
      for (const a of sides) {
        door.box(milk, a*.37, 0, .069, .068, 1.425, .071)
        door.box(milk, 0, a*.67, .074, .805, .082, .084)
        door.box(milk, 0, 0, .046, .081, 1.463, .072, .026, .495*a)
      }
      door.oval(sun, -end*.27, .04, .116, .048)
    }
    front.box(milk, 0, 1.591, .132, 1.953, .113, .166)
    front.box(bark, 0, 1.709, .176, 2.19, .118, .245)
    front.box(honey, 0, 1.765, .199, 2.201, .071, .264)
    const loft = front.at(0, 2.806, 0)
    loft.cyl(bark, 0, 0, .046, .493, .124, half)
    loft.ring(milk, 0, 0, .132, .443, .061)
    for (let j = -1; j <= 1; j++) {
      const ear = loft.at(0, -.262, .147, 0, .54*j, 0, .61)
      grain(ear, true)
    }
  }
  barnRoof(k)
  const vane = k.at(0, 3.857, .971)
  vane.cyl(bark, 0, .228, 0, .032, .47)
  vane.oval(sun, 0, .513, 0, .069)
  vane.cyl(honey, 0, .287, 0, .034, .734, 0, half)
  vane.panel(sun, [[-.43,.284],[-.231,.398],[-.231,.17]], .057, .009)
  vane.panel(sun, [[.17,.284],[.4,.413],[.371,.284],[.4,.161]], .057, .009)
  lantern(k.at(1.242, 1.398, 1.452))
  hay(k.at(-1.379, 0, 1.774, -.17))
  hay(k.at(-1.322, .354, 1.73, .126, 0, 0, .832))
  hay(k.at(1.356, 0, 1.757, .164))
  if (level >= 2) {
    const silo = root.at(1.793, 0, -.549)
    silo.cyl(shell, 0, 1.478, 0, .612, 2.956)
    for (let i = 0; i < 4; i++) silo.ring(oak, 0, .121+i*.873, 0, .605, .049, true)
    silo.lathe(jade, [[0,2.85],[.67,2.85],[.691,2.96],[.589,3.194],[.35,3.416],[.117,3.497],[0,3.511]])
    silo.oval(sun, 0, 3.525, 0, .101)
    for (const s of sides) silo.cyl(bark, s*.155, 1.428, .622, .026, 2.845)
    for (let i = 0; i < 10; i++) silo.cyl(honey, 0, .19+i*.265, .632, .022, .361, 0, half)
  }
  if (level >= 3) {
    const vent = k.at(0, 3.729, -.412)
    vent.box(milk, 0, .172, 0, .716, .714, .743, .056)
    for (let i = 0; i < 4; i++) {
      const side = vent.at(0, 0, 0, i*half)
      for (let j = 0; j < 3; j++) side.box(bark, 0, .207+j*.092, .37, .473, .052, .056)
    }
    vent.box(wine, 0, .534, 0, .888, .113, .897)
    vent.lathe(rose, [[0,.536],[.612,.542],[.612,.591],[.081,.884],[0,.905]], 4, pi*.25)
    vent.oval(sun, 0, .914, 0, .099)
    for (const s of sides) {
      const ribbon = k.at(s*1.042, 2.075, 1.58)
      ribbon.panel(sun, [[-.151,0],[.151,0],[.117,-.24],[0,-.33],[-.117,-.24]], .048, .009)
    }
  }
}


function mill(k, group) {
  k.cyl(bark, 0, .151, 0, 1.447, .302)
  k.lathe(milk, [[0,.163],[1.425,.163],[1.388,.389],[1.023,2.937],[0,2.94]], 48)
  k.ring(oak, 0, .355, 0, 1.386, .062, true)
  k.ring(pine, 0, 1.967, 0, 1.165, .087, true)
  k.ring(sun, 0, 2.085, 0, 1.157, .037, true)
  k.ring(oak, 0, 2.789, 0, 1.069, .068, true)
  arch(k.at(0, .019, 1.408, 0, 0, -.136), 0xcd7443)
  for (let i = 1; i < 6; i++) {
    const wall = radial(k, i*tau/6, 1.301, 1.103)
    porthole(wall.at(0, 0, -.027, 0, 0, -.14), .319, jade)
    wall.box(oak, 0, -.42, .053, .814, .083, .19)
  }
  for (let i = 1; i < 8; i++) {
    const side = radial(k, i*tau/8, 1.113, 2.404)
    side.box(bark, 0, 0, 0, .263, .42, .102, .049, 0, -.13)
    side.box(glass, 0, 0, .058, .177, .327, .037, .016, 0, -.13)
  }
  for (let i = 0; i < 15; i++) {
    const y = .514+(i*17%13)*.096
    radial(k, .62+i*.352, 1.447-.143*y, y).box(0xe4ac73, 0, 0, 0, .216, .095, .032)
  }
  k.lathe(pine, [[0,2.825],[1.285,2.825],[1.339,2.915],[1.32,2.983],[0,2.983]], 48)
  for (let j = 0; j < 3; j++) {
    const r = 1.374-j*.341, y = 2.943+j*.315
    k.lathe([0x258e88,jade,0x53b9a4][j], [[0,y],[r-.034,y],[r,y+.061],[r-.071,y+.144],
      [r-.435,y+.422],[0,y+.435]], 40)
  }
  k.lathe(pine, [[0,3.932],[.389,3.932],[.437,4.011],[.093,4.295],[0,4.317]])
  k.oval(sun, 0, 4.33, 0, .127)
  for (let i = 0; i < 16; i++) {
    const eave = radial(k, i*tau/16, 1.217, 2.851)
    eave.box(oak, 0, 0, -.103, .098, .132, .393, .042, 0, -.338)
  }
  // The axle is fixed. Rotor geometry is centred at the axle tip, with a
  // built-in diagonal rest angle so animation may set rotation.z directly.
  k.cyl(bark, 0, 2.938, 1.357, .147, .885, half)
  const fan = batch()
  for (let i = 0; i < 4; i++) {
    const arm = fan.at(0, 0, 0, 0, pi*.238 + i*half)
    arm.box(bark, 0, .901, 0, .113, 1.804, .115, .045)
    arm.panel(0xffe7ad, [[.022,.455],[.277,.516],[.429,1.722],[.019,1.772]], .045, .023)
    arm.box(honey, .358, 1.118, .028, .053, 1.299, .075, .024, -.126)
    for (let j = 0; j <= 4; j++) {
      const w = .322+j*.038
      arm.box(j === 4 ? rose : oak, w*.5-.021, .492+j*.308, .052, w, j === 4 ? .135 : .04, .061, .018)
    }
    arm.box(0xff9841, .194, 1.591, .055, .395, .084, .044)
    arm.oval(sun, 0, 1.719, .087, .043)
  }
  fan.cyl(bark, 0, 0, 0, .298, .249, half)
  fan.ring(sun, 0, 0, .118, .235, .049)
  fan.oval(rose, 0, 0, .141, .202, .202, .125)
  fan.oval(sun, 0, 0, .234, .091, .091, .047)
  const rotor = fan.mesh('Rotor')
  rotor.position.set(0, 2.938, 1.788)
  group.add(rotor)
}

// Opaque pearl beads with a cool rim, lavender foot and sculpted highlights.
// No blended surfaces, so clusters stay legible at any camera angle.
function bubble(k, r, c) {
  const b = k.at(0, 0, 0, 0, 0, 0, r)
  b.oval(c, 0, 0, 0, 1)
  b.oval(0xffffff, -.336, .481, .771, .245, .126, .079, .566, -.328)
  b.oval(milk, -.613, .202, .767, .079)
  b.oval(0xffceeb, .298, -.639, .694, .248, .079, .06, .442, .58)
  b.oval(0xeaffff, .188, .844, -.427, .193, .076, .156)
}

function workshop(k) {
  const violet = 0x78539e, lilac = 0xb886db, pink = 0xf98eb7
  k.cyl(violet, 0, .181, 0, 1.628, .362)
  k.lathe(0xffdfa6, [[0,.221],[1.594,.221],[1.617,.453],[1.588,1.855],[1.467,2.263],[0,2.267]], 48)
  k.ring(sun, 0, .327, 0, 1.611, .057, true)
  k.ring(violet, 0, 2.074, 0, 1.546, .142, true)
  arch(k.at(0, 0, 1.593), lilac)
  for (let i = 1; i < 8; i++) {
    const pane = radial(k, i*tau/8, 1.577, 1.241)
    porthole(pane, .354, violet, sky)
    pane.ring(sun, 0, 0, .096, .43, .03)
    pane.box(lilac, 0, -.475, 0, .784, .124, .28, .056)
  }
  for (let i = 0; i < 8; i++) {
    const post = radial(k, (i+.5)*tau/8, 1.579, 0)
    post.cyl(jade, 0, 1.194, 0, .069, 1.722)
    for (const y of [.471,1.839]) post.cyl(sun, 0, y, 0, .101, .122)
  }
  k.lathe(violet, [[0,2.021],[1.866,2.021],[1.918,2.093],[1.879,2.26],[0,2.26]], 48)
  k.lathe(0x549fbd, [[0,2.19],[1.892,2.19],[1.844,2.412],[1.633,2.773],
    [1.289,3.111],[.858,3.355],[.454,3.413],[0,3.413]], 48)
  for (let i = 0; i < 20; i++) {
    const tile = radial(k, i*tau/20, 0, 0)
    const c = i%2 ? 0x63ccd1 : 0x85e3d4
    tile.oval(c, 0, 2.228, 1.771, .319, .182, .237)
    tile.oval(c, 0, 2.716, 1.539, .251, .157, .736, 0, .803)
    tile.oval(sun, 0, 2.092, 1.89, .062)
  }
  k.ring(milk, 0, 3.271, 0, 1.042, .071, true)
  k.lathe(lilac, [[0,3.222],[.876,3.222],[.831,3.371],[.594,3.523],[.57,3.721],[0,3.721]])
  k.ring(violet, 0, 3.699, 0, .579, .106, true)
  k.ring(sun, 0, 3.772, 0, .563, .05, true)
  const pearls = [[-.191,4.024,.083,.485,sky],[.388,3.914,.216,.292,pink],
    [.169,4.293,-.147,.312,0xcda2f9],[-.641,4.377,.119,.161,mint],
    [.719,4.279,.212,.135,sky],[-.12,3.863,.501,.179,0xcdfdfa]]
  for (const [x,y,z,r,c] of pearls) bubble(k.at(x,y,z), r, c)
  // A pair of copper pipes feeds a small mixing vat on either side.
  for (const s of sides) {
    const vat = k.at(1.869*s, 0, -.236)
    vat.lathe(s > 0 ? pink : lilac, [[0,0],[.337,0],[.462,.157],[.509,.56],[.468,.956],[.318,1.167],[0,1.252]])
    for (const y of [.229,.913]) vat.ring(violet, 0, y, 0, .466, .051, true)
    vat.cyl(honey, 0, 1.474, 0, .148, .724)
    vat.ring(sun, 0, 1.372, 0, .144, .044, true)
    vat.oval(honey, 0, 1.829, 0, .16)
    vat.cyl(honey, -s*.21, 1.828, 0, .148, .413, 0, half)
    porthole(vat.at(0, .562, .482, 0, 0, 0, .591), .31, milk, sky)
  }
  const plaque = k.at(0, 1.9, 1.891)
  plaque.oval(violet, 0, 0, 0, .522, .302, .097)
  plaque.oval(shell, 0, 0, .028, .462, .249, .105)
  for (const [x,y,r,c] of [[-.14,.013,.133,sky],[.023,.079,.097,pink],[.124,-.072,.086,lilac]]) {
    bubble(plaque.at(x, y, .133), r, c)
  }
}

export function buildingModel(kind, level = 1) {
  const tier = kind === 'barn' || kind === 'house' ? Math.min(3, Math.max(1, Math.floor(level))) : 1
  return model(kind + '-' + tier, (k, group) => {
    if (kind === 'barn') barn(k, tier)
    else if (kind === 'house') house(k, tier)
    else if (kind === 'mill') mill(k, group)
    else if (kind === 'workshop') workshop(k)
    else throw new RangeError('Unknown manor building ' + kind)
  })
}


// Standalone props use the same tools and colours as the buildings.
function well(k) {
  const stone = [0xbca49a,0xe6c8a6,0xc8b5ab,0xd7b599]
  k.cyl(0x957e7a, 0, .059, 0, .668, .118)
  k.cyl(pine, 0, .259, 0, .553, .344)
  k.cyl(0x49bacc, 0, .437, 0, .532, .023)
  k.ring(0x99e6e7, 0, .45, 0, .284, .011, true)
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 12; i++) {
      const brick = radial(k, (i+j*.5)*tau/12, .564, .167+j*.187)
      brick.box(stone[(i+j*3)%4], 0, 0, 0, .298, .194, j === 2 ? .232 : .201, .034)
    }
  }
  for (const s of sides) {
    k.box(oak, s*.551, 1.051, 0, .126, 1.226, .149)
    k.box(bark, s*.551, .752, 0, .144, .104, .17)
    k.box(jade, 0, 1.704, s*.313, 1.5, .132, .81, .044, 0, .562*s)
    for (let i = -2; i <= 2; i++) {
      k.box(0x59c5a1, i*.289, 1.765, s*.326, .065, .041, .763, .019, 0, .562*s)
    }
    k.box(honey, s*.632, 1.53, 0, .096, .091, .936)
  }
  k.cyl(pine, 0, 1.928, 0, .081, 1.496, 0, half)
  k.cyl(bark, 0, 1.274, 0, .067, 1.386, 0, half)
  for (let i = -3; i <= 3; i++) k.cyl(shell, i*.038, 1.274, 0, .091, .032, 0, half)
  k.box(sun, .683, 1.15, 0, .064, .279, .066)
  k.cyl(oak, .683, 1.044, .061, .045, .205, half)
  k.cyl(shell, 0, 1.082, .072, .016, .395)
  const bucket = k.at(0, .597, .072)
  bucket.lathe(honey, [[0,0],[.131,0],[.173,.236],[.15,.238],[.116,.03],[0,.029]], 16)
  for (const y of [.047,.204]) bucket.ring(bark, 0, y, 0, .129+y*.17, .014, true)
  bucket.ring(bark, 0, .203, 0, .171, .014)
  k.oval(sun, 0, 1.538, .706, .131, .131, .042)
  duckFace(k.at(0, 1.54, .745), .16)
}

function crate(k) {
  k.box(bark, 0, .045, 0, .771, .09, .57)
  for (const s of sides) {
    for (const a of sides) k.box(oak, .36*s, .181, .246*a, .104, .362, .086, .019)
    for (let j = 0; j < 2; j++) {
      const y = .097+j*.153
      k.box(j ? honey : 0xd78342, 0, y, s*.291, .85, .132, .051, .017)
      k.box(honey, s*.388, y, 0, .062, .132, .559, .019)
      for (const a of sides) k.pip(bark, .359*a, y, .318*s, .019)
    }
  }
  for (let i = 0; i < 3; i++) {
    const tomato = k.at((i-1)*.222, .331+(i%2)*.046, .11, i*.45)
    tomato.oval(i%2 ? orange : rose, 0, 0, 0, .126, .112, .119)
    for (let j = 0; j < 4; j++) radial(tomato, j*half, .033, .098).pip(darkLeaf, 0, 0, 0, .041, .032, .057)
    carrot(k.at((i-1)*.207, .213, -.085, -.154, .245-i*.183, -.25, .758), true)
  }
}

function cart(k) {
  k.box(bark, 0, .481, 0, 1.642, .161, .821)
  k.box(jade, 0, .67, 0, 1.556, .375, .823)
  k.box(honey, 0, .851, 0, 1.776, .104, .991)
  for (const s of sides) {
    k.box(0x83d9b2, 0, .681, s*.418, 1.377, .222, .046)
    for (const a of sides) {
      const joint = 1.793 - a*.095
      k.box(oak, .772*s, (joint+.512)/2, a*.362, .074, joint-.512, .086)
      k.oval(sun, .772*s, joint-.093, a*.362, .052)
    }
    const wheel = k.at(s*.846, .341, 0, s*half)
    wheel.ring(bark, 0, 0, 0, .298, .043)
    wheel.ring(honey, 0, 0, .022, .269, .029)
    for (let j = 0; j < 4; j++) wheel.box(oak, 0, 0, 0, .047, .547, .041, .02, j*pi/4)
    wheel.cyl(bark, 0, 0, 0, .089, .151, half)
    wheel.oval(sun, 0, 0, .072, .058)
    crate(k.at(s*.345, .898, .043, .065*s, 0, 0, .737))
  }
  k.cyl(oak, 0, .341, 0, .053, 1.72, 0, half)
  awning(k.at(0, 1.814, 0), 1.991, 9, rose)
  k.box(bark, 0, 1.748, -.433, 1.716, .154, .107)
  k.oval(sun, 0, 1.894, .52, .279, .228, .114)
  duckFace(k.at(0, 1.902, .617), .356)
  for (let i = -2; i < 3; i++) blossom(k.at(i*.234, .688, .453), i%2 ? sun : milk, .084)
}

function fence(k) {
  for (const y of [.213,.527]) k.box(0xf9e3be, 0, y, -.057, 2, .118, .098)
  for (let i = -2; i <= 2; i++) {
    const h = Math.abs(i) === 2 ? .833 : .757
    k.box(milk, i*.407, h*.5, .026, .218, h, .123, .047)
    k.cyl(milk, i*.407, h-.049, .026, .108, .12, half)
    for (const y of [.213,.527]) k.pip(0xd8ab75, i*.407, y, .091, .023, .023, .012)
  }
}

export function propModel(kind) {
  return model(kind, k => {
    if (kind === 'well') well(k)
    else if (kind === 'crate') crate(k)
    else if (kind === 'cart') cart(k)
    else if (kind === 'fence') fence(k)
    else throw new RangeError('Unknown manor prop ' + kind)
  })
}
