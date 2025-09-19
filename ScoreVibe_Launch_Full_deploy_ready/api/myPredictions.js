import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  try{
    const email=(req.query?.email||'').toLowerCase(); if(!email) return res.status(400).json({error:'email required'});
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:u }=await s.from('users').select('id').eq('email',email).maybeSingle(); const uid=u?.id;
    const { data:preds }=await s.from('predictions').select('*').eq('user_id',uid).order('created_at',{ascending:false}).limit(100);
    const ids=(preds||[]).map(p=>p.match_id);
    let map={}; if(ids.length){ const { data:results }=await s.from('results').select('match_id,home_score,away_score').in('match_id',ids); (results||[]).forEach(r=>map[r.match_id]=r); }
    const calc=(p)=>{const r=map[p.match_id]; if(!r) return 0; if(p.predicted_home===r.home_score && p.predicted_away===r.away_score) return 3; const s1=Math.sign(p.predicted_home-p.predicted_away), s2=Math.sign(r.home_score-r.away_score); return s1===s2?1:0;};
    res.status(200).json((preds||[]).map(p=>({...p,points:calc(p)})));
  }catch(e){res.status(500).json({error:e.message});}
}