import { createClient } from '@supabase/supabase-js';
const POOL=50; const SHARES=[0.40,0.25,0.15,0.12,0.08];
export default async function handler(req,res){
  try{
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:rows }=await s.from('leaderboard_points').select('*');
    const leagues=['UCL','EPL','LALIGA','SERIEA']; let grants=0;
    for(const lg of leagues){
      const list=(rows||[]).filter(r=>r.league===lg).sort((a,b)=>b.total_points-a.total_points);
      let i=0,pos=1;
      while(i<list.length && pos<=5){
        const pts=list[i].total_points; let j=i; while(j<list.length && list[j].total_points===pts) j++;
        const group=list.slice(i,j); const size=group.length; let combined=0;
        for(let k=pos;k<pos+size && k<=5;k++){combined+=SHARES[k-1]*POOL;}
        const each=size?(combined/size):0; for(const r of group){await s.from('vibes_transactions').insert({user_id:r.user_id||null,amount:Math.round(each),reason:'Weekly prize'}); grants++;}
        pos+=size; i=j;
      }
    }
    res.status(200).json({ok:true,grants});
  }catch(e){res.status(500).json({error:e.message});}
}