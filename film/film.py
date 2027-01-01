# blender --background --factory-startup --python film/film.py -- <shot> <first> <last> <step> <w> <h> <outdir>
import bpy, sys, math, random, os
from mathutils import Vector
shot, a, b, st, W, H, out = sys.argv[sys.argv.index('--') + 1:]; a, b, st, W, H = map(int, (a, b, st, W, H)); tall = H > W
here = os.path.dirname(os.path.abspath(__file__)); random.seed(23)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = bpy.context.collection
ids = [e.identifier for e in S.render.bl_rna.properties['engine'].enum_items]; S.render.engine = next((i for i in ids if 'EEVEE' in i), ids[0])
S.render.resolution_x, S.render.resolution_y = W, H; S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 94; S.render.use_persistent_data = True
S.eevee.taa_render_samples = 16; S.view_settings.view_transform = 'Standard'
def lin(h): return [((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))]
FOG = lin('0a1a66')
far = dict(A=(8, 60), B=(14, 75), C=(12, 90), D=(45, 175), E=(18, 80), F=(18, 80))[shot]
def fog(m):  # cheap water: every surface fades to blue with distance
    nt = m.node_tree; o = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); src = o.inputs[0].links[0].from_socket
    cam = nt.nodes.new('ShaderNodeCameraData'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value, mr.inputs[2].default_value = far; nt.links.new(cam.outputs['View Distance'], mr.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*FOG, 1); e.inputs[1].default_value = .55; mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(mr.outputs[0], mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0]); return m
def emit(n, color=None, k=1, img=None, x0=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = k
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; uv = nt.nodes.new('ShaderNodeUVMap'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1/3, 1, 1); mp.inputs['Location'].default_value = (x0/3, 0, 0); nt.links.new(uv.outputs[0], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], e.inputs[0])
    else: e.inputs[0].default_value = (*lin(color), 1)
    return fog(m)
def solid(n, color, r=.4, metal=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; p = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (*lin(color), 1); p.inputs['Roughness'].default_value = r; p.inputs['Metallic'].default_value = metal; return fog(m)
bpy.ops.import_scene.gltf(filepath=os.path.join(here, '..', 'public', 'bait.glb')); lib = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
for m in list(bpy.data.materials): fog(m)
for o in lib.values(): o.hide_render = True
def add(mesh, name='o', mat=None):
    o = bpy.data.objects.new(name, mesh); C.objects.link(o)
    if mat: o.data.materials.append(mat)
    return o
def copy(n): o = add(lib[n].data, n); o.rotation_mode = 'XYZ'; return o
def rr(w, h, r, n=10): return [(sx * (w/2 - r) + r * math.cos(q + i/n * math.pi/2), sy * (h/2 - r) + r * math.sin(q + i/n * math.pi/2)) for sx, sy, q in ((1,1,0),(-1,1,math.pi/2),(-1,-1,math.pi),(1,-1,1.5*math.pi)) for i in range(n+1)]
def plate(w, h, r, y):
    p = rr(w, h, r); me = bpy.data.meshes.new('plate'); me.from_pydata([(x, y, z) for x, z in p], [], [list(range(len(p)))]); uv = me.uv_layers.new()
    for l in me.loops: x, z = p[l.vertex_index]; uv.data[l.index].uv = (x/w + .5, z/h + .5)
    return me
img = bpy.data.images.load(os.path.join(here, 'tex', 'screens.png')); SCR = [emit('scr%d' % i, None, (.6, 1.0, 1.0)[i], img, i) for i in range(3)]; BLACK = solid('bz', '05081c', .2); LINE = emit('line', 'bcd0ff', .8)
def screenmesh(i): me = plate(3.0, 6.24, .38, -.175); me.materials.append(SCR[i]); return me
SM = [screenmesh(i) for i in range(3)]; bz = plate(3.14, 6.38, .45, -.168); bz.materials.append(BLACK)
class Phone:
    def __init__(s, i=0):
        s.r = bpy.data.objects.new('phone', None); C.objects.link(s.r); s.b = copy('phone'); s.z = add(bz); s.s = add(SM[i])
        for o in (s.b, s.z, s.s): o.parent = s.r
    def screen(s, i): s.s.data = SM[i]
cy = bpy.data.meshes.new('cord'); n = 6; cy.from_pydata([(.018*math.cos(i/n*6.283), .018*math.sin(i/n*6.283), z) for z in (0, 90) for i in range(n)], [], [[i, (i+1)%n, n+(i+1)%n, n+i] for i in range(n)]); cy.materials.append(LINE)
class Hook:
    def __init__(s, k=1):
        s.r = bpy.data.objects.new('hook', None); C.objects.link(s.r); s.h = copy('hook'); s.c = add(cy); s.c.location.z = 1.74
        for o in (s.h, s.c): o.parent = s.r
        s.r.scale = (k, k, k)
def area(loc, tgt, size, power, color='ffffff'):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = lin(color); o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); C.objects.link(o); return o
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); cr = nt.nodes.new('ShaderNodeValToRGB'); bg = nt.nodes.new('ShaderNodeBackground'); wo = nt.nodes.new('ShaderNodeOutputWorld'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.6; mr.inputs[2].default_value = .9
nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], wo.inputs[0])
e = cr.color_ramp.elements; e[0].color = (*lin('03072a'), 1); e[1].position = 1; e[1].color = (*lin('4f86ff'), 1); m = e.new(.42); m.color = (*[v * .55 for v in FOG], 1); m = e.new(.72); m.color = (*lin('1a3ab8'), 1)
# Light shafts and drifting particles
def shafts(y, n, spread):
    m = bpy.data.materials.new('shaft'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); mx = nt.nodes.new('ShaderNodeMixShader'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin('7fa6ff'), 1)
    u = nt.nodes.new('ShaderNodeUVMap'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(u.outputs[0], s.inputs[0])
    def M(op, x, v=None, y=None):
        k = nt.nodes.new('ShaderNodeMath'); k.operation = op; nt.links.new(x, k.inputs[0])
        if v is not None: k.inputs[1].default_value = v
        if y is not None: nt.links.new(y, k.inputs[1])
        return k.outputs[0]
    edge = M('POWER', M('SINE', M('MULTIPLY', s.outputs[0], math.pi)), 2.2); top = M('ADD', M('MULTIPLY', M('POWER', s.outputs[1], 5), -1), 1); f = M('MULTIPLY', M('MULTIPLY', M('MULTIPLY', edge, y=M('POWER', s.outputs[1], 1.6)), y=top), .2)
    nt.links.new(f, mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0]); m.surface_render_method = 'BLENDED'; r = []
    for i in range(n):
        x = (i / max(1, n - 1) - .5) * spread; w1 = random.uniform(.03, .06) * spread; w2 = w1 * 2.4; h = spread * .9; me = bpy.data.meshes.new('sh'); me.from_pydata([(x - w2 + spread * .1, y, -h * .55), (x + w2 + spread * .1, y, -h * .55), (x + w1, y, h * .6), (x - w1, y, h * .6)], [], [[0, 1, 2, 3]]); uv = me.uv_layers.new()
        for q, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[q].uv = c
        me.materials.append(m); o2 = add(me); o2.visible_shadow = False; r.append(o2)
    return r
dust = []; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); dm = bpy.context.object; dm.hide_render = True; dm.data.materials.append(emit('dust', 'cfe0ff', .8))
def motes(n, box, c=(0, 0, 0), r=(.01, .035)):
    for i in range(n): o = add(dm.data); k = random.uniform(*r); o.scale = (k, k, k); o.location = [c[j] + random.uniform(-box[j], box[j]) for j in range(3)]; dust.append((o, o.location.copy(), random.random() * 6))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.objects.link(cam); S.camera = cam; cam.data.clip_end = 500; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 24
def look(p, t, lens=38, roll=0): cam.location = p; q = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y'); cam.rotation_euler = q.to_euler(); cam.rotation_euler.rotate_axis('Z', roll); cam.data.lens = lens
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, x))); mix = lambda p, q, t: p + (q - p) * t
def dof(d, f): cam.data.dof.use_dof = True; cam.data.dof.focus_distance = d; cam.data.dof.aperture_fstop = f

if shot == 'A':  # 96 f: the hook sinks, a phone glows below
    hk = Hook(1.2); ph = Phone(0); ph.r.location = (1.2, 7, -11.5); ph.r.rotation_euler = (-.5, 0, .1); area((-4, -5, 6), (0, 0, 0), 4, 2600, 'dfe8ff'); area((5, 3, 3), (0, 0, 0), 3, 2200, '5f8cff'); area((0, -9, -6), (0, 0, -6), 5, 1400, 'ffffff'); gl = area((1.2, 5, -10), (0, 0, -5), 3, 300, 'ffffff'); shafts(26, 7, 60); motes(260, (7, 9, 16), (0, 3, -6))
    def pose(f):
        t = f / 96; z = mix(1.9, -5.7, sm(t)); hk.r.location = (.25 * math.sin(f * .05), 0, z); hk.r.rotation_euler = (0, .07 * math.sin(f * .07), mix(-1.1, .5, t)); cz = mix(1.5, -5.2, sm(t)); dd = mix(4.3, 7.4, sm(t * 1.15)); look((0, -dd, cz), (0, 0, mix(1.35, -6.2, sm(t))), 40); ph.screen(1 if f > 72 else 0); gl.data.energy = 900 if f > 72 else 60; dof(dd, .5)
elif shot == 'B':  # 120 f: messages arrive while the hook closes in
    hk = Hook(1); ph = Phone(0); area((-6, -7, 7), (0, 0, 0), 5, 1300, 'd5e1ff'); area((7, 4, 2), (0, 0, 0), 4, 1100, '4f7dff'); shafts(24, 6, 56); motes(200, (8, 7, 7))
    def pose(f):
        t = f / 120; ph.screen(0 if f < 10 else 1 if f < 54 else 2); b1 = .05 * math.exp(-((f - 10) % 1000) / 8) * math.sin(f * 2.2) if 10 <= f < 50 else .05 * math.exp(-(f - 54) / 8) * math.sin(f * 2.2) if f >= 54 else 0
        ph.r.location = (0, 0, .1 * math.sin(f * .05)); ph.r.rotation_euler = (.03 * math.sin(f * .04), b1, mix(-.3, .12, sm(t))); k = sm((f - 30) / 78); hk.r.location = (mix(2.1, .15, sm((f - 70) / 40)), -.5, mix(9, 3.62, k)); hk.r.rotation_euler = (0, .06 * math.sin(f * .09), 2.9); d = mix(22, 18.5, sm(t)) if tall else mix(14.6, 12, sm(t)); up = 1.9 if tall else .55; look((mix(-1.5, .6, t), -d, up + .35), (0, 0, up), 36); dof(d, .6)
elif shot == 'C':  # 48 f: gone
    hk = Hook(1); ph = Phone(2); area((-6, -7, 7), (0, 0, 2), 5, 1500, 'd5e1ff'); area((6, 3, 3), (0, 0, 0), 4, 1200, '4f7dff'); shafts(20, 7, 60); motes(260, (8, 9, 16), (0, 0, 8)); bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1); bo = bpy.context.object; bo.hide_render = True; bo.data.shade_smooth(); bo.data.materials.append(emit('bub', 'c4d8ff', .95)); bub = [(add(bo.data), random.uniform(-1.6, 1.6), random.uniform(-.6, .6), random.uniform(0, 7), random.uniform(.03, .13)) for _ in range(90)]
    def pose(f):
        u = max(0, f - 7); z = .035 * u ** 2.05; dip = -.25 * math.sin(min(1, f / 7) * math.pi); ph.r.location = (.15 * math.sin(f * .5), 0, z + dip); ph.r.rotation_euler = (.1 * sm(u / 20), .16 * math.sin(f * .33) * sm(u / 6), .12 + .05 * u * .3); hk.r.location = (ph.r.location.x + .05, -.1, z + dip + 3.62); up = 1.9 if tall else .55; dc = 18.5 if tall else 12; look((.6, -dc, up + .35 + min(z * .5, 8)), (0, 0, up + min(z * .62, 10)), 36)
        for o, x, y, l, k in bub: q = max(0, z - l); k2 = k if q > 0 else 0; o.scale = (k2, k2, k2); o.location = (x + .2 * math.sin(f * .3 + l * 5), y, q * .72 - 2)
        cam.data.dof.use_dof = False
elif shot == 'D':  # 168 f: one hundred phones, twenty-three are taken
    ps = []; order = list(range(100)); random.shuffle(order); gone = {p: i for i, p in enumerate(order[:23])}; mid = next(p for p in order[23:] if p in (44, 45, 54, 55, 43, 46))
    for i in range(100):
        r, c = divmod(i, 10); p = Phone(random.choice([1, 2])); h = Hook(1); x, y = (c - 4.5) * 6.4 + random.uniform(-.6, .6), r * 8.2 + random.uniform(-.8, .8); ps.append((p, h, x, y, random.uniform(-.7, .7), random.uniform(-.22, .22), random.random() * 6, i))
    area((-20, -30, 50), (0, 30, 0), 40, 60000, 'd5e1ff'); area((40, 60, 40), (0, 40, 0), 40, 60000, '4f7dff'); shafts(112, 9, 230); motes(420, (40, 45, 20), (0, 30, 4), (.03, .1))
    def pose(f):
        t = sm(f / 150)
        for p, h, x, y, z, rz, s, i in ps:
            up = 0; hz = 5.1 + .35 * math.sin(f * .05 + s); g = gone.get(i)
            if g is not None: u = f - (34 + g * 4.6); hz = mix(hz, 3.62, sm((u + 12) / 12)); up = .05 * u ** 2 if u > 0 else 0
            zz = z + .12 * math.sin(f * .05 + s) + min(up, 130); p.r.location = (x, y, zz); p.r.rotation_euler = (0, .12 * math.sin(f * .3) if up else 0, rz); h.r.location = (x + .1, y - .1, zz + hz)
        q = (mix(0, 0, t), mix(-20, -62 if tall else -44, t), mix(3, 34 if tall else 22, t)); look(q, (0, mix(12, 32, t), mix(1, -1 if tall else -3, t)), 34); cam.data.dof.use_dof = False
elif shot == 'E':  # 120 f: a video call where every face but one is a hollow mask on strings
    def shell(n, c):  # coloured outside, glowing red inside
        m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; p = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (*lin(c), 1); p.inputs['Roughness'].default_value = .38
        o = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'); g = nt.nodes.new('ShaderNodeNewGeometry'); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin('ff4b33'), 1); e.inputs[1].default_value = .8; mx = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(g.outputs['Backfacing'], mx.inputs[0]); nt.links.new(p.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0]); return fog(m)
    white = shell('porcelain', 'f1efe9'); ink = solid('ink', '131d52', .4)
    def ball(r, loc, sc, m, half=False):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r); o = bpy.context.object; me = o.data
        if half:
            import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > .02], context='VERTS'); bm.to_mesh(me); bm.free()
        me.shade_smooth(); me.materials.append(m); o.location = loc; o.scale = sc; return o
    tiles = []
    for i in range(6):
        cx, cz = (i % 3 - 1) * 5.4, (.5 - i // 3) * 5.0
        if tall: cx, cz = (i % 2 - .5) * 5.4, (1 - i // 2) * 5.0
        g = bpy.data.objects.new('t', None); C.objects.link(g); g.location = (cx, 0, cz); real = i == 4; parts = []
        bk = add(plate(5.0, 4.6, .4, 1.6), 'bk', solid('bk%d' % i, ('2140b8', '2f55d8')[(i + i // 3) % 2], .8)); bk.parent = g
        k = bpy.data.objects.new('k', None); C.objects.link(k); k.parent = g
        for o in (ball(.95, (0, 0, .5), (.8, .88, 1.06), white, not real), ball(1.3, (0, .1, -1.72), (1.12, .6, .92), white, not real), ball(.1, (-.27, -.8, .58), (1, .5, 1.25), ink), ball(.1, (.27, -.8, .58), (1, .5, 1.25), ink)): o.parent = k
        if not real:
            for x in (-.4, .4): c = add(cy); c.parent = k; c.location = (x, 0, 1.25); c.scale = (1.5, 1.5, 1.3 / 90)
        tiles.append((k, real, i))
    area((-7, -12, 8), (0, 0, 0), 7, 3200, 'fff1e0'); area((9, -4, 4), (0, 0, 0), 5, 1500, '6f97ff'); motes(80, (12, 5, 8), (0, -4, 0))
    def pose(f):
        for k, real, i in tiles:
            if real: k.rotation_euler = (.04 * math.sin(f * .1), 0, .35 * math.sin((f - 50) * .05) * sm((f - 50) / 20)); k.location.z = 0
            else: u = sm((f - 34 - i * 5) / 30); k.rotation_euler = (.05 * math.sin(f * .11 + i * 2) * (1 - u), .05 * math.sin(f * .07 + i), .12 * math.sin(f * .06 + i) * (1 - u) + u * math.pi * .82); k.location.z = .12 * math.sin(f * .08 + i) * u
        d = (35 if tall else 24) - 2.2 * sm(f / 120); up = 2.6 if tall else 0; look((mix(-1.5, 1.5, f / 120), -d, up + .4), (0, 0, up), 38 if not tall else 36); cam.data.dof.use_dof = False
elif shot == 'F':  # 96 f: three seconds of voice, then its copy
    R, B2 = emit('red', 'ff4b33', 1.1), emit('wh', 'eef1fb', 1); n = 46; amp = [(.25 + .75 * abs(math.sin(i * .37) * math.sin(i * .11 + .6))) * (.5 + .5 * abs(math.sin(i * 1.9))) for i in range(n)]
    def bars(m):
        r = []
        for i in range(n): me = plate(.17, 1, .08, 0); me.materials.append(m); o = add(me); r.append(o)
        return r
    w1, w2 = bars(B2), bars(R); shafts(24, 6, 60); motes(160, (11, 6, 7))
    def pose(f):
        for i in range(n):
            x = (i - (n - 1) / 2) * .29; p = sm((f - 4 - i * .62) / 7); wob = 1 + .22 * math.sin(f * .5 + i * .9); w1[i].location = (x, 0, mix(0, 1.9, sm((f - 42) / 16))); w1[i].scale = (1, 1, max(.06, 3.0 * amp[i] * p * wob)); q = sm((f - 44 - i * .25) / 9); w2[i].location = (x, -.1, mix(1.9, -1.9, sm((f - 48) / 20))); w2[i].scale = (1, 1, max(.001, 3.0 * amp[i] * q * wob)); w2[i].hide_render = f < 46
        d = 27 if tall else 15.5; look((mix(-.8, .8, f / 96), -d, .2), (0, 0, 0), 36); cam.data.dof.use_dof = False
import time; t0 = time.time(); k = 0
for f in range(a, b, st):
    p = os.path.join(out, '%s_%04d.jpg' % (shot, f))
    if os.path.exists(p): continue
    pose(f)
    for o, l, s in dust: o.location = (l.x + .12 * math.sin(f * .02 + s), l.y, l.z + .1 * math.sin(f * .03 + s * 2))
    S.render.filepath = p; bpy.ops.render.render(write_still=True); k += 1
print('DONE', shot, k, 'frames', round((time.time() - t0) / max(1, k), 2), 's/frame')
