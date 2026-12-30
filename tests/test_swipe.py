import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "app"))
import swipe as s
def pad(res=40,semi=False):
    got=[];p=s.Swipe.__new__(s.Swipe);r,w=os.pipe();os.set_blocking(r,False);p.fd=r;p.action=got.append;p.need=res*s.TRAVEL_MM;p.slot,p.pos,p.start,p.armed,p.single=0,{},{},False,[None,None]
    def send(*ev): os.write(w,b''.join(s.EVENT.pack(0,0,*e) for e in ev)+s.EVENT.pack(0,0,0,0,0));assert p.read()
    return got,send
def fingers(send,n,dx,dy,steps=20,semi=False):
    ev=[];m=min(n,2) if semi else n
    for i in range(m): ev+=[(3,s.SLOT,i),(3,s.TRACK,100+i),(3,s.MT_X,1000+i*400),(3,s.MT_Y,1500)]
    send(*ev,(1,{1:0x145,2:0x14d,3:s.THREE,4:s.FOUR}[n],1))
    for k in range(1,steps+1):
        ev=[]
        for i in range(m): ev+=[(3,s.SLOT,i),(3,s.MT_X,1000+i*400+dx*k//steps),(3,s.MT_Y,1500+dy*k//steps)]
        send(*ev)
    send(*[e for i in range(m) for e in ((3,s.SLOT,i),(3,s.TRACK,-1))],(1,{1:0x145,2:0x14d,3:s.THREE,4:s.FOUR}[n],0))
g,send=pad()
for name,a,want in (('3 down',(3,20,900),['down']),('3 up',(3,-30,-900),['up']),('2 down (scroll)',(2,0,900),[]),('4 down',(4,0,900),[]),('3 sideways',(3,900,100),[]),('3 small',(3,0,200),[]),('3 long down',(3,0,2400),['down'])):
    g.clear();fingers(send,*a);print('ok ' if g==want else 'BAD',name,g)
g.clear();fingers(send,3,0,900,semi=True);print('ok ' if g==['down'] else 'BAD','older touchpad reporting two fingers',g)
