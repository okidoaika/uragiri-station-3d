"""Build the effects locally. Pass the merged Kenney OGG directory as argv[1].
Needs Python, numpy, scipy and ffmpeg. Run from the repository root.
"""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy import signal

SR = 32000
ROOT = Path('docs/se')
bank = {}
rng = np.random.default_rng(204)

def source(key):
    if key not in bank:
        name, i = key.split(':')
        path = Path(sys.argv[1]) / f'{name}_{int(i):03d}.ogg'
        raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar',str(SR),'-f','f32le','-'])
        a = np.frombuffer(raw,np.float32)
        a = a[max(0,np.argmax(abs(a)>.024*max(abs(a)))-32):]
        bank[key] = a/max(abs(a))
    return bank[key]

def add(x,y,at,vol):
    n = int(at*SR)
    y = y[:len(x)-n]
    x[n:n+len(y)] += vol*y

def material(x,key,vol,speed=1,at=0):
    a = source(key)
    y = signal.resample(a,round(len(a)/speed))
    add(x,y,at,vol)

def air(x,vol,freq,length,at=0):
    # Friction / pressure release with a soft entry.
    t = np.arange(int(SR*length))/SR
    b,a = signal.iirpeak(freq,1.25,fs=SR)
    y = signal.lfilter(b,a,rng.normal(size=len(t)))
    add(x,y*np.sin(np.pi*t/length)**1.5,at,vol)

def ring(x,freq,vol,decay,at=0,slide=0):
    # A struck surface: quick inharmonic partials over a longer, detuned body.
    t = np.arange(int(SR*decay))/SR
    phase = 2*np.pi*freq*(t+.052*slide*(1-np.exp(-t/.052)))
    y = np.zeros_like(t)
    for ratio,weight,damp in [(1,.74,4),(1.004,.25,5),(2.008,.36,7),(3.012,.19,12),(5.3,.105,19)]:
        y += weight*np.sin(phase*ratio)*np.exp(-damp*t/decay)
    add(x,y*(1-np.exp(-t/.0023)),at,vol)

def shine(x,root,at,length,amount):
    # A single simultaneous bright glass impact, with two reflected glints.
    for ratio,amp in [(1,.88),(1.25,.64),(1.5,.62),(2,.41),(3,.19)]:
        ring(x,root*ratio,amount*amp,length,at,-.035)
    for i in range(2):
        ring(x,root*(3.995+i*.035),.12*amount,.24,at+.078+.092*i)
    air(x,.095*amount,6600,.18,at)

def mix(key,d,layers):
    x = np.zeros(round(SR*d))
    for args in layers:
        material(x,*args)
    if key=='tick': ring(x,1190,.39,.19,0,-.16)
    if key=='done':
        air(x,.21,4200,.13)
        shine(x,784,.012,.84,.54)
    if key=='stage': ring(x,820,.46,.42,.01,-.2); ring(x,1230,.26,.35,.01)
    if key=='fix': shine(x,659,.096,.65,.44); air(x,.27,1750,.17)
    if key=='win':
        air(x,.34,3150,.29)
        ring(x,196,.47,1.3,.07,-.1)
        shine(x,392,.067,1.53,.57)
        shine(x,784,.077,1.15,.48)
        ring(x,2352,.11,.83,.234)
    if key=='wrong':
        for start in (0,.114): ring(x,226,.49,.17,start,.47)
    if key=='lose':
        ring(x,142,.54,1.18,.05,.66); ring(x,208,.38,.94,.06,.63)
        air(x,.34,610,.45,.13)
    if key=='join': ring(x,880,.42,.29,.023,-.33)
    if key=='msg': ring(x,930,.43,.19,0,-.2)
    if key=='tone': ring(x,585,.56,.34); ring(x,1170,.21,.25)
    if key=='lock': ring(x,820,.42,.34); ring(x,1229,.19,.24)
    if key=='wipe': air(x,.63,3900,.18); air(x,.58,970,.14,.018)
    if key=='jet': air(x,.75,1200,.22); air(x,.48,360,.23)
    if key=='dress': air(x,.6,5200,.104)
    if key in ('step','soft'): air(x,.18,2400 if key=='step' else 1200,.104)
    if key=='vent': air(x,.57,2100,.24,.01)
    if key=='eject': air(x,.55,1040,.69,.1); ring(x,128,.35,.81,.14,1.35)
    if key=='skip': ring(x,418,.27,.32,.05)
    if key=='bell': ring(x,830,.35,.55); ring(x,1660,.12,.41)
    if key=='report':
        for at in (0,.22): ring(x,415,.4,.41,at,.27);ring(x,572,.31,.37,at,.21)
    if key=='meeting':
        for at in (0,.19): ring(x,682,.33,.4,at);ring(x,1010,.18,.34,at)
    if key=='alarm':
        for at in (0,.185): ring(x,488,.34,.215,at,.13);ring(x,515,.23,.185,at,.13)
    if key=='sab': ring(x,182,.44,.62,.035,1.15); air(x,.38,1100,.25)
    if key=='trigger': ring(x,375,.39,.31,.06,-.68); ring(x,751,.25,.32,.09)
    if key=='blocked': ring(x,280,.4,.37,.015,.55)
    if key in ('zap','strike','down'):
        air(x,.42,4200,.115)
        ring(x,103,.62,.49,.04,1.34)
        if key=='strike': ring(x,1050,.29,.34,.074,-.12)
        if key=='down': ring(x,214,.43,.84,.08,.95);air(x,.32,580,.58,.1)
    x = signal.sosfilt(signal.butter(2,75,fs=SR,btype='highpass',output='sos'),x)
    dry=x.copy()
    for delay,g in [(.037,.078),(.063,.054),(.091,.026)]:
        add(x,dry,delay,g)
    n = int(SR*min(d*.32,.13))
    x[-n:] *= np.linspace(1,0,n)**2
    # Match perceived transients across short and long cues.
    energy = np.sqrt(np.max(signal.fftconvolve(x*x,np.ones(2560)/2560,'same')))
    return .91*np.tanh(x*min(1.67/abs(x).max(),.232/energy))

# name, label, duration, in-game gain, layers (sample, gain, rate, offset)
sounds = [
('tick','小さな正解',.21,.50,[('tick:2',.32),('impactGlass_light:1',.26,1.26)]),
('stage','次の端末へ',.47,.82,[('toggle:3',.3),('impactGlass_light:3',.25,1.12,.02)]),
('done','タスク完了',.89,1,[('switch:5',.62,1.16),('impactGlass_light:3',.26,1.43,.063)]),
('fix','妨害を復旧',.82,.96,[('toggle:3',.52),('switch:4',.37,1.2,.09)]),
('win','勝利・コース達成',1.65,1,[('impactSoft_heavy:1',.51),('impactPlate_medium:2',.32,1.23,.04),('glass:2',.22,1.3,.09)]),
('wrong','入力ミス',.34,.72,[('impactSoft_medium:2',.63),('glitch:2',.26,.79,.112)]),
('lose','敗北',1.35,.88,[('impactMetal_heavy:1',.44,.72),('spaceEngineLow:1',.34,.89,.1)]),
('click','操作・決定',.15,.48,[('click:2',.6),('impactSoft_medium:1',.55,1.36),('switch:4',.29,1.21,.021)]),
('back','キャンセル',.215,.52,[('close:1',.29,.81),('click:3',.48,.83,.042),('impactSoft_medium:1',.52,.78,.04)]),
('join','仲間が入室',.36,.65,[('toggle:2',.29),('drop:3',.18,1.29,.036)]),
('dress','着替え',.3,.59,[('scratch:4',.33,.93),('switch:6',.48,1.06,.114),('impactSoft_medium:2',.38,.88,.12)]),
('msg','メッセージ',.23,.49,[('pluck:1',.44),('drop:2',.18,1.23,.018)]),
('wipe','フィルターを拭く',.21,.31,[('scratch:4',.12,.81),('footstep_carpet:1',.27,1.34)]),
('jet','操舵の噴射',.26,.45,[('thrusterFire:2',.26,1.25),('click:2',.26)]),
('lock','水平を保持',.37,.62,[('toggle:2',.35),('switch:4',.25,1.17,.029)]),
('tone','記憶パネル',.37,.65,[('pluck:2',.24),('tick:1',.22)]),
('step','足音・金属床',.245,.24,[('footstep_concrete:2',.66),('impactSoft_medium:2',.48,1.21,.015)]),
('soft','足音・居住区',.22,.21,[('footstep_carpet:1',.54),('impactSoft_medium:1',.42,1.04,.019)]),
('vent','ベント開閉',.41,.66,[('impactMetal_light:3',.27),('doorClose:2',.25,1.38,.069),('impactTin_medium:0',.32,.81,.129)]),
('trigger','妨害を発動',.49,.79,[('switch:3',.53),('glitch:2',.27,1,.046)]),
('sab','妨害発生',.76,.9,[('doorClose:0',.29),('glitch:2',.36,.84,.048),('computerNoise:2',.23,.82,.13)]),
('alarm','妨害継続中',.45,.47,[('glitch:1',.16),('forceField:2',.12,1.2,.19)]),
('blocked','妨害を解除された',.48,.68,[('close:1',.21,.79),('impactWood_light:2',.39,.78,.074)]),
('strike','襲撃を決める',.53,.94,[('impactPunch_heavy:2',.55),('impactMetal_light:3',.45,1.13,.035)]),
('down','襲撃を受ける',.98,1,[('impactPunch_heavy:2',.61),('explosionCrunch:2',.38,.93,.015)]),
('zap','近くの襲撃',.53,.84,[('impactPunch_heavy:2',.45),('explosionCrunch:2',.31,.77,.021)]),
('report','通報',.77,.9,[('impactPlate_heavy:2',.48),('glitch:2',.2,.92,.2)]),
('meeting','緊急招集',.71,.85,[('switch:3',.44),('impactBell_heavy:2',.2,1.34,.025)]),
('bell','投票開始',.62,.71,[('switch:5',.31),('glass:4',.21,1.13,.02)]),
('vote','投票確定',.22,.57,[('click:3',.44),('impactWood_light:2',.62,.78,.008),('switch:4',.31,.86,.029)]),
('skip','追放なし',.44,.65,[('switch:4',.45),('impactSoft_medium:2',.42,.87,.048)]),
('eject','追放',1.1,.82,[('doorOpen:1',.25,.71),('spaceEngineSmall:1',.27,1.16,.071)])]

def encode(name,x):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-i','-','-b:a','128k',str(ROOT/name)],input=np.concatenate(x).astype('<f4').tobytes(),check=True)

index={}
atlas=[np.zeros(3200)]
demo=[]
for key,title,d,gain,layers in sounds:
    x=mix(key,d,layers)
    index[key]=[round(sum(map(len,atlas))/SR,4),d,title,gain,round(sum(map(len,demo))/SR,4)]
    atlas.extend([x,np.zeros(3200)])
    demo.extend([x*gain,np.zeros(10560)])
encode('kit.mp3',atlas)
encode('demo.mp3',demo)
(ROOT/'index.js').write_text('const cues={\n'+',\n'.join(' '+k+':'+json.dumps(v,ensure_ascii=False) for k,v in index.items())+'\n};\n')
