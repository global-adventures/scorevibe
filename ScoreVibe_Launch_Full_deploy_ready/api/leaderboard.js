import { createClient } from '@supabase/supabase-js';
const POOL=50; const SHARES=[0.40,0.25,0.15,0.12,0.08];
export default async function handler(req,res){
  try{
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data, error } = await s.from('leaderboard_points').select('*').order('league',{ascending:true}).order('total_points',{ascending:false}).limit(500);
    if(error) throw error;
    const leagues=['UCL','EPL','LALIGA','SERIEA']; const enriched=[];
    for(const lg of leagues){
      const rows=(data||[]).filter(r=>r.league===lg); if(!rows.length) continue;
      let i=0,pos=1;
      while(i<rows.length && pos<=5){
        const pts=rows[i].total_points; let j=i; while(j<rows.length && rows[j].total_points===pts) j++;
        const group=rows.slice(i,j); const size=group.length; let combined=0;
        for(let k=pos;k<pos+size && k<=5;k++){combined+=SHARES[k-1]*POOL;}
        const each=size?(combined/size):0; group.forEach(r=>enriched.push({...r,prize_estimate:each}));
        pos+=size; i=j;
      }
      rows.slice(i).forEach(r=>enriched.push({...r,prize_estimate:0}));
    }
    res.status(200).json(enriched);
  }catch(e){res.status(500).json({error:e.message});}
}