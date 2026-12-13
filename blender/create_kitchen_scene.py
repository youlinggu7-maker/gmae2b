import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def mat(n,c,r=.8,m=0):
 x=bpy.data.materials.new(n); x.diffuse_color=(*c,1); x.use_nodes=True; p=x.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=r; p.inputs['Metallic'].default_value=m; return x
def cube(n,l,s,m,b=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=l); o=bpy.context.object; o.name=n; o.dimensions=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
 if b: mod=o.modifiers.new('SoftEdges','BEVEL'); mod.width=b; mod.segments=2
 return o
def cyl(n,l,r,d,m,v=32):
 bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=l); o=bpy.context.object; o.name=n; o.data.materials.append(m); return o
def ball(n,l,s,m):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=l); o=bpy.context.object; o.name=n; o.scale=s; o.data.materials.append(m); return o
def parent(o,p): o.parent=p; o.matrix_parent_inverse=p.matrix_world.inverted()
tile=mat('Kitchen | blue gray tile',(.13,.17,.18)); wood=mat('Kitchen | dark wood',(.055,.045,.035)); steel=mat('Kitchen | aged steel',(.22,.25,.24),.35,.6)
coat=mat('Chef | brown coat',(.20,.13,.085)); sleeve=mat('Chef | warm sleeve',(.34,.25,.15)); hat=mat('Chef | ivory toque',(.76,.70,.55)); glove=mat('Chef | ochre glove',(.4,.29,.14)); plate=mat('Props | warm porcelain',(.84,.8,.68),.3); rim=mat('Props | plate rim shadow',(.47,.44,.37),.4)
cube('ENV_Floor',(0,0,-.18),(12,8,.35),wood,.06); cube('ENV_BackWall',(0,2.8,3.2),(12,.25,6.7),tile,.04)
alt=mat('Kitchen | tile variation',(.16,.20,.2))
for row in range(8):
 for col in range(14):
  cube('ENV_Tile_%02d_%02d'%(row,col),(-5.55+col*.86+(row%2)*.43,2.64,.35+row*.72),(.82,.035,.68),alt if (row+col)%4==0 else tile,.01)
cube('ENV_UpperShelf',(0,1.6,5.75),(11.4,.65,.24),wood,.06); cube('ENV_ShelfFront',(0,1.23,5.56),(11.4,.12,.27),wood,.03)
cube('ENV_Counter',(0,.35,.02),(12,2.1,.3),mat('Counter | charcoal stone',(.15,.16,.15),.55),.06); cube('ENV_CounterFront',(0,-.58,-.34),(12,.18,.55),wood,.03)
cyl('ENV_Pipe',(-4.8,2.35,2.5),.055,3.7,steel,12); cyl('ENV_LampCord',(-3.3,1.8,4.5),.025,1.4,wood,10); cyl('ENV_LampShade',(-3.3,1.8,3.75),.38,.17,steel,24)
# Plate stack and nested bowls
for i in range(9):
 z=.25+i*.31; cyl('PROP_Plate_%02d'%i,(3,.55,z),.82-(i%3)*.025,.24,plate,48); cyl('PROP_Rim_%02d'%i,(3,.55,z+.125),.69-(i%3)*.025,.035,rim,48); cyl('PROP_Top_%02d'%i,(3,.55,z+.146),.66-(i%3)*.025,.018,plate,48)
for i in range(3): cyl('PROP_Bowl_%02d'%i,(4.8,.6,.3+i*.25),.48,.32,plate,32)
root=bpy.data.objects.new('CHAR_Chef_Root',None); bpy.context.collection.objects.link(root); root.location=(-.65,-1.35,0)
body=ball('CHAR_Chef_Torso',(0,0,1.45),(.95,.48,1.25),coat); parent(body,root)
ap=cube('CHAR_Chef_Apron',(0,-.49,1.15),(.9,.14,1.2),sleeve,.2); parent(ap,root)
neck=cyl('CHAR_Chef_Neck',(0,0,2.53),.28,.35,sleeve,16); parent(neck,root)
for n,l,s in [('CHAR_Chef_Hat_Crown',(0,0,3.22),(.49,.43,.58)),('CHAR_Chef_Hat_Puff',(0,0,3.57),(.30,.31,.24))]: parent(ball(n,l,s,hat),root)
parent(cyl('CHAR_Chef_Hat_Band',(0,0,2.82),.46,.24,hat,24),root)
left=bpy.data.objects.new('CHAR_Chef_LeftArm_Pivot',None); bpy.context.collection.objects.link(left); left.location=(-.72,0,2.15); parent(left,root)
parent(ball('CHAR_Chef_LeftSleeve',(-1.03,-.02,1.7),(.36,.39,.88),sleeve),left); parent(ball('CHAR_Chef_LeftGlove',(-1.13,-.08,.95),(.29,.32,.25),glove),left)
right=bpy.data.objects.new('CHAR_Chef_RightReach_Pivot',None); bpy.context.collection.objects.link(right); right.location=(.68,0,2.2); parent(right,root)
for n,l,s,m in [('CHAR_Chef_RightSleeve',(.95,-.02,2.63),(.34,.39,.93),sleeve),('CHAR_Chef_RightForearm',(.99,-.04,3.36),(.27,.31,.58),coat),('CHAR_Chef_RightHand',(.94,-.1,3.87),(.34,.27,.29),glove)]: parent(ball(n,l,s,m),right)
for i in range(4): parent(ball('CHAR_Chef_Finger_%d'%i,(.70+i*.16,-.12,4.08+(.05 if i in (1,2) else 0)),(.075,.09,.27),glove),right)
parent(ball('CHAR_Chef_Thumb',(.60,-.12,3.91),(.11,.10,.23),glove),right)
right.rotation_mode='XYZ'
for f,a in ((1,-.10),(20,.06),(40,-.10),(60,.06),(80,-.10)):
 right.rotation_euler[1]=a; right.keyframe_insert(data_path='rotation_euler',frame=f,group='Reach')
right.animation_data.action.name='Chef_Reach_Looping'
# Frame 1 and 80 match for a seamless reach cycle.
for f,z in ((1,0),(40,.035),(80,0)): root.location.z=z; root.keyframe_insert(data_path='location',frame=f,group='Idle')
root.animation_data.action.name='Chef_Idle_Breath'
# Frame 1 and 80 match for a seamless idle cycle.
bpy.ops.object.light_add(type='AREA',location=(-3,-4,6.5)); k=bpy.context.object; k.name='LIGHT_WarmOverhead'; k.data.energy=1250; k.data.shape='DISK'; k.data.size=5; k.data.color=(1,.69,.37)
bpy.ops.object.light_add(type='AREA',location=(4,-2,4.5)); k=bpy.context.object; k.name='LIGHT_CoolRim'; k.data.energy=850; k.data.size=4; k.data.color=(.48,.64,.82)
bpy.ops.object.camera_add(location=(.1,-12.8,4.1)); cam=bpy.context.object; cam.name='CAM_Gameplay'; cam.data.lens=52; cam.rotation_euler=(Vector((.25,.2,2.75))-cam.location).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=cam
s=bpy.context.scene; s.frame_start=1; s.frame_end=80; s.render.fps=24; s.render.engine='CYCLES'; s.cycles.samples=24; s.render.resolution_x=1240; s.render.resolution_y=700; s.render.resolution_percentage=100
s.view_settings.view_transform='AgX'; s.render.image_settings.file_format='PNG'; s.render.filepath=os.path.dirname(os.path.abspath(__file__))+'\\chef_kitchen_preview.png'
out=os.path.dirname(os.path.abspath(__file__))+'\\'; bpy.ops.wm.save_as_mainfile(filepath=out+'chef_kitchen_scene.blend')
bpy.ops.export_scene.gltf(filepath=out+'chef_kitchen_scene.glb',export_format='GLB',export_animations=True)
bpy.ops.render.render(write_still=True)






