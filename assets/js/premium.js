/* Premium membership client. Supabase is loaded only when a learner opens the
   membership page or asks for protected content, so the public starter still
   works without the backend configured. Never put a Supabase secret key here. */
import {PREMIUM_CONFIG} from './premium-config.js';

const configured=()=>PREMIUM_CONFIG.enabled===true
  &&/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(PREMIUM_CONFIG.supabaseUrl||'')
  &&!!PREMIUM_CONFIG.publishableKey
  &&!String(PREMIUM_CONFIG.publishableKey).includes('YOUR_');
let clientPromise=null;

export const isPremiumConfigured=()=>configured();

async function client(){
  if(!configured())throw new Error('لم يتم ربط نظام العضوية بعد.');
  if(!clientPromise){
    clientPromise=import('https://esm.sh/@supabase/supabase-js@2').then(({createClient})=>createClient(
      PREMIUM_CONFIG.supabaseUrl,
      PREMIUM_CONFIG.publishableKey,
      {auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true}}
    ));
  }
  return clientPromise;
}

export async function requestPremiumLogin(email){
  const sb=await client();
  const returnTo=new URL(location.href);
  returnTo.hash='#/premium';
  const {error}=await sb.auth.signInWithOtp({
    email:String(email||'').trim(),
    options:{emailRedirectTo:returnTo.toString(),shouldCreateUser:true}
  });
  if(error)throw error;
}

export async function getMembershipState(){
  if(!configured())return {configured:false,user:null,member:false,membership:null};
  const sb=await client();
  const {data:{session},error:sessionError}=await sb.auth.getSession();
  if(sessionError)throw sessionError;
  if(!session||!session.user)return {configured:true,user:null,member:false,membership:null};
  const {data:{user},error:userError}=await sb.auth.getUser();
  if(userError)throw userError;
  if(!user)return {configured:true,user:null,member:false,membership:null};
  const {data,error}=await sb.from('premium_memberships')
    .select('plan,status,expires_at')
    .eq('user_id',user.id)
    .maybeSingle();
  if(error)throw error;
  const live=!!data&&data.status==='active'
    &&(!data.expires_at||new Date(data.expires_at).getTime()>Date.now());
  return {configured:true,user,member:live,membership:data||null};
}

export async function requirePremiumMember(){
  const state=await getMembershipState();
  if(!state.configured||!state.member){
    const error=new Error('يلزم اشتراك DeutschSahla Premium للوصول إلى هذا المحتوى.');
    error.code='PREMIUM_REQUIRED';
    throw error;
  }
  return state;
}

export async function downloadPremiumJSON(path){
  await requirePremiumMember();
  const sb=await client();
  const {data,error}=await sb.storage.from(PREMIUM_CONFIG.bucket).download(path);
  if(error)throw error;
  return JSON.parse(await data.text());
}

export async function premiumSignedUrl(path,expiresIn=900){
  await requirePremiumMember();
  const sb=await client();
  const {data,error}=await sb.storage.from(PREMIUM_CONFIG.bucket).createSignedUrl(path,expiresIn);
  if(error)throw error;
  return data.signedUrl;
}
