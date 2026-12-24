"""Original MagnoGrip industrial robot. No imported meshes or textures.
Run: blender -b --python tools/build_magnogrip.py
Optional preview: blender -b --python tools/build_magnogrip.py -- --preview /tmp/magnogrip.png
Blender coordinates: (x, -z, y) for the Three.js (x, y, z) rig.
"""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
from math import pi

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
root = Path(__file__).resolve().parents[1]
def vec(p): return Vector((p[0],-p[2],p[1]))
def material(name, rgb, metal=0, rough=.4, emission=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb,1)
    b.inputs['Metallic'].default_value=metal
    b.inputs['Roughness'].default_value=rough
    if emission:
        b.inputs['Emission Color'].default_value=(*rgb,1)
        b.inputs['Emission Strength'].default_value=emission
    m.diffuse_color=(*rgb,1)
    return m
titanium=material('satin titanium',(.37,.62,.76),.68,.25)
light=material('ceramic armor',(.90,.94,.96),.38,.23)
dark=material('graphite steel',(.028,.087,.13),.58,.33)
rubber=material('joint seals',(.017,.022,.027),.05,.65)
copper=material('anodized copper',(.94,.30,.035),.44,.26)
chrome=material('machined piston',(.6,.69,.74),.96,.19)
glass=material('optical glass',(.012,.05,.064),.65,.18)
cyan=material('magnetic status light',(.02,.94,.89),.1,.21,4)
white=material('optic emitter',(.31,.9,1),.05,.18,4)
parts={}
def part(name, world):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o)
    o.location=vec(world);parts[name]=o;return o
def finish(o, parent, mat, p, bevel=0):
    o.parent=parent;o.location=vec(p)
    o.data.materials.append(mat)
    if bevel:
        mod=o.modifiers.new('Machined edges','BEVEL');mod.width=bevel;mod.segments=3
        mod=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');mod.keep_sharp=True
    return o
def box(parent,p,dim,mat,bevel=.012,tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object;o.dimensions=vec((dim[0],dim[1],-dim[2]))
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler[1]=tilt
    return finish(o,parent,mat,p,bevel)
def armor(parent,p,points,depth,mat,bevel=.012):
    # Extruded custom-cut armor profile, with sloped perimeter and inset rear.
    # Coordinates are relative to the joint; front/back taper creates a
    # manufactured shell rather than a rounded toy brick.
    n=len(points)
    verts=[vec((x*scale,y*scale,z)) for z,scale in [(-depth/2,.86),(depth/2,1)] for x,y in points]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    for i in range(n):
        j=(i+1)%n
        faces.append((i,j,j+n,i+n))
    mesh=bpy.data.meshes.new('cut armor');mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new('cut armor',mesh);bpy.context.collection.objects.link(obj)
    return finish(obj,parent,mat,p,bevel)
def sphere(parent,p,r,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12)
    o=bpy.context.object;o.scale=(r[0],r[2],r[1])
    for f in o.data.polygons:f.use_smooth=True
    return finish(o,parent,mat,p)
def cylinder(parent,p,r,depth,mat,axis=(0,1,0),verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth)
    o=bpy.context.object
    o.rotation_euler=vec(axis).to_track_quat('Z','Y').to_euler()
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return finish(o,parent,mat,p,.003)
def rod(parent,a,b,r,mat):
    av,bv=Vector(a),Vector(b);delta=bv-av
    return cylinder(parent,(av+bv)/2,r,delta.length,mat,delta)
def bolt(parent,p,axis=(0,0,1),r=.014):
    cylinder(parent,p,r,.014,chrome,axis,6)
def ring(parent,p,r,mat):
    bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=8,major_radius=r,minor_radius=.009)
    o=bpy.context.object;o.rotation_euler=vec((0,0,1)).to_track_quat('Z','Y').to_euler()
    for f in o.data.polygons:f.use_smooth=True
    return finish(o,parent,mat,p)
# Torso: separated load-bearing cage, overlapping ceramic armor, exposed
# hardware and magnetic power core. All dimensions match runtime pivots.
b=part('body_visual',(0,0,0))
box(b,(0,-.015,0),(.45,.56,.31),dark,.045)
box(b,(0,.07,-.10),(.49,.43,.27),titanium,.035)
box(b,(0,-.285,0),(.29,.16,.27),rubber,.02)
box(b,(0,-.34,0),(.31,.12,.27),titanium,.025)
for s in (-1,1):
    armor(b,(s*.145,.105,.139),[(s*x,y) for x,y in [(-.10,-.12),(.045,-.135),(.125,-.045),(.113,.105),(.035,.165),(-.10,.14)]][::s],.115,light,.015)
    armor(b,(s*.176,-.14,.125),[(-.065,-.075),(.065,-.058),(.081,.055),(.03,.08),(-.075,.058)],.096,titanium,.013)
    box(b,(s*.25,.035,-.025),(.075,.28,.28),dark,.019)
    for y in (-.025,.035,.095):
        box(b,(s*.263,y,.063),(.047,.022,.145),copper,.004)
    rod(b,(s*.13,-.22,-.09),(s*.105,-.355,-.09),.027,chrome)
    for x,y in [(s*.20,.215),(s*.20,-.005),(s*.15,-.19)]:bolt(b,(x,y,.205))
# Distinctive power winglets and twin energy conduits; not a generic toy robot.
for s in (-1,1):
    armor(b,(s*.28,.14,-.15),[(-.058,-.16),(.075,-.12),(.10,.11),(.01,.22),(-.06,.09)],.105,copper,.012)
    rod(b,(s*.19,-.22,-.21),(s*.24,.22,-.21),.023,cyan)
    box(b,(s*.24,.29,-.12),(.11,.035,.16),light,.008)
box(b,(0,.305,0),(.20,.10,.21),dark,.015)
cylinder(b,(0,.385,0),.078,.084,chrome)
cylinder(b,(0,.04,.225),.115,.05,dark,(0,0,1))
ring(b,(0,.04,.256),.094,chrome);ring(b,(0,.04,.265),.071,cyan)
cylinder(b,(0,.04,.261),.053,.015,glass,(0,0,1))
for x in (-.025,0,.025):box(b,(x,.04,.272),(.012,.037,.009),cyan,.002)
for y in (-.1,-.135,-.17):box(b,(0,y,.19),(.082,.012,.014),rubber,.002)
# Non-human industrial sensor head: no cartoon eyes or expressive mouth.
h=part('head_visual',(0,.48,0))
armor(h,(0,.072,0),[(-.145,-.085),(-.18,.03),(-.123,.155),(.10,.155),(.165,.08),(.155,-.065),(.065,-.115),(-.075,-.115)],.28,dark,.018)
armor(h,(0,.14,-.02),[(-.158,-.005),(-.105,.093),(.096,.093),(.164,.017),(.113,-.06),(-.115,-.06)],.29,titanium,.012)
armor(h,(0,.063,.15),[(-.145,-.052),(-.12,.06),(.13,.06),(.145,-.027),(.085,-.067),(-.10,-.067)],.052,glass,.009)
# One large off-axis scanning optic, plus a narrow solid-state LiDAR aperture.
cylinder(h,(-.068,.06,.186),.057,.025,chrome,(0,0,1))
cylinder(h,(-.068,.06,.204),.042,.022,glass,(0,0,1))
cylinder(h,(-.068,.06,.218),.026,.008,cyan,(0,0,1))
box(h,(.066,.079,.181),(.10,.013,.012),white,.003)
box(h,(.065,.048,.18),(.10,.024,.015),dark,.003)
for k in range(4): box(h,(.031+k*.021,.048,.19),(.009,.010,.005),cyan,.001)
for s in (-1,1):
    armor(h,(s*.142,.047,-.025),[(-.035,-.073),(.035,-.073),(.052,.05),(-.035,.096)],.25,light,.012)
    cylinder(h,(s*.184,.065,-.013),.043,.024,dark,(1,0,0))
    bolt(h,(s*.197,.065,-.013),(1,0,0),.023)
armor(h,(0,-.041,.075),[(-.10,-.05),(.10,-.05),(.13,.042),(-.13,.042)],.15,titanium,.009)
# Symmetric arms with pistons, mechanical palms and independent jaws.
for s,side in [(-1,'L'),(1,'R')]:
    x=s*.33
    sh=part('shoulder'+side+'_visual',(x,.16,0))
    cylinder(sh,(0,0,0),.107,.16,dark,(1,0,0))
    cylinder(sh,(s*.087,0,0),.075,.031,chrome,(1,0,0))
    armor(sh,(s*.04,-.06,.005),[(-.085,-.078),(.07,-.102),(.11,.008),(.072,.10),(-.065,.09)],.20,light,.016)
    rod(sh,(-s*.048,-.075,-.032),(-s*.048,-.27,-.032),.033,chrome)
    box(sh,(s*.013,-.216,.044),(.13,.16,.13),titanium,.023)
    bolt(sh,(s*.035,-.22,.113))
    el=part('elbow'+side+'_visual',(x,-.16,0))
    cylinder(el,(0,0,0),.073,.157,dark,(1,0,0))
    cylinder(el,(s*.083,0,0),.046,.025,copper,(1,0,0))
    box(el,(0,-.155,0),(.19,.26,.19),dark,.026)
    armor(el,(0,-.14,.067),[(-.062,-.102),(.062,-.102),(.095,.015),(.071,.105),(-.071,.105),(-.095,.015)],.095,titanium,.012)
    for zz in (-.075,.075):rod(el,(-s*.065,-.045,zz),(-s*.065,-.265,zz),.019,chrome)
    for yy in (-.096,-.14,-.184): box(el,(s*.083,yy,.055),(.03,.015,.047),cyan,.002)
    ha=part('hand'+side+'_visual',(x,-.48,0))
    cylinder(ha,(0,.007,0),.059,.07,chrome)
    box(ha,(0,-.005,0),(.19,.105,.15),dark,.017)
    box(ha,(0,-.002,.07),(.14,.075,.025),titanium,.01)
    for n,sign in enumerate((-1,1)):
        jaw=part('jaw'+side+str(n)+'_visual',(x+sign*.075,-.515,0))
        cylinder(jaw,(0,0,0),.034,.079,chrome,(0,0,1))
        box(jaw,(0,-.052,0),(.055,.109,.082),titanium,.009)
        box(jaw,(-sign*.022,-.107,0),(.091,.05,.09),dark,.009)
        box(jaw,(-sign*.039,-.118,.001),(.041,.031,.084),cyan,.004)
        bolt(jaw,(0,-.053,.05),r=.009)
# Legs: hydraulic thighs, independent knees, shin guards and wide treaded feet.
for s,side in [(-1,'L'),(1,'R')]:
    x=s*.126
    hip=part('hip'+side+'_visual',(x,-.35,0))
    cylinder(hip,(0,0,0),.083,.17,dark,(1,0,0))
    box(hip,(0,-.195,0),(.17,.35,.17),dark,.025)
    armor(hip,(s*.015,-.17,.065),[(-.056,-.135),(.056,-.135),(.084,-.045),(.094,.105),(.03,.14),(-.07,.12)],.11,light,.014)
    for z in (-.078,.078):rod(hip,(-s*.061,-.06,z),(-s*.061,-.37,z),.021,chrome)
    bolt(hip,(s*.045,-.25,.125))
    knee=part('knee'+side+'_visual',(x,-.78,0))
    cylinder(knee,(0,0,0),.082,.17,dark,(1,0,0))
    cylinder(knee,(s*.09,0,0),.052,.027,copper,(1,0,0))
    box(knee,(0,-.19,0),(.167,.30,.18),dark,.027)
    armor(knee,(0,-.16,.066),[(-.049,-.14),(.06,-.14),(.085,-.06),(.071,.085),(0,.131),(-.071,.085),(-.085,-.06)],.10,titanium,.013)
    rod(knee,(0,-.083,-.09),(0,-.33,-.09),.028,chrome)
    box(knee,(0,-.374,.051),(.193,.09,.28),titanium,.021)
    box(knee,(0,-.424,.057),(.209,.052,.30),rubber,.012)
    for z in (-.04,.025,.09,.155):box(knee,(0,-.445,z),(.19,.012,.03),dark,.003)
    box(knee,(0,-.374,.192),(.11,.015,.01),cyan,.003)
# Bake details and combine same-material meshes per rig pivot. This preserves
# articulation while reducing the per-frame draw count on mobile.
for parent in parts.values():
    groups = {}
    for obj in list(parent.children):
        if obj.type == 'MESH':
            groups.setdefault(obj.data.materials[0].name, []).append(obj)
    for name, objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objs:
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True)
            for mod in list(obj.modifiers):
                bpy.ops.object.modifier_apply(modifier=mod.name)
            obj.select_set(False)
        for obj in objs: obj.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs)>1: bpy.ops.object.join()
        bpy.context.object.name = parent.name + '_' + name
# Export only original robot. Runtime attaches parts to existing rig pivots.
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:o.select_set(True)
out=root/'public/actors/magnogrip.glb';out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_apply=True)
print('Exported',out)
if '--preview' in sys.argv:
    path=sys.argv[sys.argv.index('--preview')+1]
    # Studio render, not shipped as model geometry.
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-1.235))
    bpy.context.object.data.materials.append(material('studio floor',(.042,.054,.067),.18,.38))
    def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    def area(name,p,power,size,color):
        bpy.ops.object.light_add(type='AREA',location=p);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=color;aim(l,(0,0,-.15))
    area('Key',(3,-4,4),420,4,(.83,.91,1))
    area('Fill',(-3,-2,1),180,3,(.45,.74,1))
    area('Warm rim',(1,2,3),500,2.6,(1,.66,.42))
    bpy.ops.object.camera_add(location=(2.9,-6,2.1));cam=bpy.context.object;aim(cam,(0,0,-.24));cam.data.lens=82
    sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.samples=64
    sc.cycles.use_denoising=False;sc.render.resolution_x=760;sc.render.resolution_y=900;sc.render.resolution_percentage=100
    sc.world.color=(.16,.16,.16);sc.view_settings.view_transform='AgX'
    sc.render.image_settings.file_format='PNG';sc.render.filepath=path;bpy.ops.render.render(write_still=True)
