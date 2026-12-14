'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createClient } = require('@supabase/supabase-js');

const app = express();

const PORT = process.env.PORT || 3000;

app.use(helmet());

app.use(cors({
    origin: process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(',')
        : false,
    credentials: true
}));

app.use(express.json({ limit: '1mb' }));

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: 'draft-8',
    legacyHeaders: false
}));

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

const supabase = supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

// =====================================
// HEALTH CHECK
// =====================================

app.get('/', (req, res) => {
    res.json({
        success: true,
        application: 'HAMO SOCIAL PLATFORM',
        version: '1.0.0',
        status: 'running'
    });
});

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        server: 'online',
        database: supabase ? 'configured' : 'not_configured',
        timestamp: new Date().toISOString()
    });
});

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

async function authenticate(req, res, next) {
    try {
        if (!supabase) {
            return res.status(503).json({
                success: false,
                message: 'Database configuration missing'
            });
        }

        const authorization = req.headers.authorization;

        if (!authorization ||
            !authorization.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required'
            });
        }

        const token = authorization.substring(7);

        const { data, error } =
            await supabase.auth.getUser(token);

        if (error || !data.user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired session'
            });
        }

        req.user = data.user;

        next();

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Authentication failed'
        });
    }
}

// =====================================
// PROFILE
// =====================================

app.get('/api/profile/me', authenticate, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', req.user.id)
            .single();

        if (error) {
            return res.status(404).json({
                success: false,
                message: 'Profile not found'
            });
        }

        res.json({
            success: true,
            profile: data
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Could not load profile'
        });
    }
});

// =====================================
// ROOMS
// =====================================

app.get('/api/rooms', authenticate, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('rooms')
            .select('*')
            .eq('is_active', true)
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) throw error;

        res.json({
            success: true,
            rooms: data
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Could not load rooms'
        });
    }
});

// =====================================
// GIFTS
// =====================================

app.get('/api/gifts', authenticate, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('gifts')
            .select('*')
            .eq('is_active', true)
            .order('diamond_price');

        if (error) throw error;

        res.json({
            success: true,
            gifts: data
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Could not load gifts'
        });
    }
});

// =====================================
// WALLET
// =====================================

app.get('/api/wallet', authenticate, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('wallet_accounts')
            .select('coins, diamonds')
            .eq('user_id', req.user.id)
            .single();

        if (error) throw error;

        res.json({
            success: true,
            wallet: data
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Could not load wallet'
        });
    }
});

// =====================================
// ERROR HANDLING
// =====================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found'
    });
});

app.use((error, req, res, next) => {
    res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, '0.0.0.0', () => {
    console.log(
        `HAMO SOCIAL PLATFORM running on port ${PORT}`
    );
});
