# blender --background --factory-startup --python blender/build_assets.py -- public/bait.glb
# Units: 1 = 100 px on screen. Front of every object faces -Y in Blender (+Z in three.js).
import bpy, sys, math
from mathutils import Vector
out = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, h, r=.4, m=0):
    x = bpy.data.materials.new(n); x.use_nodes = True; b = next(i for i in x.node_tree.nodes if i.type == 'BSDF_PRINCIPLED')
    c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]; c = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; return x
M = {k: mat(k, *v) for k, v in dict(white=('f6f4ee', .35), black=('0c1026', .3), red=('ff4b33', .35), steel=('cfd6e6', .22, .9), yellow=('ffc928', .35), pink=('ff8fb0', .4), line=('dfe6ff', .6)).items()}
def extrude(pts, d, m, bevel=.04, y=0):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = d / 2 - bevel; cu.bevel_depth = bevel; cu.bevel_resolution = 3; cu.offset = -bevel
    s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
    for p, (a, b) in zip(s.points, pts): p.co = (a, b, 0, 1)
    o = bpy.data.objects.new('c', cu); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0); cu.materials.append(M[m]); bpy.context.collection.objects.link(o); return o
def tube(pts, r, m, taper=False, y=0):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
    for i, (p, q) in enumerate(zip(s.points, pts)): p.co = (q[0], y, q[1], 1); p.radius = max(.04, min(1, (len(pts) - 1 - i) / 4)) if taper else 1
    o = bpy.data.objects.new('t', cu); cu.materials.append(M[m]); bpy.context.collection.objects.link(o); return o
def ball(r, m, loc=(0, 0, 0), s=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=r, location=loc); o = bpy.context.object; o.scale = s; o.data.materials.append(M[m]); bpy.ops.object.shade_smooth(); return o
def join(name, obs):
    dg = bpy.context.evaluated_depsgraph_get(); done = []
    for o in obs:
        if o.type == 'CURVE':
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n = bpy.data.objects.new('m', me); n.matrix_world = o.matrix_world.copy(); bpy.context.collection.objects.link(n); bpy.data.objects.remove(o); done.append(n)
        else: done.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in done: o.select_set(True)
    bpy.context.view_layer.objects.active = done[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
def rr(w, h, r, n=12):
    return [(sx * (w / 2 - r) + r * math.cos(a0 + i / n * math.pi / 2), sy * (h / 2 - r) + r * math.sin(a0 + i / n * math.pi / 2)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)) for i in range(n + 1)]
def circ(r, n=48): return [(r * math.cos(i / n * 2 * math.pi), r * math.sin(i / n * 2 * math.pi)) for i in range(n)]
join('phone', [extrude(rr(3.24, 6.48, .5), .32, 'white', .09), *[extrude([(a + 1.63, b + z) for a, b in rr(.08, h, .03)], .12, 'white', .01) for z, h in ((1.5, .8), (.5, .45), (-.1, .45))]])
arc = [(.42 * math.cos(a) - .42, .42 * math.sin(a)) for a in [-i / 22 * math.pi * 1.12 for i in range(23)]]
h = [(0, 1.5), (0, .7)] + [(x, z) for x, z in arc] + [(-.83, .35), (-.8, .5)]
join('hook', [tube(h, .065, 'steel', True), tube([(-.82, .3), (-.72, .22), (-.64, .1)], .035, 'steel', True), tube([(.13 * math.cos(i / 20 * 2 * math.pi), 1.62 + .13 * math.sin(i / 20 * 2 * math.pi)) for i in range(21)], .04, 'steel')])
def half(up, m):
    o = ball(.5, m)
    for v in o.data.vertices:
        if (v.co.z < 0) == up: v.co.z = 0
    return o
join('bobber', [half(True, 'red'), half(False, 'white'), tube([(0, .45), (0, .95)], .05, 'red'), tube([(0, -.45), (0, -.72)], .05, 'white')])
hp = [(.045 * 16 * math.sin(t) ** 3, .045 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [i / 60 * 2 * math.pi for i in range(60)]]
# Inflated heart: the outline shrinks towards the front and back
v, f, K, R = [], [], len(hp), 14
for r in range(R + 1):
    a = (r / R - .5) * math.pi; v += [(x * math.cos(a) ** .6 if abs(a) < 1.57 else 0, .3 * math.sin(a), z * (math.cos(a) ** .6 if abs(a) < 1.57 else 0)) for x, z in hp]
for r in range(R):
    for k in range(K): f.append((r * K + k, r * K + (k + 1) % K, (r + 1) * K + (k + 1) % K, (r + 1) * K + k))
me = bpy.data.meshes.new('heart'); me.from_pydata(v, [], f); me.materials.append(M['red']); me.shade_smooth()
heart = bpy.data.objects.new('heart', me); bpy.context.collection.objects.link(heart)
bpy.context.view_layer.objects.active = heart; bpy.ops.object.select_all(action='DESELECT'); heart.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
join('envelope', [extrude(rr(1.5, 1, .1), .2, 'white', .05), tube([(-.68, .42), (0, -.1), (.68, .42)], .035, 'red', y=-.1)])
join('coin', [extrude(circ(.62), .2, 'yellow', .05), *[tube([(.46 * math.cos(i / 40 * 2 * math.pi), .46 * math.sin(i / 40 * 2 * math.pi)) for i in range(41)], .035, 'white', y=-.1), tube([(0, .24), (0, -.24)], .05, 'white', y=-.1)], ])
join('gift', [extrude(rr(1, .8, .06), .9, 'pink', .05), extrude([(a, b + .45) for a, b in rr(1.16, .24, .06)], 1.04, 'pink', .04), extrude(rr(.2, .82, .02), .95, 'yellow', .02), extrude([(a, b + .45) for a, b in rr(.22, .27, .02)], 1.09, 'yellow', .02), tube([(.0, .57), (-.3, .85), (-.42, .66), (0, .57), (.42, .66), (.3, .85), (0, .57)], .06, 'yellow')])
join('badge', [extrude([(.7 * (1 if i % 2 else .8) * math.sin(i / 24 * 2 * math.pi), .7 * (1 if i % 2 else .8) * math.cos(i / 24 * 2 * math.pi)) for i in range(24)], .22, 'yellow', .04), extrude([(.34 * (1 if i % 2 == 0 else .42) * math.sin(i / 10 * 2 * math.pi), .34 * (1 if i % 2 == 0 else .42) * math.cos(i / 10 * 2 * math.pi)) for i in range(10)], .1, 'black', .01, -.12)])
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True)
print('OBJECTS', {o.name: (len(o.data.polygons), [round(v, 2) for v in o.dimensions]) for o in bpy.data.objects})
