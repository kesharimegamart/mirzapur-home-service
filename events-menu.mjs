import {menuMatches} from './team-desk.mjs?v=1';
import{escape as E,lines}from './events-model.mjs';
// Shared menu picker uses the existing public catering catalogue, not private costs.
export function mountMenuPicker(root,target,catalogue){
 if(!root||!catalogue?.items?.length)return;
 const items=catalogue.items.filter(x=>x.enabled!==false&&typeof x.name==='string'),groups=catalogue.groups||[];
 root.innerHTML='<details><summary>कैटरिंग मेन्यू से चुनें</summary><div class="grid"><label>आइटम खोजें<input type="search" data-menu-search placeholder="Paneer, दाल, मिठाई"></label><label>कैटेगरी<select data-menu-group><option value="">सभी</option>'+groups.map((g,i)=>'<option value="'+i+'">'+E(g)+'</option>').join('')+'</select></label></div><div class="checks" data-menu-list style="max-height:260px;overflow:auto"></div><p class="sub" data-menu-count></p><button type="button" class="secondary" data-menu-add>चुने हुए आइटम जोड़ें</button></details>';
 const selected=new Set();
 const find=root.querySelector('[data-menu-search]'),group=root.querySelector('[data-menu-group]'),list=root.querySelector('[data-menu-list]'),count=root.querySelector('[data-menu-count]');
 const repaint=()=>{const q=find.value.trim().toLowerCase();list.innerHTML=items.filter(x=>(!group.value||String(x.group)===group.value)&&menuMatches(x.name,q)).map(x=>'<label><input type="checkbox" data-name="'+E(x.name)+'" '+(selected.has(x.name)?'checked':'')+'>'+E(x.name)+'</label>').join('')||'<p>कोई आइटम नहीं मिला।</p>';count.textContent=selected.size+' आइटम चुने · '+[...selected].join(' • ')};
 find.oninput=group.onchange=repaint;list.onchange=e=>{if(e.target.checked)selected.add(e.target.dataset.name);else selected.delete(e.target.dataset.name);count.textContent=selected.size+' आइटम चुने · '+[...selected].join(' • ')};
 root.querySelector('[data-menu-add]').onclick=()=>{target.value=[...new Set([...lines(target.value),...selected])].join('\n');selected.clear();repaint();root.querySelector('details').open=false;target.dispatchEvent(new Event('input',{bubbles:true}))};repaint();
}
