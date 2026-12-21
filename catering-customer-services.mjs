// Customer-visible services are an explicit allowlist, never the pricing lines.
// Quote calculation and the admin cost catalogue remain independent.
export function customerServices(q,state){
 const services=[];
 if(q.wait>q.women)services.push('Service Staff (Waiters) – '+(q.wait-q.women));
 if(q.women)services.push('Lady Waiters – '+q.women);
 if(q.cleaning)services.push('बर्तन सफाई स्टाफ – '+q.cleaning);
 const units=q.units||{};
 if(units.china)services.push('Crockery – '+units.china+' Guests');
 if(units.paper)services.push('Disposable Plates – '+units.paper+' Guests');
 if(units.chaat)services.push('Live Chaat Counter'+(units.chaat>1?' × '+units.chaat:''));
 if(units.tandoor)services.push('Live Tandoor Counter'+(units.tandoor>1?' × '+units.tandoor:''));
 if(units.buffet)services.push('Buffet Setup'+(units.buffet>1?' × '+units.buffet:''));
 if(state.plates==='own')services.push('बर्तन – आपके अपने');
 if(state.team==='own'&&['full','staff'].includes(state.mode))services.push('वेटर – आपके अपने');
 return services;
}
