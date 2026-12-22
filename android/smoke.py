import xml.etree.ElementTree as ET, subprocess as sp,re,time
def adb(*args):
    sp.check_call(['adb',*map(str,args)])
def screen(name):
    time.sleep(2)
    adb('shell','uiautomator','dump','/sdcard/page.xml')
    adb('pull','/sdcard/page.xml','/tmp/'+name+'.xml')
    return ET.parse('/tmp/'+name+'.xml').findall('.//node')
def tap(node):
    x,y,a,b=map(int,re.findall(r'\d+',node.get('bounds')))
    adb('shell','input','tap',(x+a)//2,(y+b)//2)
def read(nodes):
    print([n.get('text')[:55] for n in nodes if n.get('text')][:16],flush=True)
nodes=ET.parse('/tmp/home.xml').findall('.//node')
read(nodes)
tap(next(n for n in nodes if 'मेरी जगह' in n.get('text')))
nodes=screen('details')
read(nodes)
fields=[n for n in nodes if n.get('class')=='android.widget.EditText']
assert len(fields)==4
for n,t in zip(fields,['TestHall','','Demo','9876543210']):
    if not t: continue
    tap(n)
    time.sleep(.7)
    adb('shell','input','text',t)
    time.sleep(.4)
    if b'mInputShown=true' in sp.check_output(['adb','shell','dumpsys','input_method']): adb('shell','input','keyevent',4)
    time.sleep(.5)
nodes=screen('form')
read(nodes)
tap(next(n for n in nodes if 'आगे' in n.get('text')))
nodes=screen('menu')
read(nodes)
tap(next(n for n in nodes if n.get('class')=='android.widget.CheckBox'))
tap(next(n for n in nodes if 'अनुमान देखें' in n.get('text')))
nodes=screen('quote')
read(nodes)
assert any('आपका अनुमान' in n.get('text') for n in nodes)
print('NATIVE TEST PASSED')
