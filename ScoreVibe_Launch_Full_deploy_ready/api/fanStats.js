import { createClient } from '@supabase/supabase-js';
function outcome(h,a){ if(h>a) return 'HOME'; if(h<a) return 'AWAY'; return 'DRAW'; }
export default async function handler(req,res){
  try{
    const email=(req.query?.email||'').toLowerCase();
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    let user=null;
    if(email){
      const { data:u }=await s.from('users').select('id').eq('email',email).maybeSingle(); const uid=u?.id;
      if(uid){
        const { data:ua }=await s.from('user_accuracy').select('*').eq('user_id',uid).maybeSingle();
        user = { accuracy_percent: ua?.accuracy_percent||0, exact_percent: ua?.exact_percent||0, correct: ua?.correct||0, exact: ua?.exact||0, total: ua?.total||0 };
      }
    }
    const { data:recent }=await s.from('predictions').select('match_id,predicted_home,predicted_away').order('created_at',{ascending:false}).limit(500);
    const order=[]; const agg={};
    for(const p of recent||[]){
      if(!(p.match_id in agg)){ agg[p.match_id]={home:0,draw:0,away:0}; order.push(p.match_id); }
      const o=outcome(p.predicted_home,p.predicted_away); agg[p.match_id][o.toLowerCase()]++;
    }
    const popular = order.slice(0,20).map(id=>({match_id:id, ...agg[id]}));
    const since=new Date(Date.now()-14*86400000).toISOString();
    const { data:trows }=await s.from('predictions').select('created_at').gte('created_at',since).order('created_at',{ascending:true});
    const byDay={}; for(const r of trows||[]){ const d=(new Date(r.created_at)).toISOString().slice(0,10); byDay[d]=(byDay[d]||0)+1; }
    const days=[...Array(14)].map((_,i)=>{const d=new Date(); d.setDate(d.getDate()-13+i); return d.toISOString().slice(0,10);});
    const max=Math.max(1,...Object.values(byDay)); const timing=days.map(d=>({day:d,count:byDay[d]||0,pct: Math.round(((byDay[d]||0)/max)*100)}));
    res.status(200).json({user, popular, timing});
  }catch(e){res.status(500).json({error:e.message});}
}