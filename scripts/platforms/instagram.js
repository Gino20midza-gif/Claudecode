// Instagram Graph API module
// Vereist: Business/Creator account gekoppeld aan Facebook Page,
// long-lived Page Access Token, en Instagram Business Account ID
//
// Env vars:
//   META_ACCESS_TOKEN  - long-lived Page Access Token
//   META_IG_USER_ID    - Instagram Business Account ID (numeric)

const GRAPH = 'https://graph.facebook.com/v21.0';

async function gget(path, token) {
    const sep = path.includes('?') ? '&' : '?';
    const url = `${GRAPH}${path}${sep}access_token=${token}`;
    const res = await fetch(url);
    const json = await res.json();
    if (json.error) throw new Error(`Instagram API: ${json.error.message}`);
    return json;
}

export async function fetchInstagram(env) {
    const token = env.META_ACCESS_TOKEN;
    const igId = env.META_IG_USER_ID;
    if (!token || !igId) {
        console.warn('[instagram] Missing META_ACCESS_TOKEN or META_IG_USER_ID — skipping');
        return null;
    }

    // Account-level metrics
    const account = await gget(`/${igId}?fields=followers_count,media_count,name,username`, token);

    const since = Math.floor((Date.now() - 30 * 86400 * 1000) / 1000);
    const until = Math.floor(Date.now() / 1000);

    // Insights met period=day, dan optellen
    const metricsList = ['reach', 'profile_views'];
    const insights = {};
    for (const metric of metricsList) {
        try {
            const r = await gget(`/${igId}/insights?metric=${metric}&period=day&since=${since}&until=${until}&metric_type=total_value`, token);
            insights[metric] = r.data?.[0]?.total_value?.value || 0;
        } catch (e) {
            console.warn(`[instagram] insight ${metric} failed: ${e.message}`);
            insights[metric] = 0;
        }
    }

    // Recente media (laatste 50)
    const media = await gget(`/${igId}/media?fields=id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count&limit=50`, token);
    const items = media.data || [];

    // Per-media insights
    const videos = [];
    let totalLikes = 0, totalComments = 0, totalSaves = 0, totalViews = 0;
    const reels = { count: 0, views: 0, engagement: 0 };
    const posts = { count: 0, views: 0, engagement: 0 };

    for (const m of items.slice(0, 30)) {
        let views = 0, saves = 0;
        try {
            const metricSet = m.media_product_type === 'REELS' ? 'views,likes,comments,shares,saved' : 'impressions,reach,saved';
            const ins = await gget(`/${m.id}/insights?metric=${metricSet}`, token);
            const map = Object.fromEntries((ins.data || []).map(d => [d.name, d.values?.[0]?.value || 0]));
            views = map.views || map.impressions || 0;
            saves = map.saved || 0;
        } catch (e) { /* media insights kan falen voor oude posts */ }

        const likes = m.like_count || 0;
        const comments = m.comments_count || 0;
        totalLikes += likes;
        totalComments += comments;
        totalSaves += saves;
        totalViews += views;

        const isReel = m.media_product_type === 'REELS';
        const eng = views > 0 ? ((likes + comments + saves) / views * 100) : 0;
        if (isReel) { reels.count++; reels.views += views; reels.engagement += eng; }
        else { posts.count++; posts.views += views; }

        if (m.media_type === 'VIDEO' || isReel) {
            videos.push({
                id: `ig_${m.id}`,
                title: (m.caption || '').split('\n')[0].slice(0, 80) || '(geen beschrijving)',
                platform: 'instagram',
                date: m.timestamp.split('T')[0],
                views,
                likes,
                comments,
                shares: 0,
                engagement: parseFloat(eng.toFixed(1)),
                url: m.permalink
            });
        }
    }

    if (reels.count) reels.engagement = parseFloat((reels.engagement / reels.count).toFixed(1));
    if (posts.count) posts.engagement = parseFloat(((totalLikes + totalComments) / Math.max(posts.views, 1) * 100).toFixed(1));

    const engagementPct = totalViews > 0 ? parseFloat(((totalLikes + totalComments + totalSaves) / totalViews * 100).toFixed(1)) : 0;

    return {
        platform: {
            followers: account.followers_count || 0,
            views: totalViews,
            likes: totalLikes,
            reach: insights.reach || 0,
            profileVisits: insights.profile_views || 0,
            saves: totalSaves,
            engagement: engagementPct,
            // Change-percentages alleen mogelijk met historische data — laat op 0 staan
            followersChange: 0, viewsChange: 0, reachChange: 0,
            profileVisitsChange: 0, savesChange: 0, engagementChange: 0
        },
        videos,
        igFormat: { reels, posts }
    };
}
