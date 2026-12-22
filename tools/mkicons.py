"""Íconos de LightW (pesa blanca sobre degradado coral → violeta). Uso: pip install cairocffi && python3 tools/mkicons.py"""
import os
import cairocffi as cairo
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
RED=(0xff/255,0x5a/255,0x6a/255)
VIO=(0x8b/255,0x5c/255,0xf6/255)
def rr(c,x,y,w,h,r):
    c.new_sub_path();c.arc(x+w-r,y+r,r,-1.5708,0);c.arc(x+w-r,y+h-r,r,0,1.5708);c.arc(x+r,y+h-r,r,1.5708,3.1416);c.arc(x+r,y+r,r,3.1416,4.7124);c.close_path()
def glyph(c,s,col=(1,1,1),off=0):
    c.set_source_rgb(*col)
    c.save();c.translate(off,off)
    cy=256
    rr(c,150,cy-14,212,28,8)                      # barra
    for sgn in(-1,1):
        def X(x,w): return 256+sgn*(256-x)-(w if sgn>0 else 0) if False else (x if sgn<0 else 512-x-w)
        rr(c,X(124,46),cy-88,46,176,14)           # disco grande
        rr(c,X(86,34),cy-62,34,124,12)            # disco chico
        rr(c,X(70,18),cy-24,18,48,6)              # tope
    c.fill();c.restore()
def make(path,size,mode):
    sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,size,size);c=cairo.Context(sf);c.scale(size/512,size/512)
    g=cairo.LinearGradient(0,0,512,512);g.add_color_stop_rgb(0,*RED);g.add_color_stop_rgb(1,*VIO);c.set_source(g)
    if mode=='round': rr(c,0,0,512,512,112);c.fill()
    elif mode!='badge': c.rectangle(0,0,512,512);c.fill()
    if mode=='badge':
        c.set_operator(cairo.OPERATOR_CLEAR);c.paint();c.set_operator(cairo.OPERATOR_OVER)
        c.translate(256,256);c.scale(1.25,1.25);c.translate(-256,-256)
    if mode=='mask':
        c.translate(256,256);c.scale(.8,.8);c.translate(-256,-256)
    if mode!='badge': glyph(c,size,(0.02,0.01,0.03),16)
    glyph(c,size);sf.write_to_png(path)
make(os.path.join(OUT,'icon-192.png'),192,'round');make(os.path.join(OUT,'icon-512.png'),512,'round');make(os.path.join(OUT,'icon-maskable-512.png'),512,'mask');make(os.path.join(OUT,'apple-touch-icon.png'),180,'full');make(os.path.join(OUT,'favicon-32.png'),32,'round');make(os.path.join(OUT,'badge-96.png'),96,'badge')
print('icons ok')
