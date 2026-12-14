"""몽망이 3D 시안 (먹·한지 NPR) 절차 모델링.
사용:
  blender -b -P make_mong3d.py -- --ear A --deco 3 --out DIR [--size 1024] [--views front,q34] [--blend FILE]
  blender -b -P make_mong3d.py -- --ear A --deco 3 --out DIR --anim [--size 512]
  blender -b -P make_mong3d.py -- --ear A --deco 3 --glb FILE
ear: A(날렵한 먹 획) B(둥글고 폭신) C(작은 귀+꼬리 강조)
deco: 1(두 가닥+감) 2(감만) 3(없음)
외부 에셋 없음. 전부 절차.
"""
import bpy, bmesh, sys, math, os, time
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None, flag=False):
    if name in argv:
        return True if flag else argv[argv.index(name) + 1]
    return False if flag else default

EAR = arg("--ear", "A"); DECO = int(arg("--deco", "3"))
OUT = arg("--out", "/tmp/mong3d"); SIZE = int(arg("--size", "1024"))
VIEWS = arg("--views", "front,q34").split(",")
ANIM = arg("--anim", flag=True); GLB = arg("--glb"); BLEND = arg("--blend")
NAME = arg("--name", f"{EAR}{DECO}")
ROUND = int(arg("--round", "0"))   # A 귀 끝 둥글기 1단(0.035W) 2단(0.06W)
BIGEAR = arg("--bigear", flag=True)  # 귀 1.2배, 간격 넓힘, 안쪽 담채
FACE = arg("--face", flag=True)    # ω 입, 수염, 홍조, 큰 눈
MARKS = arg("--marks", flag=True)  # 반가움 두 획

# ---- 치수 (폭 W=1.46, 높이 1.0) -------------------------------------------
A_, B_, C_ = 0.73, 0.60, 1.0   # 반폭, 반깊이, 높이

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- 재질 -----------------------------------------------------------------
def mat_new(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt

def N(nt, t, **kw):
    n = nt.nodes.new(t)
    for k, v in kw.items(): setattr(n, k, v)
    return n

def ramp(nt, stops, interp='LINEAR'):
    r = N(nt, 'ShaderNodeValToRGB'); r.color_ramp.interpolation = interp
    el = r.color_ramp.elements
    while len(el) > 2: el.remove(el[-1])
    el[0].position, el[0].color = stops[0][0], stops[0][1] + (1,)
    el[1].position, el[1].color = stops[1][0], stops[1][1] + (1,)
    for p, c in stops[2:]:
        e = el.new(p); e.color = c + (1,)
    return r

def toon_chain(nt, stops, ink_density=0.0, top_wash=0.0, tip_dark=0.0, rim_bleed=0.0, sunsoft=True):
    """Diffuse -> ShaderToRGB -> BW -> 단계 램프. 먹 농담 노이즈, 귀 끝 진하게, 가장자리 번짐."""
    L = nt.links
    d = N(nt, 'ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value = (1, 1, 1, 1)
    s2r = N(nt, 'ShaderNodeShaderToRGB'); L.new(d.outputs[0], s2r.inputs[0])
    bw = N(nt, 'ShaderNodeRGBToBW'); L.new(s2r.outputs[0], bw.inputs[0])
    # 농담 노이즈가 음영 문턱을 흔든다 (번짐)
    tc = N(nt, 'ShaderNodeTexCoord')
    nz = N(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.8
    nz.inputs['Detail'].default_value = 4.0; nz.inputs['Roughness'].default_value = 0.6
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    nz2 = N(nt, 'ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 55.0
    nz2.inputs['Detail'].default_value = 4.0
    L.new(tc.outputs['Object'], nz2.inputs['Vector'])
    add = N(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD')
    L.new(nz.outputs['Fac'], add.inputs[0]); add.inputs[1].default_value = 0.70
    bws = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); bws.inputs[1].default_value = 1.35
    L.new(bw.outputs[0], bws.inputs[0]); L.new(bws.outputs[0], add.inputs[2])
    add2 = N(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD')
    L.new(nz2.outputs['Fac'], add2.inputs[0]); add2.inputs[1].default_value = 0.0
    L.new(add.outputs[0], add2.inputs[2])
    mp3 = N(nt, 'ShaderNodeMapping'); mp3.inputs['Scale'].default_value = (1.0, 1.0, 7.0)
    L.new(tc.outputs['Object'], mp3.inputs['Vector'])
    nz3 = N(nt, 'ShaderNodeTexNoise'); nz3.inputs['Scale'].default_value = 9.0; nz3.inputs['Detail'].default_value = 6.0
    L.new(mp3.outputs[0], nz3.inputs['Vector'])
    add3 = N(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); add3.inputs[1].default_value = ink_density
    L.new(nz3.outputs['Fac'], add3.inputs[0]); L.new(add2.outputs[0], add3.inputs[2])
    top_in = add3.outputs[0]
    if top_wash > 0:
        sz = N(nt, 'ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sz.inputs[0])
        tw = N(nt, 'ShaderNodeMapRange'); tw.clamp = True
        tw.inputs['From Min'].default_value = 0.78; tw.inputs['From Max'].default_value = 1.0
        tw.inputs['To Min'].default_value = 0.0; tw.inputs['To Max'].default_value = top_wash
        L.new(sz.outputs['Z'], tw.inputs['Value'])
        tadd = N(nt, 'ShaderNodeMath', operation='ADD'); L.new(add3.outputs[0], tadd.inputs[0]); L.new(tw.outputs[0], tadd.inputs[1])
        top_in = tadd.outputs[0]
    rp = ramp(nt, stops)
    L.new(top_in, rp.inputs['Fac'])
    col = rp.outputs['Color']
    # 귀 끝으로 갈수록 진한 먹
    if tip_dark > 0:
        sep = N(nt, 'ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
        mr = N(nt, 'ShaderNodeMapRange'); mr.clamp = True
        mr.inputs['From Min'].default_value = 0.78; mr.inputs['From Max'].default_value = 1.28
        mr.inputs['To Min'].default_value = 0.0; mr.inputs['To Max'].default_value = tip_dark
        L.new(sep.outputs['Z'], mr.inputs['Value'])
        mx = N(nt, 'ShaderNodeMix', data_type='RGBA')
        L.new(mr.outputs[0], mx.inputs['Factor']); L.new(col, mx.inputs[6])
        mx.inputs[7].default_value = (0.004, 0.004, 0.006, 1)
        col = mx.outputs[2]
    # 가장자리 번짐: 테두리에서 젖은 회색이 번진다
    if rim_bleed > 0:
        lw = N(nt, 'ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.35
        rr = N(nt, 'ShaderNodeMapRange'); rr.clamp = True
        rr.inputs['From Min'].default_value = 0.55; rr.inputs['From Max'].default_value = 0.92
        rr.inputs['To Min'].default_value = 0.0; rr.inputs['To Max'].default_value = rim_bleed
        L.new(lw.outputs['Facing'], rr.inputs['Value'])
        # facing 은 1=정면 -> 가장자리 0. 뒤집기
        inv = N(nt, 'ShaderNodeMath', operation='SUBTRACT'); inv.inputs[0].default_value = 1.0
        L.new(lw.outputs['Facing'], inv.inputs[1])
        rr.inputs['From Min'].default_value = 0.30; rr.inputs['From Max'].default_value = 0.85
        L.new(lw.outputs['Facing'], rr.inputs['Value'])
        brk = N(nt, 'ShaderNodeMath', operation='MULTIPLY')
        L.new(rr.outputs[0], brk.inputs[0]); brk.inputs[1].default_value = 1.0
        brk2 = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); brk2.inputs[1].default_value = 1.0
        L.new(brk.outputs[0], brk2.inputs[0])
        mx2 = N(nt, 'ShaderNodeMix', data_type='RGBA')
        L.new(brk2.outputs[0], mx2.inputs['Factor']); L.new(col, mx2.inputs[6])
        mx2.inputs[7].default_value = (0.0015, 0.0015, 0.002, 1)
        col = mx2.outputs[2]
    em = N(nt, 'ShaderNodeEmission'); L.new(col, em.inputs['Color'])
    out = N(nt, 'ShaderNodeOutputMaterial'); L.new(em.outputs[0], out.inputs[0])
    return em

def ink_mat(tip_dark, density=0.9):
    m, nt = mat_new("ink")
    toon_chain(nt, [(0.0, (0.003, 0.003, 0.0035)), (0.34, (0.006, 0.006, 0.0065)),
                    (0.50, (0.011, 0.011, 0.012)), (0.70, (0.017, 0.017, 0.018)),
                    (0.92, (0.032, 0.032, 0.034))], ink_density=density, top_wash=0.22, tip_dark=tip_dark, rim_bleed=0.9)
    return m

def shell_mat(alpha, sparse, off, k):
    """몸 바깥의 마른 붓 번짐: 가장자리에서만, 노이즈로 성기게 보이는 회색 먹."""
    m, nt = mat_new(f"shell{k}"); L = nt.links
    m.surface_render_method = 'BLENDED'
    tc = N(nt, 'ShaderNodeTexCoord')
    nz = N(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 38.0 - 8 * k; nz.inputs['Detail'].default_value = 9.0
    nz.inputs['Roughness'].default_value = 0.65; L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mr = N(nt, 'ShaderNodeMapRange'); mr.clamp = True
    mr.inputs['From Min'].default_value = sparse - 0.08; mr.inputs['From Max'].default_value = sparse + 0.10
    L.new(nz.outputs['Fac'], mr.inputs['Value'])
    lw = N(nt, 'ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
    rim = N(nt, 'ShaderNodeMapRange'); rim.clamp = True
    rim.inputs['From Min'].default_value = 0.30; rim.inputs['From Max'].default_value = 0.75
    L.new(lw.outputs['Facing'], rim.inputs['Value'])
    a = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); L.new(mr.outputs[0], a.inputs[0]); L.new(rim.outputs[0], a.inputs[1])
    a2 = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); a2.inputs[1].default_value = alpha; L.new(a.outputs[0], a2.inputs[0])
    em = N(nt, 'ShaderNodeEmission'); em.inputs['Color'].default_value = (0.0025, 0.0025, 0.003, 1)
    tr = N(nt, 'ShaderNodeBsdfTransparent'); mix = N(nt, 'ShaderNodeMixShader')
    L.new(a2.outputs[0], mix.inputs[0]); L.new(tr.outputs[0], mix.inputs[1]); L.new(em.outputs[0], mix.inputs[2])
    o = N(nt, 'ShaderNodeOutputMaterial'); L.new(mix.outputs[0], o.inputs[0])
    return m

def color_mat(name, dark, mid, light, light_pos=0.78):
    m, nt = mat_new(name)
    toon_chain(nt, [(0.0, dark), (0.30, dark), (0.46, mid), (0.64, mid), (light_pos, light)])
    return m

def flat_emit(name, color):
    m, nt = mat_new(name)
    e = N(nt, 'ShaderNodeEmission'); e.inputs['Color'].default_value = color + (1,)
    o = N(nt, 'ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    return m

def ring_mat():
    m, nt = mat_new("pool"); L = nt.links
    m.surface_render_method = 'BLENDED'
    tc = N(nt, 'ShaderNodeTexCoord')
    vm = N(nt, 'ShaderNodeVectorMath', operation='LENGTH'); L.new(tc.outputs['Object'], vm.inputs[0])
    nz = N(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 7.0; nz.inputs['Detail'].default_value = 8.0
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    nz2 = N(nt, 'ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 40.0
    L.new(tc.outputs['Object'], nz2.inputs['Vector'])
    ma = N(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); ma.inputs[1].default_value = 0.5
    L.new(nz.outputs['Fac'], ma.inputs[0]); L.new(vm.outputs['Value'], ma.inputs[2])
    mb = N(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); mb.inputs[1].default_value = 0.10
    L.new(nz2.outputs['Fac'], mb.inputs[0]); L.new(ma.outputs[0], mb.inputs[2])
    mr = N(nt, 'ShaderNodeMapRange'); mr.clamp = True
    mr.inputs['From Min'].default_value = 0.78; mr.inputs['From Max'].default_value = 1.10
    mr.inputs['To Min'].default_value = 1.0; mr.inputs['To Max'].default_value = 0.0
    L.new(mb.outputs[0], mr.inputs['Value'])
    # 안쪽이 조금 더 진한 회색 번짐
    rp = ramp(nt, [(0.0, (0.34, 0.34, 0.34)), (1.0, (0.16, 0.16, 0.165))]); L.new(mr.outputs[0], rp.inputs['Fac'])
    em = N(nt, 'ShaderNodeEmission'); L.new(rp.outputs[0], em.inputs['Color'])
    al = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); al.inputs[1].default_value = 0.75
    L.new(mr.outputs[0], al.inputs[0])
    tr = N(nt, 'ShaderNodeBsdfTransparent')
    mix = N(nt, 'ShaderNodeMixShader'); L.new(al.outputs[0], mix.inputs[0])
    L.new(tr.outputs[0], mix.inputs[1]); L.new(em.outputs[0], mix.inputs[2])
    o = N(nt, 'ShaderNodeOutputMaterial'); L.new(mix.outputs[0], o.inputs[0])
    return m

def paper_mat():
    m, nt = mat_new("hanji"); L = nt.links
    tc = N(nt, 'ShaderNodeTexCoord')
    def noise(scale, mapscale, detail=6.0):
        mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = mapscale
        L.new(tc.outputs['Generated'], mp.inputs['Vector'])
        n = N(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = 0.7
        L.new(mp.outputs[0], n.inputs['Vector']); return n
    fib_h = noise(120, (1.0, 0.04, 1.0)); fib_v = noise(120, (0.04, 1.0, 1.0))
    grain = noise(500, (1, 1, 1), 2.0)
    blot = noise(2.2, (1, 1, 1), 5.0)
    fsum = N(nt, 'ShaderNodeMath', operation='ADD'); L.new(fib_h.outputs['Fac'], fsum.inputs[0]); L.new(fib_v.outputs['Fac'], fsum.inputs[1])
    f2 = N(nt, 'ShaderNodeMath', operation='ADD'); L.new(fsum.outputs[0], f2.inputs[0]); L.new(grain.outputs['Fac'], f2.inputs[1])
    r1 = ramp(nt, [(0.55, (0.93, 0.89, 0.79)), (1.55, (0.86, 0.81, 0.70))])
    L.new(f2.outputs[0], r1.inputs['Fac'])
    r2 = ramp(nt, [(0.30, (1, 1, 1)), (0.75, (0.93, 0.92, 0.88))])
    L.new(blot.outputs['Fac'], r2.inputs['Fac'])
    mul = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mul.inputs['Factor'].default_value = 1.0
    L.new(r1.outputs[0], mul.inputs[6]); L.new(r2.outputs[0], mul.inputs[7])
    em = N(nt, 'ShaderNodeEmission'); L.new(mul.outputs[2], em.inputs['Color'])
    o = N(nt, 'ShaderNodeOutputMaterial'); L.new(em.outputs[0], o.inputs[0])
    return m

# ---- 지오메트리 ------------------------------------------------------------
# 정본 body.webp 의 왼쪽 외곽에서 뽑은 (높이 z, 반폭 hw) 프로필. W=1.46, H=1.004. 바닥은 평평하게 보정.
PROFILE = [(0.0, 0.33), (0.0287, 0.45), (0.0574, 0.5107), (0.0861, 0.5785), (0.1148, 0.6178), (0.1434, 0.6514), (0.1721, 0.6634), (0.2008, 0.6913), (0.2295, 0.7046), (0.2582, 0.7094), (0.2869, 0.7235), (0.3156, 0.7263), (0.3443, 0.726), (0.373, 0.7275), (0.4016, 0.7197), (0.4303, 0.7176), (0.459, 0.7148), (0.4877, 0.7075), (0.5164, 0.7044), (0.5451, 0.6915), (0.5738, 0.682), (0.6025, 0.6739), (0.6312, 0.6617), (0.6598, 0.6468), (0.6885, 0.6343), (0.7172, 0.6109), (0.7459, 0.5987), (0.7746, 0.5761), (0.8033, 0.5548), (0.832, 0.5268), (0.8607, 0.4993), (0.8893, 0.4656), (0.918, 0.4191), (0.9467, 0.3693), (0.9754, 0.3196), (1.0041, 0.2429)]
H_ = 1.0041
DEPTH_K = 0.80   # 깊이/폭
SQ_N = 2.3       # 단면 슈퍼타원 지수 (2=타원, 클수록 네모에 가까움)
BODY_SCALE = float(os.environ.get('BODYSCALE', '1.0'))

def hw_at(z):
    z = min(max(z, 0.0), H_)
    for (z0, w0), (z1, w1) in zip(PROFILE, PROFILE[1:]):
        if z0 <= z <= z1:
            t = (z - z0) / (z1 - z0); return (w0 * (1 - t) + w1 * t) * BODY_SCALE
    return PROFILE[-1][1] * BODY_SCALE

def surf_z(x):
    """x 에서 몸 윗면의 높이 (정면 실루엣)."""
    ax = abs(x)
    for (z0, w0), (z1, w1) in zip(PROFILE[::-1], PROFILE[::-1][1:]):
        w0 *= BODY_SCALE; w1 *= BODY_SCALE
        if w0 <= ax <= w1 or w1 <= ax <= w0:
            t = (ax - w0) / (w1 - w0) if w1 != w0 else 0; return z0 * (1 - t) + z1 * t
    return H_

def make_obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob

def body_bm():
    """프로필을 따라 쌓은 슈퍼타원 단면 링 (찹쌀떡 먹 방울). 위는 둥글게 닫는다."""
    bm = bmesh.new(); SEG = 64
    rings = [(z * 0.975, w * BODY_SCALE) for z, w in PROFILE]
    # 정수리 마감
    wt = rings[-1][1]
    for k in range(1, 7):
        t = k / 6 * math.pi / 2
        rings.append((H_ * 0.975 + 0.016 * math.sin(t), wt * math.cos(t)))
    grid = []
    for z, w in rings:
        row = []
        d = max(w, 1e-4) * DEPTH_K
        for i in range(SEG):
            a = 2 * math.pi * i / SEG; c, s_ = math.cos(a), math.sin(a)
            x = w * math.copysign(abs(c) ** (2 / SQ_N), c); y = d * math.copysign(abs(s_) ** (2 / SQ_N), s_)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for r in range(len(grid) - 1):
        for i in range(SEG):
            j = (i + 1) % SEG
            bm.faces.new((grid[r][i], grid[r][j], grid[r + 1][j], grid[r + 1][i]))
    bm.faces.new(list(reversed(grid[0])))
    bm.faces.new(grid[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def cone_bm(r1, r2, h, flat, shear, yoff=0.0):
    """귀. z=0 밑면, z=h 끝. y 방향으로 납작. shear: 끝이 x 로 휘는 정도(붓끝처럼 살짝)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=40, radius1=r1, radius2=r2, depth=h)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > h * 0.5],
                              cuts=8, use_grid_fill=True)
    for v in bm.verts:
        z = v.co.z + h / 2; t = z / h
        v.co.z = z; v.co.y = v.co.y * flat + yoff; v.co.x += shear * t * t
    return bm

def capsule_bm(length, r0, r1):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=24, radius=1.0)
    for v in bm.verts:
        t = (v.co.z + 1) / 2
        rad = r0 * (1 - t) + r1 * t
        v.co = Vector((v.co.x * rad, v.co.y * rad, t * length))
    return bm

def place(ob, loc, rot):
    ob.location = loc; ob.rotation_euler = Euler(rot, 'XYZ')

def apply_xf(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def sdf(x, y, z):
    w = max(hw_at(z), 1e-3); d = w * DEPTH_K
    return (abs(x) / w) ** SQ_N + (abs(y) / d) ** SQ_N

def surface_point(x, z):
    w = hw_at(z); d = w * DEPTH_K
    inner = max(1 - (abs(x) / w) ** SQ_N, 0.0)
    y = -d * inner ** (1 / SQ_N)
    e = 1e-3
    g = Vector((sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)))
    return Vector((x, y, z)), g.normalized()

# ---- 장면 ------------------------------------------------------------------
def build(for_glb=False):
    clear()
    sc = bpy.context.scene
    root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)
    rig = bpy.data.objects.new("rig", None); sc.collection.objects.link(rig); rig.parent = root
    tail_pivot = bpy.data.objects.new("tail_root", None); sc.collection.objects.link(tail_pivot); tail_pivot.parent = rig
    SIL = bool(os.environ.get('SIL'))
    mats = {}
    mats['ink'] = ink_mat(tip_dark=0.9 if EAR == 'A' else 0.3)

    parts = []
    body = make_obj("body", body_bm()); parts.append(body)

    # --- 귀 --- (몸 윗면에 앉는다. 뿌리는 깊이 묻고 모깎기 덩어리로 단차를 없앤다)
    # A: 짧고 날렵, 끝이 붓끝처럼 살짝 휨 / B: 끝만 살짝 둥근 세모 / C: 작지만 귀로 읽히는 크기
    if EAR == 'A':   p = dict(r1=0.20, r2=0.010, h=0.50, flat=0.60, shear=0.075, tilt=9, ex=0.40)
    if EAR == 'A' and ROUND: p['r2'] = {1: 0.035, 2: 0.06}[ROUND] * 1.46
    elif EAR == 'B': p = dict(r1=0.29, r2=0.115, h=0.385, flat=0.85, shear=0.0, tilt=9, ex=0.40)
    else:            p = dict(r1=0.20, r2=0.016, h=0.40, flat=0.62, shear=0.03, tilt=8, ex=0.40)
    if BIGEAR and EAR == 'A':
        p.update(r1=p['r1'] * 1.2, h=p['h'] * 1.2, ex=0.47, tilt=15, shear=p['shear'] * 1.2)
    if not SIL:
        for side in (-1, 1):
            zb = surf_z(p['ex']) - 0.26
            rtip = (EAR == 'B') or (EAR == 'A' and ROUND)
            hc = p['h'] + 0.12 - (p['r2'] if (EAR == 'A' and ROUND) else 0.0)
            e = make_obj(f"ear{side}", cone_bm(p['r1'], p['r2'], hc, p['flat'], p['shear'] * side))
            tilt = math.radians(p['tilt']) * side
            place(e, (p['ex'] * side, 0.0, zb), (math.radians(-4), tilt, 0))
            apply_xf(e); parts.append(e)
            # 뿌리 모깎기: 납작한 덩어리
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0)
            for v in bm.verts: v.co = Vector((v.co.x * p['r1'] * 0.95, v.co.y * p['r1'] * 0.95 * p['flat'], v.co.z * 0.16))
            fl = make_obj("earfillet", bm); fl.location = (p['ex'] * side * 0.98, 0.0, surf_z(p['ex']) - 0.10); parts.append(fl)
            if BIGEAR:
                ih = hc * 0.72
                ie = make_obj(f"innerear{side}", cone_bm(p['r1'] * 0.50, p['r1'] * 0.14, ih, p['flat'], p['shear'] * side * 0.5,
                                                       yoff=-(p['flat'] * p['r1'] * 0.52 + 0.004)))
                place(ie, (p['ex'] * side, 0.0, zb + 0.10), (math.radians(-4), tilt, 0))
                for p_ in ie.data.polygons: p_.use_smooth = True
                ie.data.materials.append(color_mat("innerear", (0.22, 0.08, 0.06), (0.46, 0.22, 0.17), (0.58, 0.29, 0.22), 0.84))
                ie.parent = rig
            if rtip:
                bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0)
                for v in bm.verts: v.co = Vector((v.co.x * p['r2'], v.co.y * p['r2'] * p['flat'], v.co.z * p['r2']))
                tp_ = make_obj('eartip', bm)
                local = Euler((math.radians(-4), tilt, 0), 'XYZ').to_matrix() @ Vector((p['shear'] * side, 0, hc))
                tp_.location = Vector((p['ex'] * side, 0.0, zb)) + local; parts.append(tp_)

    # --- 두 가닥 --- 정본: 오른쪽 위로 굵고 끝이 둥근 획 두 개 (위 ~45°, 아래 ~15° 위로)
    if DECO == 1 and not SIL:
        for (loc, ry, ln, r0) in [((0.40, 0.22, 0.80), math.radians(50), 0.56, 0.085),
                                  ((0.50, 0.22, 0.70), math.radians(70), 0.54, 0.090)]:
            s = make_obj("strand", capsule_bm(ln, r0, r0 * 1.02))
            place(s, loc, (0, ry, 0)); apply_xf(s); parts.append(s)

    # --- 반가움 두 획: 몸 왼쪽 위 바깥 공중, 정본처럼 비스듬히 나란한 짧고 굵은 먹 획 ---
    mark_objs = []
    if MARKS and not SIL:
        for (loc, ang, ln, r) in [((-1.02, 0.0, 1.38), math.radians(-62), 0.26, 0.036),   # 낮은 쪽: 완만한 \
                                  ((-0.80, 0.0, 1.66), math.radians(-30), 0.28, 0.036)]:  # 높은 쪽: 가파른 \
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1.0)
            for v in bm.verts:
                z = v.co.z; sg = 1 if z > 1e-6 else (-1 if z < -1e-6 else 0)
                v.co = Vector((v.co.x * r, v.co.y * r, z * r + sg * (ln / 2 - r)))
            mk = make_obj("mark", bm); mk.location = loc; mk.rotation_euler = (0, ang, 0)
            for p_ in mk.data.polygons: p_.use_smooth = True
            mk.data.materials.append(ink_mat(0.0)); mk.parent = rig; mark_objs.append(mk)

    # --- 하나의 먹으로 합치기 ---
    for o in list(bpy.context.selected_objects): o.select_set(False)
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; ob.name = "ink_body"
    md = ob.modifiers.new("remesh", 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = 0.016 if not for_glb else 0.02
    bpy.ops.object.modifier_apply(modifier="remesh")
    sm = ob.modifiers.new("smooth", 'SMOOTH'); sm.factor = 0.5; sm.iterations = 8
    bpy.ops.object.modifier_apply(modifier="smooth")
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(mats['ink']); ob.parent = rig
    ink_objs = [ob]

    # --- 마른 붓 번짐 껍질: 몸 바깥으로 3겹, 가장자리에서만 보이고 갈수록 성기다 ---
    if not for_glb and not SIL:
        for k, (off, alpha, sparse) in enumerate([(0.008, 0.85, 0.50), (0.017, 0.60, 0.62), (0.028, 0.40, 0.72)]):
            sh = ob.copy(); sh.data = ob.data.copy(); sh.name = f"shell{k}"
            sc.collection.objects.link(sh); sh.parent = rig
            tex = bpy.data.textures.new(f"shellnoise{k}", 'CLOUDS'); tex.noise_scale = 0.12 + 0.05 * k; tex.noise_depth = 2
            dp = sh.modifiers.new("d", 'DISPLACE'); dp.texture = tex; dp.strength = 0.018; dp.mid_level = 0.35
            dq = sh.modifiers.new("off", 'DISPLACE'); dq.strength = off; dq.mid_level = 0.0; dq.direction = 'NORMAL'
            dp.direction = 'NORMAL'
            sh.data.materials.clear(); sh.data.materials.append(shell_mat(alpha, sparse, off, k))
            sh.display_type = 'SOLID'
            ink_objs.append(sh)

    # --- 눈 ---
    eye_mat = flat_emit("eye", (0.90, 0.88, 0.83) if FACE else (0.96, 0.94, 0.88))
    EYE_S = 1.15 if FACE else 1.0
    for side in (-1, 1):
        pt, n = surface_point((0.5 * 0.38 * 1.46 + (0.025 if FACE else 0)) * side, (0.4138 - (0.035 if FACE else 0)) * H_)
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0)
        r = 0.5 * 0.1116 * 1.46 * EYE_S
        for v in bm.verts: v.co = Vector((v.co.x * r, v.co.y * 0.22 * r, v.co.z * r))
        e = make_obj("eye", bm)
        q = Vector((0, -1, 0)).rotation_difference(n)
        e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = q
        e.location = pt - n * 0.006
        e.data.materials.append(eye_mat); e.parent = rig
        for p_ in e.data.polygons: p_.use_smooth = True
        ink_objs.append(e)
        if FACE:   # 작은 반짝임 (위 안쪽)
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.0)
            for v in bm.verts: v.co = Vector((v.co.x * r * 0.26, v.co.y * 0.1 * r, v.co.z * r * 0.26))
            sp = make_obj("sparkle", bm)
            tx = Vector((1, 0, 0)).rotate(q) if False else (q @ Vector((-side * 0.3 * r, 0, 0.35 * r)))
            sp.rotation_mode = 'QUATERNION'; sp.rotation_quaternion = q
            sp.location = e.location + tx - n * 0.0 + (q @ Vector((0, -0.022 * r / 0.08 * 0.5, 0)))
            sp.data.materials.append(flat_emit("spark", (1.0, 1.0, 1.0))); sp.parent = rig
            ink_objs.append(sp)

    if FACE and not SIL:
        def on_surf(x, z, off=0.004):
            pt, n = surface_point(x, z); return pt - n * (-off)
        def tube(pts, rad, color, name):
            cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = rad; cu.bevel_resolution = 2; cu.resolution_u = 4
            sp_ = cu.splines.new('POLY'); sp_.points.add(len(pts) - 1)
            for i_, q_ in enumerate(pts): sp_.points[i_].co = (q_.x, q_.y, q_.z, 1)
            ob_ = bpy.data.objects.new(name, cu); sc.collection.objects.link(ob_)
            ob_.data.materials.append(flat_emit(name, color)); ob_.parent = rig; return ob_
        cream = (0.62, 0.60, 0.55)
        # ω 입: 두 눈 사이 아래
        mz = 0.305; pts = []
        for i_ in range(25):
            x_ = -0.095 + 0.19 * i_ / 24; z_ = mz + 0.026 - 0.034 * abs(math.sin(math.pi * (x_ + 0.095) / 0.095))
            pts.append(on_surf(x_, z_, 0.004))
        tube(pts, 0.0065, cream, "mouth")
        # 수염 2가닥씩
        for side in (-1, 1):
            for (z0, dz) in [(0.235, 0.03), (0.175, -0.015)]:
                pts = []
                for i_ in range(12):
                    t_ = i_ / 11; x_ = (0.44 + 0.26 * t_) * side
                    z_ = z0 + dz * t_ - 0.03 * t_ * t_
                    pts.append(on_surf(x_, z_, 0.004))
                tube(pts, 0.0042, cream, "whisker")
        # 볼 홍조
        for side in (-1, 1):
            pt, n = surface_point(0.47 * side, 0.30)
            bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=1.0)
            for v in bm.verts: v.co = Vector((v.co.x * 0.085, v.co.y * 0.06, 0))
            bl = make_obj("blush", bm)
            bl.rotation_mode = 'QUATERNION'; bl.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(n)
            bl.location = pt + n * 0.014
            m_, nt_ = mat_new("blush"); m_.surface_render_method = 'BLENDED'; L_ = nt_.links
            tc_ = N(nt_, 'ShaderNodeTexCoord'); ln_ = N(nt_, 'ShaderNodeVectorMath', operation='LENGTH'); L_.new(tc_.outputs['Object'], ln_.inputs[0])
            mr_ = N(nt_, 'ShaderNodeMapRange'); mr_.clamp = True; mr_.inputs['From Min'].default_value = 0.2; mr_.inputs['From Max'].default_value = 1.0
            mr_.inputs['To Min'].default_value = 0.55; mr_.inputs['To Max'].default_value = 0.0; L_.new(ln_.outputs['Value'], mr_.inputs['Value'])
            em_ = N(nt_, 'ShaderNodeEmission'); em_.inputs['Color'].default_value = (0.80, 0.26, 0.15, 1)
            tr_ = N(nt_, 'ShaderNodeBsdfTransparent'); mx_ = N(nt_, 'ShaderNodeMixShader')
            L_.new(mr_.outputs[0], mx_.inputs[0]); L_.new(tr_.outputs[0], mx_.inputs[1]); L_.new(em_.outputs[0], mx_.inputs[2])
            o_ = N(nt_, 'ShaderNodeOutputMaterial'); L_.new(mx_.outputs[0], o_.inputs[0])
            bl.data.materials.append(m_); bl.parent = rig

    # --- 감: 작고 납작하게 (폭 0.32W), 담채 주황, 광택 없음 ---
    if DECO in (1, 2) and not SIL:
        kw = 0.32 * 1.46 * 0.5; kh = kw * 0.62
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * kw, v.co.y * kw * 0.95, v.co.z * kh))
            if v.co.z < 0: v.co.z *= 0.75
        kk = make_obj("kaki", bm)
        kk.location = (0.012 * 1.46, 0.0, H_ + kh * 0.30)
        for p_ in kk.data.polygons: p_.use_smooth = True
        kk.data.materials.append(color_mat("kaki", (0.22, 0.050, 0.010), (0.60, 0.165, 0.028), (0.74, 0.250, 0.050), 0.80))
        kk.parent = rig; ink_objs.append(kk)
        cal = color_mat("calyx", (0.016, 0.045, 0.018), (0.040, 0.085, 0.036), (0.075, 0.13, 0.055))
        top = kk.location + Vector((0, 0, kh * 0.97))
        for k in range(4):
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1.0)
            for v in bm.verts: v.co = Vector((v.co.x * 0.12, v.co.y * 0.05, v.co.z * 0.02))
            lf = make_obj("calyx", bm)
            ang = k * math.pi / 2 + 0.35
            lf.location = top + Vector((math.cos(ang) * 0.06, math.sin(ang) * 0.06, 0.0))
            lf.rotation_euler = (0, 0, ang)
            for p_ in lf.data.polygons: p_.use_smooth = True
            lf.data.materials.append(cal); lf.parent = rig; ink_objs.append(lf)

    # --- 붓 꼬리: 몸 뒤에서 위로 올라온다. 붓대는 몸 뒤에 숨고 붓털이 어깨 위로 나온다 ---
    if EAR == 'C':
        pivot = Vector((-0.60, 0.40, 0.32)); lean = math.radians(-38); hair_r = 0.13; hair_len = 0.42; handle_len = 0.40
    else:
        pivot = Vector((-0.64 - (0.12 if BIGEAR else 0), 0.40, 0.45)); lean = math.radians(-24); hair_r = 0.105; hair_len = 0.34; handle_len = 0.40
    tail_pivot.location = pivot
    tail_pivot.rotation_euler = (math.radians(-6), 0, 0)
    lean_e = bpy.data.objects.new("tail_lean", None); sc.collection.objects.link(lean_e)
    lean_e.parent = tail_pivot; lean_e.rotation_euler = (0, lean, 0)
    if not SIL:
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.034, radius2=0.027, depth=handle_len)
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > handle_len * 0.5], cuts=6)
        for v in bm.verts: v.co.z += handle_len / 2
        h = make_obj("tail_handle", bm); h.parent = lean_e
        h.data.materials.append(color_mat("bamboo", (0.09, 0.075, 0.035), (0.26, 0.21, 0.10), (0.40, 0.33, 0.16), 0.84))
        for p_ in h.data.polygons: p_.use_smooth = True
        for fz in (0.42, 0.78):
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.04, radius2=0.04, depth=0.018)
            g = make_obj("node", bm); g.location = (0, 0, handle_len * fz); g.parent = lean_e
            g.data.materials.append(color_mat("bamboo_node", (0.07, 0.06, 0.03), (0.2, 0.16, 0.07), (0.3, 0.24, 0.11), 0.84))
            for p_ in g.data.polygons: p_.use_smooth = True
        hair = make_obj("tail_hair", capsule_bm(hair_len, hair_r, 0.004))
        hair.location = (0, 0, handle_len - 0.01); hair.parent = lean_e
        hair.data.materials.append(ink_mat(0.0))
        for p_ in hair.data.polygons: p_.use_smooth = True
        ink_objs.append(hair)

    # --- 먹 고임 ---
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=96, radius=1.0)
    ring = make_obj("pool", bm)
    ring.scale = (1.272 * 1.46 * 0.5 * 1.08, 1.15, 1.0)
    ring.location = (0, 0, -0.004)
    ring.data.materials.append(ring_mat()); ring.parent = root
    return root, rig, tail_pivot, ring

# ---- 렌더 설정 -------------------------------------------------------------
def setup_render(root, ring, size, samples=32):
    sc = bpy.context.scene
    engine = 'BLENDER_EEVEE'
    try: sc.render.engine = engine
    except TypeError: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = size; sc.render.resolution_y = size
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    try: sc.eevee.taa_render_samples = samples
    except Exception: pass
    # 월드: 약한 앰비언트
    w = bpy.data.worlds.new("w"); w.use_nodes = True; sc.world = w
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.9, 0.88, 0.84, 1); bg.inputs['Strength'].default_value = 0.0
    fd = bpy.data.lights.new('fill', 'SUN'); fd.energy = 0.6; fd.use_shadow = False
    fo = bpy.data.objects.new('fill', fd); sc.collection.objects.link(fo); fo.rotation_euler = (math.radians(70), 0, math.radians(140))
    # 조명: 왼쪽 위 앞
    ld = bpy.data.lights.new("sun", 'SUN'); ld.energy = 2.2; ld.angle = math.radians(25); ld.use_shadow = False
    lo = bpy.data.objects.new("sun", ld); sc.collection.objects.link(lo)
    lo.rotation_euler = (math.radians(55), math.radians(5), math.radians(-35))
    # 카메라 + 한지
    cd = bpy.data.cameras.new("cam"); cd.lens = 100; cd.sensor_width = 36
    cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
    paper = bpy.data.meshes.new("paper")
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1.0); bm.to_mesh(paper); bm.free()
    po = bpy.data.objects.new("paper", paper); sc.collection.objects.link(po)
    po.parent = cam; po.location = (0, 0, -30); po.scale = (13, 13, 1)
    po.data.materials.append(paper_mat())
    # UV-less generated coords work on the plane
    return cam, po

def frame_cam(cam, elev_deg, dist=7.4, target=(0, 0, 0.56)):
    e = math.radians(elev_deg)
    t = Vector(target)
    cam.location = t + Vector((0, -math.cos(e) * dist, math.sin(e) * dist))
    d = t - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def setup_freestyle(chars, thickness=2.0):
    sc = bpy.context.scene; vl = bpy.context.view_layer
    sc.render.use_freestyle = True; sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 1.0
    vl.use_freestyle = True
    fs = vl.freestyle_settings
    ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new("ink")
    coll = bpy.data.collections.new("chars"); sc.collection.children.link(coll)
    for o in chars:
        for c in o.users_collection: c.objects.unlink(o)
        coll.objects.link(o)
    ls.select_by_collection = True; ls.collection = coll
    ls.select_by_visibility = True; ls.select_by_edge_types = True
    ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True; ls.select_contour = True
    if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('ink')
    st = ls.linestyle; st.color = (0.17, 0.15, 0.14); st.alpha = 0.10; st.thickness = thickness
    try:
        m = st.thickness_modifiers.new(name="stroke", type='ALONG_STROKE')
        m.value_min = 0.9 * thickness * 0.5; m.value_max = 1.5 * thickness
        n = st.thickness_modifiers.new(name="wob", type='NOISE')
        n.amplitude = 1.6; n.period = 9.0; n.seed = 3
    except Exception as ex:
        print("freestyle mod skip", ex)
    return coll

def collect_chars(root):
    out = []
    def rec(o):
        if o.type == 'MESH' and o.name not in ('pool', 'paper') and not o.name.startswith(('shell', 'blush', 'innerear', 'sparkle')): out.append(o)
        for c in o.children: rec(c)
    rec(root); return out

def swap_check():
    # 렌더 전 스왑 여유(MB). 500 미만이면 대기
    import subprocess
    for _ in range(30):
        s = subprocess.run(["sysctl", "-n", "vm.swapusage"], capture_output=True, text=True).stdout
        free = float(s.split("free =")[1].split("M")[0])
        if free >= 500: return free
        time.sleep(10)
    return free

def render_still(path):
    sc = bpy.context.scene; sc.render.filepath = path
    sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)

# ---- main ------------------------------------------------------------------
def main():
    os.makedirs(OUT, exist_ok=True) if OUT else None
    if GLB:
        root, rig, tp, ring = build(for_glb=True)
        bpy.data.objects.remove(ring)
        # GLB: PBR 단순 재질로 교체 (Shader-to-RGB 램프는 내보낼 수 없다)
        simple = {"ink": (0.03, 0.03, 0.04), "eye": (0.95, 0.93, 0.88), "kaki": (0.62, 0.17, 0.02), "calyx": (0.05, 0.11, 0.035),
                  "bamboo": (0.30, 0.24, 0.10), "bamboo_node": (0.22, 0.17, 0.07)}
        for o in bpy.data.objects:
            if o.type == 'MESH':
                key = o.data.materials[0].name.split('.')[0] if o.data.materials else 'ink'
                m = bpy.data.materials.new("glb_" + key); m.use_nodes = True
                b = m.node_tree.nodes['Principled BSDF']
                b.inputs['Base Color'].default_value = simple.get(key, (0.03, 0.03, 0.04)) + (1,)
                b.inputs['Roughness'].default_value = 0.85
                if key == "eye":
                    try: b.inputs['Emission Color'].default_value = simple[key] + (1,); b.inputs['Emission Strength'].default_value = 0.6
                    except Exception: pass
                o.data.materials.clear(); o.data.materials.append(m)
        # 압축: 먹 몸을 줄인다
        body = bpy.data.objects['ink_body']
        bpy.context.view_layer.objects.active = body
        dm = body.modifiers.new("dec", 'DECIMATE'); dm.ratio = 0.35
        bpy.ops.object.modifier_apply(modifier="dec")
        add_anim(rig, tp, 48)
        for o in bpy.data.objects: o.select_set(o.name.split('.')[0] != 'x')
        bpy.ops.export_scene.gltf(filepath=GLB, export_format='GLB', export_animations=True,
                                  export_yup=True, use_selection=False, export_apply=False,
                                  export_cameras=False, export_lights=False)
        print("GLB", GLB, os.path.getsize(GLB)); return

    root, rig, tp, ring = build()
    cam, paper = setup_render(root, ring, SIZE)
    chars = collect_chars(root)
    if not os.environ.get('NOFS'): setup_freestyle(chars, thickness=3.4 * SIZE / 1024)
    t0 = time.time()
    if os.environ.get('SIL'):
        sc = bpy.context.scene
        for o in bpy.data.objects:
            if o.type == 'MESH' and o.name == 'pool': o.hide_render = True
            elif o.type == 'MESH' and o.name == 'paper': o.data.materials.clear(); o.data.materials.append(flat_emit('w', (1, 1, 1)))
            elif o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(flat_emit('k', (0, 0, 0)))
        sc.render.use_freestyle = False
        sc.render.resolution_x = 1200; sc.render.resolution_y = 1200
        frame_cam(cam, 0.0, target=(0, 0, 0.5)); root.rotation_euler = (0, 0, 0)
        render_still(f"{OUT}/sil.png"); return
    if os.environ.get('DBG'):
        sc = bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.color_type='SINGLE'; sc.display.shading.single_color=(0.6,0.6,0.6); sc.display.shading.show_cavity=False; sc.render.use_freestyle=False
    if BLEND:
        bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    print("swap free MB", swap_check())
    if ANIM:
        frame_cam(cam, 11)
        root.rotation_euler = (0, 0, math.radians(-18))
        for f in range(48):
            set_pose(rig, tp, f, 48)
            render_still(f"{OUT}/{NAME}_anim_{f:02d}.png")
        print("anim time", time.time() - t0); return
    for v in VIEWS:
        if v == 'front':
            frame_cam(cam, 11); root.rotation_euler = (0, 0, 0)
        else:
            frame_cam(cam, 14); root.rotation_euler = (0, 0, math.radians(-38))
        render_still(f"{OUT}/{NAME}_{v}.png")
    print("render time", time.time() - t0)

def pose_vals(f, n):
    ph = 2 * math.pi * f / n
    return 0.015 * math.sin(ph), 0.20 * math.sin(ph - 0.9)   # 숨(위아래만), 꼬리 T2 느린 흔듦

def set_pose(rig, tp, f, n):
    dz, wag = pose_vals(f, n)
    rig.location = (0, 0, dz); tp.rotation_euler = (math.radians(-6), 0, wag)
    # 꼬리 흔듦은 pivot의 y축(앞뒤 축) 회전 = 좌우 흔듦
    tp.rotation_euler = (math.radians(-6), wag, 0)
    bpy.context.view_layer.update()

def add_anim(rig, tp, n):
    sc = bpy.context.scene; sc.render.fps = 24; sc.frame_start = 0; sc.frame_end = n - 1
    for f in range(n):
        set_pose(rig, tp, f, n)
        rig.keyframe_insert("location", frame=f); tp.keyframe_insert("rotation_euler", frame=f)

main()
