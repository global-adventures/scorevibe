export default async function handler(req,res){
  try{
    const key=process.env.FOOTBALL_API_KEY; const season=process.env.FOOTBALL_SEASON||'2025';
    if(!key) return res.status(500).json({error:'FOOTBALL_API_KEY not set'});
    const headers={'x-apisports-key':key};
    async function call(u){const r=await fetch(u,{headers}); if(!r.ok) throw new Error('API '+r.status); const j=await r.json(); return j.response||[];}
    const [uclLive,eplLive,laLive,saLive]=await Promise.all([
      call('https://v3.football.api-sports.io/fixtures?live=2'),
      call('https://v3.football.api-sports.io/fixtures?live=39'),
      call('https://v3.football.api-sports.io/fixtures?live=140'),
      call('https://v3.football.api-sports.io/fixtures?live=135')
    ]);
    let ucl=uclLive,epl=eplLive,laliga=laLive,seriea=saLive;
    if((ucl.length+epl.length+laliga.length+seriea.length)===0){
      [ucl,epl,laliga,seriea]=await Promise.all([
        call(`https://v3.football.api-sports.io/fixtures?league=2&season=${season}&next=20`),
        call(`https://v3.football.api-sports.io/fixtures?league=39&season=${season}&next=20`),
        call(`https://v3.football.api-sports.io/fixtures?league=140&season=${season}&next=20`),
        call(`https://v3.football.api-sports.io/fixtures?league=135&season=${season}&next=20`)
      ]);
    }
    res.status(200).json({ucl,epl,laliga,seriea});
  }catch(e){res.status(500).json({error:e.message});}
}