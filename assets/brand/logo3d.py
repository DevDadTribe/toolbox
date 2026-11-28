# DevDad metallic 3D wordmark, rendered in Blender (Cycles).
# Font: Inter ExtraBold (SIL OFL), download it into ./fonts/ first.
# AGPL-3.0-or-later (c) 2026 DevTribe Labs. https://github.com/DevDadTribe/toolbox
# Headless:
#   blender -b -P logo3d.py -- --text DevDad --split 3 --out out.png --w 2400 --h 800 --samples 96
import bpy, sys, math, argparse

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--text", default="DevDad")
ap.add_argument("--split", type=int, default=3)          # chars before the blue part
ap.add_argument("--out", default="devdad.png")
ap.add_argument("--w", type=int, default=2400)
ap.add_argument("--h", type=int, default=800)
ap.add_argument("--samples", type=int, default=96)
ap.add_argument("--font", default="fonts/Inter-ExtraBold.ttf")
ap.add_argument("--lens", type=float, default=110)
ap.add_argument("--tilt", type=float, default=7.0)      # degrees the camera looks down
ap.add_argument("--yaw", type=float, default=-6.0)      # degrees the word turns
ap.add_argument("--fit", type=float, default=1.0)
ap.add_argument("--line", type=float, default=1.0)
a = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)

# ---- materials -------------------------------------------------------------
def metal(name, base, rough, coat=0.0, aniso=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = rough
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.05
    if "Anisotropic" in b.inputs:
        b.inputs["Anisotropic"].default_value = aniso
    return m

chrome = metal("chrome", lin("#dfe2ea"), 0.12, coat=0.0, aniso=0.25)
blue = metal("blue", lin("#4f74f5"), 0.2, coat=0.6)

# ---- text ------------------------------------------------------------------
font = bpy.data.fonts.load(a.font)
cu = bpy.data.curves.new("word", "FONT"); cu.body = a.text; cu.font = font
cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.size = 1.0
cu.extrude = 0.075; cu.bevel_depth = 0.016; cu.bevel_resolution = 6
cu.offset = -0.004; cu.space_character = 0.96; cu.space_line = a.line
ob = bpy.data.objects.new("word", cu); sc.collection.objects.link(ob)
ob.data.materials.append(chrome); ob.data.materials.append(blue)
for i, ch in enumerate(cu.body_format):
    ch.material_index = 0 if i < a.split else 1
ob.rotation_euler = (math.radians(90), 0, math.radians(a.yaw))
bpy.context.view_layer.update()

# ---- world: dark studio with a soft horizon so chrome has something to show --
w = bpy.data.worlds.new("studio"); sc.world = w; w.use_nodes = True
nt = w.node_tree; n = nt.nodes; L = nt.links
n.clear()
out = n.new("ShaderNodeOutputWorld")
bg = n.new("ShaderNodeBackground")
tc = n.new("ShaderNodeTexCoord")
sep = n.new("ShaderNodeSeparateXYZ")
ramp = n.new("ShaderNodeValToRGB")
mr = n.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = -1; mr.inputs["From Max"].default_value = 1
L.new(tc.outputs["Generated"], sep.inputs[0])
L.new(sep.outputs["Z"], mr.inputs["Value"])
L.new(mr.outputs["Result"], ramp.inputs["Fac"])
cr = ramp.color_ramp
cr.elements[0].position = 0.0; cr.elements[0].color = (0.004, 0.005, 0.009, 1)
cr.elements[1].position = 1.0; cr.elements[1].color = (0.10, 0.11, 0.14, 1)
e = cr.elements.new(0.47); e.color = (0.012, 0.014, 0.026, 1)
e = cr.elements.new(0.50); e.color = (0.55, 0.60, 0.80, 1)     # cool horizon line
e = cr.elements.new(0.515); e.color = (1.6, 1.65, 1.8, 1)
e = cr.elements.new(0.62); e.color = (0.35, 0.37, 0.45, 1)
L.new(ramp.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 1.0
L.new(bg.outputs[0], out.inputs[0])

# ---- lights: soft key, two strip rims, a blue kicker -------------------------
def area(name, loc, rot, size, size_y, energy, col=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA"); ld.shape = "RECTANGLE"
    ld.size = size; ld.size_y = size_y; ld.energy = energy; ld.color = col
    lo = bpy.data.objects.new(name, ld); sc.collection.objects.link(lo)
    lo.location = loc; lo.rotation_euler = [math.radians(r) for r in rot]
    return lo

area("key", (-3.5, -6, 5), (55, 0, -30), 6, 3, 900)
area("rimL", (-5, 3, 1.5), (90, 0, -120), 0.25, 5, 500, (0.85, 0.9, 1.0))
area("rimR", (5, 3, 1.0), (90, 0, 120), 0.25, 5, 650, (0.55, 0.68, 1.0))
area("top", (0, 0, 6), (0, 0, 0), 8, 0.4, 350)
area("kick", (4, -4, -2), (110, 0, 45), 3, 3, 220, (0.31, 0.45, 0.96))


# ---- reflector card: an emissive panel between camera and word, unseen by the camera,
# so flat front faces pick up a top-bright, dark-band, soft-bottom chrome gradient.
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -4.5, 0))
rf = bpy.context.active_object; rf.name = "reflector"
rf.scale = (40, 14, 1); rf.rotation_euler = (math.radians(-90), 0, 0)
rf.visible_camera = False; rf.visible_shadow = False
rm = bpy.data.materials.new("reflector"); rm.use_nodes = True
rn = rm.node_tree.nodes; rl = rm.node_tree.links; rn.clear()
ro = rn.new("ShaderNodeOutputMaterial"); em = rn.new("ShaderNodeEmission")
rtc = rn.new("ShaderNodeTexCoord"); rsp = rn.new("ShaderNodeSeparateXYZ"); rr = rn.new("ShaderNodeValToRGB")
rl.new(rtc.outputs["Generated"], rsp.inputs[0]); rl.new(rsp.outputs["Y"], rr.inputs["Fac"])
c = rr.color_ramp
c.elements[0].position = 0.0; c.elements[0].color = (0.30, 0.31, 0.36, 1)
c.elements[1].position = 1.0; c.elements[1].color = (0.5, 0.52, 0.58, 1)
for pos, col in [(0.45, (2.3, 2.35, 2.45, 1)), (0.552, (1.7, 1.75, 1.85, 1)), (0.562, (0.05, 0.055, 0.07, 1)),
                 (0.60, (0.12, 0.13, 0.16, 1)), (0.68, (0.95, 0.98, 1.05, 1))]:
    e = c.elements.new(pos); e.color = col
rl.new(rr.outputs["Color"], em.inputs["Color"]); em.inputs["Strength"].default_value = 1.0
rl.new(em.outputs[0], ro.inputs["Surface"]); rf.data.materials.append(rm)

# ---- camera -----------------------------------------------------------------
cd = bpy.data.cameras.new("cam"); cd.lens = a.lens
cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
dist = 15.0
t = math.radians(a.tilt)
cam.location = (0, -dist * math.cos(t), dist * math.sin(t))
cam.rotation_euler = (math.radians(90) - t, 0, 0)
# fit: scale the word to fill ~86% of frame width
bb = [ob.matrix_world @ __import__("mathutils").Vector(c) for c in ob.bound_box]
wid = max(v.x for v in bb) - min(v.x for v in bb)
sensor = 36.0; aspect = a.w / a.h
frame_w = dist * sensor / a.lens
s = (frame_w * 0.86 * a.fit) / wid
ob.scale = (s, s, s)

# ---- render ------------------------------------------------------------------
sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"; prefs.get_devices()
    for d in prefs.devices: d.use = True
    sc.cycles.device = "GPU"
except Exception as ex:
    print("GPU fallback", ex)
sc.cycles.samples = a.samples; sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.resolution_x = a.w; sc.render.resolution_y = a.h; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
sc.render.filepath = a.out
bpy.ops.render.render(write_still=True)
print("WROTE", a.out)
