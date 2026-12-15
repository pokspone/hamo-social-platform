import {createClient} from '@supabase/supabase-js';
import {env} from './env.js';
export const db=createClient(env.supabaseUrl,env.serviceRole,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
export const authClient=createClient(env.supabaseUrl,env.anonKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
