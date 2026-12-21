// Pure login identity and access decisions; database rules remain authoritative.
export const phoneEmail=mobile=>mobile+'@agent.mhs.invalid';
export function loginIdentity(value){
 const identity=String(value||'').trim().toLowerCase();
 const phone=identity.replace(/[\s()-]/g,'').replace(/^\+91(?=[6-9]\d{9}$)/,'');
 return /^[6-9]\d{9}$/.test(phone)?phoneEmail(phone):identity;
}
export function loginRole(admin,member,email){
 if(admin?.active===true)return {owner:true,member:null};
 if(member?.active===true&&['manager','staff'].includes(member.role)&&member.email===email)return {owner:false,member};
 return null;
}
