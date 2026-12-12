import { DEFAULT_SERVICES, DEFAULT_SITE_CONFIG } from '../data/defaultData';
import { Lang, ServiceItem, SiteConfig, VisitLog } from '../types';

const CONFIG_KEY = 'shriji_site_config_v3';
const SERVICES_KEY = 'shriji_services_v3';
const LOGS_KEY = 'shriji_visit_logs_v3';
const VISITOR_ID_KEY = 'shriji_visitor_id_v3';

export function loadLocalConfig(): SiteConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SiteConfig>;
      return {
        ...DEFAULT_SITE_CONFIG,
        ...parsed,
        popularChips: Array.isArray(parsed.popularChips)
          ? parsed.popularChips
          : DEFAULT_SITE_CONFIG.popularChips,
        editedSections: parsed.editedSections || {},
      };
    }
  } catch {
    // ignore corrupted local storage
  }
  return { ...DEFAULT_SITE_CONFIG };
}

export function saveLocalConfig(config: SiteConfig): void {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function loadLocalServices(): ServiceItem[] {
  try {
    const raw = localStorage.getItem(SERVICES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return DEFAULT_SERVICES.map((s, i) => ({ ...s, sortOrder: i }));
}

export function saveLocalServices(services: ServiceItem[]): void {
  localStorage.setItem(SERVICES_KEY, JSON.stringify(services));
}

export function getOrCreateVisitorId(): string {
  let id = localStorage.getItem(VISITOR_ID_KEY);
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    id = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

export function detectDeviceType(): 'Mobile' | 'Desktop' | 'Tablet' {
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(ua)) {
    return 'Mobile';
  }
  return 'Desktop';
}

export function loadLocalVisitLogs(): VisitLog[] {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function appendLocalVisitLog(log: VisitLog): VisitLog[] {
  const current = loadLocalVisitLogs();
  const next = [log, ...current].slice(0, 400);
  localStorage.setItem(LOGS_KEY, JSON.stringify(next));
  return next;
}

export function mergeVisitLogs(localLogs: VisitLog[], cloudLogs: VisitLog[]): VisitLog[] {
  const map = new Map<string, VisitLog>();
  for (const log of cloudLogs) {
    map.set(log.id, log);
  }
  for (const log of localLogs) {
    if (!map.has(log.id)) {
      map.set(log.id, log);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.viewedAtMs - a.viewedAtMs);
}

export function formatExactDateTime(ms: number, lang: Lang): string {
  const d = new Date(ms);
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  const timeStr = d.toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isToday) {
    return lang === 'hi' ? `आज, ${timeStr}` : `Today, ${timeStr}`;
  }

  const dateStr = d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
  });
  return `${dateStr}, ${timeStr}`;
}

export function downloadStandaloneSnapshotHtml(
  config: SiteConfig,
  services: ServiceItem[]
): void {
  const visible = services.filter((s) => !s.hidden);
  const safeConfig = JSON.stringify(config).replace(/</g, '\\u003c');
  const safeServices = JSON.stringify(visible).replace(/</g, '\\u003c');

  const html = `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${config.shopNameHi}</title>
  <meta name="theme-color" content="#0a2463" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Noto Sans Devanagari',system-ui,sans-serif;background:#f8fafc;color:#0f172a;padding-bottom:76px}
    .tricolor{height:4px;background:linear-gradient(90deg,#ff9933 33.3%,#fff 33.3%,#fff 66.6%,#138808 66.6%)}
    .wrap{max-width:1120px;margin:0 auto;padding:0 16px}
    header{background:linear-gradient(135deg,#0a2463,#1649b8);color:#fff;padding:24px 0}
    .meta{font-size:12px;color:#dbeafe;border-bottom:1px solid rgba(255,255,255,.15);padding-bottom:10px;margin-bottom:14px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}
    .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:10px 16px;border-radius:10px;border:none;font-weight:700;font-size:13px;cursor:pointer;text-decoration:none}
    .btn-call{background:#ea580c;color:#fff}.btn-wa{background:#16a34a;color:#fff}.btn-lang{background:rgba(255,255,255,.18);color:#fff;min-height:34px;padding:6px 12px}
    .notice{background:#fffbeb;border:1px solid #fcd34d;border-radius:12px;padding:12px 16px;margin-top:16px;font-size:14px;font-weight:600;color:#78350f}
    .search-box{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;margin-top:16px}
    .search-box input{width:100%;min-height:46px;padding:10px 14px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:14px}
    .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
    .chip{background:#eff6ff;border:1px solid #bfdbfe;color:#0a2463;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer}
    .tabs{display:flex;gap:8px;overflow-x:auto;padding:14px 0}
    .tab{flex:0 0 auto;min-height:40px;padding:8px 14px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font-size:12px;font-weight:700;cursor:pointer}
    .tab.active{background:#0a2463;color:#fff;border-color:#0a2463}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
    .card{background:#fff;border:1.5px solid #e2e8f0;border-radius:14px;padding:15px;text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:10px}
    .card.hl{border-color:#f59e0b;background:#fffbeb}
    .hl-tag{font-size:12px;font-weight:800;color:#b45309;margin-bottom:4px}
    .modal-bg{position:fixed;inset:0;background:rgba(15,23,42,.65);display:none;align-items:center;justify-content:center;padding:12px;z-index:50}
    .modal-bg.open{display:flex}
    .modal{background:#fff;max-width:520px;width:100%;border-radius:16px;overflow:hidden;max-height:90vh;overflow-y:auto}
    .m-head{background:#0a2463;color:#fff;padding:14px 16px;display:flex;justify-content:space-between;align-items:center}
    .m-body{padding:16px;display:grid;gap:12px}
    .m-body input,.prob-form input,.prob-form textarea,.prob-form select{width:100%;min-height:42px;padding:8px 12px;border-radius:9px;border:1.5px solid #cbd5e1;font-family:inherit}
    .prob-form{background:#fff;border:1.5px solid #fed7aa;border-radius:16px;padding:18px;margin-top:24px;display:grid;gap:10px}
    footer{background:#0a2463;color:#cbd5e1;padding:20px 16px;margin-top:28px;text-align:center;font-size:13px}
    .mob-bar{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e2e8f0;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px 12px}
    @media(min-width:768px){.mob-bar{display:none}body{padding-bottom:16px}}
  </style>
</head>
<body>
  <div class="tricolor"></div>
  <header>
    <div class="wrap">
      <div class="meta">
        <span>CSC ID: ${config.cscId} · ⏰ <span id="tTxt">${config.timingsHi}</span></span>
        <button class="btn btn-lang" onclick="toggleLang()" id="langBtn">English</button>
      </div>
      <h1 id="shopTitle" style="font-size:24px;font-weight:800">${config.shopNameHi}</h1>
      <p id="shopMeta" style="font-size:13px;color:#dbeafe;margin-top:4px">प्रो.: ${config.propHi} · ${config.addressHi}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
        <a class="btn btn-call" href="tel:${config.phonePrimary}">📞 ${config.phonePrimary}</a>
        <a class="btn btn-wa" target="_blank" href="https://wa.me/${config.whatsappNumber}">💬 WhatsApp</a>
      </div>
    </div>
  </header>
  <main class="wrap">
    ${
      config.announcementActive && config.announcementHi
        ? `<div class="notice">📢 ${config.announcementHi}</div>`
        : ''
    }
    <div class="search-box">
      <input id="q" type="text" placeholder="सेवा खोजें (जैसे: कृषि यंत्र, आयुष्मान, खसरा, PAN)..." oninput="render()" />
      <div class="chips">${config.popularChips
        .map(
          (c) =>
            `<button type="button" class="chip" onclick="document.getElementById('q').value='${c.replace(
              /'/g,
              ''
            )}';render()">${c}</button>`
        )
        .join('')}</div>
    </div>
    <div class="tabs" id="tabs"></div>
    <div class="grid" id="grid"></div>
    <form class="prob-form" onsubmit="sendProb(event)">
      <h3 style="color:#0a2463">${config.probTitleHi}</h3>
      <input id="pName" required placeholder="आपका नाम *" />
      <input id="pMob" required maxlength="10" pattern="[0-9]{10}" placeholder="10 अंकों का मोबाइल नंबर *" />
      <textarea id="pTxt" required rows="3" placeholder="अपनी समस्या लिखें..."></textarea>
      <button class="btn btn-wa" type="submit">📲 सीधे WhatsApp पर भेजें</button>
    </form>
  </main>
  <footer>${config.shopNameHi} · ${config.addressHi} · 📞 ${config.phonePrimary}, ${config.phoneSecondary}</footer>
  <div class="mob-bar">
    <a class="btn btn-call" href="tel:${config.phonePrimary}">📞 कॉल</a>
    <a class="btn btn-wa" target="_blank" href="https://wa.me/${config.whatsappNumber}">💬 WhatsApp</a>
  </div>
  <div class="modal-bg" id="mBg" onclick="if(event.target===this)closeM()">
    <div class="modal">
      <div class="m-head"><strong id="mTitle"></strong><button onclick="closeM()" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer">✕</button></div>
      <div class="m-body">
        <p id="mDesc" style="font-size:14px;color:#475569"></p>
        <div style="background:#eff6ff;padding:12px;border-radius:10px;font-size:13px"><strong>आवश्यक दस्तावेज:</strong><ul id="mDocs" style="margin-top:6px;padding-left:18px"></ul></div>
        <form onsubmit="bookM(event)" style="display:grid;gap:8px">
          <input id="bName" required placeholder="आपका नाम *" />
          <input id="bMob" required maxlength="10" pattern="[0-9]{10}" placeholder="मोबाइल नंबर *" />
          <button class="btn btn-wa" type="submit">📲 WhatsApp पर बुक करें</button>
        </form>
      </div>
    </div>
  </div>
  <script>
    const CFG=${safeConfig};
    const SRV=${safeServices};
    const CATS=[{id:'all',hi:'सभी सेवाएं',en:'All'},{id:'govt',hi:'सरकारी योजनाएं',en:'Govt'},{id:'cert',hi:'प्रमाण पत्र',en:'Certificates'},{id:'exam',hi:'परीक्षा & छात्र',en:'Exams'},{id:'bank',hi:'बैंकिंग & बिल',en:'Banking'},{id:'telecom',hi:'SIM & टिकट',en:'Telecom'},{id:'print',hi:'प्रिंट & फोटो',en:'Print'}];
    let lang='hi',cat='all',cur=null;
    function toggleLang(){lang=lang==='hi'?'en':'hi';document.getElementById('langBtn').textContent=lang==='hi'?'English':'हिंदी';document.getElementById('shopTitle').textContent=lang==='hi'?CFG.shopNameHi:CFG.shopNameEn;document.getElementById('tTxt').textContent=lang==='hi'?CFG.timingsHi:CFG.timingsEn;render()}
    function render(){
      document.getElementById('tabs').innerHTML=CATS.map(c=>'<button class="tab '+(cat===c.id?'active':'')+'" onclick="cat=\\''+c.id+'\\';render()">'+(lang==='hi'?c.hi:c.en)+'</button>').join('');
      const q=document.getElementById('q').value.trim().toLowerCase();
      const list=SRV.filter(s=>(cat==='all'||s.cat===cat)&&(!q||(s.hi+' '+s.en+' '+s.descHi+' '+(s.kw||'')).toLowerCase().includes(q)));
      document.getElementById('grid').innerHTML=list.map(s=>'<button class="card '+(s.isHighlighted?'hl':'')+'" onclick="openM(\\''+s.id+'\\')"><div>'+(s.isHighlighted?'<div class="hl-tag">✨ '+(s.highlightTag||'अपडेटेड')+'</div>':'')+'<div style="font-size:22px">'+s.icon+'</div><h3 style="font-size:16px;margin:4px 0">'+(lang==='hi'?s.hi:s.en)+'</h3><p style="font-size:13px;color:#475569">'+(lang==='hi'?s.descHi:s.descEn)+'</p></div><div style="font-size:12px;font-weight:700;color:#1d4ed8">📋 '+(s.docs||[]).length+' दस्तावेज →</div></button>').join('');
    }
    function openM(id){cur=SRV.find(x=>x.id===id);if(!cur)return;document.getElementById('mTitle').textContent=cur.icon+' '+(lang==='hi'?cur.hi:cur.en);document.getElementById('mDesc').textContent=lang==='hi'?cur.descHi:cur.descEn;document.getElementById('mDocs').innerHTML=(cur.docs||[]).map(d=>'<li>'+d+'</li>').join('');document.getElementById('mBg').classList.add('open')}
    function closeM(){document.getElementById('mBg').classList.remove('open')}
    function bookM(e){e.preventDefault();const msg='🙏 नमस्ते '+CFG.shopNameHi+'\\nसेवा: '+cur.hi+'\\nनाम: '+document.getElementById('bName').value+'\\nमोबाइल: '+document.getElementById('bMob').value;window.open('https://wa.me/'+CFG.whatsappNumber+'?text='+encodeURIComponent(msg),'_blank')}
    function sendProb(e){e.preventDefault();const msg='🙏 समस्या\\nनाम: '+document.getElementById('pName').value+'\\nमोबाइल: '+document.getElementById('pMob').value+'\\nविवरण: '+document.getElementById('pTxt').value;window.open('https://wa.me/'+CFG.whatsappNumber+'?text='+encodeURIComponent(msg),'_blank')}
    render();
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'index.html';
  a.click();
}
