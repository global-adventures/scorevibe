import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  try{
    const email=(req.query?.email||'').toLowerCase();
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:u }=await s.from('users').select('id,email,username,vibes_balance,referral_code').eq('email',email).maybeSingle();
    if(!u) return res.status(404).json({error:'not found'});
    const { count:refs }=await s.from('referrals').select('*',{count:'exact',head:true}).eq('referrer_id',u.id);
    res.status(200).json({...u,referrals_count:(refs||0)});
  }catch(e){res.status(500).json({error:e.message});}
}