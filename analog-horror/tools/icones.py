# Ícones próprios no estilo da época (pixel art 32x32 e 16x16), desenhados em código.
# Substituem os ícones da Microsoft do Win2000 (que não podem ir pro site).
import os, sys, math
from PIL import Image, ImageDraw
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
K=(0,0,0,255); W=(255,255,255,255); G1=(192,192,192,255); G2=(128,128,128,255); G3=(64,64,64,255)
Y1=(255,232,128,255); Y2=(230,190,60,255); Y3=(150,110,20,255)
B1=(90,150,240,255); B2=(30,80,200,255); B3=(10,40,120,255)
R1=(240,80,60,255); GR=(40,170,70,255); CY=(60,200,220,255); BE=(230,222,196,255); BE2=(190,180,150,255)

def new(): return Image.new('RGBA',(32,32),(0,0,0,0))
def box(d,x0,y0,x1,y1,fill,line=K): d.rectangle([x0,y0,x1,y1],fill=fill,outline=line)
def bevel(d,x0,y0,x1,y1,face=G1):
    d.rectangle([x0,y0,x1,y1],fill=face,outline=K); d.line([x0+1,y0+1,x1-1,y0+1],fill=W); d.line([x0+1,y0+1,x0+1,y1-1],fill=W)
    d.line([x0+1,y1-1,x1-1,y1-1],fill=G2); d.line([x1-1,y0+1,x1-1,y1-1],fill=G2)

def folder(d, open_=False, dx=0, dy=0):
    d.polygon([(2+dx,8+dy),(11+dx,8+dy),(13+dx,10+dy),(29+dx,10+dy),(29+dx,27+dy),(2+dx,27+dy)],fill=Y2,outline=K)
    if open_:
        d.polygon([(5+dx,14+dy),(31+dx,14+dy),(27+dx,27+dy),(2+dx,27+dy)],fill=Y1,outline=K)
    else:
        d.rectangle([2+dx,12+dy,29+dx,27+dy],fill=Y1,outline=K); d.line([3+dx,13+dy,28+dx,13+dy],fill=(255,248,200,255))
def page(d,x0=7,y0=3,x1=24,y1=29,lines=True):
    d.polygon([(x0,y0),(x1-5,y0),(x1,y0+5),(x1,y1),(x0,y1)],fill=W,outline=K)
    d.polygon([(x1-5,y0),(x1-5,y0+5),(x1,y0+5)],fill=G1,outline=K)
    if lines:
        for y in range(y0+8,y1-2,3): d.line([x0+3,y,x1-3,y],fill=G2)
def monitor(d,dx=0,dy=0,s=1.0):
    bevel(d,3+dx,3+dy,26+dx,21+dy,BE); d.rectangle([6+dx,6+dy,23+dx,18+dy],fill=(20,90,120,255),outline=G3)
    d.line([7+dx,7+dy,12+dx,7+dy],fill=CY)
    d.rectangle([11+dx,22+dy,18+dx,24+dy],fill=BE2,outline=K); d.rectangle([6+dx,25+dy,23+dx,28+dy],fill=BE,outline=K)
def gear(d,cx,cy,r,col=G1):
    for i in range(8):
        a=i*math.pi/4; x=cx+math.cos(a)*r; y=cy+math.sin(a)*r; d.rectangle([x-2,y-2,x+2,y+2],fill=col,outline=K)
    d.ellipse([cx-r+1,cy-r+1,cx+r-1,cy+r-1],fill=col,outline=K); d.ellipse([cx-2,cy-2,cx+2,cy+2],fill=G3)
def globe(d,cx=16,cy=16,r=12):
    d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=B1,outline=K)
    d.polygon([(cx-6,cy-9),(cx+2,cy-10),(cx+1,cy-3),(cx-4,cy+1),(cx-8,cy-3)],fill=GR)
    d.polygon([(cx+3,cy+2),(cx+9,cy+1),(cx+7,cy+8),(cx+2,cy+7)],fill=GR)
    d.arc([cx-r,cy-r,cx+r,cy+r],200,320,fill=W)
def logo(d,s=32):
    # emblema neutro do computador fictício: losango de quatro cores (nada da Microsoft)
    c=s/2; r=s*0.42
    pts=[(c,c-r),(c+r,c),(c,c+r),(c-r,c)]
    d.polygon(pts,fill=G3,outline=K)
    q=[(c,c-r+2),(c+r-2,c),(c,c),(c-r+2,c)]
    d.polygon([(c,c-r+3),(c,c),(c-r+3,c)],fill=R1); d.polygon([(c,c-r+3),(c+r-3,c),(c,c)],fill=GR)
    d.polygon([(c-r+3,c),(c,c),(c,c+r-3)],fill=B2); d.polygon([(c,c),(c+r-3,c),(c,c+r-3)],fill=Y2)

def mk(name, fn):
    im=new(); d=ImageDraw.Draw(im); fn(d,im)
    im.save(os.path.join(OUT,f'{name}-32x32.png'))
    im.resize((16,16),Image.LANCZOS).save(os.path.join(OUT,f'{name}-16x16.png'))

I={}
I['folder']=lambda d,im: folder(d)
I['folder-open']=lambda d,im: folder(d,True)
I['document']=lambda d,im: page(d)
def mycomp(d,im):
    bevel(d,2,22,29,29,BE); d.rectangle([22,25,26,26],fill=GR); monitor(d,1,-2)
I['my-computer']=mycomp; I['computer']=mycomp
def mydocs(d,im):
    folder(d); page(d,10,4,22,20)
I['my-documents']=mydocs; I['my-documents-folder']=mydocs
def network(d,im):
    d.line([16,24,16,30],fill=K); d.line([6,30,26,30],fill=K)
    monitor(d,-2,-4); 
I['network']=network
def bin_(d,im,full=False):
    d.polygon([(7,8),(25,8),(23,29),(9,29)],fill=G1,outline=K)
    for x in (11,14,17,20): d.line([x,11,x+1 if x>15 else x,27],fill=G2)
    d.rectangle([5,5,27,8],fill=G1,outline=K)
    if full:
        d.polygon([(9,5),(15,1),(18,5)],fill=W,outline=K); d.polygon([(16,5),(24,2),(25,5)],fill=Y1,outline=K)
I['recycle-bin']=lambda d,im: bin_(d,im); I['recycle-bin-full']=lambda d,im: bin_(d,im,True)
I['internet-explorer']=lambda d,im: globe(d)
def hdd(d,im):
    bevel(d,2,10,29,22,G1); d.rectangle([5,17,24,19],fill=G2); d.rectangle([25,17,27,19],fill=GR,outline=K)
I['hard-disk-drive']=hdd
def notepad(d,im):
    page(d,6,6,25,30); d.rectangle([6,3,25,7],fill=B2,outline=K)
    for x in range(8,25,4): d.line([x,1,x,5],fill=G3)
I['notepad']=notepad
def paint(d,im):
    d.ellipse([3,8,28,28],fill=BE,outline=K); d.ellipse([18,20,23,25],fill=(0,0,0,0),outline=K)
    for (x,y,c) in [(8,13,R1),(13,11,Y2),(19,12,GR),(9,20,B2)]: d.ellipse([x-2,y-2,x+2,y+2],fill=c,outline=K)
    d.line([22,2,13,17],fill=Y3,width=3); d.line([13,17,11,20],fill=K,width=3)
I['paint']=paint
def calc(d,im):
    bevel(d,6,2,25,29,G1); d.rectangle([9,5,22,10],fill=(180,220,180,255),outline=K)
    for r in range(4):
        for c in range(3): d.rectangle([9+c*5,13+r*4,11+c*5,15+r*4],fill=G2 if c<2 else R1)
I['calculator']=calc
def cards(d,im):
    d.rectangle([4,6,20,28],fill=W,outline=K); d.rectangle([11,3,27,25],fill=W,outline=K)
    d.polygon([(19,9),(23,14),(19,19),(15,14)],fill=R1)
I['solitaire']=cards
def mine(d,im):
    d.ellipse([7,7,25,25],fill=K); 
    for a in range(0,360,45):
        x=16+math.cos(math.radians(a))*12; y=16+math.sin(math.radians(a))*12; d.line([16,16,x,y],fill=K,width=2)
    d.rectangle([11,11,14,14],fill=W)
I['minesweeper']=mine
def games(d,im):
    d.rectangle([5,18,27,28],fill=G1,outline=K); d.line([16,18,13,6],fill=K,width=3); d.ellipse([9,2,17,10],fill=R1,outline=K)
    d.ellipse([21,21,25,25],fill=R1,outline=K)
I['games']=games
def programs(d,im):
    folder(d); bevel(d,10,14,24,25,W); d.rectangle([11,15,23,17],fill=B2)
I['programs']=programs; I['programs-folder']=programs; I['start-menu-programs']=programs
def settings(d,im): gear(d,16,16,10)
I['settings']=settings; I['start-settings']=settings
def cpanel(d,im): folder(d); gear(d,17,20,6)
for n in ['control-panel','directory_control_panel-2','directory_control_panel-4','directory_control_panel_cool-2','directory_control_panel_cool-4']: I[n]=cpanel
def run(d,im):
    bevel(d,3,6,28,26,G1); d.rectangle([4,7,27,10],fill=B2); d.rectangle([7,14,24,20],fill=W,outline=K)
    d.polygon([(19,22),(28,22),(24,30)],fill=GR,outline=K)
I['run']=run
def shutdown(d,im):
    d.ellipse([5,5,27,27],fill=R1,outline=K); d.arc([10,10,22,22],300,240,fill=W,width=3); d.line([16,7,16,16],fill=W,width=3)
I['shutdown']=shutdown
def logoff(d,im):
    d.ellipse([4,8,14,18],fill=Y2,outline=K); d.ellipse([7,11,11,15],fill=(0,0,0,0),outline=K)
    d.rectangle([13,12,28,14],fill=Y2,outline=K); d.rectangle([22,14,24,18],fill=Y2,outline=K); d.rectangle([26,14,28,17],fill=Y2,outline=K)
I['logoff']=logoff
def help_(d,im):
    d.rectangle([5,4,26,28],fill=B2,outline=K); d.rectangle([8,6,24,26],fill=W,outline=K)
    d.arc([11,8,21,17],180,360,fill=B2,width=3); d.line([20,13,16,18],fill=B2,width=3); d.rectangle([15,21,17,23],fill=B2)
I['help']=help_
def find(d,im):
    page(d,4,3,20,27); d.ellipse([14,14,25,25],fill=(200,230,255,255),outline=K,width=2); d.line([24,24,30,30],fill=K,width=3)
I['find-file']=find
def speaker(d,im):
    d.polygon([(4,12),(10,12),(18,5),(18,27),(10,20),(4,20)],fill=G1,outline=K)
    d.arc([16,9,26,23],300,60,fill=K,width=2); d.arc([18,5,30,27],300,60,fill=K,width=2)
I['speaker']=speaker
for n,f in I.items(): mk(n,f)
# emblema da barra Iniciar (no lugar da bandeira do Windows)
for nm,s in [('windows-16x16-1bpp',16),('windows-22x22-8bpp',22),('windows-32x32-8bpp',32)]:
    im=Image.new('RGBA',(s,s),(0,0,0,0)); logo(ImageDraw.Draw(im),s); im.save(os.path.join(OUT,nm+'.png'))
im=new(); mycomp(ImageDraw.Draw(im),im); im.save(os.path.join(OUT,'computer.png'))
print(len(os.listdir(OUT)))
