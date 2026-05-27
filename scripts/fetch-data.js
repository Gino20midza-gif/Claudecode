// Main orchestrator — haalt data van alle 3 platforms en schrijft data/live.json
// Wordt aangeroepen door .github/workflows/sync.yml (en lokaal te draaien)

import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { fetchInstagram } from './platforms/instagram.js';
import { fetchFacebook } from './platforms/facebook.js';
import { fetchTikTok } from './platforms/tiktok.js';

const env = process.env;
const out = { generatedAt: new Date().toISOString(), platforms: {}, videos: [], errors: [] };

function tryRun(name, fn) {
    return fn().catch(err => {
        console.error(`[${name}] ${err.message}`);
        out.errors.push({ platform: name, message: err.message });
        return null;
    });
}

const [ig, fb, tt] = await Promise.all([
    tryRun('instagram', () => fetchInstagram(env)),
    tryRun('facebook', () => fetchFacebook(env)),
    tryRun('tiktok', () => fetchTikTok(env))
]);

if (ig) {
    out.platforms.instagram = ig.platform;
    out.videos.push(...ig.videos);
    out.igFormat = ig.igFormat;
}
if (fb) {
    out.platforms.facebook = fb.platform;
    out.videos.push(...fb.videos);
    out.fbReactions = fb.fbReactions;
}
if (tt) {
    out.platforms.tiktok = tt.platform;
    out.videos.push(...tt.videos);
    out.ttEngagement = tt.ttEngagement;
}

// Bewaar vorige snapshot voor change %
try {
    const prev = JSON.parse(await readFile('data/live.json', 'utf8'));
    for (const p of ['tiktok', 'instagram', 'facebook']) {
        if (out.platforms[p] && prev.platforms?.[p]) {
            const cur = out.platforms[p];
            const old = prev.platforms[p];
            if (old.followers > 0) cur.followersChange = parseFloat((((cur.followers - old.followers) / old.followers) * 100).toFixed(1));
            if (old.views > 0) cur.viewsChange = parseFloat((((cur.views - old.views) / old.views) * 100).toFixed(1));
            if (old.engagement > 0) cur.engagementChange = parseFloat((cur.engagement - old.engagement).toFixed(1));
        }
    }
} catch { /* eerste run, geen prev */ }

// Sorteer videos op datum
out.videos.sort((a, b) => new Date(b.date) - new Date(a.date));

// Timeline placeholder — full timeline vereist meer historische data dan API direct geeft
// Frontend kan dit zelf opbouwen door dagelijkse snapshots te vergelijken
out.timeline = null;

await mkdir('data', { recursive: true });
await writeFile('data/live.json', JSON.stringify(out, null, 2));

const platforms = Object.keys(out.platforms);
console.log(`✅ Synced ${platforms.length} platform(s): ${platforms.join(', ') || 'none'}`);
console.log(`   ${out.videos.length} videos, ${out.errors.length} errors`);
if (out.errors.length) console.log('   Errors:', out.errors);
process.exit(out.errors.length === 3 ? 1 : 0); // exit 1 alleen als ALLE 3 falen
