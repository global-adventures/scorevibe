import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  if(req.method!=='POST') return res.status(405).json({error:'POST only'});
  try{
    const { email, method, paypal_email, paypal_username, mobile_number, mobile_name }=req.body||{};
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:u }=await s.from('users').select('id').eq('email',email.toLowerCase()).maybeSingle(); if(!u?.id) return res.status(400).json({error:'user not found'});
    const row={ user_id:u.id, method, paypal_email, paypal_username, mobile_number, mobile_name };
    const { error }=await s.from('payout_contacts').upsert(row, { onConflict:'user_id' });
    if(error) throw error; res.status(200).json({ok:true});
  }catch(e){res.status(500).json({error:e.message});}
}