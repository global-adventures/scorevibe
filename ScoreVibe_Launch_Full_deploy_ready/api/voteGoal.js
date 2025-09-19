import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  if(req.method!=='POST') return res.status(405).json({error:'POST only'});
  try{
    const { email, goal }=req.body||{}; if(!email||!goal) return res.status(400).json({error:'missing'});
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:u }=await s.from('users').select('id').eq('email',email.toLowerCase()).maybeSingle();
    if(!u?.id) return res.status(400).json({error:'user not found'});
    const week=new Date(); week.setUTCDate(week.getUTCDate() - week.getUTCDay()); week.setUTCHours(0,0,0,0);
    const row={ user_id:u.id, week_start:week.toISOString().slice(0,10), video_index:goal };
    const { error }=await s.from('goal_votes').upsert(row, { onConflict:'user_id,week_start' });
    if(error) throw error; res.status(200).json({ok:true});
  }catch(e){res.status(500).json({error:e.message});}
}