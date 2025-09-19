import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  try{
    const key=process.env.FOOTBALL_API_KEY; const season=process.env.FOOTBALL_SEASON||'2025';
    const headers={'x-apisports-key':key};
    async function call(u){const r=await fetch(u,{headers}); if(!r.ok) throw new Error('API '+r.status); const j=await r.json(); return j.response||[];}
    // Get last 50 finished across leagues
    const urls=[2,39,140,135].map(id=>`https://v3.football.api-sports.io/fixtures?league=${id}&season=${season}&last=50`);
    const lists=await Promise.all(urls.map(call));
    const finished = lists.flat().filter(f=>['FT','AET','PEN'].includes(f.fixture?.status?.short));
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    for(const f of finished){
      const row={ match_id:f.fixture.id, league: (f.league.id===2?'UCL':(f.league.id===39?'EPL':(f.league.id===140?'LALIGA':'SERIEA'))), home_score:f.goals.home, away_score:f.goals.away };
      await s.from('results').upsert(row, { onConflict:'match_id' });
    }
    res.status(200).json({ok:true, updated:finished.length});
  }catch(e){res.status(500).json({error:e.message});}
}