import { Router } from 'express';
import { db } from '../supabase.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('owner', 'admin'));

// Read-only overview. Every count is calculated from the database; no demo values.
router.get('/overview', async (_req, res, next) => {
  try {
    const [users, rooms, wallets] = await Promise.all([
      db.from('profiles').select('id', { count: 'exact', head: true }),
      db.from('rooms').select('id', { count: 'exact', head: true }).eq('is_active', true),
      db.from('wallet_accounts').select('balance')
    ]);
    if (users.error) throw users.error;
    if (rooms.error) throw rooms.error;
    if (wallets.error) throw wallets.error;
    const diamonds = (wallets.data || []).reduce((sum, row) => sum + Number(row.balance || 0), 0);
    res.json({
      overview: {
        users: users.count ?? 0,
        rooms: rooms.count ?? 0,
        diamonds,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) { next(error); }
});

export default router;
