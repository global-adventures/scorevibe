import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  try{
    const email=(req.query?.email||'').toLowerCase();
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:u }=await s.from('users').select('id').eq('email',email).maybeSingle();
    const uid=u?.id;
    const { data:tx }=await s.from('vibes_transactions').select('*').eq('user_id',uid).order('created_at',{ascending:false}).limit(50);
    res.status(200).json(tx||[]);
  }catch(e){res.status(500).json({error:e.message});}
}