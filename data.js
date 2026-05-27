// Demo data voor Arena Market dashboard
// Vervang dit later met echte API calls naar TikTok, Instagram en Facebook

const DEMO_DATA = {
    platforms: {
        tiktok: {
            followers: 12847,
            followersChange: 8.4,
            views: 487320,
            viewsChange: 23.7,
            likes: 38421,
            shares: 4892,
            engagement: 8.2,
            engagementChange: 1.2,
            avgWatchTime: 24,
            avgWatchTimeChange: 5.1
        },
        instagram: {
            followers: 8932,
            followersChange: 4.1,
            views: 218450,
            viewsChange: 12.3,
            likes: 21340,
            reach: 184320,
            reachChange: 9.8,
            profileVisits: 12480,
            profileVisitsChange: 6.4,
            saves: 3214,
            savesChange: 14.2,
            engagement: 6.8,
            engagementChange: 0.8
        },
        facebook: {
            followers: 5421,
            followersChange: 2.3,
            views: 124780,
            viewsChange: 7.1,
            likes: 8923,
            reactions: 14230,
            reactionsChange: 4.5,
            reach: 98430,
            reachChange: 3.8,
            engagement: 4.2,
            engagementChange: 0.3
        }
    },

    // Tijdreeks (30 dagen) voor groei grafiek
    timeline: generateTimeline(30),

    // Engagement breakdown TikTok
    ttEngagement: {
        likes: 38421,
        comments: 2134,
        shares: 4892,
        saves: 1823
    },

    // Reels vs Posts Instagram
    igFormat: {
        reels: { count: 18, views: 187320, engagement: 7.4 },
        posts: { count: 12, views: 31130, engagement: 4.1 }
    },

    // Facebook reactions
    fbReactions: {
        like: 8923,
        love: 2341,
        wow: 1432,
        haha: 894,
        sad: 312,
        angry: 128
    },

    videos: [
        { id: 1, title: 'Aanbieding van de week - Verse aardbeien', platform: 'tiktok', date: '2026-05-24', views: 89420, likes: 7234, comments: 421, shares: 892, engagement: 9.6 },
        { id: 2, title: 'Hoe maak je de perfecte hummus', platform: 'instagram', date: '2026-05-23', views: 42130, likes: 4231, comments: 234, shares: 412, engagement: 11.6 },
        { id: 3, title: 'Marktrondleiding - Ontdek onze stalletjes', platform: 'facebook', date: '2026-05-22', views: 28940, likes: 2341, comments: 189, shares: 234, engagement: 9.6 },
        { id: 4, title: 'Vis vers van de Noordzee 🐟', platform: 'tiktok', date: '2026-05-21', views: 67230, likes: 5234, comments: 312, shares: 723, engagement: 9.3 },
        { id: 5, title: 'Bloemen voor moederdag', platform: 'instagram', date: '2026-05-20', views: 38420, likes: 3892, comments: 234, shares: 312, engagement: 11.5 },
        { id: 6, title: 'Bakker Jan vertelt zijn verhaal', platform: 'facebook', date: '2026-05-19', views: 18230, likes: 1432, comments: 89, shares: 124, engagement: 9.0 },
        { id: 7, title: 'Recept: Stamppot zonder kappertjes', platform: 'tiktok', date: '2026-05-18', views: 124320, likes: 9821, comments: 612, shares: 1234, engagement: 9.4 },
        { id: 8, title: 'Kraampje van de maand: Kaaskoning', platform: 'instagram', date: '2026-05-17', views: 23410, likes: 2134, comments: 134, shares: 189, engagement: 10.5 },
        { id: 9, title: 'Markt open ondanks regen ☔', platform: 'facebook', date: '2026-05-16', views: 12340, likes: 932, comments: 67, shares: 89, engagement: 8.8 },
        { id: 10, title: 'Achter de schermen: opzet ochtend', platform: 'tiktok', date: '2026-05-15', views: 54320, likes: 4231, comments: 234, shares: 512, engagement: 9.2 },
        { id: 11, title: 'Smoothie van seizoensfruit', platform: 'instagram', date: '2026-05-14', views: 31240, likes: 3123, comments: 198, shares: 267, engagement: 11.5 },
        { id: 12, title: 'Welke groente komt uit Nederland?', platform: 'facebook', date: '2026-05-12', views: 8930, likes: 723, comments: 54, shares: 67, engagement: 9.5 }
    ],

    planning: [
        { id: 'p1', title: 'Zomerfruit special', platforms: ['tiktok', 'instagram'], status: 'idea', date: '2026-06-15', notes: 'Aardbei, framboos, bramen' },
        { id: 'p2', title: 'BBQ tips marktmeester', platforms: ['facebook', 'instagram'], status: 'idea', date: '2026-06-10' },
        { id: 'p3', title: 'Vader van Kaaskoning interview', platforms: ['facebook'], status: 'filming', date: '2026-06-01' },
        { id: 'p4', title: 'Pinksteren open dag', platforms: ['tiktok', 'instagram', 'facebook'], status: 'filming', date: '2026-05-30' },
        { id: 'p5', title: 'Recept asperges deel 2', platforms: ['tiktok'], status: 'editing', date: '2026-05-29' },
        { id: 'p6', title: 'Bloemen voor het weekend', platforms: ['instagram'], status: 'editing', date: '2026-05-28' },
        { id: 'p7', title: 'Marktweetjes #3', platforms: ['tiktok', 'instagram'], status: 'scheduled', date: '2026-05-28' },
        { id: 'p8', title: 'Aanbieding van de week', platforms: ['tiktok', 'instagram', 'facebook'], status: 'scheduled', date: '2026-05-31' }
    ]
};

function generateTimeline(days) {
    const labels = [];
    const tiktok = [];
    const instagram = [];
    const facebook = [];

    let ttBase = 11500;
    let igBase = 8500;
    let fbBase = 5280;

    for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        labels.push(d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }));

        ttBase += Math.floor(Math.random() * 80) + 20;
        igBase += Math.floor(Math.random() * 40) + 5;
        fbBase += Math.floor(Math.random() * 20) - 2;

        tiktok.push(ttBase);
        instagram.push(igBase);
        facebook.push(fbBase);
    }

    return { labels, tiktok, instagram, facebook };
}

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

function platformEmoji(platform) {
    return { tiktok: '🎵', instagram: '📸', facebook: '👥' }[platform] || '📱';
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
}
