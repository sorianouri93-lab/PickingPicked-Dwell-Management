// ==UserScript==
// @name         SDC Auto Sweeper
// @namespace    krb3.trickle
// @author       sorianou
// @version      1.41.1
// @description  Drop a csX file or scrape Rodeo, verify each csX in Rodeo, look up the live SSP door, and trickle to the door UUID.
// @match        https://sortcenter-menu-na.amazon.com/containerization/trickle*
// @match        https://sortcenter-menu-na.amazon.com/containerization/flow*
// @match        https://sortcenter-menu-na.amazon.com/containerization/*
// @match        https://trans-logistics.amazon.com/ssp/dock/hrz/ob*
// @match        https://track.relay.amazon.dev/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        unsafeWindow
// @grant        GM_addElement
// @grant        GM_info
// @grant        GM_openInTab
// @connect      rodeo-iad.amazon.com
// @connect      raw.githubusercontent.com
// @connect      github.com
// @connect      qi-fcresearch-na.corp.amazon.com
// @run-at       document-start
// @noframes
// @updateURL    https://raw.githubusercontent.com/sorianouri93-lab/PickingPicked-Dwell-Management/main/KRB3_Auto_Loader.user.js
// @downloadURL  https://raw.githubusercontent.com/sorianouri93-lab/PickingPicked-Dwell-Management/main/KRB3_Auto_Loader.user.js
// ==/UserScript==

(function () {
  'use strict';
  // Only one copy may run per page (prevents duplicate panels if two versions are installed)
  const ME = (typeof GM_info !== 'undefined' && GM_info.script.version) || '0';
  const W0 = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  if (W0.__krb3AutoLoader) { console.warn('SDC Auto Sweeper: another copy (' + W0.__krb3AutoLoader + ') is already running here — this copy (' + ME + ') will not start. Delete the extra script in Tampermonkey.'); return; }
  W0.__krb3AutoLoader = ME;
  document.documentElement.setAttribute('data-krb3-autoloader', ME);
  if (location.host === 'track.relay.amazon.dev') { relayHelper(); return; }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(MAIN, 300), { once: true }); else MAIN();
  function MAIN() {
    if (window.top !== window.self) return;                                   // frames: never draw a panel
    if (document.getElementById('tk-wrap') || W0.__krb3Main) return;          // already drawn on this page
    if (location.host === 'sortcenter-menu-na.amazon.com' && !/\/(trickle|flow)/i.test(location.pathname)) {   // menu page: no panel
    const fr = GM_getValue('flow_run', null);
    if (fr && fr.stage === 'nav' && fr.ver === ME && Date.now() - fr.ts < 4 * 60000) {   // finishing a FLOW door switch
      const show = () => { if (document.getElementById('tk-navbar')) return;
        const left = (fr.queue || []).filter(q => q.status === 'ready').length;
        const b = document.createElement('div'); b.id = 'tk-navbar';
        b.style.cssText = 'position:fixed;top:8px;right:8px;z-index:2147483647;background:#232f3e;color:#fff;font:700 14px sans-serif;padding:10px 16px;border-radius:8px;box-shadow:0 4px 16px #0006';
        b.textContent = `⠿ SDC Auto Sweeper — switching to the next door… (${left} left to load)`;
        (document.body || document.documentElement).appendChild(b); };
      if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
      flowMenuNav();
    }
    return;
  }
  // FLOW door switch, menu part (technique from SDC Sweeper by @lamicbis, HGR5): click Leave Ctr if shown, then the FLOW tile (#cell21).
  function flowMenuNav(onDone) {
    const vis = e => !!e && e.isConnected && !e.disabled && e.getClientRects().length > 0;
    let n = 0, leftAt = 0;
    const t = setInterval(() => {
      n++;
      const r = GM_getValue('flow_run', null);
      if (!r || r.stage !== 'nav') { clearInterval(t); return; }
      const leave = document.querySelector('#clear_ctr_button');
      if (vis(leave) && /leave\s*ctr/i.test(String(leave.value || leave.textContent || '')) && Date.now() - leftAt > 4000) { leftAt = Date.now(); leave.click(); return; }
      const fl = document.querySelector('#cell21');
      if (vis(fl) && /^FLOW$/i.test(fl.textContent.trim())) {
        clearInterval(t); GM_setValue('flow_run', { ...r, stage: 'door', ts: Date.now() }); fl.click();
        if (onDone) setTimeout(onDone, 3000);   // same page (no reload): resume here
        return;
      }
      if (n > 100) { clearInterval(t); GM_setValue('flow_run', null);
        alert('SDC Auto Sweeper: could not find Leave Ctr / FLOW. Open FLOW yourself, then click Run all ready again.'); }
    }, 250);
  }
    W0.__krb3Main = true;

  // Site picked in the panel's SDC dropdown (default KRB3). Each site keeps its own door barcode list.
  const SITE = (GM_getValue('site', 'KRB3') || 'KRB3').toUpperCase();
  const RODEO = 'https://rodeo-iad.amazon.com/' + SITE;

  // Door placard barcode UUIDs — verified by Uriel Soriano 2026-11-13 (OB Dock Door Data.xlsx).
  const KRB3_DOORS = {
    DD202: 'fcbe2ba5-6095-e4df-8660-3cfa54015b66',
    DD203: '30be2ba5-9f89-ae5d-28d9-e07b3598dfab',
    DD204: '60be2ba6-2419-e912-6766-95f22cbafae8',
    DD205: '86be2ba6-3329-f426-77e0-7c7041b8956e',
    DD206: 'a6be2ba6-778d-68e3-b1f9-0319fa007c8a',
    DD207: '74be2ba6-45a8-e4f0-8a86-98b94e3a1eca',
    DD208: '5cbe2ba6-93b3-7c7e-d71d-e51462292f9b',
    DD209: 'bebe2ba6-b337-b3cd-62a0-fcab54053074',
    DD210: 'f6be2ba6-d859-fcbe-1d6a-12cb0e822c37',
    DD211: 'a8be2ba6-e799-b6fa-feff-01c8af426e00',
    DD212: '22be2bb1-382f-7ae0-14f0-8758d95a4612',
    DD213: '6ebe2bb1-471a-a61d-018d-85b73ecaeea7',
    DD214: '32be2bb1-7d86-239c-75fb-d7109710bd66',
  };
  // KRB3 uses the built-in list; any other site uses the doors entered in "Manage doors" (saved per site)
  const DOOR_UUID = Object.assign({}, SITE === 'KRB3' ? KRB3_DOORS : {}, GM_getValue('door_uuids_' + SITE, {}) || {});


  // ---------- shared helpers ----------
  const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
  // SSP "07-Nov-26 16:00" -> Rodeo "2026-11-07 16:00"
  const normCpt = s => { const m = (s || '').match(/(\d{2})-([A-Za-z]{3})-(\d{2})\s+(\d{2}:\d{2})/); return m ? `20${m[3]}-${MON[m[2]]}-${m[1]} ${m[4]}` : ''; };
  const isLoading = s => /Loading[\s_]*In[\s_]*Progress/i.test(s || '');
  const dwellMin = s => {
    const t = (s || '').trim();
    const exact = t.match(/^(\d+)m\|/);                     // "1221m|20h 21m" from Rodeo's hidden minutes span
    if (exact) return +exact[1];
    const bare = t.match(/^(\d+)\s+\d+\s*[dhm]/i);          // "1221 20h 21m": leading number = total MINUTES
    if (bare) return +bare[1];
    const d = t.match(/(\d+)\s*d/i), h = t.match(/(\d+)\s*h/i), mi = t.match(/(\d+)\s*m\b/i);
    return (d ? d[1] * 1440 : 0) + (h ? h[1] * 60 : 0) + (mi ? +mi[1] : 0);
  };

  const fmtMin = m => !m ? '-' : m >= 1440 ? `${Math.floor(m / 1440)}d ${Math.floor(m % 1440 / 60)}h` : `${Math.floor(m / 60)}h ${m % 60}m`;
  const fmtDwell = s => { const m = dwellMin(s); return m ? fmtMin(m) : (s || ''); };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Rodeo ----------
  function rodeoGet(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET', url, timeout: 30000,
        onload: r => r.status === 200 ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status)),
        onerror: () => reject(new Error('network error (are you signed in to Rodeo?)')),
        ontimeout: () => reject(new Error('timeout')),
      });
    });
  }
  function parseItemList(html, all, anyId) {   // anyId: keep every scannable (Crossdock items are often not csX)
    const doc = new DOMParser().parseFromString(html, 'text/html');
    for (const t of doc.querySelectorAll('table')) {
      const heads = [...t.querySelectorAll('thead th, tr:first-child th')].map(h => h.textContent.trim());
      const iS = heads.indexOf('Scannable ID');
      if (iS < 0) continue;
      const col = n => heads.indexOf(n);
      const iD = col('Destination Warehouse ID'), iW = col('Work Pool'), iN = col('Need To Ship By Date'),
            iP = col('Process Path'), iO = col('Outer Scannable ID'), iOT = col('Outer Container Type'),
            iQ = col('Quantity'), iDw = col('Dwell Time'), iSt = col('Status'), iSF = col('Stacking Filter');
      const visText = td => {
        const k = td.cloneNode(true);
        k.querySelectorAll('[hidden],[style*="display:none"],[style*="display: none"],.hidden,.hide,.sortValue,.sort-value,.sortkey').forEach(n => n.remove());
        return k.textContent.replace(/\s+/g, ' ').trim();
      };
      const parsed = [...t.querySelectorAll('tbody tr')].map(tr => {
        const tds = [...tr.querySelectorAll('td')];
        const c = tds.map(td => td.textContent.trim());
        let dwM = null;
        if (iDw >= 0 && tds[iDw]) {
          const sp = tds[iDw].querySelector('.dwell-time-minutes');
          if (sp && /^\d+$/.test(sp.textContent.trim())) dwM = +sp.textContent.trim();   // Rodeo's exact dwell in MINUTES
          const k = tds[iDw].cloneNode(true); k.querySelectorAll('.dwell-time-minutes').forEach(n => n.remove());
          c[iDw] = visText(k);
        }
        const g = i => (i >= 0 ? c[i] : '') || '';
        let dest = g(iD);
        if (!/^[A-Z0-9]{4}$/.test(dest)) dest = ((g(iSF).match(/->\s*([A-Z0-9]{4})/) || [])[1]) || dest;   // Crossdock: destination is in the stacking filter
        return { csx: g(iS), dest, sf: g(iSF), wp: g(iW), cpt: g(iN), pp: g(iP), outer: g(iO),
                 outerType: g(iOT), qty: g(iQ), dwell: dwM !== null ? `${dwM}m|${g(iDw)}` : g(iDw), status: g(iSt) };
      });
      const keep = parsed.filter(r => /^csX/.test(r.csx) || (anyId && r.csx && !/^paX|^dz-/i.test(r.csx)) || (all && /^paX/.test(r.outer)));
      keep.total = parsed.length;
      return keep;
    }
    return [];
  }
  // Rodeo pages ItemList at 1000 rows; walk every page (pager.<TYPE>.currentPage=N).
  async function rodeoAllPages(baseUrl, maxPages = 15, all = false, anyId = false) {
    const type = (baseUrl.match(/shipmentType=([A-Z_]+)/) || [])[1] || 'TRANSSHIPMENTS';
    const out = [], seen = new Set();
    let pages = 0;
    for (let n = 1; n <= maxPages; n++) {
      const url = baseUrl + `&pager.${type}.pageSize=1000&pager.${type}.currentPage=${n}`;
      const rows = parseItemList(await rodeoGet(url), all, anyId);
      pages = n;
      let added = 0;
      rows.forEach(r => {
        const k = r.csx && !/^paX/i.test(r.csx) && (anyId || /^csX/.test(r.csx)) ? r.csx : 'pa:' + r.outer + '|' + r.dest;   // no csX -> count the paX once
        if (!seen.has(k)) { seen.add(k); out.push(r); added++; }
      });
      if ((rows.total ?? rows.length) < 990 || added === 0) break;
    }
    out.pages = pages;
    out.capped = pages >= maxPages;
    return out;
  }
  // ---------- VRID compliance (from the SSP feed; set SSP's date range to cover the week) ----------
  function vridCompliance() {
    const ssp = GM_getValue('ssp_doors', null);
    if (!ssp || !ssp.rows.length) return alert('No SSP data yet — open SSP OB Dock in another tab.');
    const norm = s => (s || '').replace(/SSP_DM_/g, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    const st = r => norm(r.rawStatus || r.status) || '-';
    const done = s => /complet|departed/i.test(s), cancelled = s => /cancel/i.test(s);
    const started = s => /loading|finished|complet|departed|ready/i.test(s);
    const today = new Date().toLocaleDateString('en-CA');
    const day = r => (normCpt(r.sdt) || normCpt(r.cpt)).slice(0, 10);
    const seen = new Set(), rows = ssp.rows.filter(r => { const k = r.vrid || (r.dest + r.cpt + r.door); if (seen.has(k)) return false; seen.add(k); return true; })
      .map(r => ({ ...r, s: st(r), d: day(r) })).filter(r => r.d)
      .sort((a, b) => (normCpt(a.sdt) || normCpt(a.cpt)).localeCompare(normCpt(b.sdt) || normCpt(b.cpt)) || a.dest.localeCompare(b.dest));
    const past = rows.filter(r => r.d < today && !done(r.s));                 // not completed — includes Cancelled
    const tod = rows.filter(r => r.d === today);
    const hrsOut = r => { const t = Date.parse((normCpt(r.sdt) || normCpt(r.cpt)).replace(' ', 'T')); return isNaN(t) ? NaN : (t - Date.now()) / 3600000; };
    const futAll = rows.filter(r => r.d > today);
    const fut = futAll.filter(r => cancelled(r.s) || (started(r.s) && hrsOut(r) > 24));   // NOT compliant: cancelled, or started/loading/completed >24h before departure
    const futOk = futAll.filter(r => !cancelled(r.s) && started(r.s) && !(hrsOut(r) > 24));
    futAll.forEach(r => r.h = hrsOut(r));
    const todC = tod.filter(r => cancelled(r.s)).length;
    const days = rows.map(r => r.d); const range = days.length ? `${days[0]} → ${days[days.length - 1]}` : '-';
    const badge = s => { const c = done(s) ? '#188038' : cancelled(s) ? '#a50e0e' : /loading/i.test(s) ? '#1a73e8' : /finished/i.test(s) ? '#7a5c00' : '#333';
      return `<span style="color:${c};font-weight:700">${esc(s)}</span>`; };
    const myVer = (typeof GM_info !== 'undefined' && GM_info.script.version) || '';
    const sspOld = (ssp.ver || '') !== myVer || (rows.length && !rows.some(r => r.sdt));
    const needCase = new Set([...past, ...fut].map(r => r.vrid).filter(Boolean));
    const caseCell = r => needCase.has(r.vrid) ? `<td class="case" data-v="${esc(r.vrid)}"><span class="g">checking Relay…</span></td>` : '<td></td>';
    const tbl = (list, flag, showH) => !list.length ? '<p class="ok">✓ None</p>' : `<table><thead><tr><th>#</th><th>VRID</th><th>Dest</th><th>SDT</th>${showH ? '<th>Hrs to SDT</th>' : ''}<th>CPT</th><th>Status</th><th>Relay case</th><th>Since</th><th>Door</th><th>Trailer</th><th>Carrier</th></tr></thead><tbody>
      ${list.map((r, i) => `<tr class="${flag ? flag(r) : ''}"><td>${i + 1}</td><td class="m b"><a href="${relayUrl(r.vrid)}" target="_blank">${esc(r.vrid)}</a></td><td class="b">${esc(r.dest)}</td><td>${esc(r.sdt)}</td>${showH ? `<td class="b">${isNaN(r.h) ? '-' : r.h.toFixed(1) + 'h'}</td>` : ''}<td>${esc(r.cpt)}</td>
        <td>${badge(r.s)}</td>${caseCell(r)}<td>${esc(r.since)}</td><td>${esc(r.door)}</td><td>${esc(r.trailer)}</td><td>${esc(r.carrier)}</td></tr>`).join('')}</tbody></table>`;
    const relayUrl = v => `https://track.relay.amazon.dev/view/NA:VR:${encodeURIComponent(v)}?m=trip&type=vehicleRun&r=na&q=${encodeURIComponent(v)}`;
    // ---- Rodeo DA backlog: RTP + PNYP + PickingPicked csX on future CPTs, by destination, vs. a VRID departing within 24h ----
    const sdtMs = r => Date.parse((normCpt(r.sdt) || normCpt(r.cpt)).replace(' ', 'T'));
    const POOLS = [['ReadyToPick', 'RTP'], ['PickingNotYetPicked', 'PNYP'], ['PickingPicked', 'PP']];
    const buildDa = items => {
      const nowS = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' ');
      const seenC = new Set(), map = {};
      items.forEach(p => {
        if (!p.cpt || p.cpt < nowS || seenC.has(p.uid)) return;            // future CPTs only; one count per csX (or per paX when no csX)
        seenC.add(p.uid);
        const d = map[p.dest] = map[p.dest] || { dest: p.dest, n: 0, nCsx: 0, nPa: 0, units: 0, RTP: 0, PNYP: 0, PP: 0, cpts: new Set() };
        d.n++; p.isPa ? d.nPa++ : d.nCsx++; d.units += +p.qty || 0; d[p.pool]++; d.cpts.add(p.cpt);
      });
      return Object.values(map).map(d => {
        const v = rows.filter(r => r.dest === d.dest && !cancelled(r.s) && !done(r.s))
          .map(r => ({ r, h: (sdtMs(r) - Date.now()) / 3600000 })).filter(x => !isNaN(x.h)).sort((a, b) => a.h - b.h);
        const in24 = v.filter(x => x.h <= 24 && (x.h >= 0 || /loading|finished/i.test(x.r.s)));
        const next = in24[0] || v.find(x => x.h >= 0) || null;
        const cp = [...d.cpts].sort();
        return { ...d, cptFirst: cp[0] || '', next, ok: in24.length > 0, n24: in24.length };
      }).sort((a, b) => (a.ok - b.ok) || b.n - a.n);
    };
    const daTblOf = da => !da.length ? '<p class="g">No RTP / PNYP / PickingPicked csX or paX on future CPTs.</p>' : `<table><thead><tr><th>#</th><th>Dest</th><th title="csX, plus paX for items with no csX">Containers</th><th>csX</th><th>paX</th><th>RTP</th><th>PNYP</th><th>PP</th><th>Units</th><th>Next CPT</th>
        <th>VRID</th><th>SDT</th><th>Hrs to SDT</th><th>VRID status</th><th>Door</th><th>Compliant</th></tr></thead><tbody>
      ${da.map((d, i) => { const x = d.next, r = x && x.r;
        return `<tr class="${d.ok ? 'good' : 'flag'}"><td>${i + 1}</td><td class="b">${esc(d.dest)}</td><td class="b">${d.n}</td><td>${d.nCsx}</td><td>${d.nPa || ''}</td><td>${d.RTP}</td><td>${d.PNYP}</td><td>${d.PP}</td><td>${d.units}</td>
        <td>${esc(d.cptFirst.slice(5))}</td>
        <td class="m b">${r ? `<a href="${relayUrl(r.vrid)}" target="_blank">${esc(r.vrid)}</a>${d.n24 > 1 ? ` <small>+${d.n24 - 1}</small>` : ''}` : '-'}</td>
        <td>${r ? esc(r.sdt || r.cpt) : '-'}</td><td class="b">${x ? x.h.toFixed(1) + 'h' : '-'}</td><td>${r ? badge(r.s) : '-'}</td><td>${r ? esc(r.door) : '-'}</td>
        <td class="b">${d.ok ? '✓ VRID within 24h' : r ? '✗ next VRID &gt;24h out' : '✗ no VRID scheduled'}</td></tr>`; }).join('')}</tbody></table>`;
    const w = window.open('', '_blank'); if (!w) return alert('Pop-up blocked — allow pop-ups for this site.');
    w.document.write(`<!doctype html><html><head><title>${SITE} VRID Compliance</title><style>
      body{font:12px Arial,sans-serif;margin:14px;color:#000} h1{font-size:18px;margin:0} .sub{color:#444;margin:3px 0 10px}
      h2{font-size:14px;color:#fff;padding:5px 8px;margin:14px 0 0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .past{background:#a50e0e}.tod{background:#232f3e}.fut{background:#b06000}.da{background:#1a4d8f}
      table{border-collapse:collapse;width:100%} th,td{border:1px solid #999;padding:3px 6px;text-align:left;white-space:nowrap}
      th{background:#eee} tbody tr:nth-child(even){background:#f7f7f7} .m{font-family:Consolas,monospace}.b{font-weight:700}
      tr.flag td{background:#fde0dc!important} tr.good td{background:#d4f5d4!important} .g{color:#777} td.case{white-space:normal;min-width:2.2in;font-size:11px} .nocase{color:#fff;background:#a50e0e;font-weight:700;padding:0 4px} .hascase{color:#146c2e;font-weight:700} .cl{display:block} .ok{color:#188038;font-weight:700;margin:6px 0}
      .cards{display:flex;gap:10px;margin:8px 0} .card{border:2px solid;border-radius:6px;padding:6px 12px;font-size:13px}
      .card b{font-size:22px;display:block} @media print{.np{display:none}}
    </style></head><body>
      <button class="np" onclick="print()" style="float:right;padding:6px 14px;font-weight:700">Print</button>
      <h1>${SITE} VRID Compliance</h1>
      <div class="sub">Generated ${esc(new Date().toLocaleString())} · SSP data ${((Date.now() - ssp.ts) / 60000).toFixed(0)} min old · ${rows.length} VRIDs, ${esc(range)}<br>
        Covers whatever date range SSP is set to — set SSP From/To to the past day through next 7 days and Show 100.<br>
        ${sspOld ? `<b style="color:#a50e0e">SSP tab is running an older copy of the tool (${esc(ssp.ver || 'unknown')}) — refresh the SSP tab, wait 30 seconds, then reopen this report. SDT and Carrier stay blank until then.</b><br>` : ''}
        <span id="relaySt" class="g"></span></div>
      <div class="cards">
        <div class="card" style="border-color:#a50e0e;color:#a50e0e"><b>${past.length}</b>Past, not completed</div>
        <div class="card" style="border-color:#232f3e"><b>${tod.length}</b>Today</div>
        <div class="card" style="border-color:#a50e0e;color:#a50e0e"><b>${fut.length}</b>Future, cancelled or started &gt;24h early<br><small>not compliant</small></div>
        <div class="card" style="border-color:#188038;color:#188038"><b>${futOk.length}</b>Future, started within 24h<br><small>compliant</small></div>
        <div class="card" id="daCard" style="border-color:#1a4d8f;color:#1a4d8f"><b id="daN">…</b>DA BL dests with no VRID in 24h<br><small id="daOf">loading Rodeo…</small></div></div>
      <h2 class="da">RODEO DA BACKLOG — RTP / PNYP / PickingPicked csX (or paX when no csX) on future CPTs, by destination · <span style="background:#d4f5d4;color:#146c2e;padding:0 4px">green</span> = VRID departing within 24h · <span style="background:#fde0dc;color:#a50e0e;padding:0 4px">red</span> = none</h2><div id="daBox"><p class="g">Pulling Rodeo ReadyToPick, PickingNotYetPicked and PickingPicked (all pages)…</p></div>
      <h2 class="past">PAST VRIDs — not completed in SSP, incl. cancelled (${past.length})</h2>${tbl(past, () => 'flag')}
      <h2 class="tod">TODAY'S VRIDs (${tod.length})${todC ? ` — <span style="background:#fde0dc;color:#a50e0e;padding:0 4px">${todC} cancelled</span>` : ''}</h2>${tbl(tod, r => cancelled(r.s) ? 'flag' : '')}
      
      <h2 class="fut">FUTURE VRIDs (${futAll.length}) — <span style="background:#fde0dc;color:#a50e0e;padding:0 4px">red</span> = cancelled, or started/loading/completed more than 24h before SDT (${fut.length}) · <span style="background:#d4f5d4;color:#146c2e;padding:0 4px">green</span> = started within 24h (${futOk.length})</h2>
      ${tbl(futAll, r => cancelled(r.s) ? 'flag' : started(r.s) ? (r.h > 24 ? 'flag' : 'good') : '', true)}
    </body></html>`);
    w.document.close();
    (async () => {
      const box = () => w.document.getElementById('daBox');
      try {
        const all = [];
        for (const [wp, tag] of POOLS) {
          if (box()) box().innerHTML = `<p class="g">Pulling Rodeo ${tag}…</p>`;
          const list = await rodeoAllPages(`${RODEO}/ItemList?_enabledColumns=on&WorkPool=${wp}&enabledColumns=OUTER_SCANNABLE_ID&shipmentType=TRANSSHIPMENTS`, 40, true);
          list.forEach(r => all.push({ ...r, pool: tag, isPa: !/^csX/.test(r.csx || ''), uid: /^csX/.test(r.csx || '') ? r.csx : 'pa:' + r.outer + '|' + r.dest }));
          if (list.capped && box()) box().insertAdjacentHTML('beforeend', `<p class="warn">${tag}: hit 40-page limit, counts may be low.</p>`);
        }
        const da = buildDa(all), bad = da.filter(d => !d.ok).length;
        if (w.closed) return;
        box().innerHTML = daTblOf(da);
        const c = w.document.getElementById('daCard'); const col = bad ? '#a50e0e' : '#188038';
        c.style.borderColor = col; c.style.color = col;
        w.document.getElementById('daN').textContent = bad;
        w.document.getElementById('daOf').textContent = `of ${da.length} dests · ${da.reduce((t, d) => t + d.nCsx, 0)} csX + ${da.reduce((t, d) => t + d.nPa, 0)} paX`;
      } catch (e) { if (box()) box().innerHTML = `<p class="warn">Rodeo error: ${esc(e.message)} — make sure you're signed in to Rodeo.</p>`; }
    })();
    // ---- Relay case check for every non-compliant VRID ----
    const items = rows.filter(r => needCase.has(r.vrid)).map(r => { const t = Date.parse((normCpt(r.sdt) || normCpt(r.cpt)).replace(' ', 'T')); return { vrid: r.vrid, t: isNaN(t) ? '' : t }; });
    const sEl = () => w.document.getElementById('relaySt');
    if (!items.length) { if (sEl()) sEl().textContent = 'No non-compliant VRIDs to check in Relay.'; return; }
    const reqId = 'r' + Date.now();
    GM_setValue('relay_req', { id: reqId, ts: Date.now(), items });
    const t0 = Date.now();
    const paint = () => {
      if (w.closed) return clearInterval(tm);
      const alive = GM_getValue('relay_alive', null), live = alive && Date.now() - alive.ts < 12000;
      const res = GM_getValue('relay_cases', null);
      const by = res && res.id === reqId ? res.byVrid || {} : {};
      let n = 0, withCase = 0, noCase = 0;
      w.document.querySelectorAll('td.case').forEach(td => {
        const x = by[td.dataset.v]; if (!x) return; n++;
        if (x.err) { td.innerHTML = `<span class="g" title="${esc(x.raw || '')}">Relay: ${esc(x.err)}</span>`; return; }
        if (!x.cases.length) { noCase++; td.innerHTML = '<span class="nocase">NO CASE</span>'; return; }
        withCase++;
        td.innerHTML = `<span class="hascase">✓ ${x.cases.length} case${x.cases.length > 1 ? 's' : ''}</span>` +
          x.cases.map(c => `<span class="cl"><b class="m">${esc(c.id)}</b> ${esc(c.status)} — ${esc(c.title)}</span>`).join('');
      });
      const done = res && res.id === reqId && res.done === reqId;
      const s = sEl(); if (!s) return;
      if (!live && !n) s.innerHTML = `<b style="color:#a50e0e">Relay not open:</b> open <a href="https://track.relay.amazon.dev/" target="_blank">Relay Track &amp; Trace</a> in another tab (signed in), search any trip once, then reopen this report.`;
      else if (alive && !alive.haveAuth && !n) s.innerHTML = '<b style="color:#b06000">Relay tab is open but hasn\'t loaded a trip yet</b> — search any VRID in Relay once so the tool can use its sign-in.';
      else s.innerHTML = `Relay case check: ${n}/${items.length} checked · <span class="hascase">${withCase} with case</span> · <span class="nocase">${noCase} no case</span>${done ? '' : ' · checking…'}`;
      if (done || Date.now() - t0 > 6 * 60000) clearInterval(tm);
    };
    const tm = setInterval(paint, 1500); paint();
  }

  // =========================================================
  // PART 1 — SSP page: background capture only (destination -> door).
  //          Keep this tab open; everything is shown on the Trickle page.
  // =========================================================
  if (location.host === 'trans-logistics.amazon.com') {
    const badge = document.createElement('div');
    badge.style.cssText = 'position:fixed;bottom:8px;left:8px;z-index:99999;background:#232f3e;color:#fff;padding:4px 8px;border-radius:5px;font:11px sans-serif;opacity:.85';
    document.body.appendChild(badge);
    // Read ALL loads, ignoring whatever is typed in SSP's search box or which table page is showing.
    // 1) Prefer the DataTables API (every row, unfiltered, all pages).
    // 2) If that isn't available and the SSP search box has text, keep the last full capture instead.
    const sspFilterText = () => [...document.querySelectorAll('.dataTables_filter input, input[aria-controls="dashboard"]')]
      .map(i => i.value.trim()).filter(Boolean).join(' ');
    const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const allRowNodes = () => {
      for (const $j of [W.jQuery, W.$, W.$j].filter(Boolean)) {
        try {
          if (!$j.fn || !$j.fn.dataTable) continue;
          const tbl = $j('#dashboard');
          if ($j.fn.dataTable.isDataTable && $j.fn.dataTable.isDataTable('#dashboard') && tbl.DataTable) {
            const n = tbl.DataTable().rows({ search: 'none', page: 'all', order: 'index' }).nodes().toArray();
            if (n.length) return { nodes: n, full: true };
          }
          const legacy = tbl.dataTable();
          if (legacy && legacy.fnGetNodes) { const n = legacy.fnGetNodes(); if (n && n.length) return { nodes: [...n], full: true }; }
        } catch (e) { /* try next */ }
      }
      return { nodes: [...document.querySelectorAll('#dashboard tbody tr')], full: false };
    };
    // If the table API isn't reachable, show every load on one page so nothing on page 2+ is missed.
    let lengthBumped = false;
    const showAllRows = () => {
      if (lengthBumped) return;
      const sel = document.querySelector('select[name="dashboard_length"]');
      if (!sel) return;
      const opts = [...sel.options].map(o => o.value);
      const best = opts.includes('-1') ? '-1' : opts.sort((a, b) => +b - +a)[0];
      if (sel.value !== best) { sel.value = best; sel.dispatchEvent(new Event('change', { bubbles: true })); if (W.jQuery) try { W.jQuery(sel).trigger('change'); } catch (e) {} }
      lengthBumped = true;
    };
    const paged = () => { const t = document.querySelector('#dashboard_info, .dataTables_info'); const m = t && t.textContent.match(/of\s+([\d,]+)\s+entries/i); const shown = document.querySelectorAll('#dashboard tbody tr').length; return m ? { total: +m[1].replace(/,/g, ''), shown } : null; };
    const capture = () => {
      const t = document.querySelector('#dashboard');
      if (!t) return;
      let { nodes, full } = allRowNodes();
      if (!full) showAllRows();
      const filterText = sspFilterText();
      if (!full && filterText) {
        const prev = GM_getValue('ssp_doors', null);
        badge.textContent = `Trickle feed: paused while SSP search "${filterText}" is active — keeping last full capture` +
          (prev ? ` (${new Date(prev.ts).toLocaleTimeString()})` : '');
        return;
      }
      const heads = [...t.querySelectorAll('thead tr:first-child th, thead th')].map(h => h.textContent.replace(/\s+/g, ' ').trim());
      const iT = heads.indexOf('Trailer'), iC = heads.indexOf('CPT'), iV = heads.indexOf('VR Id'), iSD = heads.indexOf('SDT'), iCa = heads.indexOf('Carrier'), iSt = heads.indexOf('Status');
      const parseNodes = list => {
        const out = []; let windowStart = '';
        list.forEach(tr => {
          // join cell texts with separators; rows from the table API are often detached, where innerText runs cells together
          const cells = [...tr.querySelectorAll('td,th')].map(td => (td.textContent || '').replace(/\s+/g, ' ').trim());
          const txt = cells.length ? cells.join(' | ') : (tr.textContent || '').replace(/\s+/g, ' ');
          const win = txt.match(/Scheduled[\s_]*Departure[\s_]*Window:?\s*(\d{2}-[A-Za-z]{3}-\d{2}\s+\d{2}:\d{2})/i);
          if (win && !/->/.test(txt)) { windowStart = win[1]; return; }
          const m = txt.match(new RegExp(SITE + '\\s*-(?:>|&gt;)\\s*([A-Z0-9]{4})(?![A-Z0-9])'));
          if (!m) return;
          const door = (txt.match(/(?:^|[^A-Z0-9])(DD\d{3}|PS\d{3,4})(?![0-9])/) || [])[1] || '-';
          const stSrc = iSt >= 0 && cells[iSt] ? cells[iSt] : txt;   // read the Status column itself when we can
          const status = (stSrc.match(/(SSP_DM_)?[A-Za-z_ ]*?(Loading[\s_]*In[\s_]*Progress|Finished[\s_]*Loading|Ready[\s_]*to[\s_]*Depart|SCHEDULED|Scheduled|Cancelled|Departed|Completed)/) || [''])[0];
          const since = (txt.match(/Since\s+((?:\d+d\s*)?\d+h\s*\d+m|\d+\s*Hours?(?:\s*\d+m)?)/i) || [])[1] || '';
          const cptCell = iC >= 0 ? cells[iC] || '' : '';
          const cpt = (cptCell.match(/\d{2}-[A-Za-z]{3}-\d{2}\s+\d{2}:\d{2}/) || [])[0] || windowStart;
          const DRE = /\d{2}-[A-Za-z]{3}-\d{2}\s+\d{2}:\d{2}/;
          let sdt = ((iSD >= 0 ? cells[iSD] : '') || '').match(DRE);
          if (!sdt) {                                   // fallback: date cells run TRT, SDT, CPT (, ADT) — SDT is the 2nd
            const dc = cells.map(c => (c.match(DRE) || [])[0]).filter(Boolean);
            if (dc.length >= 2) sdt = [dc[1]];
          }
          let carrier = iCa >= 0 ? cells[iCa] || '' : '';
          if (!carrier) carrier = (txt.match(/([A-Z0-9]{3,6})\s*\[(ATS_[A-Z_]+)\]/) || []).slice(1).join(' ');
          const rawSt = (iSt >= 0 ? cells[iSt] || '' : status).replace(/Since.*$/i, '').trim();
          out.push({ dest: m[1], door, cpt, status, since, sdt: sdt ? sdt[0] : '', carrier, rawStatus: rawSt || status,
            trailer: iT >= 0 ? cells[iT] || '' : '', vrid: (iV >= 0 ? cells[iV] || '' : '').split(' ')[0] });
        });
        return out;
      };
      let rows = parseNodes(nodes);
      if (full && !rows.length) { full = false; rows = parseNodes([...document.querySelectorAll('#dashboard tbody tr')]); }
      let out = rows;
      if (!full) {
        const prev = (GM_getValue('ssp_doors', null) || { rows: [] }).rows;
        const now = Date.now(), key = r => r.vrid || (r.dest + '|' + r.door + '|' + r.cpt);
        const seen = new Set(rows.map(key));
        rows.forEach(r => r.seen = now);
        out = rows.concat(prev.filter(r => !seen.has(key(r)) && now - (r.seen || 0) < 10 * 60000));
      }
      GM_setValue('ssp_doors', { ts: Date.now(), rows: out, ver: (typeof GM_info !== 'undefined' && GM_info.script.version) || '' });
      const pg = paged();
      badge.textContent = `Trickle feed: ${out.filter(r => isLoading(r.status)).length} loading / ${out.length} loads` +
        `${full ? ' (all pages)' : pg && pg.total > pg.shown ? ` — WARNING: SSP shows ${pg.shown} of ${pg.total}, set "Show" to All/100` : ''} · ${new Date().toLocaleTimeString()}`;
    };
    // re-capture when the SSP search box changes (so clearing it updates right away)
    document.addEventListener('input', e => { if (e.target.closest && e.target.closest('.dataTables_filter')) setTimeout(capture, 800); }, true);
    const vb = document.createElement('button');
    vb.textContent = '📋 VRID compliance';
    vb.title = 'Open the VRID compliance report from this SSP page';
    vb.style.cssText = 'position:fixed;bottom:8px;left:8px;z-index:99999;font:700 12px sans-serif;padding:5px 10px;border:2px solid #232f3e;border-radius:5px;background:#fff;cursor:pointer';
    badge.style.left = '170px';
    document.body.appendChild(vb);
    vb.onclick = () => { capture(); vridCompliance(); };
    capture();
    setInterval(capture, 30000);
    let mo; new MutationObserver(() => { clearTimeout(mo); mo = setTimeout(capture, 1500); })
      .observe(document.querySelector('#dashboard') || document.body, { childList: true, subtree: true });
    return;
  }

  // =========================================================
  // PART 2 — Trickle page: control panel + runner
  // =========================================================
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // Timer that keeps running when this tab is in the background (Web Worker; falls back to setTimeout) — idea from SDC Sweeper
  const bgSleep = (() => {
    let w = null, id = 0; const cb = new Map();
    try {
      w = new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)'], { type: 'text/javascript' })));
      w.onmessage = e => { const f = cb.get(e.data); if (f) { cb.delete(e.data); f(); } };
      w.onerror = () => { w = null; };
    } catch (_) { w = null; }
    return ms => new Promise(r => {
      if (!w) return setTimeout(r, ms);
      const i = ++id; cb.set(i, r); w.postMessage({ id: i, ms });
      setTimeout(() => { if (cb.has(i)) { cb.delete(i); r(); } }, ms + 1500);   // safety net
    });
  })();
  const log = [];
  let stopFlag = false;
  let queue = []; // {csx, dest, wp, door, uuid, status, note}

  async function verifyInRodeo(csx) {
    const html = await rodeoGet(`${RODEO}/ItemList?_enabledColumns=on&enabledColumns=OUTER_SCANNABLE_ID&scannableId=${encodeURIComponent(csx)}`);
    const rows = parseItemList(html, false, true).filter(r => r.csx === csx);
    return rows[0] || null;
  }
  async function scrapeRodeo(dateStr, timeStr, processPath) {
    const cpt = new Date(`${dateStr}T${timeStr}:00`).getTime(); // local (site) time
    const url = `${RODEO}/ItemList?_enabledColumns=on&WorkPool=PickingPicked` +
      `&enabledColumns=OUTER_SCANNABLE_ID&ExSDRange.RangeStartMillis=${cpt - 1}` +
      `&ExSDRange.RangeEndMillis=${cpt + 60000}&ProcessPath=${encodeURIComponent(processPath)}` +
      `&shipmentType=TRANSSHIPMENTS`;
    return rodeoAllPages(url);
  }

  // ---------- Door resolution ----------
  function overrides() {
    const map = {};
    (el('#tk-ovr').value || '').split(/[\n,;]+/).forEach(s => {
      const m = s.trim().toUpperCase().match(/^([A-Z0-9]{4})\s*[=:]\s*(DD\d{3})$/);
      if (m) map[m[1]] = m[2];
    });
    return map;
  }
  // Every DD door SSP currently shows Loading In Progress for a destination, earliest CPT first
  const sspAgeMin = () => { const ssp = GM_getValue('ssp_doors', null); return ssp ? (Date.now() - ssp.ts) / 60000 : Infinity; };
  function liveDoorsFor(dest) {
    const ssp = GM_getValue('ssp_doors', null); if (!ssp) return [];
    return [...new Set(ssp.rows.filter(r => r.dest === dest && /Loading[\s_]*In[\s_]*Progress/i.test(r.status) && /^DD\d{3}$/.test(r.door) && DOOR_UUID[r.door])
      .sort((a, b) => normCpt(a.cpt).localeCompare(normCpt(b.cpt))).map(r => r.door))];
  }
  function resolveDoor(dest, prefer) {
    const ov = overrides();
    if (ov[dest]) return { door: ov[dest], src: 'override' };
    if (prefer && /^DD\d{3}$/.test(prefer)) return { door: prefer, src: 'selected door ' + prefer };
    const ssp = GM_getValue('ssp_doors', null);
    if (!ssp) return { door: null, src: 'no SSP data — open the SSP OB page in another tab' };
    const ageMin = (Date.now() - ssp.ts) / 60000;
    if (ageMin > 30) return { door: null, src: `SSP data is ${ageMin.toFixed(0)} min old — refresh SSP tab` };
    const live = ssp.rows.filter(r => r.dest === dest && /Loading[\s_]*In[\s_]*Progress/i.test(r.status) && /^DD\d{3}$/.test(r.door));
    const doors = [...new Set(live.map(r => r.door))];
    if (doors.length === 1) return { door: doors[0], src: 'SSP' };
    if (doors.length > 1) {
      const first = live.slice().sort((a, b) => normCpt(a.cpt).localeCompare(normCpt(b.cpt)))[0];
      return { door: first.door, src: `SSP (${doors.join('/')} both loading — using ${first.door}, earliest CPT; queue from a trailer row to pick)` };
    }
    return { door: null, src: 'no active DD door on SSP' };
  }

  // ---------- Trickle page driving ----------
  // Background FLOW frame (v1.39): FLOW runs inside a small frame so this page — and the panel — never reload.
  let flowFrame = null;
  const frameDoc = () => { try { return flowFrame && flowFrame.isConnected ? flowFrame.contentDocument : null; } catch (_) { return null; } };
  const frameMode = () => !!flowFrame && flowFrame.isConnected;
  const D = () => (frameMode() ? frameDoc() : document) || document;
  const bodyText = () => {
    if (frameMode()) { const fd = frameDoc(); return fd && fd.body ? (fd.body.innerText || '').replace(/\s+/g, ' ') : ''; }
    const mine = document.getElementById('tk-wrap');
    const own = mine ? mine.parentElement : null;
    return [...document.body.children].filter(e => e !== own && e.tagName !== 'SCRIPT')
      .map(e => e.innerText || '').join(' ').replace(/\s+/g, ' ');
  };
  function getInput() {
    const d = D();
    const sd = d.querySelector('#sd_input');
    if (sd && sd.offsetParent !== null && !sd.disabled) return sd;
    return [...d.querySelectorAll('input')].find(i => !i.closest('#tk-wrap') && (!i.getAttribute('type') || /^(text|search)$/i.test(i.type)) && i.offsetParent !== null);
  }
  const isFlow = () => /flow/i.test(location.pathname) || /Scan to identify|Scan package/i.test(bodyText());
  async function scan(value) {
    const inp = getInput();
    if (!inp) throw new Error('scan input not found');
    inp.focus();
    const beforeScan = bodyText();
    const W = inp.ownerDocument.defaultView || window;
    const setter = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value').set;
    setter.call(inp, value);
    inp.dispatchEvent(new W.Event('input', { bubbles: true }));
    for (const type of ['keydown', 'keypress', 'keyup']) {
      inp.dispatchEvent(new W.KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
    }
    await sleep(700);
    // Fallback if the page ignored the synthetic Enter
    if (getInput() === inp && inp.value === value && bodyText() === beforeScan) {   // only if Trickle did nothing at all — never submit twice
      const btn = D().querySelector('form input[type=submit]');
      if (btn) btn.click(); else if (inp.form) inp.form.requestSubmit();
    }
  }
  async function waitFor(fn, timeout = 8000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = fn(); if (v) return v;
      await bgSleep(250);
    }
    return null;
  }
  const TRICKLE_URL = 'https://sortcenter-menu-na.amazon.com/containerization/trickle';
  const pageState = () => {
    const t = bodyText();
    if (/Scan destination/i.test(t)) return 'dest';          // previous container still waiting for a door
    if (/Scan container to move/i.test(t)) return 'ready';
    return 'unknown';
  };
  // Make sure Trickle is back at "Scan container to move" before scanning a csX.
  // Try the page's own [X] first; if that doesn't reset it, reload and resume the run.
  async function ensureReady(remaining) {
    if (pageState() === 'ready') return true;
    const x = [...document.querySelectorAll('div,a,span,button')].find(e => e.textContent.trim() === '[X]' && !e.closest('#tk-wrap'));
    if (x) { x.click(); const ok = await waitFor(() => pageState() === 'ready', 4000); if (ok) return true; }
    const prev = GM_getValue('tk_resume', null) || {};
    const tries = (prev.tries || 0) + 1;
    if (tries > 2) {
      GM_setValue('tk_resume', null);
      setStatus('Stopped: Trickle screen would not reset after 2 reloads. Click Trickle\'s [X] or refresh, then Run again.');
      return false;
    }
    GM_setValue('tk_resume', { ts: Date.now(), queue, remaining: remaining.map(q => q.csx), tries, ver: (typeof GM_info !== 'undefined' && GM_info.script.version) || '' });
    setStatus('Resetting Trickle screen (reload) — the run will continue automatically…');
    location.href = isFlow() ? location.href : TRICKLE_URL;
    await sleep(15000);   // page is unloading
    return false;
  }
  async function trickleOne(item) {
    const before = bodyText();
    await scan(item.csx);
    // wait for a NEW destination prompt for THIS csX (not stale text from a previous container)
    const s1 = await waitFor(() => {
      const t = bodyText();
      if (t === before) return null;
      if (/Unable to find trailer|Do not load container/i.test(t)) return 'notrailer';
      if (!t.includes(item.csx)) return null;
      if (/Scan destination/i.test(t)) return 'dest';
      if (/wrong barcode|wrong FC|wrong fulfil|different FC|another FC|Error occurred|not found|invalid|not allowed|cannot|can't|unable/i.test(t)) return 'error';
      return null;
    });
    if (s1 === 'notrailer') return { ok: false, notrailer: true, note: `Trickle: "Unable to find trailer. Do not load container." — no trailer for ${item.dest} in Sort Center. Not loaded — see leadership / try FLOW`, halt: false, reset: false };
    if (s1 !== 'dest') return { ok: false, note: s1 === 'error' ? ('rejected by Trickle on csX scan' + (/wrong FC|different FC|another FC/i.test(bodyText()) ? ' (wrong FC — not a KRB3 container)' : ' (wrong barcode / not a valid SC container)') + ' — skipped') : 'no destination prompt for this csX (timeout) — skipped', halt: false, reset: true };
    const sf = (bodyText().match(/Stacking filter\s+([A-Z0-9]{4})_/i) || [])[1];
    if (sf && sf.toUpperCase() !== item.dest) {
      return { ok: false, note: `STOPPED: Trickle shows ${sf}, expected ${item.dest}. Not scanned to a door.`, halt: true, reset: true };
    }
    const before2 = bodyText();
    await scan(item.uuid);
    const s2 = await waitFor(() => {
      const t = bodyText();
      const m = t.match(new RegExp('Moved container\\W+' + item.csx + '\\W+To\\W+(\\S+?)`?\\s'));
      if (m) return 'moved:' + m[1].replace(/`/g, '');
      if (t !== before2 && /wrong barcode|Error occurred/i.test(t)) return 'error';
      return null;
    }, 10000);
    if (s2 && s2.startsWith('moved:')) return { ok: true, note: 'moved -> ' + s2.slice(6) };
    return { ok: false, note: s2 === 'error' ? `door ${item.door} UUID rejected ("wrong barcode") — check that door's placard` : 'no confirmation (timeout)', halt: true, reset: true };
  }
  const snippet = () => bodyText().slice(0, 160);

  // ---------- Pipeline ----------
  function parseDropped(text) {
    const out = [], seen = new Set();
    text.split(/\r?\n/).forEach(line => {
      const ids = line.match(/csX[A-Za-z0-9]{8}/g) || [];
      const dest = (line.toUpperCase().match(/\b(?!CSX)[A-Z]{3}\d\b/) || [])[0] || '';
      ids.forEach(id => { if (!seen.has(id)) { seen.add(id); out.push({ csx: id, dest }); } });
    });
    return out;
  }
  let planChain = Promise.resolve();
  function buildPlan(items, append) { planBusy++; const p = planChain.then(() => buildPlanNow(items, append)).finally(() => { planBusy--; }); planChain = p.catch(() => {}); return p; }
  // While a run is going, keep picking up csX that finish verifying. Returns true when more are ready, false when nothing is left.
  async function waitMoreReady() {
    while (!stopFlag) {
      if (queue.some(q => q.status === 'ready')) return true;
      if (planBusy <= 0) return false;
      const st = document.querySelector('#tk-status'); if (st) st.textContent = 'Waiting for more csX to finish verifying in Rodeo… (run continues automatically)';
      await bgSleep(500);
    }
    return false;
  }
  let planBusy = 0;
  async function buildPlanNow(items, append) {
    if (!append) queue = [];
    const have = new Set(queue.filter(q => q.status !== 'moved' && q.status !== 'failed').map(q => q.csx));
    items = items.filter(it => !have.has(it.csx));                     // don't add the same csX twice
    setStatus(`Verifying ${items.length} csX in Rodeo...`);
    for (const it of items) {
      if (stopFlag) break;
      const q = { csx: it.csx, dest: it.dest, wp: '', door: '', uuid: '', status: 'skip', note: '' };
      if (it.manual && it.door) {                       // manual door override: use that door and the destination loading there
        let r = null; try { r = await verifyInRodeo(it.csx); } catch (e) {}
        const at = [...new Set(((GM_getValue('ssp_doors', null) || { rows: [] }).rows).filter(x => x.door === it.door && isLoading(x.status)).map(x => x.dest))];
        q.wp = r ? r.wp || '' : 'not in Rodeo';
        q.dest = at[0] || (r && r.dest) || it.dest || '';
        if (!r && !isFlow()) q.note = `not in ${SITE} Rodeo — Trickle rejects these (wrong barcode / wrong FC). Use the FLOW page for these — skip`;
        else if (r && /^Loaded$/i.test(r.wp)) q.note = 'already Loaded — skip';
        else if (!DOOR_UUID[it.door]) q.note = `${it.door} has no trusted UUID`;
        else if (!q.dest) q.note = `(Override) ${it.door} isn't loading anything on SSP and Rodeo has no destination — can't set a destination`;
        else { q.door = it.door; q.uuid = DOOR_UUID[it.door]; q.status = 'ready'; q.override = true;
          q.note = '(Override)' + (at.length > 1 ? ` — ${it.door} loading ${at.join('/')}` : '') + (r && r.dest && r.dest !== q.dest ? ` — Rodeo dest ${r.dest}` : '') + (!r ? ' — not found in Rodeo' : ''); }
        queue.push(q); render(); continue;
      }
      try {
        const r = it.wp ? it : await verifyInRodeo(it.csx);
        if (!r) q.note = 'not found in Rodeo (typo / ICQA / deleted / re-stowed?)';
        else {
          q.wp = r.wp || '';
          if (q.dest && r.dest && q.dest !== r.dest) q.note = `dest mismatch: list ${q.dest} vs Rodeo ${r.dest} — using Rodeo`;
          q.dest = r.dest || q.dest;
          if (/^Loaded$/i.test(q.wp)) q.note = 'already Loaded — skip';
          else if (!/^(PickingPicked|Crossdock)/i.test(q.wp)) q.note = `work pool ${q.wp} — skip`;
          else {
            const d = resolveDoor(q.dest, it.door);
            if (!d.door) q.note = d.src;
            else if (!DOOR_UUID[d.door]) q.note = `${d.door} has no trusted UUID`;
            else {
              q.door = d.door; q.uuid = DOOR_UUID[d.door]; q.status = 'ready'; q.note = (q.note ? q.note + '; ' : '') + 'door via ' + d.src;
              if (it.manual) {
                const at = ((GM_getValue('ssp_doors', null) || { rows: [] }).rows).filter(r => r.door === d.door && isLoading(r.status)).map(r => r.dest);
                if (at.length && !at.includes(q.dest)) q.note += ` — ⚠ ${d.door} is loading ${[...new Set(at)].join('/')}, this case is ${q.dest}`;
                else if (!at.length) q.note += ` — ⚠ nothing loading at ${d.door} on SSP`;
              }
            }
          }
        }
      } catch (e) { q.note = 'Rodeo error: ' + e.message; }
      queue.push(q); render();
    }
    const n = queue.filter(q => q.status === 'ready').length, dests = new Set(queue.filter(q => q.status === 'ready').map(q => q.dest)).size;
    setStatus(`Plan ready: ${n} to trickle across ${dests} destination${dests === 1 ? '' : 's'}, ${queue.filter(q => q.status === 'skip').length} skipped. Review, then Run.`);
  }
  // ---------- FLOW mode (v1.38): rebuilt with techniques from SDC Sweeper (@lamicbis, HGR5) ----------
  // - reads FLOW's own scan field (#sd_input), route (#piv_1 "KRB3 -> DEST") and result boxes (#infodisplay*, green = ok, red = error)
  // - never types into a scan field that already has text; stops if the FLOW destination changes mid-run
  // - switches doors the proper way: Home -> Leave Ctr -> FLOW -> scan door placard UUID, and resumes the run after the page reloads
  const FR_KEY = 'flow_run';
  const frGet = () => { const r = GM_getValue(FR_KEY, null); if (!r || r.ver !== ME || Date.now() - r.ts > 4 * 60000) { if (r) GM_setValue(FR_KEY, null); return null; } return r; };
  const frSet = r => GM_setValue(FR_KEY, { ...(frGet() || {}), ...r, ts: Date.now(), ver: ME });
  const flowState = () => { const t = bodyText(); if (/Scan package|Add a package/i.test(t)) return 'pkg'; return 'door'; };
  const pageX = () => [...D().querySelectorAll('div,a,span,button')].find(e => e.textContent.trim() === '[X]' && !e.closest('#tk-wrap'));
  const visEl = e => !!e && e.isConnected && !e.disabled && e.getClientRects().length > 0 && (e.ownerDocument.defaultView || window).getComputedStyle(e).visibility !== 'hidden';
  const flowHome = () => [...D().querySelectorAll('input.toolbar_buttons[type="submit"]')].find(e => /home\.jpg/i.test(e.style.backgroundImage || (e.ownerDocument.defaultView || window).getComputedStyle(e).backgroundImage || '') && visEl(e));
  const flowLeave = () => { const e = D().querySelector('#clear_ctr_button'); return visEl(e) && /leave\s*ctr/i.test(String(e.value || e.textContent || '')) ? e : null; };
  function flowRoute() {
    const p = D().querySelector('#piv_1');
    const m = p && p.textContent.match(/\b([A-Z]{3}\d)\s*(?:-+>|=+>|→|➜|»|to)\s*([A-Z0-9]{4})\b/i);
    if (m) return m[2].toUpperCase();
    return ((bodyText().match(/Stacking filter\s+(?:[A-Z0-9]{3,5}\s*-\s*>\s*)?([A-Z0-9]{4})/i) || [])[1] || '').toUpperCase();
  }
  const MSG_SEL = '#infodisplay, #infodisplay_add, .infoDisplay_add';
  const msgEls = () => [...D().querySelectorAll(MSG_SEL)].filter(e => !e.closest('#tk-wrap'));
  const msgSig = e => [e.textContent, e.className, e.getAttribute('style'), e.hidden].join('|');
  const FLOW_ERR = /invalid|error|failed|not found|cannot|can't|unable|already scanned|wrong|not allowed|no active|does not|mismatch/i;
  // Scan one label into FLOW and wait for FLOW's own answer
  async function flowSubmit(value) {
    const inp = getInput();
    if (!inp || inp.readOnly) return { success: false, unconfirmed: true, message: 'FLOW scan field is not ready' };
    if (inp.value.trim()) return { success: false, unconfirmed: true, message: 'FLOW scan field already has text — clear it, then Run again' };
    const before = new Map(msgEls().map(e => [e, msgSig(e)]));
    const b0 = bodyText(), okRe = new RegExp('Added package\\W*' + value, 'i');
    // fast submit: type + Enter, no fixed wait; fall back to the form submit only if FLOW ignored the Enter
    const W = inp.ownerDocument.defaultView || window;
    const setter = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value').set;
    inp.focus(); setter.call(inp, value);
    inp.dispatchEvent(new W.Event('input', { bubbles: true }));
    for (const type of ['keydown', 'keypress', 'keyup']) inp.dispatchEvent(new W.KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    let fellBack = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 10000) {
      if (!fellBack && Date.now() - t0 > 1500 && getInput() === inp && inp.value === value && bodyText() === b0) {
        fellBack = true; const btn = D().querySelector('form input[type=submit]'); if (btn) btn.click(); else if (inp.form) inp.form.requestSubmit();
      }
      const fresh = msgEls().filter(e => e.textContent.trim() && visEl(e) && (!before.has(e) || before.get(e) !== msgSig(e)));
      for (const e of fresh) {
        const txt = e.textContent.trim().replace(/Failed to fetch container info/ig, '').trim(), col = (e.ownerDocument.defaultView || window).getComputedStyle(e).color;
        if (!txt) continue;
        if (okRe.test(txt) || col === 'rgb(0, 128, 0)') return { success: true, message: txt };
        if (FLOW_ERR.test(txt) || col === 'rgb(255, 0, 0)') return { success: false, message: txt };
      }
      const bt = bodyText();
      if (bt !== b0 && okRe.test(bt)) return { success: true, message: 'Added package ' + value };
      await bgSleep(50);
    }
    return { success: false, unconfirmed: true, message: 'no answer from FLOW within 10 s' };
  }
  // Get FLOW onto the right door. Returns 'pkg' (ready to scan cases), 'nav' (page is switching doors), or a failure code.
  async function flowOpenDoor(g, want) {
    const route = flowRoute();
    if (flowState() === 'pkg' && route === want) return 'pkg';
    if ((flowState() === 'pkg' || route) && frameMode()) {
      setStatus(`Switching FLOW to ${g.door} in the background (Home → Leave Ctr → FLOW)…`);
      if (!(await frameNav())) return 'navfail';
    } else if (flowState() === 'pkg' || route) {
      const tries = ((frGet() || {}).navTries || 0) + 1;
      if (tries > 2) return 'navfail';
      frSet({ queue, stage: 'nav', navTries: tries });
      setStatus(`FLOW is open on ${route || 'another door'} — switching to ${g.door} (Home → Leave Ctr → FLOW)…`);
      const btn = flowHome() || flowLeave() || pageX();
      if (!btn) { GM_setValue(FR_KEY, null); return 'navfail'; }
      btn.click();
      await bgSleep(1500);
      flowMenuNav(() => { if (frGet() && isFlow()) resumeFlow(); });   // if the page did not reload, finish here
      return 'nav';
    }
    const inp = getInput();
    if (!inp) return 'noinput';
    if (inp.value.trim()) return 'busy';
    setStatus(`FLOW: scanning door placard ${g.door}…`);
    const b0 = bodyText();
    await scan(g.uuid);
    return await waitFor(() => {
      const t = bodyText(); if (t === b0) return null;
      if (/no active containers/i.test(t)) return 'noactive';
      const r = flowRoute();
      if (r && r !== want) return 'wrongdest:' + r;
      if (r === want || /Scan package|Add a package/i.test(t)) return 'pkg';
      if (msgEls().some(e => visEl(e) && FLOW_ERR.test(e.textContent.replace(/Failed to fetch container info/ig, '')))) return 'err';
      return null;
    }, 10000) || 'timeout';
  }
  function resumeFlow() {
    const fr = frGet(); if (!fr) return;
    if (!(fr.queue || []).some(q => q.status === 'ready')) { GM_setValue(FR_KEY, null); return; }
    queue = fr.queue; render();
    setStatus('FLOW door switched — continuing the run…');
    setTimeout(() => runFlow(0, true), 1500);
  }
  // Open FLOW inside a small frame on this page. Returns false if Sort Center blocks framing (then the run uses this page).
  async function ensureFlowFrame() {
    if (frameMode() && frameDoc()) return true;
    if (GM_getValue('flow_frame_off', false)) return false;
    const box = document.createElement('div'); box.id = 'tk-ffbox';
    const pr = (document.getElementById('tk-wrap') || document.body).getBoundingClientRect();
    const fw = Math.max(380, Math.round((pr.left > 200 ? pr.left : innerWidth * 0.4) - 24)), fh = Math.max(260, Math.round(innerHeight * 0.42));
    box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99998;background:#232f3e;border-radius:6px;padding:3px;box-shadow:0 4px 16px #0005';
    box.innerHTML = '<div style="color:#fff;font:700 11px sans-serif;padding:2px 4px;display:flex;justify-content:space-between;gap:8px"><span>FLOW (running in the background)</span><span><button id="tk-ffmin" style="font-size:10px">hide</button> <button id="tk-ffx" style="font-size:10px" title="Close the background FLOW">✕</button></span></div>';
    const f = document.createElement('iframe');
    f.src = location.origin + '/containerization/flow';
    f.style.cssText = `display:block;width:${fw}px;height:${fh}px;border:0;background:#fff`;
    box.appendChild(f); document.body.appendChild(box);
    flowFrame = f;
    box.querySelector('#tk-ffmin').onclick = () => { const h = f.style.height !== '1px'; f.style.height = h ? '1px' : fh + 'px'; f.style.width = h ? '1px' : fw + 'px'; box.querySelector('#tk-ffmin').textContent = h ? 'show' : 'hide'; };
    box.querySelector('#tk-ffx').onclick = () => { stopFlag = true; flowFrame = null; box.remove(); setStatus('Background FLOW closed. Refresh this page before scanning by hand.'); };
    const ok = await waitFor(() => { const d = frameDoc(); return d && d.readyState === 'complete' && d.body && /containerization/.test(d.location.pathname) ? 1 : null; }, 20000);
    if (!ok) { flowFrame = null; box.remove(); return false; }
    await bgSleep(800);
    return true;
  }
  // Inside the frame: Home -> Leave Ctr -> FLOW until FLOW is back on a fresh "scan door" screen (no reload of this page)
  async function frameNav() {
    const t0 = Date.now(); let homeAt = 0, leaveAt = 0, flowAt = 0;
    while (Date.now() - t0 < 30000) {
      if (stopFlag) return false;
      const d = frameDoc();
      if (!d || !d.body || d.readyState !== 'complete') { await bgSleep(150); continue; }
      const onFlow = /\/flow/i.test(d.location.pathname);
      if (onFlow && !flowRoute() && flowState() === 'door' && getInput() && Date.now() - flowAt > 600) return true;
      const leave = flowLeave();
      if (leave && Date.now() - leaveAt > 3000) { leaveAt = Date.now(); leave.click(); await bgSleep(500); continue; }
      const tile = d.querySelector('#cell21');
      if (tile && visEl(tile) && /^FLOW$/i.test(tile.textContent.trim()) && Date.now() - flowAt > 3000) { flowAt = Date.now(); tile.click(); await bgSleep(500); continue; }
      if (onFlow && Date.now() - homeAt > 5000) { const h = flowHome() || pageX(); if (h) { homeAt = Date.now(); h.click(); await bgSleep(500); continue; } }
      await bgSleep(150);
    }
    return false;
  }
  async function runFlow(limit, resumed, cont) {
    stopFlag = false;
    let todo = queue.filter(q => q.status === 'ready'); if (limit) todo = todo.slice(0, limit);
    if (!todo.length) { GM_setValue(FR_KEY, null); return setStatus('Nothing ready to run.'); }
    // One group per DESTINATION, biggest destination first. Scan all of its csX, then switch to the next destination's door
    // and keep going without stopping, until the queue is done.
    const groups = [];
    todo.forEach(q => { const k = (q.dest || '').toUpperCase(); let g = groups.find(x => x.dest === k); if (!g) { g = { dest: k, door: q.door, uuid: q.uuid, items: [] }; groups.push(g); } g.items.push(q); });
    const saved = resumed ? ((frGet() || {}).order || []) : [];
    if (saved.length) groups.sort((a, b) => (saved.indexOf(a.dest) + 1 || 999) - (saved.indexOf(b.dest) + 1 || 999));   // keep the order picked at the start
    else groups.sort((a, b) => b.items.length - a.items.length);
    if (!resumed && !cont && !confirm(`FLOW: ${todo.length} container(s), loaded by destination (biggest first):\n${groups.map((g, i) => `${i + 1}. ${g.dest} → ${g.door} ×${g.items.length}`).join('\n')}\n\nThe tool switches doors by itself between destinations. These are REAL moves.`)) return;
    if (!resumed) frSet({ queue, stage: 'run', navTries: 0, order: groups.map(g => g.dest) });
    if (!frameMode()) {
      setStatus('Opening FLOW in the background…');
      if (!(await ensureFlowFrame())) setStatus('Background FLOW could not open here — running on this page (the panel will blink on door switches).');
    }
    const allOrder = (frGet() || {}).order || groups.map(g => g.dest);
    const fail = (g, note) => { g.items.forEach(q => { if (q.status === 'ready') { q.status = 'failed'; q.note = note; log.push({ time: new Date().toISOString(), ...q }); } }); render(); };
    for (const g of groups) {
      if (stopFlag) { setStatus('Stopped by user.'); break; }
      const want = g.dest;
      const pos = allOrder.indexOf(want) + 1;
      // Re-check the door against the LATEST SSP data right before scanning (a trailer may have moved doors since queueing)
      const manual = g.items.some(q => q.override) || !!overrides()[want];
      const live = liveDoorsFor(want);
      const setDoor = dd => { const old = g.door; g.door = dd; g.uuid = DOOR_UUID[dd]; g.items.forEach(q => { if (q.status === 'ready') { q.door = dd; q.uuid = g.uuid; if (old !== dd) q.note = `door updated ${old} → ${dd} (SSP)`; } }); render(); };
      if (sspAgeMin() > 10) { fail(g, `not scanned: SSP data is ${Math.round(sspAgeMin())} min old — refresh the SSP tab, then Run again`); continue; }
      if (!live.length) { fail(g, `not scanned: SSP shows no Loading In Progress trailer for ${want} right now`); continue; }
      if (!live.includes(g.door)) {
        if (manual) { fail(g, `not scanned: ${g.door} is not Loading In Progress for ${want} in SSP (SSP shows ${live.join('/')})`); continue; }
        setStatus(`${want}: ${g.door} is not Loading In Progress — using ${live[0]} (SSP)`); setDoor(live[0]);
      }
      const tried = new Set();
      setStatus(`Destination ${pos}/${allOrder.length}: ${want} at ${g.door} (${g.items.length} csX) — opening door…`);
      let d = await flowOpenDoor(g, want);
      tried.add(g.door);
      // "No active containers" on this door: try any other door SSP shows loading for this destination
      while (d === 'noactive' && !manual) {
        const next = liveDoorsFor(want).find(x => !tried.has(x));
        if (!next) break;
        setStatus(`${want}: ${g.door} has no active trailer in FLOW — trying ${next} (SSP)…`);
        setDoor(next); tried.add(next);
        if (frameMode()) await frameNav();
        d = await flowOpenDoor(g, want);
      }
      if (d === 'nav') return;                                   // page is switching doors; the run continues after it loads
      if (d === 'navfail') { setStatus(`Halted: could not switch FLOW to ${g.door}. Click Home → Leave Ctr → FLOW yourself, then Run all ready.`); GM_setValue(FR_KEY, null); break; }
      if (d !== 'pkg') {
        fail(g, d === 'noactive' ? `FLOW: "Scanned area has no active containers" on ${[...tried].join(', ')} — no trailer attached in Sort Center for ${want}. Refresh the SSP tab, check the door, then queue again`
          : d === 'busy' ? 'FLOW scan field already had text — clear it, then Run again'
          : d === 'noinput' ? 'FLOW scan field not found on the page'
          : /^wrongdest:/.test(d) ? `${g.door} opened ${d.slice(10)} in FLOW, but these cases are ${want} — not scanned`
          : d === 'err' ? `door ${g.door} rejected by FLOW: ` + (msgEls().map(e => e.textContent.trim()).filter(Boolean).join(' ') || '').slice(0, 140)
          : `no answer from FLOW after scanning door ${g.door}`);
        if (/^wrongdest:/.test(d)) { GM_setValue(FR_KEY, null); setStatus(`Halted: ${g.door} is loading ${d.slice(10)} in FLOW, not ${want}.`); break; }
        continue;
      }
      frSet({ navTries: 0 });
      const trailer = (bodyText().match(/(?:Trailer|Container) ID:?\s+(YTR\S+)/i) || [])[1] || '';
      let halted = false;
      for (const q of g.items) {
        if (stopFlag) break;
        if (!queue.includes(q) || q.status !== 'ready') continue;
        const r0 = flowRoute();
        if (r0 && r0 !== want) { halted = true; setStatus(`Halted: FLOW destination changed to ${r0} during the run. Remaining cases kept as ready.`); break; }
        if ((q.dest || '').toUpperCase() !== want) { q.status = 'failed'; q.note = `not scanned: ${g.door} is loading ${want}, case is ${q.dest}`; render(); continue; }
        const left = g.items.filter(x => x.status === 'ready').length;
        setStatus(`Destination ${pos}/${allOrder.length}: ${want} at ${g.door} → ${trailer || want} · scanning ${q.csx} · ${left} left for ${want}`);
        const r = await flowSubmit(q.csx);
        if (r.success) { q.status = 'moved'; q.note = `moved -> ${trailer || want} (FLOW ${g.door})`; }
        else if (/already scanned/i.test(r.message) && !r.unconfirmed) { q.status = 'skip'; q.note = 'already scanned in FLOW — skipped'; }
        else if (r.unconfirmed) { q.status = 'failed'; q.note = `${r.message} — check this csX in FLOW before running again`; halted = true; }
        else { q.status = 'failed'; q.note = 'rejected by FLOW: ' + r.message.slice(0, 140); }
        log.push({ time: new Date().toISOString(), ...q }); render();
        frSet({ queue });
        if (halted) { setStatus(`Halted for safety on ${q.csx}: ${q.note}`); break; }
        await waitFor(() => { const i = getInput(); return i && !i.value.trim(); }, 1500);   // next scan as soon as FLOW's field is clear
        await bgSleep(GM_getValue('flow_gap', 150));
      }
      if (halted) break;
      const moved = g.items.filter(x => x.status === 'moved').length;
      if (allOrder.indexOf(want) + 1 < allOrder.length) setStatus(`${want} done (${moved}/${g.items.length} loaded) — moving to the next destination…`);
    }
    if (!stopFlag && !/^Halted/.test((el('#tk-status') || {}).textContent || '') && !limit && await waitMoreReady()) return runFlow(0, false, true);
    GM_setValue(FR_KEY, null);
    if (frameMode() && !stopFlag) setTimeout(() => { const st = el('#tk-status'); if (st && !/^Halted/.test(st.textContent)) st.textContent += ' Background FLOW left open — close it (✕) and refresh this page before scanning by hand.'; }, 50);
    if (!stopFlag) { const m = queue.filter(q => q.status === 'moved').length; if (!/^Halted/.test(el('#tk-status').textContent)) setStatus(`FLOW done. Moved ${m}. See table / export log.`); }
  }

  async function run(limit, resumed) {
    if (isFlow()) return runFlow(limit);
    stopFlag = false;
    const todo = queue.filter(q => q.status === 'ready').slice(0, limit || undefined);
    if (!todo.length) { GM_setValue('tk_resume', null); return setStatus('Nothing ready to run.'); }
    if (!resumed && !confirm(`Trickle ${todo.length} container(s)? These are REAL moves.`)) return;
    const noTrailer = {}; let haltedRun = false;
    for (let n = 0; n < todo.length; n++) {
      const q = todo[n];
      if (noTrailer[q.dest] >= 2) { q.status = 'failed'; q.note = `skipped: Trickle can't find a trailer for ${q.dest} (2 cases in a row). See leadership / use FLOW`; render(); continue; }
      if (stopFlag) { setStatus('Stopped by user.'); break; }
      if (!queue.includes(q) || q.status !== 'ready') continue; // removed with ✕
      { const live = liveDoorsFor(q.dest);   // only trickle into a door SSP shows Loading In Progress right now
        if (sspAgeMin() > 10) { q.status = 'failed'; q.note = 'not scanned: SSP data is old — refresh the SSP tab'; render(); continue; }
        if (!live.includes(q.door)) {
          if (!q.override && live.length) { q.note = `door updated ${q.door} → ${live[0]} (SSP Loading In Progress)`; q.door = live[0]; q.uuid = DOOR_UUID[live[0]]; render(); }
          else { q.status = 'failed'; q.note = live.length ? `not scanned: ${q.door} is not Loading In Progress (SSP shows ${live.join('/')})` : `not scanned: no Loading In Progress trailer for ${q.dest} in SSP`; render(); continue; }
        } }
      if (!(await ensureReady(todo.slice(n)))) return;           // page reloading; run resumes after load
      setStatus(`Trickling ${q.csx} -> ${q.dest}/${q.door}...`);
      let res;
      try { res = await trickleOne(q); } catch (e) { res = { ok: false, note: e.message, halt: true, reset: true }; }
      q.status = res.ok ? 'moved' : 'failed'; q.note = res.note;
      noTrailer[q.dest] = res.notrailer ? (noTrailer[q.dest] || 0) + 1 : 0;
      const rs = GM_getValue('tk_resume', null); if (rs && rs.tries) GM_setValue('tk_resume', { ...rs, tries: 0 });
      log.push({ time: new Date().toISOString(), ...q }); render();
      if (res.reset) {
        // clear the half-finished screen so nothing carries into the next scan
        const x = [...document.querySelectorAll('div,a,span,button')].find(e => e.textContent.trim() === '[X]' && !e.closest('#tk-wrap'));
        if (x) { x.click(); await waitFor(() => pageState() === 'ready', 4000); }
      }
      if (res.halt) { setStatus('Halted for safety: ' + res.note); haltedRun = true; break; }
      await sleep(1200);
    }
    if (!stopFlag && !haltedRun && !limit && await waitMoreReady()) return run(0, true);
    GM_setValue('tk_resume', null);
    const m = queue.filter(q => q.status === 'moved').length;
    setStatus(`Done. Moved ${m}. See table / export log.`);
  }
  function exportLog() {
    const rows = [['time', 'csx', 'dest', 'work_pool', 'door', 'uuid', 'status', 'note']]
      .concat(queue.map(q => [new Date().toISOString(), q.csx, q.dest, q.wp, q.door, q.uuid, q.status, q.note]));
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `trickle_log_${new Date().toISOString().slice(0, 16).replace(/:/g, '')}.csv`;
    a.click();
  }

  // ---------- UI ----------
  const el = s => document.querySelector(s);
  function setStatus(s) { el('#tk-status').textContent = s; }
  function renderLeft() {
    const e = document.querySelector('#tk-left'); if (!e) return;
    const left = queue.filter(q => q.status === 'ready').length, done = queue.filter(q => q.status === 'moved').length, bad = queue.filter(q => q.status === 'failed').length;
    if (!queue.length) { e.textContent = ''; e.style.background = ''; return; }
    e.textContent = `${left} left to load · ${done} loaded` + (bad ? ` · ${bad} failed` : '');
    e.style.background = left ? '#fff3b0' : '#d4f5d4'; e.style.color = left ? '#5a4500' : '#0d652d';
  }
  function render() {
    setTimeout(renderLeft, 0);
    const color = { ready: '#1a73e8', moved: '#188038', failed: '#d93025', skip: '#80868b' };
    el('#tk-rows').innerHTML = queue.map(q =>
      `<tr><td>${q.csx}</td><td>${q.dest}</td><td>${q.wp}</td><td>${q.door}</td>
       <td style="color:${color[q.status]};font-weight:600">${q.status}</td><td>${q.note}</td>
       <td style="text-align:center"><button class="tk-x" data-c="${q.csx}" title="Remove from queue" style="color:#d93025;font-weight:700;padding:0 6px">✕</button></td></tr>`).join('');
    el('#tk-rows').querySelectorAll('button.tk-x').forEach(b => b.onclick = () => {
      queue = queue.filter(q => q.csx !== b.dataset.c); render();
      const n = queue.filter(q => q.status === 'ready').length;
      setStatus(`Removed ${b.dataset.c}. ${n} ready.`);
    });
  }
  const panel = document.createElement('div');
  panel.innerHTML = `
  <div id="tk-wrap" style="position:fixed;top:8px;right:8px;width:900px;height:88vh;box-sizing:border-box;min-width:480px;min-height:120px;resize:both;overflow:auto;z-index:99999;
       background:#fff;border:2px solid #232f3e;border-radius:8px;font:13px sans-serif;box-shadow:0 4px 16px #0005">
    <div id="tk-hdr" title="Drag to move · drag any edge or corner to resize · double-click to reset" style="position:sticky;top:0;z-index:3;background:#232f3e;color:#fff;padding:6px 10px;display:flex;justify-content:space-between;align-items:center;cursor:move;user-select:none">
      <b style="font-size:14px">⠿ SDC Auto Sweeper <span style="font-weight:400;font-size:9px;opacity:.7">by sorianou</span> <span id="tk-mode" style="display:none;font-size:11px;background:#fff3b0;color:#232f3e;border-radius:3px;padding:0 5px"></span></b>
      <span><button id="tk-vrid" title="VRID compliance: past not completed, today, future already started" style="font-weight:700;display:none">📋 VRID compliance</button> <button id="tk-ref" style="display:none">Refresh Rodeo</button> <span style="font-weight:400;font-size:11px;opacity:.75;margin-right:4px">v${(typeof GM_info !== 'undefined' && GM_info.script.version) || ''}</span><button id="tk-upd" title="Check GitHub for a newer version of this tool (right-click to change the update link)" style="font-weight:700">⟳ Check for update</button>
        <button id="tk-zo" title="Smaller text">A−</button><button id="tk-zi" title="Bigger text">A+</button>
        <button id="tk-min" title="Collapse">–</button></span></div>
    <div id="tk-body" style="padding:8px">

      <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;padding:6px;background:#e8f0fe;border-radius:6px">
        <b>🔍 Search csX</b>
        <input id="tk-find" placeholder="csX… (Enter to look up in Rodeo)" style="flex:1;font-family:monospace;padding:3px">
        <button id="tk-find-go">Search</button><button id="tk-find-x">✕</button></div>
      <div id="tk-find-out" style="margin-bottom:8px"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><span style="font-weight:700;font-size:14px">Loading trailers × Rodeo PickingPicked</span><span id="tk-sitebox" style="font-size:12px"><b>SDC:</b> <select id="tk-site" title="Pick which SDC this tool runs for" style="font-weight:700;padding:2px 4px"></select> <button id="tk-doors" title="Enter this site's dock door placard barcodes (UUIDs)" style="font-size:11px">🚪 Manage doors</button></span><button id="tk-dwell3" title="Print a pick list of every Rodeo PickingPicked csX with a CPT before today, all destinations" style="display:none;font-weight:700;background:#e8f0fe;border:1px solid #1a4d8f;padding:4px 10px">🖨 Past Dwells</button></div>
      <div id="sp-s" style="color:#333;margin-bottom:4px"></div>
      <table style="width:100%;border-collapse:collapse" border="1" cellpadding="4">
        <thead style="background:#f1f3f4"><tr>
          <th></th><th>Dest</th><th>Door</th><th>VRID</th><th>CPT</th><th>Loading since</th>
          <th title="PickingPicked csX with this trailer's CPT">csX this CPT</th>
          <th title="All PickingPicked csX for this destination">csX all CPTs</th>
          <th>AtDest / InTransit / Other</th><th>Oldest dwell</th><th>Units</th><th></th></tr></thead>
        <tbody id="sp-r"></tbody></table>

      <div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:6px">
        <span id="tk-dw-info" style="color:#555"></span>
        <span id="tk-qgroups" style="display:flex;flex-direction:column;gap:4px"></span>
        <button id="tk-dwell" title="PickingPicked csX with a CPT before today, for destinations with a loading trailer" style="display:none;font-weight:700;background:#fde0dc;border:1px solid #a50e0e;padding:4px 10px">🖨 Past CPTs</button></div>
      <details style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">Load from file / paste / Rodeo scrape</summary>
        <div id="tk-drop" style="border:2px dashed #999;padding:10px;text-align:center;margin:6px 0">
          Drop a .txt / .csv with csX IDs (optional dest per line, e.g. <code>csXA4GjXNV7 - SCK6</code>)<br>
          <input type="file" id="tk-file" accept=".txt,.csv"></div>
        <textarea id="tk-paste" rows="3" style="width:100%" placeholder="...or paste csX list here"></textarea>
        <div style="margin:4px 0">Scan into dock door:
          <select id="tk-mdoor" style="font-size:13px;padding:2px 4px;min-width:260px"><option value="">Auto — SSP door for each destination</option></select>
          <span style="color:#555">(applies to dropped files and pasted lists)</span></div>
        <button id="tk-plan-list">Verify list</button>
        <div style="margin-top:6px">Date <input id="tk-date" type="date"> CPT <input id="tk-time" type="time" value="16:00">
          Process path <input id="tk-pp" value="PPTransConDays2CasePicking" style="width:200px">
          <button id="tk-plan-rodeo">Scrape + verify</button></div>
        <div style="margin-top:6px">Door overrides (e.g. <code>LGB7=DD208</code>): <input id="tk-ovr" style="width:60%"></div>
      </details>

      <div style="font-weight:700;font-size:14px;margin:10px 0 4px">Trickle queue</div>
      <div id="tk-ssp" style="color:#555;margin-bottom:4px"></div>
      <button id="tk-run" style="font-weight:700">Run all ready</button>
      <button id="tk-stop" style="color:#d93025">Stop</button>
      <button id="tk-export">Export log</button>
      <button id="tk-clear" title="Empty the queue (does not undo moves)">Clear</button>
      <span id="tk-left" style="margin-left:10px;font-weight:700;padding:2px 8px;border-radius:4px"></span>
      <div id="tk-status" style="margin:6px 0;font-weight:600">Idle.</div>
      <table style="width:100%;border-collapse:collapse" border="1" cellpadding="3">
        <thead style="background:#f1f3f4"><tr><th>csX</th><th>Dest</th><th>Work pool</th><th>Door</th><th>Status</th><th>Note</th><th style="width:32px"></th></tr></thead>
        <tbody id="tk-rows"></tbody></table>
    </div></div>`;
  document.body.appendChild(panel);
  setInterval(() => { const m = el('#tk-mode'); if (m) m.textContent = isFlow() ? 'FLOW mode' : 'TRICKLE mode'; }, 1000);

  // ---------- Loading-trailer board (SSP feed + Rodeo PickingPicked) ----------
  let picked = [], pickedTs = 0, pickedErr = '', xdock = [];
  const openRows = new Set();
  async function refreshRodeo() {
    el('#sp-s').textContent = 'Pulling Rodeo PickingPicked…';
    try {
      picked = await rodeoAllPages(`${RODEO}/ItemList?_enabledColumns=on&WorkPool=PickingPicked&enabledColumns=OUTER_SCANNABLE_ID&enabledColumns=OUTER_CONTAINER_TYPE&shipmentType=TRANSSHIPMENTS`);
      pickedTs = Date.now(); pickedErr = '';
    } catch (e) { pickedErr = e.message; }
    try { xdock = await rodeoAllPages(`${RODEO}/ItemList?_enabledColumns=on&WorkPool=Crossdock&enabledColumns=OUTER_SCANNABLE_ID&enabledColumns=OUTER_CONTAINER_TYPE&enabledColumns=OUTER_OUTER_SCANNABLE_ID&enabledColumns=STACKING_FILTER&shipmentType=TRANSSHIPMENTS`, 15, false, true);
      xdock = xdock.filter(r => r.dest); }
    catch (e) { xdock = []; }
    renderBoard();
  }
  const rowFilter = {};
  const isPastCpt = c => (c || '').slice(0, 10) < new Date().toLocaleDateString('en-CA');   // CPT before today (same rule as the Past CPTs print list)
  const ppCache = {}, ppPending = new Set();
  function loadPP(list) {
    const todo = list.filter(r => !ppCache[r.csx] && !ppPending.has(r.csx));
    if (!todo.length) return;
    todo.forEach(r => ppPending.add(r.csx));
    let i = 0, done = 0;
    const worker = async () => {
      while (i < todo.length) {
        const r = todo[i++];
        try { const b = await lastBinFor(r.csx); ppCache[r.csx] = { iso: b.pickIso || '' }; }
        catch (e) { ppCache[r.csx] = { err: e.message }; }
        ppPending.delete(r.csx);
        if (++done % 10 === 0) renderBoard();
      }
    };
    Promise.all([1, 2, 3, 4].map(worker)).then(() => renderBoard());
  }
  const dwellBadge = s => {
    const m = dwellMin(s);
    if (!m && !s) return '-';
    const st = m >= 1440 ? 'background:#fde0dc;color:#a50e0e' : m >= 60 ? 'background:#fff3b0;color:#7a5c00' : 'background:#d4f5d4;color:#146c2e';
    const txt = (s || '').replace(/^\d+m\|/, '').trim();
    return `<span style="${st};font-weight:600;padding:1px 6px;border-radius:4px;display:inline-block">${esc(txt || (m < 60 ? m + 'm' : fmtMin(m)))}</span>`;
  };
  const ppCell = r => {
    const pp = ppCache[r.csx];
    if (!pp) return '<span style="color:#888">…</span>';
    if (pp.err) return `<span style="color:#d93025" title="${esc(pp.err)}">FCR?</span>`;
    if (!pp.iso) return '<span style="color:#888" title="No pick-from-bin move in FC Research history">n/a</span>';
    const m = Math.max(0, Math.round((Date.now() - Date.parse(pp.iso)) / 60000));
    const st = m >= 1440 ? 'background:#fde0dc;color:#a50e0e' : m >= 60 ? 'background:#fff3b0;color:#7a5c00' : 'background:#d4f5d4;color:#146c2e';
    return `<span style="${st};font-weight:600;padding:1px 6px;border-radius:4px;display:inline-block" title="Picked from bin ${esc(new Date(pp.iso).toLocaleString())}">${m < 60 ? m + 'm' : fmtMin(m)}</span>`;
  };
  const selOvr = {};  // key -> Map(csX -> true/false) set by the user
  const isSel = (key, r, cpt) => { const m = selOvr[key]; return m && m.has(r.csx) ? m.get(r.csx) : false; };  // nothing checked until the user checks it
  const setSel = (key, csx, v) => { (selOvr[key] = selOvr[key] || new Map()).set(csx, v); };
  let listSort = GM_getValue('tk_listSort', 'hi');   // hi = highest dwell first, lo = lowest first, grp = grouped by CPT
  function detail(list, key, cpt, xd) {
    xd = xd || [];
    if (!list.length && !xd.length) return '<i style="color:#888">No PickingPicked or Crossdock csX for this destination.</i>';
    const cur = list.filter(r => r.cpt === cpt).sort((a, b) => dwellMin(b.dwell) - dwellMin(a.dwell));
    const byCpt = (a, b) => (a.cpt || '').localeCompare(b.cpt || '') || dwellMin(b.dwell) - dwellMin(a.dwell);
    const past = list.filter(r => r.cpt !== cpt && isPastCpt(r.cpt)).sort(byCpt);
    const later = list.filter(r => r.cpt !== cpt && !isPastCpt(r.cpt)).sort(byCpt);
    const sorted = listSort === 'grp' ? cur.concat(past, later)
      : list.slice().sort((a, b) => (listSort === 'lo' ? dwellMin(a.dwell) - dwellMin(b.dwell) : dwellMin(b.dwell) - dwellMin(a.dwell)) || (a.cpt || '').localeCompare(b.cpt || ''));
    const curOver = list.filter(r => !isPastCpt(r.cpt) && dwellMin(r.dwell) >= 60).length;
    const pastN = past.length;
    const row = r => {
      const isCur = r.cpt === cpt, isPast = !isCur && isPastCpt(r.cpt), other = !isCur;
      const tag = isCur ? ' current' : isPast ? ' past' : ' other';
      return `<tr class="sp-dr" style="${isPast ? 'background:#f3e8fd' : other ? 'background:#f1f3f4' : ''}" data-s="${esc((r.csx + ' ' + r.outer + ' ' + r.wp + ' ' + r.pp + ' ' + r.status + ' ' + r.cpt + tag).toLowerCase())}">
        <td style="font-family:monospace">${esc(r.csx)}</td>
        <td style="${isPast ? 'color:#6a1b9a;font-weight:600' : other ? 'color:#555' : ''}">${esc((r.cpt || '').replace(/^\d{4}-/, ''))}${isPast ? ' <small>(past CPT)</small>' : other ? ' <small>(current CPT)</small>' : ''}</td>
        <td>${esc((r.wp || '').replace('PickingPicked', 'PP·'))}</td>
        <td>${esc(r.pp)}</td><td style="font-family:monospace">${esc(r.outer)}</td><td>${esc(r.outerType)}</td>
        <td style="text-align:center"><input type="checkbox" class="sp-one" data-k="${esc(key)}" data-c="${esc(r.csx)}" ${isSel(key, r, cpt) ? 'checked' : ''}></td>
        <td title="Rodeo dwell: ${esc((r.dwell || '').replace(/^\d+m\|/, ''))}">${dwellBadge(r.dwell)}</td><td>${esc(r.status)}</td></tr>`;
    };
    const xdRow = r => `<tr class="sp-dr" style="background:#efe0f7" data-s="${esc((r.csx + ' ' + r.outer + ' ' + r.wp + ' ' + r.pp + ' ' + r.status + ' ' + r.cpt + ' crossdock').toLowerCase())}">
        <td style="font-family:monospace">${esc(r.csx)}</td>
        <td style="color:#6a1b9a;font-weight:700">Crossdock${r.cpt ? ' <small style="font-weight:400">' + esc(r.cpt.replace(/^\d{4}-/, '')) + '</small>' : ''}</td>
        <td>${esc(r.wp || 'Crossdock')}</td>
        <td>${esc(r.pp)}</td><td style="font-family:monospace">${esc(r.outer)}</td><td>${esc(r.outerType)}</td>
        <td style="text-align:center"><input type="checkbox" class="sp-one" data-k="${esc(key)}" data-c="${esc(r.csx)}" ${isSel(key, r, cpt) ? 'checked' : ''}></td>
        <td title="Rodeo dwell: ${esc((r.dwell || '').replace(/^\d+m\|/, ''))}">${dwellBadge(r.dwell)}</td><td>${esc(r.status)}</td></tr>`;
    const xdSorted = xd.slice().sort((a, b) => dwellMin(b.dwell) - dwellMin(a.dwell));
    const everything = sorted.concat(xdSorted);
    return `<button class="sp-copy" data-ids="${esc(everything.map(r => r.csx).join('\n'))}">Copy ${everything.length} csX</button>
      <button class="sp-cur" data-k="${esc(key)}" ${cur.length ? '' : 'disabled'} title="Check every csX on this trailer's CPT">Check ${cur.length} this-CPT</button>
      <button class="sp-past" data-k="${esc(key)}" ${past.length ? '' : 'disabled'} title="Check every csX from past CPTs">Check ${past.length} past-CPT</button>
      ${xd.length ? `<button class="sp-xd" data-k="${esc(key)}" title="Check every Crossdock csX for this destination" style="background:#efe0f7;border:1px solid #6a1b9a">Check ${xd.length} Crossdock</button>` : ''}
      <button class="sp-print" data-d="${esc(key.split('|')[0])}" ${pastN ? '' : 'disabled'} title="Print this destination's csX with a CPT before today" style="font-weight:700;background:#fde0dc;border:1px solid #a50e0e">🖨 ${esc(key.split('|')[0])} past CPTs (${pastN})</button>
      <button class="sp-print2" data-d="${esc(key.split('|')[0])}" ${curOver ? '' : 'disabled'} title="Print this destination's current csX (any CPT from today on) with Rodeo dwell 1 hour or more" style="font-weight:700;background:#fff3b0;border:1px solid #7a5c00">🖨 current CPT &gt;1h (${curOver})</button>
      <select class="sp-sort" title="Sort this list" style="margin-left:8px">
        <option value="hi" ${listSort === 'hi' ? 'selected' : ''}>Sort: dwell highest first</option>
        <option value="lo" ${listSort === 'lo' ? 'selected' : ''}>Sort: dwell lowest first</option>
        <option value="grp" ${listSort === 'grp' ? 'selected' : ''}>Sort: this CPT, then past, then other</option>
      </select>
      <input class="sp-filter" data-k="${esc(key)}" value="${esc(rowFilter[key] || '')}" placeholder="Filter (csX, outer, pool, CPT, 'past'…)" style="width:240px;margin-left:8px;font-family:monospace">
      <span class="sp-fcount" style="color:#555;margin-left:6px"></span>
      <div style="margin-top:3px;color:#555">${cur.length} on this CPT · <span style="color:#6a1b9a;font-weight:600">${past.length} on past CPTs</span> (purple, before today)${later.length ? ` · <span style="color:#555">${later.length} on another current CPT</span> (grey)` : ''}${xd.length ? ` · <span style="color:#6a1b9a;font-weight:700">${xd.length} Crossdock</span> (lavender, at the bottom)` : ''}</div>
      <table style="width:100%;border-collapse:collapse;margin-top:4px;font-size:12px" border="1" cellpadding="3">
      <thead style="background:#fafafa"><tr><th>csX</th><th>CPT</th><th>Work pool</th><th>Process path</th><th>Outer</th><th>Outer type</th>
        <th title="Select / clear all shown"><input type="checkbox" class="sp-all" data-k="${esc(key)}" ${everything.every(r => isSel(key, r, cpt)) ? 'checked' : ''}></th><th title="Rodeo dwell time">Dwell</th><th>Status</th></tr></thead>
      <tbody>${sorted.map(row).join('')}${xdSorted.map(xdRow).join('')}</tbody></table>`;
  }
  function renderBoard() {
    if (document.activeElement && document.activeElement.classList.contains('sp-filter')) return; // don't wipe while typing
    const ssp = GM_getValue('ssp_doors', null);
    const loads = ssp ? ssp.rows.filter(r => isLoading(r.status)) : [];
    const sspAge = ssp ? (Date.now() - ssp.ts) / 60000 : null;
    const rAge = pickedTs ? `${((Date.now() - pickedTs) / 60000).toFixed(0)} min ago` : 'never';
    let s = !ssp
      ? '<span style="color:#d93025">No SSP feed — open the SSP OB Dock page in another tab and leave it open.</span>'
      : `<b>${loads.length}</b> trailers Loading In Progress (SSP ${sspAge.toFixed(0)} min ago${sspAge > 30 ? ' — <span style="color:#d93025">STALE, refresh SSP tab</span>' : ''})`;
    s += pickedErr ? ` · <span style="color:#d93025">Rodeo error: ${esc(pickedErr)}</span>`
      : ` · <b>${picked.length}</b> PickingPicked csX (Rodeo ${rAge})` + (` · ${picked.pages || 1} Rodeo page(s)`) + (picked.capped ? ' · <span style="color:#b06000">hit page limit — counts may be low</span>' : '');
    el('#sp-s').innerHTML = s;
    const rows = loads.slice().sort((a, b) => normCpt(a.cpt).localeCompare(normCpt(b.cpt)) || a.dest.localeCompare(b.dest));
    el('#sp-r').innerHTML = rows.map((l, i) => {
      const cpt = normCpt(l.cpt), key = l.dest + '|' + l.door;
      const all = picked.filter(p => p.dest === l.dest);
      const xd = xdock.filter(p => p.dest === l.dest && !all.some(a => a.csx === p.csx));
      const atCpt = all.filter(p => p.cpt === cpt);
      const atDest = atCpt.filter(p => /AtDestination/.test(p.wp)).length;
      const inTr = atCpt.filter(p => /InTransit/.test(p.wp)).length;
      const oldest = atCpt.reduce((m, p) => Math.max(m, dwellMin(p.dwell)), 0);
      const units = atCpt.reduce((t, p) => t + (+p.qty || 0), 0);
      const hasUuid = !!DOOR_UUID[l.door];
      const isOpen = openRows.has(key);
      const nSel = all.concat(xd).filter(p => isSel(key, p, cpt)).length;
      const nPast = all.filter(p => p.cpt !== cpt && isPastCpt(p.cpt)).length;
      const nLater = all.length - atCpt.length - nPast;
      const cptMs = cpt ? Date.parse(cpt.replace(' ', 'T')) : NaN;
      const farOut = !isNaN(cptMs) && cptMs - Date.now() > 24 * 3600000;   // loading a VRID whose CPT is >24h away
      return `<tr style="${farOut ? 'background:#fde0dc;outline:2px solid #a50e0e' : atCpt.length ? 'background:#fef7e0' : nPast || xd.length ? 'background:#f3e8fd' : 'background:#d4f5d4'}" title="${farOut ? 'Loading a VRID whose CPT is more than 24 hours away' : !atCpt.length && !nPast && !xd.length ? 'All loaded: no PickingPicked csX left for this destination' : ''}">
        <td><button class="sp-x" data-k="${esc(key)}">${isOpen ? '▾' : '▸'}</button></td>
        <td><b>${esc(l.dest)}</b>${!atCpt.length && !nPast && !xd.length ? '<br><span style="color:#146c2e;font-weight:700;font-size:11px">✓ all loaded</span>' : ''}</td>
        <td style="color:${hasUuid ? '#188038' : '#d93025'};font-weight:600" title="${hasUuid ? 'door UUID known' : 'no trusted UUID — cannot trickle'}">${esc(l.door)}</td>
        <td style="font-family:monospace" title="Trailer: ${esc(l.trailer || '-')}">${esc(l.vrid || '-')}${farOut ? '<br><b style="color:#a50e0e;font-size:11px">⚠ CPT &gt;24h out</b>' : ''}</td><td>${esc(l.cpt)}</td><td>${esc(l.since)}</td>
        <td style="text-align:center;font-weight:700;font-size:14px">${atCpt.length}</td>
        <td style="text-align:center">${all.length}${nPast ? `<br><small style="color:#6a1b9a">${nPast} past CPT</small>` : ''}${all.length - nPast ? `<br><small style="color:#7a5c00">${all.length - nPast} current CPT</small>` : ''}${xd.length ? `<br><small style="color:#6a1b9a;font-weight:700">+${xd.length} Crossdock</small>` : ''}</td>
        <td style="text-align:center">${atDest} / ${inTr} / ${atCpt.length - atDest - inTr}</td>
        <td style="${oldest > 1440 ? 'color:#d93025;font-weight:600' : ''}">${oldest ? fmtMin(oldest) : '-'}</td>
        <td style="text-align:right">${units || '-'}</td>
        <td><button class="sp-q" data-i="${i}" ${nSel && hasUuid ? '' : 'disabled'} title="Verify the checked csX (any CPT) and add them to the queue below">Queue ${nSel}</button></td></tr>
        ${isOpen ? `<tr><td></td><td colspan="11">${detail(all, key, cpt, xd)}</td></tr>` : ''}`;
    }).join('') || '<tr><td colspan="12" style="text-align:center;color:#888;padding:10px">No trailers Loading In Progress</td></tr>';
    el('#sp-r').querySelectorAll('button.sp-x').forEach(b => b.onclick = () => { const k = b.dataset.k; openRows.has(k) ? openRows.delete(k) : openRows.add(k); renderBoard(); });
    const applyFilter = inp => {
      const q = inp.value.trim().toLowerCase(); rowFilter[inp.dataset.k] = inp.value;
      const tbl = inp.parentElement.querySelectorAll('tr.sp-dr'); let n = 0;
      tbl.forEach(tr => { const hit = !q || tr.dataset.s.includes(q); tr.style.display = hit ? '' : 'none'; if (hit) n++; });
      inp.nextElementSibling.textContent = q ? `${n} of ${tbl.length}` : '';
    };
    el('#sp-r').querySelectorAll('input.sp-filter').forEach(inp => { inp.oninput = () => applyFilter(inp); applyFilter(inp); });
    el('#sp-r').querySelectorAll('input.sp-one').forEach(cb => cb.onchange = () => { setSel(cb.dataset.k, cb.dataset.c, cb.checked); renderBoard(); });
    el('#sp-r').querySelectorAll('input.sp-all').forEach(cb => cb.onchange = () => {
      cb.closest('table').querySelectorAll('tr.sp-dr').forEach(tr => {
        if (tr.style.display === 'none') return;     // only rows shown by the filter
        setSel(cb.dataset.k, tr.querySelector('input.sp-one').dataset.c, cb.checked);
      });
      renderBoard();
    });
    el('#sp-r').querySelectorAll('select.sp-sort').forEach(s => s.onchange = () => { listSort = s.value; GM_setValue('tk_listSort', listSort); s.blur(); renderBoard(); });
    el('#sp-r').querySelectorAll('button.sp-print').forEach(b => b.onclick = () => printDwell(b.dataset.d, b, 'past'));
    el('#sp-r').querySelectorAll('button.sp-print2').forEach(b => b.onclick = () => printDwell(b.dataset.d, b, 'current'));
    el('#sp-r').querySelectorAll('button.sp-cur').forEach(b => b.onclick = () => {
      b.parentElement.querySelectorAll('tr.sp-dr').forEach(tr => { if (/ current$/.test(tr.dataset.s)) setSel(b.dataset.k, tr.querySelector('input.sp-one').dataset.c, true); });
      renderBoard();
    });
    el('#sp-r').querySelectorAll('button.sp-xd').forEach(b => b.onclick = () => {
      b.parentElement.querySelectorAll('tr.sp-dr').forEach(tr => { if (/ crossdock$/.test(tr.dataset.s)) setSel(b.dataset.k, tr.querySelector('input.sp-one').dataset.c, true); });
      renderBoard();
    });
    el('#sp-r').querySelectorAll('button.sp-past').forEach(b => b.onclick = () => {
      b.parentElement.querySelectorAll('tr.sp-dr').forEach(tr => { if (/ past$/.test(tr.dataset.s)) setSel(b.dataset.k, tr.querySelector('input.sp-one').dataset.c, true); });
      renderBoard();
    });
    el('#sp-r').querySelectorAll('button.sp-copy').forEach(b => b.onclick = () => { navigator.clipboard.writeText(b.dataset.ids); b.textContent = 'Copied'; });
    el('#sp-r').querySelectorAll('button.sp-q').forEach(b => b.onclick = () => {
      const l = rows[+b.dataset.i], cpt = normCpt(l.cpt);
      const key = l.dest + '|' + l.door;
      const items = picked.concat(xdock.filter(x => !picked.some(p => p.csx === x.csx))).filter(p => p.dest === l.dest && isSel(key, p, cpt));
      if (!items.length) return setStatus('No csX checked for this trailer.');
      stopFlag = false;
      setStatus(`Verifying ${items.length} csX for ${l.dest} ${l.door} ${l.cpt}…`);
      buildPlan(items.map(p => ({ csx: p.csx, dest: p.dest, door: l.door })), true);
    });
  }
  async function findCsx() {
    const raw = el('#tk-find').value.trim();
    const out = el('#tk-find-out');
    if (!raw) { out.innerHTML = ''; return; }
    const ssp = GM_getValue('ssp_doors', null);
    const loadsNow = ssp ? ssp.rows.filter(r => isLoading(r.status)) : [];
    const show = (r, src) => {
      const door = resolveDoor(r.dest);
      const trl = loadsNow.filter(l => l.dest === r.dest);
      const movable = /^PickingPicked/i.test(r.wp || '') && door.door && DOOR_UUID[door.door];
      return `<tr><td style="font-family:monospace;font-weight:700">${esc(r.csx)}</td><td><b>${esc(r.dest)}</b></td><td>${esc(r.wp)}</td>
        <td>${esc(r.cpt)}</td><td>${esc(r.pp || '')}</td><td style="font-family:monospace">${esc(r.outer || '')}</td><td>${esc(r.qty || '')}</td>
        <td style="${dwellMin(r.dwell) > 1440 ? 'color:#d93025;font-weight:600' : ''}" title="Rodeo: ${esc(r.dwell || '')}">${esc(fmtDwell(r.dwell))}</td>
        <td>${door.door ? `<b style="color:${DOOR_UUID[door.door] ? '#188038' : '#d93025'}">${esc(door.door)}</b>` : `<span style="color:#d93025">${esc(door.src)}</span>`}
          ${trl.length ? `<br><small>${trl.map(l => esc(l.door + ' ' + l.cpt)).join('<br>')}</small>` : ''}</td>
        <td><small>${src}</small></td>
        <td><button class="tk-fq" data-c="${esc(r.csx)}" data-d="${esc(r.dest)}" ${movable ? '' : 'disabled'}>Queue</button></td></tr>`;
    };
    const head = '<table style="width:100%;border-collapse:collapse;font-size:12px" border="1" cellpadding="3"><thead style="background:#fafafa"><tr><th>csX</th><th>Dest</th><th>Work pool</th><th>CPT</th><th>Process path</th><th>Outer</th><th>Qty</th><th>Dwell</th><th>Door (SSP)</th><th>Source</th><th></th></tr></thead><tbody>';
    // partial match against the loaded PickingPicked list
    const q = raw.toLowerCase();
    const local = picked.filter(r => r.csx.toLowerCase().includes(q) || (r.outer || '').toLowerCase().includes(q)).slice(0, 50);
    let html = '';
    if (local.length) html = head + local.map(r => show(r, 'loaded list')).join('') + '</tbody></table>' + (local.length === 50 ? '<small>first 50 matches</small>' : '');
    // exact Rodeo lookup for a full csX (case-sensitive), to catch anything past the 1000-row limit / other pools
    const exact = (raw.match(/csX[A-Za-z0-9]{8}/) || [])[0];
    if (exact && !local.some(r => r.csx === exact)) {
      out.innerHTML = (html || '') + `<div style="color:#555">Looking up ${esc(exact)} in Rodeo…</div>`;
      try {
        const r = await verifyInRodeo(exact);
        html += r ? head + show(r, 'Rodeo exact') + '</tbody></table>'
          : `<div style="color:#d93025;font-weight:600">${esc(exact)} not found in Rodeo ItemList (typo — check O/0, l/I, case — or ICQA / re-stowed / deleted).</div>`;
      } catch (e) { html += `<div style="color:#d93025">Rodeo error: ${esc(e.message)}</div>`; }
    }
    if (!html) html = `<div style="color:#888">No match in the loaded list. Type a full 11-character csX to look it up in Rodeo.</div>`;
    out.innerHTML = html;
    out.querySelectorAll('button.tk-fq').forEach(b => b.onclick = () => {
      stopFlag = false;
      buildPlan([{ csx: b.dataset.c, dest: b.dataset.d }], true).then(() => setStatus(`${b.dataset.c} added to the queue.`));
      b.textContent = 'Queued'; b.disabled = true;
    });
  }
  el('#tk-find-go').onclick = findCsx;
  el('#tk-find').addEventListener('keydown', e => { if (e.key === 'Enter') findCsx(); });
  el('#tk-find').addEventListener('input', () => { const v = el('#tk-find').value.trim(); if (v.length >= 4 && !/^csX[A-Za-z0-9]{8}$/.test(v)) findCsx(); });
  el('#tk-find-x').onclick = () => { el('#tk-find').value = ''; el('#tk-find-out').innerHTML = ''; };
  // ---------- Dwell paper pick list: csX for dests with a loading trailer, NOT on that trailer's current CPT ----------
  function dwellRows(mode) {
    const ssp = GM_getValue('ssp_doors', null);
    const loads = ssp ? ssp.rows.filter(r => isLoading(r.status)) : [];
    const byDest = {};
    loads.forEach(l => { (byDest[l.dest] = byDest[l.dest] || { doors: new Set(), cpts: new Set() }); byDest[l.dest].doors.add(l.door); byDest[l.dest].cpts.add(normCpt(l.cpt)); });
    const today = new Date().toLocaleDateString('en-CA');               // site-local YYYY-MM-DD
    if (mode === 'all') return picked.filter(p => (p.cpt || '').slice(0, 10) < today)          // every PickingPicked csX with a CPT before today, any destination
      .map(p => ({ ...p, onCur: false, doors: byDest[p.dest] ? [...byDest[p.dest].doors].join(' / ') : '-', curCpt: byDest[p.dest] ? [...byDest[p.dest].cpts].join(', ') : '-' }))
      .sort((a, b) => a.dest.localeCompare(b.dest) || dwellMin(b.dwell) - dwellMin(a.dwell));
    const rows = picked.filter(p => {
        const d = byDest[p.dest]; if (!d) return false;
        if (mode === 'current') return (p.cpt || '').slice(0, 10) >= today && dwellMin(p.dwell) >= 60;   // current = any CPT from today on (incl. future VRIDs), Rodeo dwell 1h+
        return (p.cpt || '').slice(0, 10) < today;                                      // past: CPT before today
      })
      .map(p => ({ ...p, onCur: byDest[p.dest].cpts.has(p.cpt), doors: [...byDest[p.dest].doors].join(' / '), curCpt: [...byDest[p.dest].cpts].join(', ') }));
    rows.sort((a, b) => a.dest.localeCompare(b.dest) || (a.outer || '').localeCompare(b.outer || '') || dwellMin(b.dwell) - dwellMin(a.dwell));
    return rows;
  }
  // ---------- FC Research: last bin from Container history ----------
  const FCR = 'https://qi-fcresearch-na.corp.amazon.com/' + SITE;
  const isBin = c => /^P-\d+-[A-Z]\d{3}[A-Z]\d{3}/.test(c || '');
  function fcrHistory(csx) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'POST', url: FCR + '/results/container-history', timeout: 20000,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, data: 's=' + encodeURIComponent(csx),
        onload: r => {
          if (r.status !== 200) return reject(new Error('HTTP ' + r.status));
          if (/midway|Authentication Portal/i.test(r.finalUrl || '') || /midway-auth/i.test(r.responseText.slice(0, 3000))) return reject(new Error('FC Research sign-in needed'));
          const rows = (r.responseText.match(/<tr[^>]*data-row-id="[^"]*"[^>]*>[\s\S]*?<\/tr>/g) || []).map(tr => {
            const tds = (tr.match(/<td[^>]*>[\s\S]*?<\/td>/g) || []).map(td => td.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim());
            return { iso: (tr.match(/data-row-id="([^"]*)"/) || [])[1] || '', date: tds[0] || '', by: tds[2] || '', oldC: tds[3] || '', newC: tds[4] || '', client: tds[5] || '' };
          }).sort((a, b) => b.iso.localeCompare(a.iso));
          resolve(rows);
        },
        onerror: () => reject(new Error('network error')), ontimeout: () => reject(new Error('timeout')),
      });
    });
  }
  async function lastBinFor(csx) {
    const cache = GM_getValue('fcr_bins', {});
    const c = cache[csx];
    if (c && c.pickIso !== undefined && c.pickedBy !== undefined && Date.now() - c.ts < 30 * 60000) return c;
    let rows, wait = 1500;
    for (let a = 0; ; a++) {
      try { rows = await fcrHistory(csx); break; }
      catch (e) {
        if (a < 4 && /HTTP (429|5\d\d)|timeout|network/.test(e.message)) { await sleep(wait + Math.random() * 500); wait *= 2; continue; }
        throw e;
      }
    }
    const hit = rows.find(r => isBin(r.oldC)) || rows.find(r => isBin(r.newC));
    const latest = rows[0];
    const res = { ts: Date.now(),
      bin: hit ? (isBin(hit.oldC) ? hit.oldC : hit.newC) : '',
      binWhen: hit ? hit.date.replace(/:\d\d MST$/, '') : '',
      nowAt: latest ? latest.newC : '', nowWhen: latest ? latest.date.replace(/:\d\d MST$/, '') : '',
      pickIso: hit && isBin(hit.oldC) ? hit.iso : '',
      lastBy: latest ? latest.by : '', lastByWhen: latest ? latest.date.replace(/:\d\d MST$/, '') : '',
      ...(() => { const pk = rows.find(r => /PickComplete/i.test(r.client)) || rows.find(r => isBin(r.oldC) && !isBin(r.newC));
        return { pickedBy: pk ? pk.by : '', pickedWhen: pk ? pk.date.replace(/:\d\d MST$/, '') : '' }; })() };
    const all = GM_getValue('fcr_bins', {}); all[csx] = res;
    for (const k of Object.keys(all)) if (Date.now() - all[k].ts > 6 * 3600000) delete all[k];
    GM_setValue('fcr_bins', all);
    return res;
  }
  async function lookupBins(rows, onProgress) {
    let i = 0, done = 0, authErr = '';
    const worker = async () => {
      while (i < rows.length && !authErr) {
        const r = rows[i++];
        try {
          Object.assign(r, await lastBinFor(r.csx)); await sleep(150);
          if (isBin(r.outer)) { r.bin = r.outer; r.binErr = ''; r.nowAt = r.outer + ' (Rodeo)'; r.nowWhen = ''; }   // Rodeo shows it sitting in a bin
        }
        catch (e) {
          if (isBin(r.outer)) { r.bin = r.outer; r.binErr = ''; r.nowAt = r.outer + ' (Rodeo)'; r.nowWhen = ''; }
          else { r.bin = ''; r.binErr = /429/.test(e.message) ? 'FC Research busy — reprint' : e.message; }
          r.lastBy = ''; r.pickedBy = ''; if (/sign-in/.test(e.message)) authErr = e.message;
        }
        onProgress(++done, rows.length);
      }
    };
    await Promise.all([1, 2].map(worker));
    return authErr;
  }

  async function printDwell(onlyDest, btnEl, mode) {
    mode = mode || 'past';
    let rows = dwellRows(mode).filter(r => !onlyDest || r.dest === onlyDest);
    if (!rows.length) return alert(onlyDest ? `No ${mode === 'current' ? 'current-CPT csX over 1h' : 'past-CPT csX'} for ${onlyDest}.` : (mode === 'current' ? 'No current-CPT csX dwelling 1 hour or more.' : mode === 'all' ? 'No PickingPicked csX with a CPT before today.' : 'No past-CPT csX for the loading destinations.'));
    const w = window.open('', '_blank'); // open now so the pop-up isn't blocked
    if (!w) return alert('Pop-up blocked — allow pop-ups for this site.');
    // ---- choose which CPT hours and dwell times to pull ----
    const hourOf = r => ((r.cpt || '').match(/\d{2}:\d{2}$/) || ['??'])[0];
    const BK = [['lt1', '< 1h', 0, 60], ['1-2', '1–2h', 60, 120], ['2-4', '2–4h', 120, 240], ['4-8', '4–8h', 240, 480],
                ['8-24', '8–24h', 480, 1440], ['1-3d', '1–3 days', 1440, 4320], ['3d', '3+ days', 4320, Infinity]];
    const bkOf = r => { const m = dwellMin(r.dwell) || 0; return (BK.find(b => m >= b[2] && m < b[3]) || BK[0])[0]; };
    const hours = {};
    rows.forEach(r => { const h = hourOf(r); (hours[h] = hours[h] || { n: 0, dates: new Set() }).n++; hours[h].dates.add((r.cpt || '').slice(5, 10)); });
    const hk = Object.keys(hours).sort();
    const bkUsed = BK.filter(b => rows.some(r => bkOf(r) === b[0]));
    const dk = [...new Set(rows.map(r => r.dest || '?'))].sort();
    w.document.write(`<!doctype html><html><head><title>Pick CPT hours and dwell</title><style>
      body{font:14px Arial,sans-serif;margin:20px} h1{font-size:18px;margin:0 0 4px} .sub{color:#555;margin-bottom:12px}
      h3{font-size:14px;margin:14px 0 4px}
      label.h{display:flex;align-items:center;gap:10px;border:1px solid #ccc;border-radius:6px;padding:8px 12px;margin:6px 0;cursor:pointer;max-width:520px}
      label.h:hover{background:#f6f6f6} label.h b{font-size:16px;min-width:80px} .n{margin-left:auto;font-weight:700}
      .dw{display:flex;flex-wrap:wrap;gap:6px;max-width:560px}
      label.d{border:1px solid #ccc;border-radius:6px;padding:6px 10px;cursor:pointer;display:flex;gap:6px;align-items:center}
      label.d:hover{background:#f6f6f6} label.d .c{color:#555;font-weight:700}
      button{font-size:14px;padding:6px 14px;margin-right:6px} #go{font-weight:700;background:#fef7e0;border:1px solid #b06000}
    </style></head><body>
      <h1>${SITE} Dwell Pick List${onlyDest ? ' — ' + esc(onlyDest) : ''}: choose what to pull</h1>
      <div class="sub">${mode === 'current' ? 'Current CPTs (today + future), dwell 1h+' : mode === 'all' ? 'All past PickingPicked dwells (CPT before today), all destinations' : 'Past CPTs (before today)'} · ${rows.length} csX total</div>
      <h3>CPT hour <button class="sm" data-g="hr" data-v="1">All</button><button class="sm" data-g="hr" data-v="0">None</button></h3>
      ${hk.map(h => `<label class="h"><input type="checkbox" class="hr" value="${esc(h)}" checked><b>${esc(h)}</b>
        <span style="color:#666">${[...hours[h].dates].sort().join(', ')}</span><span class="n" data-h="${esc(h)}">${hours[h].n} csX</span></label>`).join('')}
      <h3>Destination <button class="sm" data-g="ds" data-v="1">All</button><button class="sm" data-g="ds" data-v="0">None</button></h3>
      <div class="dw">${dk.map(x => `<label class="d"><input type="checkbox" class="ds" value="${esc(x)}" checked><b>${esc(x)}</b> <span class="c" data-d="${esc(x)}"></span></label>`).join('')}</div>
      <h3>Dwell time (Rodeo) <button class="sm" data-g="dw" data-v="1">All</button><button class="sm" data-g="dw" data-v="0">None</button></h3>
      <div class="dw">${bkUsed.map(b => `<label class="d"><input type="checkbox" class="dw" value="${b[0]}" checked>${esc(b[1])} <span class="c" data-b="${b[0]}"></span></label>`).join('')}</div>
      <div style="margin-top:14px"><button id="go">Build pick list (<span id="cnt">${rows.length}</span> csX)</button></div>
    </body></html>`);
    w.document.close();
    const picks = await new Promise(resolve => {
      const d = w.document, hb = [...d.querySelectorAll('input.hr')], db = [...d.querySelectorAll('input.dw')], sb = [...d.querySelectorAll('input.ds')];
      const sel = () => ({ h: new Set(hb.filter(b => b.checked).map(b => b.value)), b: new Set(db.filter(b => b.checked).map(b => b.value)), d: new Set(sb.filter(b => b.checked).map(b => b.value)) });
      const ok = (r, s, skip) => (skip === 'h' || s.h.has(hourOf(r))) && (skip === 'b' || s.b.has(bkOf(r))) && (skip === 'd' || s.d.has(r.dest || '?'));
      const upd = () => {
        const s = sel();
        d.getElementById('cnt').textContent = rows.filter(r => ok(r, s)).length;
        d.querySelectorAll('[data-b]').forEach(x => x.textContent = rows.filter(r => ok(r, s, 'b') && bkOf(r) === x.dataset.b).length);
        d.querySelectorAll('[data-h]').forEach(x => x.textContent = rows.filter(r => ok(r, s, 'h') && hourOf(r) === x.dataset.h).length + ' csX');
        d.querySelectorAll('[data-d]').forEach(x => x.textContent = rows.filter(r => ok(r, s, 'd') && (r.dest || '?') === x.dataset.d).length);
      };
      [...hb, ...db, ...sb].forEach(b => b.onchange = upd);
      d.querySelectorAll('button.sm').forEach(btn => btn.onclick = () => { ({ hr: hb, dw: db, ds: sb })[btn.dataset.g].forEach(b => b.checked = btn.dataset.v === '1'); upd(); });
      d.getElementById('go').onclick = () => { const s = sel(); if (!s.h.size || !s.b.size || !s.d.size) return w.alert('Pick at least one CPT hour, destination and dwell range.');
        if (!rows.some(r => ok(r, s))) return w.alert('No csX match that selection.'); resolve(s); };
      upd();
      const t = setInterval(() => { if (w.closed) { clearInterval(t); resolve(null); } }, 500);
    });
    if (!picks) return;
    rows = rows.filter(r => picks.h.has(hourOf(r)) && picks.b.has(bkOf(r)) && picks.d.has(r.dest || '?'));
    const hrsLabel = (picks.h.size === hk.length ? 'all CPT hours' : 'CPT ' + [...picks.h].sort().join(', ')) +
      (picks.d.size === dk.length ? '' : ' · ' + [...picks.d].sort().join(', ')) +
      (picks.b.size === bkUsed.length ? '' : ' · dwell ' + BK.filter(b => picks.b.has(b[0])).map(b => b[1]).join(', '));
    w.document.open();
    w.document.write('<p style="font:14px Arial">Looking up last bin locations in FC Research… <span id="p">0</span>/' + rows.length + '</p>');
    const btn = btnEl || el('#tk-dwell'); const btnLabel = btn.textContent; btn.disabled = true;
    const authErr = await lookupBins(rows, (d, n) => { btn.textContent = `🖨 FC Research ${d}/${n}…`; const s = w.document.getElementById('p'); if (s) s.textContent = d; });
    btn.disabled = false; btn.textContent = btnLabel;
    const now = new Date().toLocaleString();
    const dests = [...new Set(rows.map(r => r.dest))];
    // Walk order for one-way aisle pairs: P-<floor>-<mod><aisle><level><position>, e.g. P-1-V202A505.
    // Aisles pair up (201-202, 203-204, ...). Pairs alternate direction:
    // 201-202 high->low position, 203-204 low->high, 205-206 high->low, ...
    const binParts = b => { const m = (b || '').match(/^P-(\d+)-([A-Z])(\d+)([A-Z])(\d+)/); return m ? { floor: +m[1], mod: m[2], aisle: +m[3], level: m[4], pos: +m[5] } : null; };
    const walkKey = b => {
      const x = binParts(b); if (!x) return null;
      const pair = Math.ceil(x.aisle / 2);           // 201,202 -> 101 ; 203,204 -> 102
      const desc = pair % 2 === 1;                   // 101 (201-202) descending, 102 ascending, ...
      return { floor: x.floor, mod: x.mod, pair, pos: desc ? -x.pos : x.pos, aisle: x.aisle, level: x.level };
    };
    const byBin = (a, b) => {
      if (!a.bin !== !b.bin) return a.bin ? -1 : 1;              // no-bin rows last
      const ka = walkKey(a.bin), kb = walkKey(b.bin);
      if (ka && kb) return ka.floor - kb.floor || ka.mod.localeCompare(kb.mod) || ka.pair - kb.pair ||
        ka.pos - kb.pos || ka.aisle - kb.aisle || ka.level.localeCompare(kb.level) || dwellMin(b.dwell) - dwellMin(a.dwell);
      if (ka !== kb) return ka ? -1 : 1;                         // odd-format bins after normal ones
      return (a.bin < b.bin ? -1 : a.bin > b.bin ? 1 : 0) || dwellMin(b.dwell) - dwellMin(a.dwell);
    };
    const sd = t => (t || '').replace(/^\d{4}-/, '');
    const rowHtml = (r, i, withDest) => `<tr data-w="${i}" data-dw="${dwellMin(r.dwell) || 0}" data-bin="${esc(r.bin || '~')}"><td>${i + 1}</td>${withDest ? `<td class="b">${esc(r.dest)}</td><td>${esc(r.doors)}</td>` : ''}
        <td class="m b big">${r.bin ? esc(r.bin) : `<span class="g">${esc(r.binErr || 'no bin in history')}</span>`}</td>
        <td class="m b">${esc(r.csx)}</td>
        <td class="m" title="${esc(r.nowAt || '')} ${esc(r.nowWhen || '')}">${esc(r.nowAt || '')} <span class="s">${esc(sd(r.nowWhen).replace(/\s+\d{1,2}:\d{2}(:\d{2})?$/, ''))}</span></td>
        <td>${esc(sd(r.cpt))}${r.onCur ? ' <b class="cur">CURRENT</b>' : ''}</td>
        <td class="${dwellMin(r.dwell) >= 1440 ? 'red' : ''}">${esc((r.dwell || '').replace(/^\d+m\|/, '') || '-')}</td><td class="bx">☐</td><td class="bx">☐</td><td class="m" title="${esc(r.lastByWhen || '')}">${r.lastBy ? esc(r.lastBy) : '<span class="g">-</span>'}</td><td class="m" title="${esc(r.pickedWhen || '')}">${r.pickedBy ? esc(r.pickedBy) : '<span class="g">-</span>'}</td></tr>`;
    const thead = withDest => `
      <thead><tr><th>#</th>${withDest ? '<th>Dest</th><th>Door</th>' : ''}<th>Last bin</th><th>csX</th><th>Now at</th><th>Orig CPT</th><th>Dwell (Rodeo)</th><th style="text-align:center">Found</th><th style="text-align:center">Not found</th><th title="Login of the last move in FC Research container history">Last Touched</th><th title="Login on the FCPickCompleteService move (picked out of the bin) in FC Research">Picked By</th></tr></thead>`;
    const overall = () => {
      const rs = rows.slice().sort(byBin);
      return `<h2>All destinations &nbsp;·&nbsp; ${rs.length} csX / ${rs.reduce((t, r) => t + (+r.qty || 0), 0)} units </h2>
        <table>${thead(true)}<tbody>${rs.map((r, i) => rowHtml(r, i, true)).join('')}</tbody></table>`;
    };
    const section = d => {
      const rs = rows.filter(r => r.dest === d).sort(byBin);
      return `<h2>${esc(d)} &nbsp;·&nbsp; Door ${esc(rs[0].doors)} &nbsp;·&nbsp; loading CPT ${esc(rs[0].curCpt)} &nbsp;·&nbsp; ${rs.length} csX / ${rs.reduce((t, r) => t + (+r.qty || 0), 0)} units</h2>
      <table>${thead(false)}<tbody>${rs.map((r, i) => rowHtml(r, i, false)).join('')}</tbody></table>`;
    };
    const missing = rows.filter(r => !r.bin).length;
    w.document.open();
    w.document.write(`<!doctype html><html><head><title>${SITE} Dwell Pick List</title><style>
      @page{size:letter portrait;margin:0.3in}
      *{box-sizing:border-box}
      body{font:10px Arial,sans-serif;margin:12px auto;color:#000;max-width:7.9in}
      h1{font-size:14px;margin:0} .sub{color:#333;margin:2px 0 6px;font-size:9.5px}
      h2{font-size:11px;background:#232f3e;color:#fff;padding:3px 6px;margin:8px 0 0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      table{width:100%;border-collapse:collapse;table-layout:auto}
      thead{display:table-header-group} tr{page-break-inside:avoid;break-inside:avoid}
      th,td{border:1px solid #888;padding:2px 4px;text-align:left;vertical-align:middle;white-space:nowrap;width:1%}
      th:last-child,td:last-child{width:1%}
      th{background:#e6e6e6;font-size:9px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      td{height:18px}
      tbody tr:nth-child(even){background:#f6f6f6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .m{font-family:Consolas,'Courier New',monospace}.b{font-weight:700}.big{font-size:10.5px}
      .red{color:#c00;font-weight:700}.g{color:#777;font-weight:400}.s{font-size:8.5px;color:#555}
      .bx{text-align:center;font-size:12px}.cur{font-size:8px;border:1px solid #000;padding:0 2px;margin-left:2px}.warn{color:#b00;font-weight:700}
      @media print{.np{display:none!important} body{margin:0;max-width:none} h2{page-break-after:avoid;break-after:avoid}}
    </style></head><body>
      <div class="np" style="float:right;display:flex;gap:6px">
        <span style="align-self:center;font-weight:700">Sort:</span>
        <button id="b-dest" onclick="v('dest')" style="font-size:12px;padding:4px 10px">By destination</button>
        <button id="b-all" onclick="v('all')" style="font-size:12px;padding:4px 10px">Overall (walk order)</button>
        <select id="srt" onchange="srt(this.value)" style="font-size:12px;padding:4px">
          <option value="walk">Walk order (one-way aisles)</option>
          <option value="dwd">Dwell: longest first</option>
          <option value="dwa">Dwell: shortest first</option>
          <option value="vna">VNA bin: ascending</option>
          <option value="vnd">VNA bin: descending</option>
        </select>
        <button onclick="print()" style="font-size:12px;padding:4px 10px;font-weight:700">Print</button></div>
      <h1>${SITE} Dwell Pick List${onlyDest ? ' — ' + esc(onlyDest) : ''} — ${mode === 'current' ? 'CURRENT CPTs (today and future), Rodeo dwell 1 hour or more' : mode === 'all' ? 'ALL PAST DWELLS — every PickingPicked csX with a CPT before today' : 'PAST CPTs (before today)'}</h1>
      <div class="sub">Generated ${esc(now)} · ${rows.length} csX across ${dests.length} destinations with a trailer Loading In Progress (${dests.map(esc).join(', ')}) · <b>${esc(hrsLabel)}</b> · <span id="mode"></span>
        ${picked.capped ? '<br><span class="warn">Rodeo page limit reached — list may be incomplete.</span>' : ''}
        ${authErr ? `<br><span class="warn">${esc(authErr)} — open FC Research in a tab, sign in, and print again.</span>` : missing ? `<br>${missing} csX had no bin in FC Research container history.` : ''}</div>
      <div id="v-dest">${dests.map(section).join('')}</div>
      <div id="v-all" style="display:none">${overall()}</div>
      <script>
        function v(m){document.getElementById('v-dest').style.display=m==='dest'?'':'none';
          document.getElementById('v-all').style.display=m==='all'?'':'none';
          document.getElementById('b-dest').style.background=m==='dest'?'#fef7e0':'';
          document.getElementById('b-all').style.background=m==='all'?'#fef7e0':'';
          document.getElementById('mode').textContent=m==='dest'?'grouped by destination, in walk order':'all destinations together, in walk order';}
        var SL={walk:'in walk order',dwd:'dwell longest first',dwa:'dwell shortest first',vna:'VNA bin ascending',vnd:'VNA bin descending'}, cur='walk', curV='dest';
        function srt(k){cur=k;
          document.querySelectorAll('tbody').forEach(function(tb){
            var rs=[].slice.call(tb.querySelectorAll('tr'));
            rs.sort(function(a,b){
              var nb=(a.dataset.bin==='~')-(b.dataset.bin==='~'); if(k.slice(0,2)==='vn'&&nb) return nb;
              if(k==='dwd') return b.dataset.dw-a.dataset.dw || a.dataset.w-b.dataset.w;
              if(k==='dwa') return a.dataset.dw-b.dataset.dw || a.dataset.w-b.dataset.w;
              if(k==='vna') return a.dataset.bin.localeCompare(b.dataset.bin,undefined,{numeric:true}) || b.dataset.dw-a.dataset.dw;
              if(k==='vnd') return b.dataset.bin.localeCompare(a.dataset.bin,undefined,{numeric:true}) || b.dataset.dw-a.dataset.dw;
              return a.dataset.w-b.dataset.w;});
            rs.forEach(function(r,i){r.firstElementChild.textContent=i+1; tb.appendChild(r);});
          });
          lbl();}
        function lbl(){document.getElementById('mode').textContent=(curV==='dest'?'grouped by destination, ':'all destinations together, ')+SL[cur];}
        var _v=v; v=function(m){curV=m;_v(m);lbl();};
        v('dest');
      <\/script>
      <div class="sub" style="margin-top:12px">Picker: __________________ &nbsp; Date/Time: __________________ &nbsp; Reviewed by: __________________</div>
    </body></html>`);
    w.document.close();
  }
  const dwInfo = () => {
    const n = dwellRows('past').length, n2 = dwellRows('current').length;
    el('#tk-dw-info').textContent = '';
    el('#tk-dwell').textContent = `🖨 Past CPTs (${n})`;
    renderQGroups();
    el('#tk-dwell3').textContent = `🖨 Past Dwells (${dwellRows('all').length})`;
  };
  el('#tk-dwell').onclick = () => printDwell(null, el('#tk-dwell'), 'past');
  // csX on each loading trailer's own (current) CPT with Rodeo dwell >= minMin minutes, paired with that trailer's door
  // csX on each loading trailer's own (current) CPT with Rodeo dwell >= minMin minutes (minMin<0 = any), optionally only one CPT
  function curDwell(minMin, onlyCpt) {
    const ssp = GM_getValue('ssp_doors', null);
    const loads = ssp ? ssp.rows.filter(r => isLoading(r.status)).sort((a, b) => normCpt(a.cpt).localeCompare(normCpt(b.cpt))) : [];
    const items = [], seen = new Set();
    loads.forEach(l => { const cpt = normCpt(l.cpt);
      if (onlyCpt && cptTime(cpt) !== onlyCpt) return;
      picked.filter(p => p.dest === l.dest && p.cpt === cpt && (minMin < 0 || dwellMin(p.dwell) >= minMin))
        .forEach(p => { if (!seen.has(p.csx)) { seen.add(p.csx); items.push({ csx: p.csx, dest: p.dest, door: l.door, cpt }); } }); });
    return items;
  }
  const currentCpts = () => { const ssp = GM_getValue('ssp_doors', null);
    return [...new Set((ssp ? ssp.rows.filter(r => isLoading(r.status)) : []).map(r => cptTime(normCpt(r.cpt))).filter(Boolean))].sort(); };
  // CPT time of day only (04:00 / 16:00 / 23:58) — buttons split by time frame, not by date
  function cptTime(c) { return (String(c || '').match(/(\d{1,2}:\d{2})/) || [])[1] || ''; }
  const cptLabel = c => c;
  function queueCurDwell(minMin, label, cpt) {
    const items = curDwell(minMin, cpt);
    const where = cpt ? ` for the ${cpt} CPT` : '';
    if (!items.length) return setStatus(`No current-CPT csX dwelling ${label}${where} on the loading trailers.`);
    if (!confirm(`Add ${items.length} csX dwelling ${label}${where} (${[...new Set(items.map(i => i.dest))].join(', ')}) to the queue?`)) return;
    stopFlag = false;
    setStatus(`Verifying ${items.length} csX dwelling ${label}${where}…`);
    buildPlan(items, true);
    setTimeout(dwInfo, 300);
  }
  // One row of the three queue buttons per CPT time frame (red/yellow while cases remain, green at 0)
  function renderQGroups() {
    const box = el('#tk-qgroups'); if (!box) return;
    let cpts = currentCpts(); if (cpts.length < 2) cpts = [''];   // one CPT time frame -> normal single row like before
    const btn = (n, label, cpt, min, on, bd, tx) => {
      const b = document.createElement('button');
      b.textContent = `➕ ${label} (${n})`;
      b.style.cssText = `font-weight:700;padding:4px 10px;border:1px solid ${n ? bd : '#0d652d'};background:${n ? on : '#188038'};color:${n ? tx : '#fff'}`;
      b.onclick = () => queueCurDwell(min, min === 120 ? '2h+' : min === 60 ? '1h+' : 'any time', cpt || undefined);
      return b;
    };
    box.replaceChildren(...cpts.map(c => {
      const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap';
      const tag = document.createElement('b'); tag.textContent = c ? `CPT ${cptLabel(c)}` : 'Current CPT'; tag.style.cssText = 'min-width:92px;font-size:12px';
      const dests = c ? [...new Set((GM_getValue('ssp_doors', null)?.rows || []).filter(r => isLoading(r.status) && cptTime(normCpt(r.cpt)) === c).map(r => r.dest))] : [];
      tag.title = dests.join(', ');
      if (c) row.append(tag);
      row.append(
        btn(curDwell(120, c || undefined).length, c ? 'Queue >2h' : 'Queue Current CPT >2h', c, 120, '#d93025', '#a50e0e', '#fff'),
        btn(curDwell(60, c || undefined).length, c ? 'Queue >1h' : 'Queue Current CPT >1h', c, 60, '#fff3b0', '#7a5c00', '#000'),
        btn(curDwell(-1, c || undefined).length, c ? 'Queue all' : 'Queue all Current CPT', c, -1, '#fff3b0', '#7a5c00', '#000'));
      if (dests.length) { const d = document.createElement('span'); d.textContent = dests.join(' · '); d.style.cssText = 'font-size:11px;color:#555'; row.append(d); }
      return row; }), xdockRow());
  }
  // Crossdock cases (Rodeo work pool Crossdock) for any destination with a loading trailer -> that trailer's door
  function xdockItems(minMin) {
    const ssp = GM_getValue('ssp_doors', null);
    const loads = ssp ? ssp.rows.filter(r => isLoading(r.status)).sort((a, b) => normCpt(a.cpt).localeCompare(normCpt(b.cpt))) : [];
    const items = [], seen = new Set();
    loads.forEach(l => xdock.filter(p => p.dest === l.dest && (minMin < 0 || dwellMin(p.dwell) >= minMin))
      .forEach(p => { if (!seen.has(p.csx)) { seen.add(p.csx); items.push({ csx: p.csx, dest: p.dest, door: l.door, cpt: normCpt(l.cpt), wp: p.wp || 'Crossdock' }); } }));
    return items;
  }
  function queueXdock(minMin, label) {
    const items = xdockItems(minMin);
    if (!items.length) return setStatus(`No Crossdock csX ${label} for the loading trailers.`);
    if (!confirm(`Add ${items.length} Crossdock csX ${label} (${[...new Set(items.map(i => i.dest))].join(', ')}) to the queue?`)) return;
    stopFlag = false; setStatus(`Verifying ${items.length} Crossdock csX…`);
    buildPlan(items, true); setTimeout(dwInfo, 300);
  }
  function xdockRow() {
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:2px';
    const tag = document.createElement('b'); tag.textContent = 'Crossdock'; tag.style.cssText = 'min-width:92px;font-size:12px;color:#6a1b9a';
    const mk = (n, label, min, on, bd, tx) => { const b = document.createElement('button');
      b.textContent = `➕ ${label} (${n})`;
      b.style.cssText = `font-weight:700;padding:4px 10px;border:1px solid ${n ? bd : '#0d652d'};background:${n ? on : '#188038'};color:${n ? tx : '#fff'}`;
      b.onclick = () => queueXdock(min, min === 120 ? 'dwelling 2h+' : min === 60 ? 'dwelling 1h+' : ''); return b; };
    row.append(tag,
      mk(xdockItems(120).length, 'Queue >2h', 120, '#d93025', '#a50e0e', '#fff'),
      mk(xdockItems(60).length, 'Queue >1h', 60, '#efe0f7', '#6a1b9a', '#000'),
      mk(xdockItems(-1).length, 'Queue all', -1, '#efe0f7', '#6a1b9a', '#000'));
    const ds = [...new Set(xdockItems(-1).map(i => i.dest))];
    const d = document.createElement('span'); d.style.cssText = 'font-size:11px;color:#555';
    d.textContent = ds.length ? ds.join(' · ') : '0 Crossdock loading'; row.append(d);
    return row;
  }
  // ---------- Update check (GitHub) ----------
  const DEFAULT_UPD = 'https://raw.githubusercontent.com/sorianouri93-lab/PickingPicked-Dwell-Management/main/KRB3_Auto_Loader.user.js';
  const updUrl = () => GM_getValue('upd_url', '') || DEFAULT_UPD;
  const cmpVer = (a, b) => { const pa = String(a).split('.').map(n => +n || 0), pb = String(b).split('.').map(n => +n || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0) ? 1 : -1; } return 0; };
  let updRemote = null;
  function checkUpdate(manual) {
    const b = el('#tk-upd'); if (!b) return;
    if (updRemote && cmpVer(updRemote, ME) > 0 && manual) { try { GM_openInTab(updUrl() + '?t=' + Date.now(), { active: true }); } catch (_) { window.open(updUrl(), '_blank'); } return; }
    b.textContent = '⟳ Checking…';
    GM_xmlhttpRequest({ method: 'GET', url: updUrl() + '?t=' + Date.now(), timeout: 15000,
      onload: r => {
        const v = r.status === 200 && ((r.responseText.match(/@version\s+([\d.]+)/) || [])[1]);
        if (!v) { b.textContent = '⚠ Update check failed'; b.style.background = '#fde0dc'; b.title = `Could not read ${updUrl()} (HTTP ${r.status}). Right-click to set the GitHub raw link.`; return; }
        updRemote = v;
        if (cmpVer(v, ME) > 0) { b.textContent = `⬆ Update to v${v}`; b.style.background = '#f90'; b.style.color = '#232f3e'; b.title = `v${v} is on GitHub (you have v${ME}). Click to install.`; }
        else { b.textContent = '✓ Up to date'; b.style.background = '#d4f5d4'; b.style.color = '#0d652d'; b.title = `v${ME} is the latest on GitHub. Checked ${new Date().toLocaleTimeString()}. Click to check again.`; }
      },
      onerror: () => { b.textContent = '⚠ Update check failed'; b.style.background = '#fde0dc'; },
      ontimeout: () => { b.textContent = '⚠ Update check timed out'; b.style.background = '#fde0dc'; } });
  }
  el('#tk-upd').onclick = () => checkUpdate(true);
  el('#tk-upd').oncontextmenu = e => { e.preventDefault();
    const u = prompt('GitHub RAW link to KRB3_Auto_Loader.user.js (blank = default):', updUrl());
    if (u !== null) { GM_setValue('upd_url', u.trim()); updRemote = null; checkUpdate(false); } };
  setTimeout(() => checkUpdate(false), 4000); setInterval(() => checkUpdate(false), 30 * 60000);
  el('#tk-dwell3').onclick = () => printDwell(null, el('#tk-dwell3'), 'all');
  // ---------- SDC site picker ----------
  (() => {
    const sel = el('#tk-site'); if (!sel) return;
    const sites = [...new Set(['KRB3'].concat(GM_getValue('sites', []) || []).concat([SITE]))];
    sel.innerHTML = sites.map(x => `<option value="${x}" ${x === SITE ? 'selected' : ''}>${x}${x !== 'KRB3' && !Object.keys(GM_getValue('door_uuids_' + x, {}) || {}).length ? ' (no doors yet)' : ''}</option>`).join('')
      + '<option value="__add">➕ Add site…</option>' + (SITE !== 'KRB3' ? `<option value="__del">🗑 Remove ${SITE}</option>` : '');
    sel.onchange = () => {
      let v = sel.value;
      if (v === '__add') {
        const code = (prompt('Site code to add (e.g. KRB4, KRB7, HGR5):', '') || '').trim().toUpperCase();
        if (!/^[A-Z]{3}\d$/.test(code)) { if (code) alert('Site codes look like 3 letters + 1 number, e.g. KRB4.'); sel.value = SITE; return; }
        GM_setValue('sites', [...new Set((GM_getValue('sites', []) || []).concat(code))]); v = code;
      }
      if (v === '__del') {
        if (!confirm(`Remove ${SITE} from the list? Its saved door barcodes are kept in case you add it back.`)) { sel.value = SITE; return; }
        GM_setValue('sites', (GM_getValue('sites', []) || []).filter(x => x !== SITE)); v = 'KRB3';
      }
      if (v === SITE) return;
      if (queue.some(q => q.status === 'ready') && !confirm(`Switching to ${v} clears the current queue. Continue?`)) { sel.value = SITE; return; }
      GM_setValue('site', v); GM_setValue('ssp_doors', null); GM_setValue('tk_resume', null); GM_setValue('flow_run', null);
      location.reload();
    };
    el('#tk-doors').onclick = () => {
      const cur = Object.assign({}, SITE === 'KRB3' ? KRB3_DOORS : {}, GM_getValue('door_uuids_' + SITE, {}) || {});
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0007;display:flex;align-items:center;justify-content:center';
      box.innerHTML = `<div style="background:#fff;border-radius:8px;padding:14px;width:560px;font:13px sans-serif;color:#000">
        <b style="font-size:15px">${SITE} dock door barcodes</b>
        <div style="color:#555;margin:4px 0 8px">One door per line: <code>DD201 = placard UUID</code>. Scan or copy each door placard's barcode.${SITE === 'KRB3' ? ' KRB3 doors are built in; lines here add to or replace them.' : ''}</div>
        <textarea id="tk-dtxt" rows="14" style="width:100%;font-family:monospace;font-size:12px">${Object.entries(cur).sort().map(([d, u]) => d + ' = ' + u).join('\n')}</textarea>
        <div style="text-align:right;margin-top:8px"><span id="tk-dmsg" style="color:#a50e0e;margin-right:8px"></span><button id="tk-dcancel">Cancel</button> <button id="tk-dsave" style="font-weight:700">Save &amp; reload</button></div></div>`;
      document.body.appendChild(box);
      box.querySelector('#tk-dcancel').onclick = () => box.remove();
      box.querySelector('#tk-dsave').onclick = () => {
        const out = {}, bad = [];
        box.querySelector('#tk-dtxt').value.split(/\r?\n/).forEach(l => { const t = l.trim(); if (!t) return;
          const m = t.match(/^(DD\d{3})\s*[=:,\t ]\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
          if (m) out[m[1].toUpperCase()] = m[2].toLowerCase(); else bad.push(t); });
        if (bad.length) { box.querySelector('#tk-dmsg').textContent = 'Could not read: ' + bad.slice(0, 2).join(' | '); return; }
        const extra = {}; Object.entries(out).forEach(([d, u]) => { if (!(SITE === 'KRB3' && KRB3_DOORS[d] === u)) extra[d] = u; });
        GM_setValue('door_uuids_' + SITE, extra); location.reload();
      };
    };
  })();

  setInterval(dwInfo, 15000); setTimeout(dwInfo, 1500);
  if (isFlow() && frGet() && ['nav', 'door', 'run'].includes(frGet().stage) && frGet().stage !== 'run') resumeFlow();
  (() => {
    const r = GM_getValue('tk_resume', null);
    if (!r || Date.now() - r.ts > 3 * 60000 || r.ver !== ((typeof GM_info !== 'undefined' && GM_info.script.version) || '')) { if (r) GM_setValue('tk_resume', null); return; }
    if (!(r.queue || []).some(q => q.status === 'ready')) { GM_setValue('tk_resume', null); return; }
    queue = r.queue; render();
    GM_setValue('tk_resume', { ...r, queue: [], ts: Date.now() });   // keep the reload count until the run finishes
    setStatus('Trickle screen reset — resuming run…');
    setTimeout(() => run(0, true), 2500);
  })();
  el('#tk-vrid').onclick = vridCompliance;
  el('#tk-ref').onclick = refreshRodeo;
  refreshRodeo();
  setInterval(refreshRodeo, 5 * 60000);
  setInterval(renderBoard, 15000);
  // ---------- Move (drag header) / resize (drag any edge or corner); remembered between page loads ----------
  const wrap = el('#tk-wrap');
  // Default: panel on the right ~60% of the window, full height, leaving the left side free for FLOW (page + background FLOW box)
  const DEF = { left: null, top: 12, width: Math.round(innerWidth * 0.60), height: Math.round(innerHeight - 24), zoom: 1 };
  let saved = GM_getValue('tk_layout', {});
  // Always open at the default size/position; only the text size (A−/A+) is remembered between page loads
  let lay = Object.assign({}, DEF, { zoom: typeof saved.zoom === 'number' ? saved.zoom : 1, v: 3 });
  if (typeof lay.zoom !== 'number') lay.zoom = 1;
  let collapsed = false;
  const MINW = 420, MINH = 120;
  function applyLayout() {
    lay.width = Math.min(Math.max(lay.width, MINW), innerWidth);
    lay.height = Math.min(Math.max(lay.height, MINH), innerHeight);
    if (lay.left === null) lay.left = innerWidth - lay.width - 8;
    lay.left = Math.min(Math.max(lay.left, -lay.width + 120), innerWidth - 120);
    lay.top = Math.min(Math.max(lay.top, 0), innerHeight - 40);
    Object.assign(wrap.style, { left: lay.left + 'px', top: lay.top + 'px', right: 'auto', width: lay.width + 'px',
      height: collapsed ? 'auto' : lay.height + 'px', resize: 'none' });
    // text scales with panel width, so dragging the panel bigger/smaller also sizes the text
    el('#tk-body').style.zoom = lay.zoom;
  }
  const saveLayout = () => GM_setValue('tk_layout', lay);
  applyLayout();
  const drag = (e, onMove) => {
    const sx = e.clientX, sy = e.clientY, o = { ...lay };
    document.body.style.userSelect = 'none';
    const mv = ev => { onMove(ev.clientX - sx, ev.clientY - sy, o); applyLayout(); };
    const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); document.body.style.userSelect = ''; saveLayout(); };
    addEventListener('mousemove', mv); addEventListener('mouseup', up); e.preventDefault(); e.stopPropagation();
  };
  el('#tk-hdr').addEventListener('mousedown', e => {
    if (e.target.closest('button')) return;
    drag(e, (dx, dy, o) => { lay.left = o.left + dx; lay.top = o.top + dy; });
  });
  el('#tk-hdr').addEventListener('dblclick', e => { if (e.target.closest('button')) return; lay = Object.assign({}, DEF, { left: null, v: 2 }); applyLayout(); saveLayout(); });
  // edge + corner handles
  const H = 7, handles = { n: 'ns', s: 'ns', e: 'ew', w: 'ew', ne: 'nesw', sw: 'nesw', nw: 'nwse', se: 'nwse' };
  Object.entries(handles).forEach(([dir, cur]) => {
    const h = document.createElement('div');
    const st = { position: 'absolute', zIndex: 5, cursor: cur + '-resize' };
    if (dir.includes('n')) st.top = -H / 2 + 'px'; if (dir.includes('s')) st.bottom = -H / 2 + 'px';
    if (dir.includes('w')) st.left = -H / 2 + 'px'; if (dir.includes('e')) st.right = -H / 2 + 'px';
    if (dir === 'n' || dir === 's') { st.left = H + 'px'; st.right = H + 'px'; st.height = H + 'px'; }
    else if (dir === 'e' || dir === 'w') { st.top = H + 'px'; st.bottom = H + 'px'; st.width = H + 'px'; }
    else { st.width = H * 2 + 'px'; st.height = H * 2 + 'px'; }
    Object.assign(h.style, st);
    if (dir === 'se') h.innerHTML = '<svg width="14" height="14" style="position:absolute;right:4px;bottom:4px;opacity:.5"><path d="M13 1L1 13M13 6L6 13M13 11L11 13" stroke="#232f3e" stroke-width="1.5"/></svg>';
    h.addEventListener('mousedown', e => {
      if (collapsed && dir !== 'e' && dir !== 'w') return;
      drag(e, (dx, dy, o) => {
        if (dir.includes('e')) lay.width = o.width + dx;
        if (dir.includes('s')) lay.height = o.height + dy;
        if (dir.includes('w')) { const w = Math.max(MINW, o.width - dx); lay.left = o.left + (o.width - w); lay.width = w; }
        if (dir.includes('n')) { const hh = Math.max(MINH, o.height - dy); lay.top = o.top + (o.height - hh); lay.height = hh; }
      });
    });
    wrap.appendChild(h);
  });
  Object.assign(wrap.style, { overflow: 'hidden', display: 'flex', flexDirection: 'column' });
  Object.assign(el('#tk-body').style, { overflow: 'auto', flex: '1 1 auto', minHeight: '0' });
  el('#tk-hdr').style.flex = '0 0 auto';
  el('#tk-zi').onclick = () => { lay.zoom = Math.min(1.6, +(lay.zoom + 0.1).toFixed(1)); applyLayout(); saveLayout(); };
  el('#tk-zo').onclick = () => { lay.zoom = Math.max(0.6, +(lay.zoom - 0.1).toFixed(1)); applyLayout(); saveLayout(); };
  el('#tk-min').onclick = () => { collapsed = !collapsed; el('#tk-body').style.display = collapsed ? 'none' : 'block'; applyLayout(); };
  addEventListener('resize', applyLayout);
  // Clear queue
  el('#tk-clear').onclick = () => {
    if (queue.some(q => q.status === 'ready') && !confirm('Clear the queue? (Already-moved containers are not affected.)')) return;
    stopFlag = true; queue = []; GM_setValue('tk_resume', null); GM_setValue('flow_run', null); render(); setStatus('Queue cleared (saved run state cleared too).');
  };

  el('#tk-date').value = new Date().toLocaleDateString('en-CA');

  const showSsp = () => {
    const s = GM_getValue('ssp_doors', null);
    el('#tk-ssp').textContent = s
      ? `SSP door data: ${s.rows.length} loads, captured ${((Date.now() - s.ts) / 60000).toFixed(0)} min ago`
      : 'SSP door data: none — open https://trans-logistics.amazon.com/ssp/dock/hrz/ob in another tab';
  };
  showSsp(); setInterval(showSsp, 15000);

  const fromText = t => {
    stopFlag = false;
    const door = el('#tk-mdoor').value;
    buildPlan(parseDropped(t).map(x => door ? { ...x, door, manual: true } : x)).then(() => {
      const warn = queue.filter(q => q.status === 'ready' && /⚠/.test(q.note)).length;
      if (warn) setStatus(`Plan ready — ${warn} case(s) going to ${door}, which isn't loading their destination. Check the notes before you Run.`);
    });
  };
  const fillDoors = () => {
    const s = el('#tk-mdoor'), keep = s.value;
    const loads = ((GM_getValue('ssp_doors', null) || { rows: [] }).rows).filter(r => isLoading(r.status));
    s.innerHTML = '<option value="">Auto — SSP door for each destination</option>' + Object.keys(DOOR_UUID).sort().map(d => {
      const at = [...new Set(loads.filter(r => r.door === d).map(r => r.dest))];
      return `<option value="${d}">${d}${at.length ? ' — loading ' + at.join('/') : ' — not loading'}</option>`;
    }).join('');
    s.value = keep;
  };
  fillDoors(); setInterval(() => { if (document.activeElement !== el('#tk-mdoor')) fillDoors(); }, 15000);
  el('#tk-file').onchange = e => e.target.files[0] && e.target.files[0].text().then(fromText);
  const drop = el('#tk-drop');
  drop.ondragover = e => { e.preventDefault(); drop.style.background = '#eef'; };
  drop.ondragleave = () => drop.style.background = '';
  drop.ondrop = e => { e.preventDefault(); drop.style.background = ''; const f = e.dataTransfer.files[0]; if (f) f.text().then(fromText); };
  el('#tk-plan-list').onclick = () => fromText(el('#tk-paste').value);
  el('#tk-plan-rodeo').onclick = async () => {
    stopFlag = false;
    try {
      setStatus('Scraping Rodeo...');
      const rows = await scrapeRodeo(el('#tk-date').value, el('#tk-time').value, el('#tk-pp').value.trim());
      setStatus(`Rodeo returned ${rows.length} csX.`);
      buildPlan(rows);
    } catch (e) { setStatus('Rodeo scrape failed: ' + e.message); }
  };
  el('#tk-run').onclick = () => run(0);
  el('#tk-stop').onclick = () => { stopFlag = true; GM_setValue('flow_run', null); setStatus('Stopping after current container...'); };
  el('#tk-export').onclick = exportLog;

  }  // end MAIN

  // ===================== Relay helper (runs inside a track.relay.amazon.dev tab) =====================
  // Borrows Relay's own sign-in (it captures the auth header Relay attaches to its /api calls) and
  // answers "does this VRID have a case?" requests from the VRID compliance page.
  function relayHelper() {
    const PAGE = `(() => {
      let H = null;
      const of = window.fetch;
      window.fetch = function (input, init) {
        try {
          const u = typeof input === 'string' ? input : (input && input.url) || '';
          if (u.includes('/api/')) {
            const h = {}; const s = (init && init.headers) || (input && input.headers);
            if (s) { if (typeof s.forEach === 'function') s.forEach((v, k) => h[k] = v); else Object.assign(h, s); }
            if (Object.keys(h).length) H = h;
          }
        } catch (e) {}
        return of.apply(this, arguments);
      };
      const P = XMLHttpRequest.prototype, oo = P.open, os = P.setRequestHeader;
      P.open = function (m, u) { this.__u = String(u); this.__h = {}; return oo.apply(this, arguments); };
      P.setRequestHeader = function (k, v) { try { this.__h[k] = v; if (this.__u.includes('/api/')) H = Object.assign({}, this.__h); } catch (e) {} return os.apply(this, arguments); };
      const pick = j => {
        const out = [];
        const walk = o => {
          if (Array.isArray(o)) return o.forEach(walk);
          if (!o || typeof o !== 'object') return;
          const id = o.caseId || o.caseID || o.displayId || o.id;
          const title = o.title || o.subject || o.summary || o.name;
          const st = o.status || o.caseStatus || o.state;
          if (id && (title || st)) out.push({ id: String(id), title: String(title || ''), status: typeof st === 'object' ? JSON.stringify(st) : String(st || '') });
          else Object.values(o).forEach(walk);
        };
        walk(j); return out;
      };
      window.addEventListener('message', async ev => {
        const d = ev.data; if (!d || d.__krb3 !== 'cases') return;
        for (const it of d.items) {
          let res;
          try {
            const tries = it.t ? ['?firstStopArrivalTime=' + it.t, ''] : [''];
            for (const q of tries) {
              const r = await of('/api/cases/search/NA:VR:' + encodeURIComponent(it.vrid) + q, { credentials: 'include', headers: H || {} });
              const txt = await r.text();
              if (r.status !== 200) { res = { err: 'HTTP ' + r.status }; continue; }
              let j; try { j = JSON.parse(txt); } catch (e) { res = { err: 'bad JSON' }; continue; }
              res = { cases: pick(j), raw: txt.slice(0, 300) };
              if (res.cases.length) break;
            }
          } catch (e) { res = { err: String(e) }; }
          window.postMessage({ __krb3: 'casesRes', id: d.id, vrid: it.vrid, res, haveAuth: !!H }, '*');
          await new Promise(r => setTimeout(r, 250));
        }
        window.postMessage({ __krb3: 'casesDone', id: d.id, haveAuth: !!H }, '*');
      });
      setInterval(() => window.postMessage({ __krb3: 'alive', haveAuth: !!H }, '*'), 4000);
    })();`;
    try { GM_addElement('script', { textContent: PAGE }); }
    catch (e) { const s = document.createElement('script'); s.textContent = PAGE; (document.head || document.documentElement).appendChild(s); }

    let busyId = null;
    window.addEventListener('message', ev => {
      const d = ev.data; if (!d || !d.__krb3) return;
      if (d.__krb3 === 'alive') GM_setValue('relay_alive', { ts: Date.now(), haveAuth: d.haveAuth });
      if (d.__krb3 === 'casesRes') {
        const cur = GM_getValue('relay_cases', null) || {};
        if (cur.id !== d.id) { cur.id = d.id; cur.byVrid = {}; }
        cur.byVrid[d.vrid] = { ...d.res, ts: Date.now() }; cur.ts = Date.now(); cur.haveAuth = d.haveAuth;
        GM_setValue('relay_cases', cur);
      }
      if (d.__krb3 === 'casesDone') { const cur = GM_getValue('relay_cases', null) || {}; cur.done = d.id; GM_setValue('relay_cases', cur); busyId = null; }
    });
    setInterval(() => {
      const req = GM_getValue('relay_req', null);
      if (!req || req.id === busyId || Date.now() - req.ts > 5 * 60000) return;
      const cur = GM_getValue('relay_cases', null);
      if (cur && cur.done === req.id) return;
      busyId = req.id;
      window.postMessage({ __krb3: 'cases', id: req.id, items: req.items }, '*');
    }, 1500);
  }
})();
