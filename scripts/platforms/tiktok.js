// TikTok Content Posting / Display API module
// Vereist: TikTok for Developers app + OAuth access token
//
// Env vars:
//   TIKTOK_ACCESS_TOKEN  - access token na OAuth flow (verloopt na 24u, refresh nodig)
//   TIKTOK_OPEN_ID       - open_id van het account
//
// Let op: TikTok beperkt analytics endpoints sterk. Voor volledige insights heb je
// "TikTok for Business" (advertiser) of "TikTok Research API" approval nodig.
// Deze module gebruikt de publieke Display API + Content Posting API.

const TT = 'https://open.tiktokapis.com/v2';

async function ttGet(path, token) {
    const res = await fetch(`${TT}${path}`, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    const json = await res.json();
    if (json.error?.code && json.error.code !== 'ok') throw new Error(`TikTok API: ${json.error.message || json.error.code}`);
    return json;
}

async function ttPost(path, token, body) {
    const res = await fetch(`${TT}${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const json = await res.json();
    if (json.error?.code && json.error.code !== 'ok') throw new Error(`TikTok API: ${json.error.message || json.error.code}`);
    return json;
}

export async function fetchTikTok(env) {
    const token = env.TIKTOK_ACCESS_TOKEN;
    if (!token) {
        console.warn('[tiktok] Missing TIKTOK_ACCESS_TOKEN — skipping');
        return null;
    }

    // User info
    let user = {};
    try {
        const r = await ttGet('/user/info/?fields=open_id,display_name,follower_count,following_count,likes_count,video_count', token);
        user = r.data?.user || {};
    } catch (e) {
        console.warn(`[tiktok] user/info failed: ${e.message}`);
    }

    // Video list (laatste 20)
    let videos = [];
    try {
        const r = await ttPost('/video/list/?fields=id,title,create_time,share_url,view_count,like_count,comment_count,share_count,duration', token, { max_count: 20 });
        videos = r.data?.videos || [];
    } catch (e) {
        console.warn(`[tiktok] video/list failed: ${e.message}`);
    }

    const totalLikes = videos.reduce((s, v) => s + (v.like_count || 0), 0);
    const totalShares = videos.reduce((s, v) => s + (v.share_count || 0), 0);
    const totalComments = videos.reduce((s, v) => s + (v.comment_count || 0), 0);
    const totalViews = videos.reduce((s, v) => s + (v.view_count || 0), 0);

    const formattedVideos = videos.map(v => ({
        id: `tt_${v.id}`,
        title: v.title || '(geen titel)',
        platform: 'tiktok',
        date: new Date((v.create_time || 0) * 1000).toISOString().split('T')[0],
        views: v.view_count || 0,
        likes: v.like_count || 0,
        comments: v.comment_count || 0,
        shares: v.share_count || 0,
        engagement: v.view_count > 0
            ? parseFloat((((v.like_count + v.comment_count + v.share_count) / v.view_count) * 100).toFixed(1))
            : 0,
        url: v.share_url,
        duration: v.duration
    }));

    const avgDuration = videos.length ? videos.reduce((s, v) => s + (v.duration || 0), 0) / videos.length : 0;
    const engagement = totalViews > 0 ? parseFloat(((totalLikes + totalComments + totalShares) / totalViews * 100).toFixed(1)) : 0;

    return {
        platform: {
            followers: user.follower_count || 0,
            views: totalViews,
            likes: totalLikes,
            shares: totalShares,
            engagement,
            avgWatchTime: Math.round(avgDuration * 0.6), // proxy, TikTok geeft niet direct watch_time
            followersChange: 0, viewsChange: 0,
            engagementChange: 0, avgWatchTimeChange: 0
        },
        videos: formattedVideos,
        ttEngagement: {
            likes: totalLikes,
            comments: totalComments,
            shares: totalShares,
            saves: 0
        }
    };
}
