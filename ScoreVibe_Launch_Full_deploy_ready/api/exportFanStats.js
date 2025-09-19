import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  try{
    if(req.query?.pw !== process.env.ADMIN_PASSWORD) return res.status(401).end('unauthorized');
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:acc }=await s.from('user_accuracy').select('user_id,accuracy_percent,exact_percent,total,correct,exact');
    const { data:users }=await s.from('users').select('id,email,username');
    const { data:ins }=await s.from('fan_insights').select('user_id'); const insCount={}; (ins||[]).forEach(x=>insCount[x.user_id]=(insCount[x.user_id]||0)+1);
    const { data:vts }=await s.from('fan_votes').select('insight_id'); const { data:insAll }=await s.from('fan_insights').select('id,user_id');
    const votesCount={}; (vts||[]).forEach(v=>{ const owner=insAll.find(i=>i.id===v.insight_id)?.user_id; if(owner){ votesCount[owner]=(votesCount[owner]||0)+1; }});
    const rows=[["Username","Email","Total Predictions","Accuracy %","Exact %","Exact Count","Insights Posted","Votes Received"]];
    for(const u of users||[]){
      const a=acc?.find(x=>x.user_id===u.id);
      rows.push([u.username||'',u.email||'',a?.total||0,a?.accuracy_percent||0,a?.exact_percent||0,a?.exact||0,insCount[u.id]||0,votesCount[u.id]||0]);
    }
    const csv=rows.map(r=>r.join(",")).join("\n");
    res.setHeader('Content-Type','text/csv'); res.setHeader('Content-Disposition','attachment; filename="fan_stats.csv"');
    res.status(200).send(csv);
  }catch(e){res.status(500).end('error');}
}