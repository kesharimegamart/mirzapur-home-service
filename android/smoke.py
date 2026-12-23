import xml.etree.ElementTree as ET
import subprocess as sp, re, time
def adb(*a): sp.check_call(['adb',*map(str,a)])
def page(name):
    time.sleep(2)
    adb('shell','uiautomator','dump','/sdcard/page.xml')
    adb('pull','/sdcard/page.xml','/tmp/'+name+'.xml')
    return ET.parse('/tmp/'+name+'.xml').findall('.//node')
def tap(n):
    x,y,x1,y1=map(int,re.findall(r'\d+',n.get('bounds')))
    adb('shell','input','tap',(x+x1)//2,(y+y1)//2)
def target(nodes,desc):
    return next(n for n in nodes if n.get('content-desc')==desc or n.get('text')==desc)
def contains(nodes,term):
    return any(term in (n.get('text') or '') for n in nodes)
nodes=page('customer')
assert contains(nodes,'Mirzapur')
tap(target(nodes,'मेन्यू'))
nodes=page('menu')
assert contains(nodes,'कैटरिंग मेन्यू')
tap(target(nodes,'अनुमान'))
nodes=page('estimates')
assert contains(nodes,'मेरे अनुमान')
tap(target(nodes,'प्रोफाइल'))
nodes=page('profile')
assert contains(nodes,'मेरा प्रोफाइल')
tap(target(nodes,'टीम लॉगिन'))
nodes=page('team')
assert contains(nodes,'टीम लॉगिन')
assert contains(nodes,'सुरक्षित लॉगिन')
# No production credentials or real booking writes in UI smoke test.
print('NATIVE CUSTOMER & TEAM LOGIN SMOKE PASSED')
