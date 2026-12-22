import re
s=open('bg.py').read();pre=s[:s.index("if name=='kinka':")]
import sys;sys.argv=['x','rod','100','48'];exec(pre)
sun((2.5,5,4),3.4,'#fff0d6');world('#9fc4e8','#cfe0ee','#ffffff','#7a6a50',.9)
W=wood(('#6b4a2c','#9c7448','#c79f6c'),1.6,.7,.8)
bpy.ops.mesh.primitive_cylinder_add(radius=.5,depth=30,vertices=96);o=bpy.context.object;bm=o.data
o.rotation_euler=(0,math.pi/2,0);bpy.ops.object.transform_apply(rotation=True);o.data.materials.append(W);bm.polygons.foreach_set('use_smooth',[True]*len(bm.polygons))
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);C.objects.link(co);S.camera=co;c.type='ORTHO';c.ortho_scale=24;co.location=(0,-10,2.4);co.rotation_euler=(math.pi/2-.235,0,0)
S.render.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=True;S.render.film_transparent=True;S.render.resolution_x=1200;S.render.resolution_y=54;S.view_settings.view_transform='Khronos PBR Neutral';S.render.image_settings.color_mode='RGBA';S.render.filepath='/home/claude/tori/bg/rod.png';bpy.ops.render.render(write_still=True)
