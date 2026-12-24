"""AlgoVernova original actor meshes. No imported models or images.
blender -b --python tools/build_original_actors.py
Optional: -- --preview-dir /tmp/actor-previews
"""
import bpy, math, random, sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
ROOT=Path(__file__).resolve().parents[1]
rng=random.Random(5170)
def vec(p):return Vector((p[0],-p[2],p[1]))
def reset():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,color,metal=0,rough=.55,emit=0,vertex=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*color,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
    if emit:
        b.inputs['Emission Color'].default_value=(*color,1);b.inputs['Emission Strength'].default_value=emit
    if vertex:
        node=m.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Coat';m.node_tree.links.new(node.outputs['Color'],b.inputs['Base Color'])
        b.inputs['Sheen Weight'].default_value=.22
    m.diffuse_color=(*color,1);return m
def pivot(name,p):
    o=bpy.data.objects.new(name+'_visual',None);bpy.context.collection.objects.link(o);o.location=vec(p);return o
def finish(o,p,loc,m):
    o.parent=p;o.location=vec(loc)
    if m:o.data.materials.append(m)
    for f in o.data.polygons:f.use_smooth=True
    return o
def ball(p,loc,r,m=None,segments=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=max(12,segments//2))
    o=bpy.context.object;o.scale=(r[0],r[2],r[1]);return finish(o,p,loc,m)
def mesh(p,name,verts,faces,m):
    data=bpy.data.meshes.new(name);data.from_pydata([vec(v) for v in verts],[],faces);data.update()
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);return finish(o,p,(0,0,0),m)
def tube(p,pts,radii,m,seg=16):
    vs=[];fs=[]
    for i,(pt,r) in enumerate(zip(pts,radii)):
        tangent=Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)])
        tangent.normalize();axis=Vector((1,0,0))
        if abs(axis.dot(tangent))>.94:axis=Vector((0,1,0))
        n=tangent.cross(axis).normalized();b=tangent.cross(n).normalized()
        rx,ry=r if isinstance(r,tuple) else (r,r)
        for j in range(seg):
            a=2*pi*j/seg;vs.append(Vector(pt)+n*(cos(a)*rx)+b*(sin(a)*ry))
    for i in range(len(pts)-1):
        for j in range(seg):
            k=i*seg+j;l=i*seg+(j+1)%seg;fs.append((k,l,l+seg,k+seg))
    fs.extend([tuple(reversed(range(seg))),tuple(range((len(pts)-1)*seg,len(pts)*seg))])
    return mesh(p,'lofted surface',vs,fs,m)
def merge_organic(p,objects,material,voxel=.025):
    # Voxel union gives continuous organic anatomy instead of overlapping toy spheres.
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.convert(target='MESH');bpy.ops.object.join()
    o=bpy.context.object
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    mod=o.modifiers.new('continuous sculpt','REMESH');mod.mode='VOXEL';mod.voxel_size=voxel
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=o.modifiers.new('organic smooth','SMOOTH');mod.factor=.9;mod.iterations=4
    bpy.ops.object.modifier_apply(modifier=mod.name)
    o.data.materials.clear();o.data.materials.append(material)
    for f in o.data.polygons:f.use_smooth=True
    return o
def paint_coat(o,p,kind,zone):
    a=o.data.color_attributes.new(name='Coat',type='FLOAT_COLOR',domain='POINT')
    # Evaluate in the rig's local coordinates, not the render camera.
    bpy.context.view_layer.update()
    transform=p.matrix_world.inverted()@o.matrix_world
    for v in o.data.vertices:
        q=transform@v.co;x,y,z=q.x,q.z,-q.y
        if kind=='cat':
            if zone=='body':
                stripe=(sin(z*33+sin(x*14+y*13)*2.9+sin(z*17)*.7)>.72)
                cream=y<.27 or (z>.32 and y<.52)
            elif zone=='head':
                stripe=(sin(x*47+sin(y*18)*1.55)>.60 and y>-.012)
                cream=y<-.055
            else:
                stripe=zone!='ear' and sin((z if zone=='tail' else y)*52)> .69;cream=zone=='leg' and y<-.34
            color=(.57,.24,.062) if not stripe else (.20,.064,.019)
            if cream:color=(.69,.52,.33)
        else:
            color=(.52,.22,.055) if zone not in ('head','ear') else (.45,.19,.043)
            if zone=='body' and y<.40:color=(.65,.38,.12)
            if zone=='head' and y<-.065:color=(.73,.43,.17)
        f=.80+rng.random()*.34
        a.data[v.index].color=(*(min(1,c*f) for c in color),1)
    o.data.color_attributes.active_color=a
def fur(o,p,mat,kind,zone,count,length):
    # Sparse geometry fur follows the surface normal and a backward/downward
    # flow. The small tapered strands are exported with the model.
    bpy.context.view_layer.update();tx=p.matrix_world.inverted()@o.matrix_world
    normalmat=tx.to_3x3().inverted().transposed()
    vs=[];faces=[];colors=[]
    attr=o.data.color_attributes.get('Coat')
    if not attr:return
    vertices=o.data.vertices
    for i in range(count):
        v=vertices[rng.randrange(len(vertices))];pos=tx@v.co;n=(normalmat@v.normal).normalized()
        side=n.cross(Vector((0,0,1)))
        if side.length<.1:side=n.cross(Vector((1,0,0)))
        side.normalize()
        d=length*(.55+rng.random()*.85);tip=pos+n*d*.43+Vector((0,d*.57,-d*.69))
        w=.0008 if kind=='cat' else .0015;k=len(vs)
        # verts are already Blender coords, convert back for mesh()
        def inv(q):return (q.x,q.z,-q.y)
        vs.extend([inv(pos-side*w),inv(pos+side*w),inv(tip)])
        faces.append((k,k+1,k+2));c=attr.data[v.index].color
        colors.extend([tuple(c),tuple(c),tuple(min(1,c[j]*1.25) for j in range(3))+(1,)])
    strand=mesh(p,'directional coat fibers',vs,faces,mat)
    ca=strand.data.color_attributes.new(name='Coat',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(colors):ca.data[i].color=c
    strand.data.color_attributes.active_color=ca
def animal(kind):
    reset();cat=kind=='cat'
    coat=mat('procedural fur colors',(.7,.4,.16),rough=.88,vertex=True)
    nose=mat('wet nose',(.12,.055,.043) if cat else (.025,.018,.012),rough=.25)
    black=mat('pupil and lids',(.008,.006,.004),rough=.26)
    iris=mat('jade iris' if cat else 'amber iris',(.24,.49,.14) if cat else (.30,.13,.035),rough=.22)
    gleam=mat('corneal glint',(.88,.94,1),rough=.19)
    pink=mat('inner ear',(.44,.18,.13),rough=.72)
    white=mat('whiskers',(.93,.84,.68),rough=.5)
    b=pivot('body',(0,0,0))
    # Adult proportions; unified ribcage, waist, shoulders, hips and neck.
    if cat:
        bodybits=[((0,.43,-.10),(.187,.20,.39)),((0,.416,.23),(.191,.22,.252)),((0,.43,-.32),(.17,.20,.21)),((0,.51,.40),(.112,.145,.139)),((0,.59,.48),(.10,.133,.107))]
        headpos=(0,.69,.54); legP=[(.125,.38,.28),(.155,.29,-.28)]; tailpos=(0,.44,-.47)
    else:
        bodybits=[((0,.53,-.08),(.22,.23,.43)),((0,.51,.29),(.23,.27,.255)),((0,.53,-.40),(.185,.22,.204)),((0,.67,.43),(.155,.245,.20)),((0,.78,.55),(.133,.16,.135))]
        headpos=(0,.91,.64);legP=[(.145,.46,.34),(.165,.35,-.35)];tailpos=(0,.66,-.54)
    obj=merge_organic(b,[ball(b,p,r) for p,r in bodybits],coat,.014)
    paint_coat(obj,b,kind,'body');fur(obj,b,coat,kind,'body',5800,.012 if cat else .035)
    h=pivot('head',headpos)
    if cat:
        bits=[((0,.006,-.017),(.157,.142,.15)),((-.082,-.037,.044),(.085,.089,.106)),((.082,-.037,.044),(.085,.089,.106)),((0,-.053,.117),(.093,.069,.086)),((0,-.093,.102),(.062,.045,.073))]
    else:
        bits=[((0,.005,-.025),(.165,.151,.159)),((0,-.044,.095),(.125,.113,.142)),((0,-.048,.211),(.093,.076,.145)),((0,-.095,.17),(.087,.049,.111))]
    obj=merge_organic(h,[ball(h,p,r) for p,r in bits],coat,.009)
    paint_coat(obj,h,kind,'head');fur(obj,h,coat,kind,'head',2100,.007 if cat else .012)
    zN=.202 if cat else .358
    ball(h,(0,-.034,zN),(.032,.021,.022) if cat else (.052,.036,.033),nose)
    # Small anatomically placed eyes with lids and distinct pupils.
    for s in (-1,1):
        x=s*(.083 if cat else .101);z=.113 if cat else .112;y=.025 if cat else .019
        ball(h,(x,y,z),(.035,.022,.019) if cat else (.032,.024,.019),black)
        ball(h,(x,y,z+.014),(.028,.018,.007) if cat else (.026,.018,.008),iris)
        ball(h,(x,y,z+.020),(.005,.016,.004) if cat else (.015,.015,.005),black)
        ball(h,(x-.006,y+.007,z+.025),(.003,.003,.0025),gleam,16)
        ep=(s*(.115 if cat else .152),.118 if cat else .060,-.018)
        e=pivot('ear'+('L' if s<0 else 'R'),tuple(headpos[i]+ep[i] for i in range(3)))
        if cat:
            # Sculpted tapered triangular ear, with soft inner surface.
            obj=tube(e,[(0,-.025,0),(s*.013,.035,0),(s*.028,.092,-.006),(s*.043,.132,-.014),(s*.044,.17,-.015)],[(.068,.043),(.060,.038),(.038,.026),(.011,.011),(.002,.002)],coat,18)
            paint_coat(obj,e,kind,'ear')
            ball(e,(s*.019,.064,.032),(.027,.048,.009),pink,20)
            for i in range(4):
                y2=-.049-i*.014
                tube(h,[(s*.073,y2,.16),(s*.16,y2+.014,.2),(s*.27,y2-.008-i*.013,.19)], [.0018,.0014,.0005],white,6)
        else:
            obj=tube(e,[(0,0,0),(s*.035,-.05,-.007),(s*.045,-.13,.003),(s*.039,-.21,.025),(s*.01,-.255,.04)],[(.05,.082),(.055,.09),(.045,.085),(.033,.06),(.009,.02)],coat,20)
            paint_coat(obj,e,kind,'ear');fur(obj,e,coat,kind,'ear',400,.025)
    # Articulated legs, naturally tapered muscular profiles and separate paws.
    for s in (-1,1):
        side='L' if s<0 else 'R'
        for back,(x,y,z) in zip((False,True),legP):
            limb=pivot(('back' if back else 'front')+side,(s*x,y,z))
            if cat:
                pts=[(0,.04,0),(0,-.04,-.025 if back else 0),(0,-.14,-.07 if back else .005),(0,-.22,-.055 if back else .008),(0,-.29,.018),(0,-.33,.037)]
                radii=[.064,.077 if back else .056,.050,.037,.033,.032]
                foot=(0,-.35 if not back else -.26,.035);r=(.044,.04,.064)
                if back: pts=[(x,y*.76,z) for x,y,z in pts]
            else:
                pts=[(0,.04,0),(0,-.06,-.036 if back else 0),(0,-.16,-.08 if back else .002),(0,-.27,-.08 if back else .006),(0,-.36,.015),(0,-.41,.035)]
                radii=[.074,.086 if back else .066,.063,.043,.039,.038]
                foot=(0,-.425 if not back else -.315,.038);r=(.054,.043,.080)
                if back:pts=[(x,y*.76,z) for x,y,z in pts]
            o=tube(limb,pts,radii,coat);paint_coat(o,limb,kind,'leg')
            o=ball(limb,foot,r,coat);paint_coat(o,limb,kind,'leg')
    t=pivot('tail',tailpos)
    if cat:pts=[(0,0,0),(0,.045,-.135),(0,.17,-.260),(.025,.35,-.29),(.05,.49,-.23),(.08,.55,-.13),(.09,.55,-.04)];rad=[.045,.043,.04,.036,.032,.028,.015]
    else:pts=[(0,0,0),(0,.025,-.15),(.018,.05,-.29),(.04,.12,-.43),(.08,.26,-.50),(.12,.35,-.47)];rad=[.055,.072,.073,.060,.039,.015]
    obj=tube(t,pts,rad,coat,20);paint_coat(obj,t,kind,'tail');fur(obj,t,coat,kind,'tail',800,.019 if cat else .05)
    export(kind+'-original',preview_dir,animal=True)
def hero():
    reset()
    fabric=mat('woven deep petrol suit',(.018,.081,.104),.05,.72)
    orange=mat('ceramic amber protection',(.8,.25,.035),.28,.36)
    carbon=mat('graphite motion panels',(.035,.042,.046),.25,.63)
    pearl=mat('matte ivory trim',(.68,.76,.73),.25,.39)
    visor=mat('single optical visor',(.015,.12,.15),.65,.14)
    light=mat('fiber optic indicators',(.035,.85,.78),.2,.23,2.6)
    b=pivot('body',(0,0,0))
    # Tapered athlete torso, broader upper body, natural pelvis and waist.
    tube(b,[(0,-.48,0),(0,-.37,0),(0,-.2,0),(0,0,0),(0,.24,0),(0,.40,0),(0,.49,0),(0,.57,0)],[(.08,.12),(.13,.18),(.115,.16),(.12,.19),(.16,.245),(.15,.28),(.11,.21),(.07,.07)],fabric,40)
    for s in (-1,1):
        ball(b,(s*.124,.284,.104),(.133,.142,.053),orange)
        ball(b,(s*.14,.02,.077),(.050,.16,.045),carbon)
        tube(b,[(s*.075,.42,.096),(s*.16,.31,.151),(s*.116,.19,.143),(s*.046,.13,.122)],[.012,.013,.011,.008],pearl,8)
    tube(b,[(0,.19,.16),(-.044,.105,.143),(0,.042,.133),(.044,.105,.143),(0,.19,.16)],[.012]*5,light,8)
    h=pivot('head',(0,.72,.02))
    # Original smooth helmet and horizontal wraparound visor, no spider logo/lenses.
    tube(h,[(0,-.17,0),(0,-.145,.015),(0,-.06,.004),(0,.04,-.005),(0,.13,-.018),(0,.185,-.025),(0,.20,-.025)],[.04,(.095,.09),(.125,.105),(.139,.116),(.120,.103),(.067,.07),.004],fabric,40)
    ball(h,(0,.025,.096),(.119,.044,.062),visor,32)
    tube(h,[(-.112,.025,.12),(-.065,.028,.151),(0,.03,.158),(.065,.028,.151),(.112,.025,.12)],[.008]*5,light,10)
    for s in (-1,1):
        ball(h,(s*.106,.015,-.018),(.026,.072,.072),orange,24)
    for s,side in [(-1,'L'),(1,'R')]:
        sh=pivot('shoulder'+side,(s*.335,.4,0))
        tube(sh,[(0,.05,0),(0,-.04,0),(0,-.15,.009),(0,-.26,0),(0,-.36,0)],[.092,.105,.084,.068,.057],fabric,24)
        ball(sh,(s*.022,.005,0),(.10,.095,.105),orange)
        el=pivot('elbow'+side,(s*.335,.04,0))
        tube(el,[(0,.038,0),(0,-.035,0),(0,-.12,.003),(0,-.25,.005),(0,-.33,.007)],[.058,.068,.067,.048,.04],fabric,22)
        ball(el,(0,-.17,.045),(.055,.107,.032),carbon)
        ball(el,(0,-.24,.064),(.042,.069,.022),orange)
        tube(el,[(0,-.28,.086),(0,-.18,.086)],[.011,.011],light,8)
        ha=pivot('hand'+side,(s*.335,-.29,0))
        ball(ha,(0,-.045,0),(.047,.065,.028),carbon)
        for i in range(4):
            xx=(i-1.5)*.023
            tube(ha,[(xx,-.08,0),(xx,-.112,.012),(xx,-.13,.025)],[.011,.009,.007],fabric,10)
        tube(ha,[(-s*.037,-.03,0),(-s*.053,-.062,.021),(-s*.031,-.084,.035)],[.013,.011,.008],fabric,10)
        hp=pivot('hip'+side,(s*.115,-.4,0))
        tube(hp,[(0,.06,0),(0,-.07,0),(0,-.18,.012),(0,-.33,.006),(0,-.46,0)],[.095,.114,.105,.080,.063],fabric,28)
        ball(hp,(s*.047,-.14,.035),(.057,.14,.068),carbon)
        kn=pivot('knee'+side,(s*.115,-.86,0))
        tube(kn,[(0,.04,0),(0,-.03,0),(0,-.15,-.016),(0,-.30,-.006),(0,-.43,0)],[.064,.074,.078,.048,.041],fabric,24)
        ball(kn,(0,-.005,.059),(.067,.063,.035),orange)
        ball(kn,(0,-.26,.045),(.048,.139,.025),carbon)
        ball(kn,(0,-.443,.049),(.064,.052,.14),carbon)
        ball(kn,(0,-.48,.052),(.064,.022,.141),orange)
    export('webshift-original',preview_dir,animal=False)
def export(name,preview,animal):
    bpy.ops.object.select_all(action='SELECT')
    path=ROOT/'public'/'actors'/(name+'.glb');path.parent.mkdir(exist_ok=True,parents=True)
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_apply=True)
    if not preview:return
    floor=-.01 if animal else -1.51
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,floor))
    bpy.context.object.data.materials.append(mat('studio floor',(.038,.057,.069),.16,.45))
    center=(0,0,.53) if animal else (0,0,-.28)
    def aim(o):o.rotation_euler=(Vector(center)-o.location).to_track_quat('-Z','Y').to_euler()
    for p,power,size,color in [((3,-4,5),600,3,(1,.91,.80)),((-4,-1,3),400,4,(.70,.87,1)),((1,3,3),620,2,(1,.81,.61))]:
        bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;aim(o)
    bpy.ops.object.camera_add(location=(2.5,-4,1.7) if animal else (3,-6,1.7));cam=bpy.context.object;aim(cam);cam.data.lens=78 if animal else 77
    sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False
    sc.world.color=(.15,.15,.15);sc.render.resolution_x=720;sc.render.resolution_y=720 if animal else 880;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG';sc.render.filepath=str(Path(preview)/(name+'.png'));bpy.ops.render.render(write_still=True)
preview_dir=sys.argv[sys.argv.index('--preview-dir')+1] if '--preview-dir' in sys.argv else None
if preview_dir:Path(preview_dir).mkdir(parents=True,exist_ok=True)
animal('cat');animal('dog');hero()
