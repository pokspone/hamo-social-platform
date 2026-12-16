import {Router} from 'express';
import {db} from '../supabase.js';
import {requireAuth} from '../middleware/auth.js';
const r=Router();r.use(requireAuth);
r.get('/',async(req,res,next)=>{try{const [account,transactions]=await Promise.all([db.from('wallet_accounts').select('balance').eq('user_id',req.user.id).maybeSingle(),db.from('wallet_transactions').select('id,kind,amount,balance_after,description,created_at').eq('user_id',req.user.id).order('created_at',{ascending:false}).limit(50)]);if(account.error)throw account.error;if(transactions.error)throw transactions.error;res.json({balance:account.data?.balance||0,transactions:transactions.data||[]});}catch(e){next(e);}});
export default r;
