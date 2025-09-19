import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  if(req.method!=='POST') return res.status(405).json({error:'POST only'});
  try{
    const { email, match_id, league, predicted_home, predicted_away }=req.body||{};
    if(!email||!match_id||!league) return res.status(400).json({error:'missing fields'});
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:u }=await s.from('users').select('id').eq('email',email.toLowerCase()).maybeSingle();
    if(!u?.id) return res.status(400).json({error:'user not found'});
    const row={ user_id:u.id, league, match_id, predicted_home, predicted_away };
    const { error }=await s.from('predictions').upsert(row, { onConflict:'user_id,match_id' });
    if(error) throw error; res.status(200).json({ok:true});
  }catch(e){res.status(500).json({error:e.message});}
}