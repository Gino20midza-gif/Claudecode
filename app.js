// Arena Market Dashboard - main app
const state = {
    currentView: 'overview',
    period: 30,
    charts: {},
    planning: [...DEMO_DATA.planning]
};

const PAGE_TITLES = {
    overview: { title: 'Overzicht', subtitle: 'Real-time prestaties van al je social media kanalen' },
    tiktok: { title: 'TikTok', subtitle: 'Gedetailleerde TikTok statistieken en video performance' },
    instagram: { title: 'Instagram', subtitle: 'Reels, posts en stories prestaties' },
    facebook: { title: 'Facebook', subtitle: 'Page activiteit en video performance' },
    videos: { title: 'Video\'s', subtitle: 'Alle gepubliceerde video\'s over alle platforms' },
    planning: { title: 'Planning', subtitle: 'Content kalender en productie workflow' }
};

const CHART_COLORS = {
    tiktok: '#ff0050',
    instagram: '#e1306c',
    facebook: '#1877f2',
    accent: '#6366f1',
    grid: 'rgba(255, 255, 255, 0.05)',
    text: '#9ba3b8'
};

Chart.defaults.color = CHART_COLORS.text;
Chart.defaults.borderColor = CHART_COLORS.grid;
Chart.defaults.font.family = '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Inter, sans-serif';

document.addEventListener('DOMContentLoaded', init);

async function init() {
    setupNavigation();
    setupPeriodSelect();
    setupRefresh();
    setupVideoFilters();
    setupPlanningModal();
    setupPlanningDragDrop();

    await loadLiveData();
    render();
    updateLastUpdate();

    setInterval(updateLastUpdate, 60000);
}

async function loadLiveData() {
    if (location.protocol === 'file:') return; // standalone build, geen fetch
    try {
        const res = await fetch('data/live.json', { cache: 'no-store' });
        if (!res.ok) throw new Error('no live data');
        const live = await res.json();

        const hasAny = live.platforms && Object.keys(live.platforms).length > 0;
        if (!hasAny) {
            console.info('[dashboard] Geen live data beschikbaar — demo data wordt getoond.');
            showDemoBanner();
            return;
        }

        for (const p of ['tiktok', 'instagram', 'facebook']) {
            if (live.platforms[p]) {
                DEMO_DATA.platforms[p] = { ...DEMO_DATA.platforms[p], ...live.platforms[p] };
            }
        }
        if (live.videos?.length) DEMO_DATA.videos = live.videos;
        if (live.ttEngagement) DEMO_DATA.ttEngagement = live.ttEngagement;
        if (live.igFormat) DEMO_DATA.igFormat = live.igFormat;
        if (live.fbReactions) DEMO_DATA.fbReactions = live.fbReactions;
        if (live.generatedAt) {
            const d = new Date(live.generatedAt);
            window.__lastSync = d;
        }
        console.info('[dashboard] Live data geladen:', Object.keys(live.platforms).join(', '));
    } catch (e) {
        console.info('[dashboard] Live data niet beschikbaar — demo data wordt getoond.');
        showDemoBanner();
    }
}

function showDemoBanner() {
    if (document.getElementById('demoBanner')) return;
    const banner = document.createElement('div');
    banner.id = 'demoBanner';
    banner.style.cssText = 'background:linear-gradient(90deg,#6366f1,#8b5cf6);color:#fff;padding:10px 20px;text-align:center;font-size:13px;font-weight:500';
    banner.innerHTML = '🎬 Demo data wordt getoond — koppel je social media accounts via <code style="background:rgba(0,0,0,0.25);padding:2px 6px;border-radius:4px">docs/SETUP.md</code> voor live cijfers';
    document.body.insertBefore(banner, document.body.firstChild);
}

function setupNavigation() {
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
}

function switchView(view) {
    state.currentView = view;
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${view}`));

    const meta = PAGE_TITLES[view];
    document.getElementById('pageTitle').textContent = meta.title;
    document.getElementById('pageSubtitle').textContent = meta.subtitle;

    render();
}

function setupPeriodSelect() {
    document.getElementById('periodSelect').addEventListener('change', e => {
        state.period = parseInt(e.target.value);
        DEMO_DATA.timeline = generateTimeline(state.period);
        render();
    });
}

function setupRefresh() {
    document.getElementById('refreshBtn').addEventListener('click', () => {
        DEMO_DATA.timeline = generateTimeline(state.period);
        Object.keys(DEMO_DATA.platforms).forEach(p => {
            DEMO_DATA.platforms[p].views = Math.floor(DEMO_DATA.platforms[p].views * (0.98 + Math.random() * 0.05));
        });
        render();
        updateLastUpdate();
    });
}

function render() {
    switch (state.currentView) {
        case 'overview': renderOverview(); break;
        case 'tiktok': renderTikTok(); break;
        case 'instagram': renderInstagram(); break;
        case 'facebook': renderFacebook(); break;
        case 'videos': renderVideos(); break;
        case 'planning': renderPlanning(); break;
    }
}

/* ===== OVERVIEW ===== */
function renderOverview() {
    const p = DEMO_DATA.platforms;
    const totalFollowers = p.tiktok.followers + p.instagram.followers + p.facebook.followers;
    const totalViews = p.tiktok.views + p.instagram.views + p.facebook.views;
    const avgEngagement = ((p.tiktok.engagement + p.instagram.engagement + p.facebook.engagement) / 3).toFixed(1);
    const videoCount = DEMO_DATA.videos.length;

    setText('kpi-followers', formatNumber(totalFollowers));
    setText('kpi-followers-change', `+${((p.tiktok.followersChange + p.instagram.followersChange + p.facebook.followersChange) / 3).toFixed(1)}%`);
    setText('kpi-views', formatNumber(totalViews));
    setText('kpi-views-change', `+${((p.tiktok.viewsChange + p.instagram.viewsChange + p.facebook.viewsChange) / 3).toFixed(1)}%`);
    setText('kpi-engagement', `${avgEngagement}%`);
    setText('kpi-engagement-change', `+${((p.tiktok.engagementChange + p.instagram.engagementChange + p.facebook.engagementChange) / 3).toFixed(1)}%`);
    setText('kpi-videos', videoCount);
    setText('kpi-videos-change', `${videoCount} gepubliceerd`);

    setText('tt-followers', formatNumber(p.tiktok.followers));
    setText('tt-views', formatNumber(p.tiktok.views));
    setText('tt-likes', formatNumber(p.tiktok.likes));
    setText('tt-engagement', `${p.tiktok.engagement}%`);

    setText('ig-followers', formatNumber(p.instagram.followers));
    setText('ig-views', formatNumber(p.instagram.views));
    setText('ig-likes', formatNumber(p.instagram.likes));
    setText('ig-engagement', `${p.instagram.engagement}%`);

    setText('fb-followers', formatNumber(p.facebook.followers));
    setText('fb-views', formatNumber(p.facebook.views));
    setText('fb-likes', formatNumber(p.facebook.likes));
    setText('fb-engagement', `${p.facebook.engagement}%`);

    renderGrowthChart();
    renderViewsChart();
    renderTopVideosTable();
}

function renderGrowthChart() {
    const ctx = document.getElementById('growthChart');
    if (!ctx) return;
    destroyChart('growth');

    const tl = DEMO_DATA.timeline;
    state.charts.growth = new Chart(ctx, {
        type: 'line',
        data: {
            labels: tl.labels,
            datasets: [
                makeLineDataset('TikTok', tl.tiktok, CHART_COLORS.tiktok),
                makeLineDataset('Instagram', tl.instagram, CHART_COLORS.instagram),
                makeLineDataset('Facebook', tl.facebook, CHART_COLORS.facebook)
            ]
        },
        options: lineChartOptions()
    });
}

function renderViewsChart() {
    const ctx = document.getElementById('viewsChart');
    if (!ctx) return;
    destroyChart('views');

    const p = DEMO_DATA.platforms;
    state.charts.views = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['TikTok', 'Instagram', 'Facebook'],
            datasets: [{
                data: [p.tiktok.views, p.instagram.views, p.facebook.views],
                backgroundColor: [CHART_COLORS.tiktok, CHART_COLORS.instagram, CHART_COLORS.facebook],
                borderColor: 'transparent',
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true } }
            }
        }
    });
}

function renderTopVideosTable() {
    const top = [...DEMO_DATA.videos].sort((a, b) => b.views - a.views).slice(0, 5);
    document.getElementById('topVideosTable').innerHTML = videoTableHTML(top);
}

/* ===== TIKTOK ===== */
function renderTikTok() {
    const t = DEMO_DATA.platforms.tiktok;
    setText('tt-page-followers', formatNumber(t.followers));
    setText('tt-page-followers-change', `+${t.followersChange}%`);
    setText('tt-page-views', formatNumber(t.views));
    setText('tt-page-views-change', `+${t.viewsChange}%`);
    setText('tt-page-watch', `${t.avgWatchTime}s`);
    setText('tt-page-watch-change', `+${t.avgWatchTimeChange}%`);
    setText('tt-page-shares', formatNumber(t.shares));
    setText('tt-page-shares-change', `+18.4%`);

    const ctx = document.getElementById('ttViewsChart');
    destroyChart('ttViews');
    const tl = DEMO_DATA.timeline;
    state.charts.ttViews = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: tl.labels.slice(-14),
            datasets: [{
                label: 'Views',
                data: tl.tiktok.slice(-14).map(v => Math.floor(v * 8 + Math.random() * 5000)),
                backgroundColor: CHART_COLORS.tiktok,
                borderRadius: 6
            }]
        },
        options: barChartOptions()
    });

    const ctx2 = document.getElementById('ttEngagementChart');
    destroyChart('ttEngagement');
    const e = DEMO_DATA.ttEngagement;
    state.charts.ttEngagement = new Chart(ctx2, {
        type: 'polarArea',
        data: {
            labels: ['Likes', 'Comments', 'Shares', 'Saves'],
            datasets: [{
                data: [e.likes, e.comments, e.shares, e.saves],
                backgroundColor: ['rgba(255,0,80,0.7)', 'rgba(255,0,80,0.55)', 'rgba(255,0,80,0.4)', 'rgba(255,0,80,0.25)']
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { padding: 12, usePointStyle: true } } } }
    });

    const ttVideos = DEMO_DATA.videos.filter(v => v.platform === 'tiktok');
    document.getElementById('ttVideosTable').innerHTML = videoTableHTML(ttVideos);
}

/* ===== INSTAGRAM ===== */
function renderInstagram() {
    const i = DEMO_DATA.platforms.instagram;
    setText('ig-page-followers', formatNumber(i.followers));
    setText('ig-page-followers-change', `+${i.followersChange}%`);
    setText('ig-page-reach', formatNumber(i.reach));
    setText('ig-page-reach-change', `+${i.reachChange}%`);
    setText('ig-page-profile', formatNumber(i.profileVisits));
    setText('ig-page-profile-change', `+${i.profileVisitsChange}%`);
    setText('ig-page-saves', formatNumber(i.saves));
    setText('ig-page-saves-change', `+${i.savesChange}%`);

    const ctx = document.getElementById('igReachChart');
    destroyChart('igReach');
    const tl = DEMO_DATA.timeline;
    state.charts.igReach = new Chart(ctx, {
        type: 'line',
        data: {
            labels: tl.labels.slice(-14),
            datasets: [
                makeLineDataset('Reach', tl.instagram.slice(-14).map(v => Math.floor(v * 20)), CHART_COLORS.instagram),
                makeLineDataset('Impressies', tl.instagram.slice(-14).map(v => Math.floor(v * 28)), '#f09433')
            ]
        },
        options: lineChartOptions()
    });

    const ctx2 = document.getElementById('igFormatChart');
    destroyChart('igFormat');
    const f = DEMO_DATA.igFormat;
    state.charts.igFormat = new Chart(ctx2, {
        type: 'bar',
        data: {
            labels: ['Reels', 'Posts'],
            datasets: [
                { label: 'Aantal', data: [f.reels.count, f.posts.count], backgroundColor: CHART_COLORS.instagram, borderRadius: 6 },
                { label: 'Engagement %', data: [f.reels.engagement, f.posts.engagement], backgroundColor: '#f09433', borderRadius: 6 }
            ]
        },
        options: barChartOptions()
    });

    const igVideos = DEMO_DATA.videos.filter(v => v.platform === 'instagram');
    document.getElementById('igVideosTable').innerHTML = videoTableHTML(igVideos);
}

/* ===== FACEBOOK ===== */
function renderFacebook() {
    const f = DEMO_DATA.platforms.facebook;
    setText('fb-page-followers', formatNumber(f.followers));
    setText('fb-page-followers-change', `+${f.followersChange}%`);
    setText('fb-page-views', formatNumber(f.views));
    setText('fb-page-views-change', `+${f.viewsChange}%`);
    setText('fb-page-reactions', formatNumber(f.reactions));
    setText('fb-page-reactions-change', `+${f.reactionsChange}%`);
    setText('fb-page-reach', formatNumber(f.reach));
    setText('fb-page-reach-change', `+${f.reachChange}%`);

    const ctx = document.getElementById('fbReachChart');
    destroyChart('fbReach');
    const tl = DEMO_DATA.timeline;
    state.charts.fbReach = new Chart(ctx, {
        type: 'line',
        data: {
            labels: tl.labels.slice(-14),
            datasets: [makeLineDataset('Reach', tl.facebook.slice(-14).map(v => Math.floor(v * 18)), CHART_COLORS.facebook)]
        },
        options: lineChartOptions()
    });

    const ctx2 = document.getElementById('fbReactionsChart');
    destroyChart('fbReactions');
    const r = DEMO_DATA.fbReactions;
    state.charts.fbReactions = new Chart(ctx2, {
        type: 'doughnut',
        data: {
            labels: ['👍 Like', '❤️ Love', '😮 Wow', '😂 Haha', '😢 Sad', '😡 Angry'],
            datasets: [{
                data: [r.like, r.love, r.wow, r.haha, r.sad, r.angry],
                backgroundColor: ['#1877f2', '#f33e58', '#f7b125', '#f7b125', '#5b647b', '#ef4444']
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { padding: 12, usePointStyle: true, font: { size: 11 } } } } }
    });

    const fbVideos = DEMO_DATA.videos.filter(v => v.platform === 'facebook');
    document.getElementById('fbVideosTable').innerHTML = videoTableHTML(fbVideos);
}

/* ===== VIDEOS PAGE ===== */
function setupVideoFilters() {
    ['videoPlatformFilter', 'videoSortBy', 'videoSearch'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', renderVideos);
    });
}

function renderVideos() {
    const platform = document.getElementById('videoPlatformFilter').value;
    const sortBy = document.getElementById('videoSortBy').value;
    const search = document.getElementById('videoSearch').value.toLowerCase();

    let videos = DEMO_DATA.videos.filter(v => {
        if (platform !== 'all' && v.platform !== platform) return false;
        if (search && !v.title.toLowerCase().includes(search)) return false;
        return true;
    });

    videos.sort((a, b) => {
        switch (sortBy) {
            case 'views': return b.views - a.views;
            case 'engagement': return b.engagement - a.engagement;
            case 'likes': return b.likes - a.likes;
            default: return new Date(b.date) - new Date(a.date);
        }
    });

    const grid = document.getElementById('allVideosGrid');
    if (videos.length === 0) {
        grid.innerHTML = '<p style="color: var(--text-muted); padding: 32px; text-align: center;">Geen video\'s gevonden.</p>';
        return;
    }

    grid.innerHTML = videos.map(v => `
        <div class="video-card">
            <div class="video-card-thumb">
                ${platformEmoji(v.platform)}
                <span class="platform-badge platform-tag ${v.platform}">${v.platform}</span>
            </div>
            <div class="video-card-body">
                <div class="video-card-title">${escapeHTML(v.title)}</div>
                <div class="video-meta" style="margin-bottom: 10px;">${formatDate(v.date)}</div>
                <div class="video-card-stats">
                    <div class="video-card-stat">👁 ${formatNumber(v.views)}</div>
                    <div class="video-card-stat">❤️ ${formatNumber(v.likes)}</div>
                    <div class="video-card-stat">💬 ${formatNumber(v.comments)}</div>
                </div>
            </div>
        </div>
    `).join('');
}

/* ===== PLANNING ===== */
function renderPlanning() {
    document.querySelectorAll('.planning-items').forEach(col => col.innerHTML = '');

    state.planning.forEach(item => {
        const col = document.querySelector(`.planning-items[data-status="${item.status}"]`);
        if (!col) return;

        const card = document.createElement('div');
        card.className = 'planning-item';
        card.draggable = true;
        card.dataset.id = item.id;
        card.innerHTML = `
            <div class="planning-item-title">${escapeHTML(item.title)}</div>
            <div class="planning-item-date">${formatDate(item.date)}</div>
            <div class="planning-item-platforms">
                ${item.platforms.map(p => `<span class="platform-tag ${p}">${p}</span>`).join('')}
            </div>
        `;
        col.appendChild(card);
    });
}

function setupPlanningDragDrop() {
    document.addEventListener('dragstart', e => {
        if (e.target.classList && e.target.classList.contains('planning-item')) {
            e.target.classList.add('dragging');
            e.dataTransfer.setData('text/plain', e.target.dataset.id);
            e.dataTransfer.effectAllowed = 'move';
        }
    });

    document.addEventListener('dragend', e => {
        if (e.target.classList && e.target.classList.contains('planning-item')) {
            e.target.classList.remove('dragging');
        }
    });

    document.querySelectorAll('.planning-items').forEach(col => {
        col.addEventListener('dragover', e => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });
        col.addEventListener('drop', e => {
            e.preventDefault();
            const id = e.dataTransfer.getData('text/plain');
            const newStatus = col.dataset.status;
            const item = state.planning.find(x => x.id === id);
            if (item && item.status !== newStatus) {
                item.status = newStatus;
                renderPlanning();
            }
        });
    });
}

function setupPlanningModal() {
    const modal = document.getElementById('videoModal');
    const open = () => {
        modal.classList.add('active');
        document.getElementById('newVideoDate').value = new Date().toISOString().split('T')[0];
    };
    const close = () => {
        modal.classList.remove('active');
        document.getElementById('newVideoTitle').value = '';
        document.getElementById('newVideoNotes').value = '';
    };

    document.getElementById('addVideoBtn').addEventListener('click', open);
    document.getElementById('modalClose').addEventListener('click', close);
    document.getElementById('modalCancel').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });

    document.getElementById('modalSave').addEventListener('click', () => {
        const title = document.getElementById('newVideoTitle').value.trim();
        if (!title) {
            document.getElementById('newVideoTitle').focus();
            return;
        }
        const platforms = Array.from(document.querySelectorAll('.checkbox-group input:checked')).map(i => i.value);
        const status = document.getElementById('newVideoStatus').value;
        const date = document.getElementById('newVideoDate').value || new Date().toISOString().split('T')[0];

        state.planning.push({
            id: 'p' + Date.now(),
            title,
            platforms: platforms.length ? platforms : ['tiktok'],
            status,
            date
        });
        close();
        renderPlanning();
    });
}

/* ===== HELPERS ===== */
function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function destroyChart(key) {
    if (state.charts[key]) {
        state.charts[key].destroy();
        delete state.charts[key];
    }
}

function makeLineDataset(label, data, color) {
    return {
        label,
        data,
        borderColor: color,
        backgroundColor: color + '20',
        tension: 0.35,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 5,
        borderWidth: 2
    };
}

function lineChartOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
            legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true } }
        },
        scales: {
            x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
            y: { grid: { color: CHART_COLORS.grid }, ticks: { callback: v => formatNumber(v) } }
        }
    };
}

function barChartOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true } }
        },
        scales: {
            x: { grid: { display: false } },
            y: { grid: { color: CHART_COLORS.grid }, ticks: { callback: v => formatNumber(v) } }
        }
    };
}

function videoTableHTML(videos) {
    if (!videos.length) return '<p style="color: var(--text-muted); padding: 16px;">Nog geen video\'s.</p>';
    const header = `
        <div class="video-row header">
            <div></div>
            <div>Titel</div>
            <div>Platform</div>
            <div>Views</div>
            <div>Likes</div>
            <div>Engagement</div>
        </div>
    `;
    const rows = videos.map(v => `
        <div class="video-row">
            <div class="video-thumb">${platformEmoji(v.platform)}</div>
            <div class="video-title-cell">
                <div class="video-title">${escapeHTML(v.title)}</div>
                <div class="video-meta">${formatDate(v.date)}</div>
            </div>
            <div><span class="platform-tag ${v.platform}">${v.platform}</span></div>
            <div>${formatNumber(v.views)}</div>
            <div>${formatNumber(v.likes)}</div>
            <div>${v.engagement}%</div>
        </div>
    `).join('');
    return header + rows;
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function updateLastUpdate() {
    const t = window.__lastSync || new Date();
    document.getElementById('lastUpdate').textContent = t.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
}
