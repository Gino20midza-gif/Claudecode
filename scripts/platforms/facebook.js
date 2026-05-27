// Facebook Page Insights module
// Vereist: Facebook Page, Page Access Token (long-lived)
//
// Env vars:
//   META_ACCESS_TOKEN  - long-lived Page Access Token
//   META_PAGE_ID       - Facebook Page ID (numeric)

const GRAPH = 'https://graph.facebook.com/v21.0';

async function gget(path, token) {
    const sep = path.includes('?') ? '&' : '?';
    const url = `${GRAPH}${path}${sep}access_token=${token}`;
    const res = await fetch(url);
    const json = await res.json();
    if (json.error) throw new Error(`Facebook API: ${json.error.message}`);
    return json;
}

export async function fetchFacebook(env) {
    const token = env.META_ACCESS_TOKEN;
    const pageId = env.META_PAGE_ID;
    if (!token || !pageId) {
        console.warn('[facebook] Missing META_ACCESS_TOKEN or META_PAGE_ID — skipping');
        return null;
    }

    const page = await gget(`/${pageId}?fields=fan_count,name`, token);

    const since = Math.floor((Date.now() - 30 * 86400 * 1000) / 1000);
    const until = Math.floor(Date.now() / 1000);

    const metrics = ['page_impressions', 'page_post_engagements', 'page_video_views', 'page_actions_post_reactions_total'];
    const insights = {};
    try {
        const r = await gget(`/${pageId}/insights?metric=${metrics.join(',')}&period=days_28&since=${since}&until=${until}`, token);
        for (const m of (r.data || [])) {
            const vals = m.values || [];
            insights[m.name] = vals.reduce((s, v) => s + (typeof v.value === 'number' ? v.value : 0), 0);
        }
    } catch (e) {
        console.warn(`[facebook] page insights failed: ${e.message}`);
    }

    // Recente posts
    const posts = await gget(`/${pageId}/posts?fields=id,message,created_time,permalink_url,attachments{media_type},reactions.summary(true),comments.summary(true),shares&limit=50`, token);

    const videos = [];
    const reactionTotals = { like: 0, love: 0, wow: 0, haha: 0, sad: 0, angry: 0 };

    for (const p of (posts.data || [])) {
        const mediaType = p.attachments?.data?.[0]?.media_type;
        const isVideo = mediaType === 'video_inline' || mediaType === 'video_autoplay' || mediaType === 'video';
        const likes = p.reactions?.summary?.total_count || 0;
        const comments = p.comments?.summary?.total_count || 0;
        const shares = p.shares?.count || 0;

        let views = 0;
        if (isVideo) {
            try {
                const vidIns = await gget(`/${p.id}/insights?metric=post_video_views,post_video_view_time`, token);
                const map = Object.fromEntries((vidIns.data || []).map(d => [d.name, d.values?.[0]?.value || 0]));
                views = map.post_video_views || 0;
            } catch (e) { /* sommige posts hebben geen video insights */ }
        }

        // Reactie types
        try {
            const reactTypes = ['LIKE', 'LOVE', 'WOW', 'HAHA', 'SAD', 'ANGRY'];
            for (const t of reactTypes) {
                const rr = await gget(`/${p.id}/reactions?type=${t}&summary=true&limit=0`, token);
                reactionTotals[t.toLowerCase()] += rr.summary?.total_count || 0;
            }
        } catch (e) { /* ignore */ }

        if (isVideo) {
            const eng = views > 0 ? parseFloat(((likes + comments + shares) / views * 100).toFixed(1)) : 0;
            videos.push({
                id: `fb_${p.id}`,
                title: (p.message || '').split('\n')[0].slice(0, 80) || '(geen beschrijving)',
                platform: 'facebook',
                date: p.created_time.split('T')[0],
                views,
                likes,
                comments,
                shares,
                engagement: eng,
                url: p.permalink_url
            });
        }
    }

    const totalViews = videos.reduce((s, v) => s + v.views, 0);
    const totalLikes = videos.reduce((s, v) => s + v.likes, 0);
    const totalReactions = Object.values(reactionTotals).reduce((s, v) => s + v, 0);
    const reach = insights.page_impressions || 0;
    const engagement = totalViews > 0 ? parseFloat(((totalLikes + totalReactions) / totalViews * 100).toFixed(1)) : 0;

    return {
        platform: {
            followers: page.fan_count || 0,
            views: totalViews,
            likes: totalLikes,
            reactions: totalReactions,
            reach,
            engagement,
            followersChange: 0, viewsChange: 0,
            reactionsChange: 0, reachChange: 0, engagementChange: 0
        },
        videos,
        fbReactions: reactionTotals
    };
}
