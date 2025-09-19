import { createClient } from '@supabase/supabase-js';
export default async function handler(req,res){
  try{
    // Email sending left to your SMTP provider; here we just gather qualified users.
    const s=createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);
    const now=new Date(); const prev=new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()-1, 1)); const next=new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const { data:tx }=await s.from('vibes_transactions').select('user_id').gte('created_at',prev.toISOString()).lt('created_at',next.toISOString());
    const ids=[...new Set((tx||[]).map(t=>t.user_id))];
    const { data:users }=await s.from('users').select('id,email,username').in('id',ids);
    // Here you'd send emails via your SMTP credentials (EMAIL_* envs).
    res.status(200).json({ok:true,emails:(users||[]).map(u=>u.email)});
  }catch(e){res.status(500).json({error:e.message});}
}