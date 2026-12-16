# 대장간 배경음 만들기: 모루 망치 리듬 + 긴 울림(잔향) + 쇠 고유음 + 낮은 F 화음 + 작은 화덕 소리.
# 끊김 없이 반복되도록 같은 구간을 3번 이어 그린 뒤 가운데를 잘라 쓴다.
# 사용법 (프로젝트 폴더에서):  python scripts/make-forge-bgm.py   → artwork/sfx/forge.wav
#   그다음 ffmpeg -i artwork/sfx/forge.wav -af "loudnorm=I=-21:TP=-1.5:LRA=11" -b:a 128k public/assets/bgm/forge.mp3
# 필요: Python 3 + numpy + scipy
# 재료 (모두 CC0, OpenGameArt): artwork/sfx/anvil_heavy.wav = "Blacksmith's Hammer", anvil_light.wav = themightyglider "Hammer on Anvil"
# 고칠 만한 값: bpm(빠르기), hits(두드리는 자리·세기), 잔향 길이(2.8초·0.75), rir 의 감쇠(d), pad·fire 크기
import os, numpy as np, scipy.io.wavfile as w
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
from scipy.signal import fftconvolve, butter, sosfilt, resample
sr=44100; rng=np.random.default_rng(7)
def load(p):
    s,x=w.read(p); x=x.astype(np.float32); return x/np.abs(x).max()
heavy=load(os.path.join(ROOT,'artwork/sfx/anvil_heavy.wav'))
tri=load(os.path.join(ROOT,'artwork/sfx/anvil_light.wav')); light=tri[int(.38*sr):int(.66*sr)]  # 세 번 중 두 번째 탁
light*=np.minimum(1,np.arange(len(light))/50)
def pitch(x,k): return resample(x,int(len(x)/k)).astype(np.float32)
bpm=84; beat=60/bpm; bar=8*beat; bars=4; L=int(bars*bar*sr)
hits=[]
for b in range(bars):
    o=b*bar
    if b<3:
        hits+= [(o+0,heavy,1.0,1.00),(o+0.75*beat,heavy,.55,1.03),(o+2*beat,heavy,.85,.98),
                (o+4*beat,heavy,1.0,1.00),(o+4.75*beat,heavy,.55,1.03),(o+6*beat,light,.35,1.0),(o+6.5*beat,light,.3,.97)]
    else:  # 마지막 마디는 숨 고르기: 한 번만 깡
        hits+= [(o+0,heavy,.9,.99),(o+4*beat,light,.3,1.0)]
dry=np.zeros(3*L+sr*4,np.float32)
for rep in range(3):
    for t,s,g,k in hits:
        s2=pitch(s,k*(1+rng.normal(0,.006)))*g*(1+rng.normal(0,.04))
        i=int((rep*L/sr+t)*sr); dry[i:i+len(s2)]+=s2
# 쇠 울림: 2.8초 잔향 (지수 감쇠 노이즈, 높은 쪽은 빨리 줄게)
n=int(2.8*sr); t=np.arange(n)/sr
ir=rng.normal(0,1,n).astype(np.float32)*np.exp(-t/0.75)
ir=sosfilt(butter(2,[200,5000],'band',fs=sr,output='sos'),ir); ir/=np.abs(ir).sum()**.5*8
wet=fftconvolve(dry,ir)[:len(dry)]
# 모루 고유음(약 690Hz)이 길게 남는 느낌: 좁은 대역만 한 번 더 울림
tr=np.arange(int(2.2*sr))/sr
rir=sum(a*np.sin(2*np.pi*f*tr)*np.exp(-tr/d) for f,a,d in [(690,1,.9),(940,.6,.7),(1160,.4,.55),(1856,.25,.4)]).astype(np.float32)
rir/=np.abs(rir).sum()/40
ring=fftconvolve(dry,rir)[:len(dry)]
ring/=np.abs(ring).max(); wet/=np.abs(wet).max()
mix=dry*.5+wet*.45+ring*.55
# 낮은 화음 (F2·C3·F3), 천천히 숨쉬듯
tt=np.arange(len(mix))/sr
pad=sum(a*np.sin(2*np.pi*f*tt) for f,a in [(87.31,.5),(130.81,.32),(174.61,.22),(261.63,.08)])
pad*= (0.75+0.25*np.sin(2*np.pi*tt/(bars*bar)))   # 한 바퀴에 한 번 커졌다 작아짐 → 반복 지점이 맞음
pad=sosfilt(butter(2,900,'low',fs=sr,output='sos'),pad)
# 화덕 소리: 아주 작은 저역 잡음
fire=sosfilt(butter(2,[80,600],'band',fs=sr,output='sos'),rng.normal(0,1,len(mix))).astype(np.float32)
fire*=0.5+0.5*np.abs(sosfilt(butter(1,3,'low',fs=sr,output='sos'),rng.normal(0,1,len(mix))))*4
out=mix/np.abs(mix).max()*.8 + pad*.10 + fire*.012
seg=out[L:2*L]; seg/=np.abs(seg).max()/.89
w.write(os.path.join(ROOT,'artwork/sfx/forge.wav'),sr,np.stack([seg,seg],1).astype(np.float32))
print('loop seconds',L/sr)
