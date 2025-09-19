import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  try{
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    // Award +10 Vibes to users with >=5 exact in the past 7 days
    const since=new Date(Date.now()-7*86400000).toISOString();
    const { data:preds }=await s.from('predictions').select('user_id,match_id,predicted_home,predicted_away,created_at').gte('created_at',since);
    const { data:resu }=await s.from('results').select('match_id,home_score,away_score');
    const map={}; (resu||[]).forEach(r=>map[r.match_id]=r);
    const exactCounts={};
    for(const p of preds||[]){
      const r=map[p.match_id]; if(!r) continue;
      if(p.predicted_home===r.home_score && p.predicted_away===r.away_score){
        exactCounts[p.user_id]=(exactCounts[p.user_id]||0)+1;
      }
    }
    const winners=Object.entries(exactCounts).filter(([k,v])=>v>=5).map(([k])=>k);
    for(const uid of winners){
      await s.from('vibes_transactions').insert({user_id:uid,amount:10,reason:'Perfect 5 bonus'});
    }
    res.status(200).json({ok:true,winners:winners.length});
  }catch(e){res.status(500).json({error:e.message});}
}