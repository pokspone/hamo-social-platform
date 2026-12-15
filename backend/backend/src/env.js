import 'dotenv/config';
const required=['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_ANON_KEY','LIVEKIT_URL','LIVEKIT_API_KEY','LIVEKIT_API_SECRET'];
export function validateEnv(){const missing=required.filter(k=>!process.env[k]);if(missing.length)throw new Error(`Missing required environment variables: ${missing.join(', ')}`);}
export const env={port:Number(process.env.PORT||3000),nodeEnv:process.env.NODE_ENV||'development',frontendOrigin:process.env.FRONTEND_ORIGIN||'*',supabaseUrl:process.env.SUPABASE_URL,serviceRole:process.env.SUPABASE_SERVICE_ROLE_KEY,anonKey:process.env.SUPABASE_ANON_KEY,livekitUrl:process.env.LIVEKIT_URL,livekitKey:process.env.LIVEKIT_API_KEY,livekitSecret:process.env.LIVEKIT_API_SECRET};
