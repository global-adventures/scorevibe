import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  try{
    const email=(req.query?.email||'').toLowerCase(); if(!email) return res.status(200).json({qualified:false});
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const { data:u }=await s.from('users').select('id').eq('email',email).maybeSingle(); const uid=u?.id; if(!uid) return res.status(200).json({qualified:false});
    const now=new Date(); const prevMonthStart=new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()-1, 1)); const thisMonthStart=new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const { count:c1 }=await s.from('vibes_transactions').select('*',{count:'exact',head:true}).eq('user_id',uid).eq('reason','Weekly prize').gte('created_at',thisMonthStart.toISOString());
    const { count:c2 }=await s.from('vibes_transactions').select('*',{count:'exact',head:true}).eq('user_id',uid).eq('reason','Weekly prize').gte('created_at',prevMonthStart.toISOString()).lt('created_at',thisMonthStart.toISOString());
    res.status(200).json({qualified: (c1||0) + (c2||0) > 0 });
  }catch(e){res.status(200).json({qualified:false});}
}