/* Florida Amendment 3 impact map — app code. Data in data.js; d3 v7 loaded first. */

(function(){
 const raw=window.__FLDATA, calcs={}, draws={}, mounted=new Map();
 const dash=window.dash={colors:['#4e79a7','#f28e2b','#59a14f']};
 dash.calc=(id,o)=>{calcs[id]=o};
 dash.data=id=>{
  if(calcs[id]){const ins=calcs[id].inputs.map(dash.data); return {status:'ok',data:calcs[id].fn(...ins.map(s=>s.data))};}
  if(raw[id]) return {status:'ok',data:raw[id]};
  return {status:'missing',data:[]};
 };
 function run(name){
  const fn=draws[name]; if(!fn) return;
  document.querySelectorAll('[data-draw="'+name+'"]').forEach(el=>{
   if(el.closest('[hidden]')) return;
   try{ if(typeof fn==='function') fn(el); else { if(!mounted.has(el)){ el.replaceChildren(); mounted.set(el, fn.mount(el)); } fn.update(el, mounted.get(el)); } }
   catch(e){ console.error(name, e); }
  });
 }
 dash.draw=(name,fn)=>{ if(fn){ draws[name]=fn; } if(document.readyState!=='loading' && window.__flStarted) run(name); };
 dash.onData=f=>f(); dash.params=()=>({});
 dash.setLink=n=>{ try{ history.replaceState(null,'','#'+n); }catch(e){} };
 const runAll=()=>Object.keys(draws).forEach(run);
 new MutationObserver(ms=>{ if(ms.some(m=>m.target.matches&&m.target.matches('.fl-view,.fl-step,.fl-tablewrap'))) runAll(); })
   .observe(document.documentElement,{attributes:true,subtree:true,attributeFilter:['hidden']});
 let lastW=0; window.addEventListener('resize',()=>{ if(Math.abs(innerWidth-lastW)>20){ lastW=innerWidth; runAll(); } });
 window.__flStart=()=>{ window.__flStarted=true; lastW=innerWidth; runAll(); };
})();


(function(){
  const FL = window.FL = {};
  FL.state = {mode:'story', step:0, view:'lost', county:null, city:null, q:'', table:'cities', sort:{cities:['score',-1], counties:['score',-1]}};
  FL.TIERS = ['Less exposed','Moderately exposed','Highly exposed','Most exposed'];
  FL.GRAYS = ['var(--fl-g0)','var(--fl-g1)','var(--fl-g2)','var(--fl-g3)','var(--fl-g4)'];
  FL.VIEWS = {
    lost:{name:'share of revenue lost', value:d=>d.lossShare, bins:[.04,.08,.12,.16], ends:['under 4%','16% or more']},
    tax:{name:'property-tax share of revenue', value:d=>d.propertyTaxShare, bins:[.15,.25,.35,.45], ends:['under 15%','45% or more']},
    pop:{name:'population change, 2020–25', value:d=>d.popChange==null?null:-d.popChange, bins:[-0.08,-0.03,0,0.03], ends:['grew 8% or more','shrank 3% or more']},
    open:{name:'online data access', cat:d=>({A:0,B:1,C:2,D:3,N:4})[d.dataTier], ends:['open data portal','none found']}
  };
  FL.grayIdx = function(view, d){
    if(!d) return null; const V = FL.VIEWS[view];
    if(V.cat){ const c = V.cat(d); return c == null ? null : c; }
    const v = V.value(d); if(v == null || isNaN(v)) return null;
    let i = 0; while(i < V.bins.length && v >= V.bins[i]) i++; return i;
  };
  FL.gray = (view, d) => { const i = FL.grayIdx(view, d); return i == null ? null : FL.GRAYS[i]; };
  FL.swatch = function(d){
    const sw = document.createElement('span'); sw.className = 'fl-sw';
    if(!d || d.exposure === 'Not scored') sw.classList.add('is-hatch');
    else if(d.exposure === 'Most exposed') sw.classList.add('is-most');
    else if(d.exposure === 'Highly exposed') sw.classList.add('is-high');
    else sw.classList.add('is-calm');
    sw.setAttribute('aria-hidden', 'true'); return sw;
  };
  FL.money = v => v==null||isNaN(v) ? '—' : Math.abs(v)>=1e9 ? '$'+(v/1e9).toFixed(1)+'B' : Math.abs(v)>=1e8 ? '$'+Math.round(v/1e6)+'M' : Math.abs(v)>=1e6 ? '$'+(v/1e6).toFixed(1)+'M' : Math.abs(v)>=1e3 ? '$'+Math.round(v/1e3)+'K' : '$'+Math.round(v);
  FL.pct = v => v==null||isNaN(v) ? '—' : (v*100).toFixed(Math.abs(v)<0.1?1:0)+'%';
  FL.int = v => v==null||isNaN(v) ? '—' : d3.format(',')(Math.round(v));
  FL.fmt = (f,v) => f==='money' ? FL.money(v) : f==='pct' ? FL.pct(v) : FL.int(v);
  FL.enc = s => String(s).replace(/%/g,'%25').replace(/&/g,'%26').replace(/=/g,'%3D');
  FL.counties = c => String(c.county).split('/').map(s=>s.trim());
  FL.motion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  FL.ready = (...ids) => ids.map(dash.data);
  FL.el = function(tag, attrs, text){
    const e = document.createElement(tag);
    if(attrs) for(const k in attrs){ if(attrs[k]!=null) e.setAttribute(k, attrs[k]); }
    if(text!=null) e.textContent = text;
    return e;
  };
  FL.mark = (e, src, field, name) => { e.setAttribute('data-source', src); e.setAttribute('data-field', field); if(name!=null) e.setAttribute('data-where', 'name='+FL.enc(name)); return e; };
  FL.ONGROUND = {cities:['Largo','Clearwater','Valparaiso','Jacksonville','Dunedin','Pensacola','Sarasota','Winter Park','Miami Springs','Pinecrest'], counties:['Manatee','Broward','Lee','Escambia','Santa Rosa','Hernando'], order:['Largo','Clearwater','Manatee','Valparaiso','Broward','Jacksonville','Lee','Pensacola','Sarasota','Winter Park','Dunedin','Escambia','Santa Rosa','Hernando','Miami Springs','Pinecrest']};
  FL.STEPS = [
    {name:'What changed', view:'lost', title:'Crimson marks the most exposed places · gray shows the share of revenue lost', label:'Map of Florida. Most exposed places in crimson; gray shows the share of revenue lost.'},
    {name:'The picture', view:'lost', title:'Crimson marks the most exposed places · gray shows the share of revenue lost', label:'Map of Florida. Most exposed places in crimson; gray shows the share of revenue lost.'},
    {name:'Most exposed', view:'lost', focus:['Most exposed'], title:'The 51 most exposed places', label:'Map of Florida with the most exposed places in crimson.'},
    {name:'Highly exposed', view:'lost', focus:['Highly exposed'], rings:true, labelGroup:'high', title:'Highly exposed places, ringed in crimson', label:'Map of Florida with the highly exposed places ringed in crimson.'},
    {name:'Less exposed', view:'lost', focus:['Moderately exposed','Less exposed'], labelGroup:'low', title:'Moderately and less exposed places', label:'Map of Florida with the moderately and less exposed places shown.'},
    {name:'On the ground', view:'lost', names:FL.ONGROUND, title:'Places whose officials have put numbers on the loss', label:'Map of Florida showing the 16 cities and counties whose officials have published their own Amendment 3 estimates.'},
    {name:'Miami-Dade', view:'lost', county:'Miami-Dade', rings:true, title:'Miami-Dade County · crimson = most exposed, ring = highly exposed', label:'Map of Miami-Dade County cities by exposure.'},
    {name:'What we don\'t know yet', view:'lost', title:'Crimson marks the most exposed places · gray shows the share of revenue lost', label:'Map of Florida. Most exposed places in crimson; gray shows the share of revenue lost.'}
  ];
  FL.median = a => { const v = a.filter(x=>x!=null && !isNaN(x)).sort((p,q)=>p-q); if(!v.length) return null; const m = Math.floor(v.length/2); return v.length%2 ? v[m] : (v[m-1]+v[m])/2; };
})();


dash.calc('story', {
  inputs: ['cities', 'counties', 'checks'],
  title: 'Story figures',
  description: 'Statewide totals, counts and medians used in the headline and story, worked out from the city and county files.',
  fn: (cities, counties, checks) => {
    const sum = (rows, f) => rows.reduce((s, r) => s + (typeof r[f] === 'number' ? r[f] : 0), 0);
    const med = a => { const v = a.filter(x => typeof x === 'number').sort((p, q) => p - q); if (!v.length) return null; const m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
    const most = cities.filter(c => c.exposure === 'Most exposed');
    const less = cities.filter(c => c.exposure === 'Less exposed');
    const high = cities.filter(c => c.exposure === 'Highly exposed');
    const low = cities.filter(c => c.exposure === 'Moderately exposed' || c.exposure === 'Less exposed');
    const md = counties.find(c => c.name === 'Miami-Dade') || {};
    const mdCities = cities.filter(c => String(c.county).split('/').map(s => s.trim()).includes('Miami-Dade'));
    const mdMost = mdCities.filter(c => c.exposure === 'Most exposed');
    const mostCounties = counties.filter(c => c.exposure === 'Most exposed').length;
    return [{
      total2728: sum(cities, 'loss2728') + sum(counties, 'loss2728'),
      total2829: sum(cities, 'loss2829') + sum(counties, 'loss2829'),
      total3132: sum(cities, 'loss3132') + sum(counties, 'loss3132'),
      cities2728: sum(cities, 'loss2728'), counties2728: sum(counties, 'loss2728'),
      cities2829: sum(cities, 'loss2829'), counties2829: sum(counties, 'loss2829'),
      cities3132: sum(cities, 'loss3132'), counties3132: sum(counties, 'loss3132'),
      mostCities: most.length, mostCounties: mostCounties, mostAll: most.length + mostCounties,
      mostNoData: most.filter(c => c.dataTier === 'N').length,
      mostPortal: most.filter(c => c.openPortal === 'Yes').length,
      citiesNone: cities.filter(c => c.dataTier === 'N').length, citiesTotal: cities.length,
      medPopMost: med(most.map(c => c.pop2025)),
      taxShareMost: med(most.map(c => c.propertyTaxShare)), taxShareLess: med(less.map(c => c.propertyTaxShare)),
      lossShareMost: med(most.map(c => c.lossShare)),
      mdLoss: md.loss2829, mdShare: md.lossShare, mdCities: mdCities.length, mdCitiesLoss: sum(mdCities, 'loss2829'),
      mdMost: mdMost.length, mdMostNoData: mdMost.filter(c => c.dataTier === 'N').length,
      mdHigh: mdCities.filter(c => c.exposure === 'Highly exposed').length,
      mdLow: mdCities.filter(c => c.exposure === 'Moderately exposed' || c.exposure === 'Less exposed').length,
      under8: cities.concat(counties).filter(c => typeof c.lossShare === 'number' && c.lossShare < 0.08).length,
      withBudget: cities.concat(counties).filter(c => typeof c.lossShare === 'number').length,
      lossMost: sum(most, 'loss2829') + sum(counties.filter(c => c.exposure === 'Most exposed'), 'loss2829'),
      highCities: high.length, highCounties: counties.filter(c => c.exposure === 'Highly exposed').length,
      lossHigh: sum(high, 'loss2829') + sum(counties.filter(c => c.exposure === 'Highly exposed'), 'loss2829'),
      lossShareHigh: med(high.map(c => c.lossShare)),
      lowCities: low.length, lowCounties: counties.filter(c => c.exposure === 'Moderately exposed' || c.exposure === 'Less exposed').length,
      lossLow: sum(low, 'loss2829') + sum(counties.filter(c => c.exposure === 'Moderately exposed' || c.exposure === 'Less exposed'), 'loss2829'),
      lossShareLow: med(low.map(c => c.lossShare)), taxShareLow: med(low.map(c => c.propertyTaxShare)),
      cut65: cities.concat(counties).filter(c => typeof c.score === 'number' && c.score >= 65).length,
      cut60: cities.concat(counties).filter(c => typeof c.score === 'number' && c.score >= 60).length,
      cut55: cities.concat(counties).filter(c => typeof c.score === 'number' && c.score >= 55).length,
      total2930: sum(cities, 'loss2930') + sum(counties, 'loss2930'), total3031: sum(cities, 'loss3031') + sum(counties, 'loss3031'),
      cities2930: sum(cities, 'loss2930'), counties2930: sum(counties, 'loss2930'), cities3031: sum(cities, 'loss3031'), counties3031: sum(counties, 'loss3031'),
      psTotal: sum(cities, 'psSpend') + sum(counties, 'psSpend'),
      lossToPs: (sum(cities, 'loss2829') + sum(counties, 'loss2829')) / (sum(cities, 'psSpend') + sum(counties, 'psSpend')),
      psShareCity: med(cities.map(c => c.psShare)), psShareMost: med(most.map(c => c.psShare)), psShareHigh: med(high.map(c => c.psShare)), psShareLow: med(low.map(c => c.psShare)),
      mostDeficit: most.filter(c => typeof c.margin === 'number' && c.margin < 0).length,
      checksN: (checks || []).length, checksWithin: (checks || []).filter(c => c.ratio >= 0.8 && c.ratio <= 1.2).length,
      facTotal: sum(counties.filter(c => c.facImpact2829 > 0 && c.loss2829 > 0), 'facImpact2829'), edrCountyFac: sum(counties.filter(c => c.facImpact2829 > 0 && c.loss2829 > 0), 'loss2829'),
      newsCount: ((window.__FLDATA && window.__FLDATA.news) || []).length
    }];
  }
});
dash.calc('bigNames', {
  inputs: ['cities'],
  title: 'Largest cities in each exposure band',
  description: 'The three most populous cities in the highly exposed band and in the moderately or less exposed band.',
  fn: (cities) => {
    const top = (bands) => cities.filter(c => bands.includes(c.exposure)).sort((a, b) => (b.pop2025 || 0) - (a.pop2025 || 0)).slice(0, 3);
    return top(['Highly exposed']).map(c => ({group: 'high', name: c.name, pop2025: c.pop2025}))
      .concat(top(['Moderately exposed', 'Less exposed']).map(c => ({group: 'low', name: c.name, pop2025: c.pop2025})));
  }
});
dash.calc('mdMost', {
  inputs: ['cities'],
  title: 'Most exposed Miami-Dade cities',
  description: 'Miami-Dade cities in the most exposed band, highest score first.',
  fn: (cities) => cities
    .filter(c => String(c.county).split('/').map(s => s.trim()).includes('Miami-Dade') && c.exposure === 'Most exposed')
    .sort((a, b) => b.score - a.score)
    .map(c => ({name: c.name, score: c.score, dataAccess: c.dataAccess}))
});


(function(){
  const FL = window.FL;

  dash.draw('sv', el => {
    const s = dash.data('story');
    if(s.status !== 'ok' || !s.data || !s.data[0]){ el.textContent = '—'; return; }
    el.textContent = FL.fmt(el.getAttribute('data-fmt'), s.data[0][el.getAttribute('data-field')]);
  });

  dash.draw('mdnames', el => {
    const s = dash.data('mdMost');
    el.replaceChildren();
    if(s.status !== 'ok' || !s.data || !s.data.length){ el.textContent = '—'; return; }
    s.data.forEach((r, i) => {
      if(i > 0) el.append(document.createTextNode(i === s.data.length - 1 ? (s.data.length > 2 ? ', and ' : ' and ') : ', '));
      const b = FL.el('span', {'data-source':'mdMost', 'data-field':'name', 'data-row':String(i)}, r.name);
      el.append(b);
    });
  });

  dash.draw('names', el => {
    const s = dash.data('bigNames'); el.replaceChildren();
    if(s.status !== 'ok' || !s.data){ el.textContent = '—'; return; }
    const g = el.getAttribute('data-group');
    const rows = s.data.map((r, i) => Object.assign({i}, r)).filter(r => r.group === g);
    rows.forEach((r, j) => {
      if(j > 0) el.append(document.createTextNode(j === rows.length - 1 ? ' and ' : ', '));
      el.append(FL.el('span', {'data-source':'bigNames', 'data-field':'name', 'data-row':String(r.i)}, r.name));
    });
  });

  dash.draw('years', el => {
    const s = dash.data('story');
    if(s.status === 'loading') return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if(s.status !== 'ok' || !s.data || !s.data[0]){ el.append(FL.el('p', {class:'fl-err'}, s.status === 'error' ? 'This chart could not load.' : '—')); return; }
    const r = s.data[0];
    const rows = [
      {k:'FY27-28', c:r.cities2728, n:r.counties2728}, {k:'FY28-29', c:r.cities2829, n:r.counties2829}, {k:'FY29-30', c:r.cities2930, n:r.counties2930},
      {k:'FY30-31', c:r.cities3031, n:r.counties3031}, {k:'FY31-32', c:r.cities3132, n:r.counties3132}
    ];
    const w = Math.max(280, el.clientWidth), h = 150, top = 24, bottom = 24;
    const x = d3.scaleBand().domain(rows.map(d=>d.k)).range([0, w]).padding(0.28);
    const y = d3.scaleLinear().domain([0, d3.max(rows, d=>d.c+d.n)]).range([h-bottom, top]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('role','img')
      .attr('aria-label', 'Bar chart of the yearly Amendment 3 loss to Florida cities and counties: ' + rows.map(d=>d.k+' '+FL.money(d.c+d.n)).join(', '));
    const g = svg.selectAll('g.b').data(rows).join('g').attr('class','b');
    g.append('rect').attr('class','fl-bar-county').attr('x', d=>x(d.k)).attr('width', x.bandwidth()).attr('y', d=>y(d.n)).attr('height', d=>y(0)-y(d.n));
    g.append('rect').attr('class','fl-bar-city').attr('x', d=>x(d.k)).attr('width', x.bandwidth()).attr('y', d=>y(d.n+d.c)).attr('height', d=>y(d.n)-y(d.n+d.c));
    g.append('text').attr('class','fl-yv').attr('x', d=>x(d.k)+x.bandwidth()/2).attr('y', d=>y(d.n+d.c)-6).attr('text-anchor','middle').text(d=>FL.money(d.c+d.n));
    g.append('text').attr('x', d=>x(d.k)+x.bandwidth()/2).attr('y', h-4).attr('text-anchor','middle').text(d=>d.k);
    const leg = FL.el('div', {class:'fl-legend-items'});
    [['County governments', 'fl-sw-county'], ['Cities', 'fl-sw-city']].forEach(([t, c]) => {
      const k = FL.el('span', {class:'fl-key'}); const sw = FL.el('span', {class:'fl-sw ' + c, 'aria-hidden':'true'}); k.append(sw, document.createTextNode(t)); leg.append(k);
    });
    el.append(leg);
  });

  // ---------- map ----------
  FL.ordinal = n => { const v = n % 100; return n + (v >= 11 && v <= 13 ? 'th' : ({1:'st', 2:'nd', 3:'rd'}[n % 10] || 'th')); };
  FL.perCap = d => (typeof d.loss2829 === 'number' && d.pop2025) ? d.loss2829 / d.pop2025 : null;
  FL.dollars = v => v == null || isNaN(v) ? '—' : '$' + d3.format(',')(Math.round(v));
  FL.signed = v => v == null || isNaN(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + FL.pct(Math.abs(v));
  FL.join = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  // Peer comparisons ("compared to what?"): ranks and Florida medians, cities against cities, counties against counties.
  FL.stats = function(){
    const C = dash.data('cities'), K = dash.data('counties');
    if(C.status !== 'ok' || K.status !== 'ok') return null;
    if(FL._stats && FL._stats.src === C.data) return FL._stats;
    const mk = (rows, kind) => {
      const scored = rows.filter(d => d.score != null).sort((a, b) => b.score - a.score);
      const q = f => { const v = rows.map(f).filter(x => x != null && !isNaN(x)).sort((a, b) => a - b); return {med: FL.median(v), hi: v[Math.floor((v.length - 1) * 0.95)], sorted: v}; };
      const mig = kind === 'county' ? (d => d.migrationRate) : (d => d.countyMigration);
      return {rank: new Map(scored.map((d, i) => [d.name, i + 1])), n: scored.length,
        lossShare: q(d => d.lossShare), psShare: q(d => d.psShare), tax: q(d => d.propertyTaxShare), popChange: q(d => d.popChange), perCap: q(FL.perCap),
        margin: q(d => d.margin == null ? null : Math.max(-0.5, Math.min(0.5, d.margin))), mig: q(mig)};
    };
    return FL._stats = {src: C.data, city: mk(C.data, 'city'), county: mk(K.data, 'county')};
  };
  // Stress percentile among peers: 1 = worst. Mirrors the score's method (higher-is-worse vs lower-is-worse).
  FL.pctHi = (sorted, v) => sorted.length ? d3.bisectRight(sorted, v) / sorted.length : null;
  FL.pctLo = (sorted, v) => sorted.length ? 1 - d3.bisectLeft(sorted, v) / sorted.length : null;
  FL.why = function(d, kind){
    if(d.score == null || d.note) return null;
    const S = FL.stats(), s = S && S[kind]; if(!s) return null;
    if(d.lossShare == null) return {label:'Why:', text:'not enough budget data to explain the score.'};
    const small = kind === 'county' ? (d.pop2025 || 0) < 50000 : (d.pop2025 || 0) < 2500;
    const mig = kind === 'county' ? d.migrationRate : d.countyMigration;
    const W = kind === 'county' ? {loss:35, tax:15, margin:15, pop:10, mig:10, small:10} : {loss:35, tax:15, margin:15, pop:15, mig:10, small:10};
    const m = d.margin == null ? null : Math.max(-0.5, Math.min(0.5, d.margin));
    const items = [
      {k:'loss', p:FL.pctHi(s.lossShare.sorted, d.lossShare), hi:'a large loss for its budget (' + FL.pct(d.lossShare) + ' of revenue)', lo:'a small loss for its budget (' + FL.pct(d.lossShare) + ' of revenue)'},
      {k:'tax', p:d.propertyTaxShare == null ? null : FL.pctHi(s.tax.sorted, d.propertyTaxShare), hi:'heavy reliance on property tax (' + FL.pct(d.propertyTaxShare) + ' of revenue)', lo:'low reliance on property tax (' + FL.pct(d.propertyTaxShare) + ' of revenue)'},
      {k:'margin', p:m == null ? null : FL.pctLo(s.margin.sorted, m), hi:d.margin < 0 ? 'spending above revenue before the cut' : 'a thin operating margin (' + FL.pct(d.margin) + ')', lo:'a healthy operating margin (' + FL.pct(d.margin) + ')'},
      {k:'pop', p:d.popChange == null ? null : FL.pctLo(s.popChange.sorted, d.popChange), hi:d.popChange < 0 ? 'a shrinking population (' + FL.signed(d.popChange) + ' since 2020)' : 'slow population growth (' + FL.signed(d.popChange) + ' since 2020)', lo:'a growing population (' + FL.signed(d.popChange) + ' since 2020)'},
      {k:'mig', p:mig == null ? null : FL.pctLo(s.mig.sorted, mig), hi:mig < 0 ? 'more people moving out of the county than in' : 'slow migration into the county', lo:'people moving into the county'},
      {k:'small', p:small ? 1 : 0, hi:'a small population (' + FL.int(d.pop2025) + ' residents)', lo:null}
    ].filter(x => x.p != null);
    const high = d.exposure === 'Most exposed' || d.exposure === 'Highly exposed';
    if(high){
      let pick = items.filter(x => x.p >= 0.6).sort((a, b) => W[b.k] * b.p - W[a.k] * a.p).slice(0, 3);
      if(!pick.length) pick = items.slice().sort((a, b) => W[b.k] * b.p - W[a.k] * a.p).slice(0, 1);
      return {label:'Why:', text:FL.join(pick.map(x => x.hi)) + '.'};
    }
    const pick = items.filter(x => x.lo && x.p <= 0.4).sort((a, b) => W[b.k] * (1 - b.p) - W[a.k] * (1 - a.p)).slice(0, 2);
    return {label:'Lower exposure:', text:pick.length ? FL.join(pick.map(x => x.lo)) + '.' : 'no single factor stands out.'};
  };
  FL.spark = function(d){
    const keys = [['loss2728','FY27-28'],['loss2829','FY28-29'],['loss2930','FY29-30'],['loss3031','FY30-31'],['loss3132','FY31-32']];
    const vals = keys.map(([k]) => d[k]);
    const wrap = FL.el('div', {class:'fl-spark'});
    if(vals.some(v => typeof v !== 'number') || !vals[4]) return wrap;
    const lab = (yr, v) => { const s = FL.el('span', {class:'fl-spark-lab'}); s.append(FL.el('span', null, yr), FL.el('b', null, FL.money(v))); return s; };
    const W = 120, H = 34, x = d3.scaleLinear().domain([0, 4]).range([4, W - 4]), y = d3.scaleLinear().domain([0, d3.max(vals)]).range([H - 4, 4]);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', 'Loss grows from ' + FL.money(vals[0]) + ' in FY2027-28 to ' + FL.money(vals[4]) + ' a year in FY2031-32');
    svg.append('path').attr('d', d3.line().x((v, i) => x(i)).y(v => y(v))(vals)).attr('class', 'fl-spark-line');
    svg.append('circle').attr('cx', x(4)).attr('cy', y(vals[4])).attr('r', 3).attr('class', 'fl-spark-end');
    wrap.append(lab('FY27-28', vals[0]), svg.node(), lab('FY31-32', vals[4]));
    return wrap;
  };
  FL.bar = (v, stat) => {
    const bar = FL.el('span', {class:'fl-bar', 'aria-hidden':'true'});
    if(v == null || !stat || !stat.hi) return bar;
    const max = Math.max(stat.hi, stat.med * 2, v > 0 ? 0 : 1e-9);
    const fill = FL.el('span', {class:'fl-bar-fill'}); fill.style.width = Math.max(2, Math.min(100, v / max * 100)) + '%';
    const med = FL.el('span', {class:'fl-bar-med'}); med.style.left = Math.min(100, stat.med / max * 100) + '%';
    bar.append(fill, med); return bar;
  };
  FL.tipBuild = function(node, d, kind, view, interactive){
    const S = FL.stats(), s = S && S[kind];
    node.replaceChildren();
    const peers = kind === 'county' ? 'counties' : 'cities';
    node.append(FL.el('b', {class:'fl-tip-name'}, kind === 'county' ? d.name + ' County' : d.name));
    node.append(FL.el('span', {class:'fl-tip-sub'}, (kind === 'county' ? 'County government' : 'City · ' + FL.counties(d).join(' / ') + ' County') + (d.pop2025 ? ' · ' + FL.int(d.pop2025) + ' residents' : '')));
    const ex = FL.el('div', {class:'fl-tip-ex'});
    const r = s && s.rank.get(d.name);
    ex.append(FL.swatch(d), FL.el('strong', null, d.exposure), document.createTextNode(r ? ' · ' + FL.ordinal(r) + ' of ' + s.n + ' ' + peers : ''));
    node.append(ex);
    if(d.note){ node.append(FL.el('p', {class:'fl-tip-note'}, d.note)); return; }
    const hl = FL.el('div', {class:'fl-tip-hl'});
    hl.append(FL.el('strong', null, FL.money(d.loss2829)), document.createTextNode(' lost in FY2028-29'));
    const pc = FL.perCap(d);
    if(pc != null) hl.append(FL.el('span', {class:'fl-tip-pc'}, FL.dollars(pc) + ' per resident' + (s && s.perCap.med ? ' (Florida median ' + FL.dollars(s.perCap.med) + ')' : '')));
    if(d.psShare != null) hl.append(FL.el('span', {class:'fl-tip-pc'}, 'Equal to ' + FL.pct(d.psShare) + ' of its police, fire and emergency spending'));
    node.append(hl);
    node.append(FL.spark(d));
    const why = FL.why(d, kind);
    if(why){ const p = FL.el('p', {class:'fl-tip-why'}); p.append(FL.el('strong', null, why.label + ' '), document.createTextNode(why.text)); node.append(p); }
    if(view === 'tax') node.append(FL.el('p', {class:'fl-tip-od'}, 'Property-tax share: ' + FL.pct(d.propertyTaxShare) + (s ? ' (median ' + FL.pct(s.tax.med) + ')' : '')));
    if(view === 'pop') node.append(FL.el('p', {class:'fl-tip-od'}, 'Population 2020–25: ' + FL.signed(d.popChange) + (s ? ' (median ' + FL.signed(s.popChange.med) + ')' : '')));
    node.append(FL.el('p', {class:'fl-tip-od'}, 'Online data: ' + (d.dataTier === 'N' ? 'none found' : d.dataAccess)));
    if(d.lossShare == null) node.append(FL.el('p', {class:'fl-tip-note'}, 'No recent budget report, so budget measures are missing.'));
    if(interactive) node.append(FL.el('p', {class:'fl-tip-foot'}, kind === 'county' ? 'Select to zoom in' : 'Select for the full profile'));
  };

  FL.refocus = sel => setTimeout(() => { const el = typeof sel === 'function' ? sel() : document.querySelector(sel); if(el){ FL._quiet = true; el.focus({preventScroll:true}); FL._quiet = false; } }, 0);
  FL.tips = [];
  FL.hideTip = function(r, now){
    clearTimeout(r.hideT);
    const go = () => { r.tip.attr('hidden', true); r.curD = null; if(r.tipFor){ r.tipFor.removeAttribute('aria-describedby'); r.tipFor = null; } };
    if(now) go(); else r.hideT = setTimeout(go, 180);
  };
  FL.hideAllTips = () => { let any = false; FL.tips.forEach(r => { if(!r.tip.node().hidden){ any = true; FL.hideTip(r, true); } }); return any; };
  FL.showTip = function(r, ev, d, kind, view, interactive, at){
    clearTimeout(r.hideT);
    if(!at && r.curD === d && !r.tip.node().hidden) return; // same place: keep the pop-up still so the pointer can move onto it
    r.curD = d;
    FL.tips.forEach(o => { if(o !== r) FL.hideTip(o, true); });
    const wrapNode = r.wrap.node();
    const [px, py] = at || d3.pointer(ev, wrapNode);
    r.tip.attr('hidden', null);
    FL.tipBuild(r.tip.node(), d, kind, view, interactive);
    const tw = r.tip.node().offsetWidth, th = r.tip.node().offsetHeight;
    const W = wrapNode.clientWidth, H = Math.max(wrapNode.clientHeight, th);
    let left = px + 18; if(left + tw > W) left = px - tw - 18; left = Math.max(0, Math.min(W - tw, left));
    let top = Math.max(0, Math.min(H - th, py - th / 2));
    r.tip.style('left', left + 'px').style('top', top + 'px');
    if(r.tipFor && r.tipFor !== (ev && ev.currentTarget)) r.tipFor.removeAttribute('aria-describedby');
    if(ev && ev.currentTarget && ev.currentTarget.setAttribute){ r.tipFor = ev.currentTarget; r.tipFor.setAttribute('aria-describedby', r.tip.attr('id')); }
  };

  FL.mapDrawer = function(name, getOpts){
    return {
      mount(el){
        el.replaceChildren();
        const wrap = d3.select(el).append('div').attr('class','fl-mapwrap');
        const msg = wrap.append('p').attr('class','fl-err').attr('hidden', true);
        const svg = wrap.append('svg').attr('class','fl-svg').attr('role','group');
        const pat = svg.append('defs').append('pattern').attr('id','fl-hatch-'+name).attr('patternUnits','userSpaceOnUse').attr('width',7).attr('height',7).attr('patternTransform','rotate(45)');
        pat.append('rect').attr('width',7).attr('height',7).style('fill','var(--fl-hatch-a)');
        pat.append('line').attr('x1',1).attr('y1',0).attr('x2',1).attr('y2',7).style('stroke','var(--fl-hatch-b)').attr('stroke-width',2.2);
        const g = svg.append('g');
        const r = {wrap, msg, svg, g, gC:g.append('g'), gB:g.append('g'), gP:g.append('g'), gL:g.append('g'), gH:g.append('g'),
          gI:svg.append('g').attr('class','fl-insets'), gR:svg.append('g').attr('class','fl-hot').attr('aria-hidden','true'), gS:svg.append('g').attr('class','fl-scale').attr('aria-hidden','true'),
          tip: wrap.append('div').attr('class','fl-tip').attr('id','fl-tip-' + name).attr('role','tooltip').attr('hidden', true), name, tf:null, hideT:null, tipFor:null,
          uz:{k:1, x:0, y:0}, hit:{cities:[], labels:[], insets:[]}};
        r.tip.on('mouseenter', () => clearTimeout(r.hideT)).on('mouseleave', () => FL.hideTip(r));
        r.redraw = () => FL.renderMap(el, r, getOpts());
        FL.zoomControls(r, name);
        FL.pointer(r);
        FL.tips.push(r); FL.maps[name] = r;
        return r;
      },
      update(el, r){ FL.renderMap(el, r, getOpts()); }
    };
  };
  FL.maps = {};

  // ---------- zoom: + / − / reset, pan buttons (single-pointer alternative to dragging, WCAG 2.5.7), drag to pan ----------
  FL.zoomControls = function(r, name){
    const box = r.wrap.append('div').attr('class', 'fl-zoom').attr('role', 'group').attr('aria-label', 'Map zoom');
    const btn = (cls, label, text, fn) => box.append('button').attr('type', 'button').attr('class', 'fl-zbtn ' + cls).attr('aria-label', label).text(text).on('click', ev => { ev.stopPropagation(); fn(); });
    btn('fl-zin', 'Zoom in', '+', () => FL.zoomBy(r, 1.6));
    btn('fl-zout', 'Zoom out', '−', () => FL.zoomBy(r, 1 / 1.6));
    btn('fl-zreset', 'Reset zoom', '⟲', () => FL.zoomReset(r));
    const pad = box.append('div').attr('class', 'fl-zpad');
    [['fl-zup', 'Pan up', '↑', 0, 1], ['fl-zleft', 'Pan left', '←', 1, 0], ['fl-zright', 'Pan right', '→', -1, 0], ['fl-zdown', 'Pan down', '↓', 0, -1]]
      .forEach(([c, l, t, dx, dy]) => pad.append('button').attr('type', 'button').attr('class', 'fl-zbtn ' + c).attr('aria-label', l).text(t).on('click', ev => { ev.stopPropagation(); FL.panBy(r, dx, dy); }));
    r.zbox = box;
  };
  FL.clampPan = (r, u) => { const w = r.w || 600, h = r.h || 500; u.x = Math.min(0, Math.max(w * (1 - u.k), u.x)); u.y = Math.min(0, Math.max(h * (1 - u.k), u.y)); return u; };
  FL.zoomBy = function(r, f, at){
    const u = r.uz, w = r.w || 600, h = r.h || 500;
    const nk = Math.max(1, Math.min(8, u.k * f));
    const [cx, cy] = at || [w / 2, h / 2];
    const bx = (cx - u.x) / u.k, by = (cy - u.y) / u.k;
    r.uz = FL.clampPan(r, {k:nk, x:cx - nk * bx, y:cy - nk * by});
    FL.hideTip(r, true); r.redraw();
    FL.announce(nk === 1 ? 'Map zoom reset' : 'Map zoomed to ' + Math.round(nk * 10) / 10 + ' times');
  };
  FL.panBy = function(r, dx, dy){
    const u = r.uz; if(u.k <= 1) return;
    r.uz = FL.clampPan(r, {k:u.k, x:u.x + dx * (r.w || 600) * 0.25, y:u.y + dy * (r.h || 500) * 0.25});
    FL.hideTip(r, true); r.redraw();
  };
  FL.zoomReset = r => { r.uz = {k:1, x:0, y:0}; FL.hideTip(r, true); r.redraw(); FL.announce('Map zoom reset'); };

  // ---------- pointer: snap to the nearest place, clickable labels, drag to pan ----------
  FL.findHot = function(r, p, touch){
    const H = r.hit, R = touch ? 34 : 26;
    const inside = (b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
    const ins = H.insets.find(it => inside(it.box));
    const lab = H.labels.find(l => (!!l.inset === !!ins) && inside(l.box));
    if(lab) return {c:lab.c, x:lab.x, y:lab.y, rad:lab.rad};
    const pool = ins ? ins.cities : H.cities;
    let best = null, bd = Infinity;
    pool.forEach(q => { const d = Math.hypot(q.x - p[0], q.y - p[1]) - q.rad; if(d < bd){ bd = d; best = q; } });
    return best && bd <= R ? best : null;
  };
  FL.markHot = function(r, q){
    r.gR.selectAll('circle').data(q ? [q] : []).join('circle').attr('class', 'fl-hotring').attr('cx', d => d.x).attr('cy', d => d.y).attr('r', d => d.rad + 4);
    r.svg.classed('is-hot', !!q);
  };
  FL.pointer = function(r){
    const svg = r.svg;
    let drag = null;
    const pt = ev => d3.pointer(ev, svg.node());
    const countyOf = ev => { const t = ev.target; const d = t && t.__data__; return d && d.properties && d.properties.county ? d.properties.county : null; };
    svg.on('pointermove', ev => {
      if(drag){
        const p = pt(ev), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
        if(!drag.moved && Math.hypot(dx, dy) < 4) return;
        drag.moved = true; FL.hideTip(r, true); FL.markHot(r, null);
        const u = FL.clampPan(r, {k:r.uz.k, x:drag.u.x + dx, y:drag.u.y + dy});
        r.uz = u; r.g.attr('transform', `translate(${u.x + u.k * r.base.tx},${u.y + u.k * r.base.ty}) scale(${u.k * r.base.k})`); r.gI.attr('hidden', true);
        return;
      }
      const p = pt(ev), q = FL.findHot(r, p, ev.pointerType === 'touch');
      FL.markHot(r, q);
      if(q){ if(r.hotC === q.c && !r.tip.node().hidden){ clearTimeout(r.hideT); return; } r.hotC = q.c; FL.showTip(r, ev, q.c, 'city', r.o.view, !!r.o.interactive, [q.x, q.y]); return; }
      r.hotC = null;
      const cn = countyOf(ev), d = cn && r.kBy && r.kBy.get(cn);
      if(d) FL.showTip(r, ev, d, 'county', r.o.view, !!r.o.interactive); else FL.hideTip(r);
    });
    svg.on('pointerleave', () => { if(!drag){ r.hotC = null; FL.markHot(r, null); FL.hideTip(r); } });
    svg.node().addEventListener('pointerdown', () => { r.ptrDown = true; setTimeout(() => { r.ptrDown = false; }, 400); }, true);
    svg.on('pointerdown', ev => {
      if(r.uz.k <= 1 || ev.button !== 0) return;
      drag = {p:pt(ev), u:Object.assign({}, r.uz), moved:false};
      svg.node().setPointerCapture && svg.node().setPointerCapture(ev.pointerId);
      svg.classed('is-dragging', true);
    });
    const endDrag = ev => {
      if(!drag) return false;
      const moved = drag.moved; drag = null; svg.classed('is-dragging', false);
      if(moved){ r.redraw(); r.justDragged = true; setTimeout(() => { r.justDragged = false; }, 0); }
      return moved;
    };
    svg.on('pointerup', endDrag); svg.on('pointercancel', endDrag);
    svg.on('click', ev => {
      if(r.justDragged) return;
      const o = r.o, p = pt(ev), q = FL.findHot(r, p, ev.pointerType === 'touch');
      if(q){
        if(o.interactive) r.pickCity(q.c);
        else { FL.markHot(r, q); FL.showTip(r, ev, q.c, 'city', o.view, false, [q.x, q.y]); }
        return;
      }
      const cn = countyOf(ev), d = cn && r.kBy && r.kBy.get(cn);
      if(!cn) return;
      if(o.interactive) FL.select({county:cn, city:null}); else if(d) FL.showTip(r, ev, d, 'county', o.view, false);
    });
  };
  // highlight a city from outside the map (the county city list)
  FL.highlightCity = function(mapName, name){
    const r = FL.maps[mapName]; if(!r || !r.hit) return;
    const q = r.hit.cities.find(x => x.c.name === name);
    if(!q){ FL.markHot(r, null); return; }
    FL.markHot(r, q); FL.showTip(r, null, q.c, 'city', r.o.view, !!r.o.interactive, [q.x, q.y]);
  };
  FL.clearHighlight = mapName => { const r = FL.maps[mapName]; if(r){ FL.markHot(r, null); FL.hideTip(r); } };

  FL.INSETS = [
    {key:'tb', name:'Tampa Bay', bbox:[[-82.88, 27.56], [-82.24, 28.34]]},
    {key:'se', name:'Southeast Florida', bbox:[[-80.56, 25.42], [-79.99, 26.98]]}
  ];
  FL.inBox = (c, b) => c.lon >= b[0][0] && c.lon <= b[1][0] && c.lat >= b[0][1] && c.lat <= b[1][1];

  FL.renderMap = function(el, r, o){
    const [geo, C, K] = FL.ready('geo', 'cities', 'counties');
    const sts = [geo, C, K].map(s => s.status);
    if(sts.includes('loading')) return;
    el.classList.remove('dash-skeleton');
    if(sts.some(s => s !== 'ok')){ r.svg.attr('hidden', true); r.msg.attr('hidden', null).text(sts.includes('error') ? 'The map could not load its data.' : '—'); return; }
    r.svg.attr('hidden', null); r.msg.attr('hidden', true);
    const w = Math.max(280, el.clientWidth || 600);
    const vh = window.innerHeight || 900;
    const h = o.fillHeight ? Math.round(Math.max(300, el.clientHeight || vh * 0.7)) : Math.round(Math.max(340, Math.min(w * 0.86, vh * 0.78, 820)));
    r.w = w; r.h = h; r.o = o;
    r.svg.attr('viewBox', `0 0 ${w} ${h}`).attr('aria-label', o.label);
    const feats = geo.data.features;
    const proj = d3.geoMercator().fitExtent([[6, 6], [w - 6, h - 6]], geo.data);
    const path = d3.geoPath(proj);
    const kBy = new Map(K.data.map(d => [d.name, d])); r.kBy = kBy;
    const hatch = `url(#fl-hatch-${r.name})`;
    const view = o.view;
    const rings = !!(o.rings || o.county);
    const story = !o.interactive;

    let k = 1, tx = 0, ty = 0;
    const sel = o.county ? feats.find(f => f.properties.county === o.county) : null;
    if(sel){
      // frame the county on its cities when they sit in part of it (coastal counties with Everglades or farmland inland)
      let b = path.bounds(sel);
      const pts = C.data.filter(c => FL.counties(c).includes(o.county) && c.lon != null).map(c => proj([c.lon, c.lat]));
      if(pts.length >= 3){
        const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
        const cb = [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
        const area = q => Math.max(1, (q[1][0] - q[0][0])) * Math.max(1, (q[1][1] - q[0][1]));
        if(area(cb) < 0.5 * area(b)){
          const px = Math.max(10, (cb[1][0] - cb[0][0]) * 0.25), py = Math.max(10, (cb[1][1] - cb[0][1]) * 0.15);
          b = [[Math.max(b[0][0], cb[0][0] - px), Math.max(b[0][1], cb[0][1] - py)], [Math.min(b[1][0], cb[1][0] + px), Math.min(b[1][1], cb[1][1] + py)]];
        }
      }
      const dx = b[1][0] - b[0][0], dy = b[1][1] - b[0][1];
      k = Math.min(24, 0.86 / Math.max(dx / w, dy / h));
      tx = w / 2 - k * (b[0][0] + b[1][0]) / 2; ty = h / 2 - k * (b[0][1] + b[1][1]) / 2;
    }
    // user zoom resets whenever the view itself changes (new chapter, county or size)
    const vkey = (o.county || '') + '|' + (o.title || '') + '|' + w + 'x' + h;
    if(r.viewKey !== vkey){ r.viewKey = vkey; r.uz = {k:1, x:0, y:0}; }
    const uz = r.uz; r.base = {k, tx, ty};
    k = k * uz.k; tx = uz.x + uz.k * tx; ty = uz.y + uz.k * ty;
    const zoomed = uz.k > 1.001, zr = 1 + (uz.k - 1) * 0.25;
    r.zbox.classed('is-zoomed', zoomed);
    r.zbox.select('.fl-zout').attr('disabled', zoomed ? null : true);
    r.zbox.select('.fl-zreset').attr('disabled', zoomed ? null : true);
    r.zbox.select('.fl-zin').attr('disabled', uz.k >= 7.99 ? true : null);
    r.svg.classed('is-zoomable', zoomed);
    const tf = `translate(${tx},${ty}) scale(${k})`;
    if(r.tf !== tf){
      if(r.tf && FL.motion()) r.g.transition().duration(450).ease(d3.easeCubicOut).attr('transform', tf);
      else r.g.attr('transform', tf);
      r.tf = tf;
    }

    // ---- what is in focus, and how each mark looks ----
    const focusCity = c => o.names ? o.names.cities.includes(c.name) : (!o.focus || o.focus.includes(c.exposure));
    const focusCounty = d => o.names ? !!(d && o.names.counties.includes(d.name)) : (!o.focus || (d && o.focus.includes(d.exposure)));
    const countyLive = f => { const d = kBy.get(f.properties.county); return o.county ? f.properties.county === o.county : focusCounty(d); };
    const fillOf = d => d && d.exposure === 'Most exposed' ? 'var(--fl-crimson)' : (FL.gray(view, d) || hatch);
    const countyFill = f => countyLive(f) ? fillOf(kBy.get(f.properties.county)) : 'var(--fl-mute)';
    const countyClass = f => {
      const d = kBy.get(f.properties.county) || {}, live = countyLive(f);
      return 'fl-county' + (d.exposure === 'Most exposed' ? (live ? ' is-most' : ' is-most-out') : '') + (live && rings && d.exposure === 'Highly exposed' ? ' is-high' : '') + (live ? '' : ' is-out') + (o.interactive ? ' is-click' : '') + (f.properties.county === o.county ? ' is-sel' : '');
    };
    const inSel = c => !o.county || FL.counties(c).includes(o.county);
    const cityLive = c => inSel(c) && focusCity(c);
    const cityClass = c => 'fl-city' + (!cityLive(c) ? ' is-out' : c.exposure === 'Most exposed' ? ' is-most' : (rings && c.exposure === 'Highly exposed' ? ' is-high' : '')) + (c.name === o.city ? ' is-sel' : '');
    const cityFill = c => !cityLive(c) ? 'var(--fl-mute-dot)' : (rings && c.exposure === 'Highly exposed') ? 'var(--color-bg)' : fillOf(c);
    const rs = d3.scaleSqrt().domain([0, 1000000]).range([0, sel ? 20 : 11]);
    const baseR = c => story
      ? (!cityLive(c) ? 2.2 : c.exposure === 'Most exposed' ? 5.2 : c.exposure === 'Highly exposed' ? 4.6 : 3.4) * (sel ? 1.5 : 1) * Math.max(0.6, Math.min(1, w / 640))
      : Math.max(sel ? 5 : 2.4, rs(c.pop2025 || 0));
    const vr = c => baseR(c) + (cityLive(c) && rings && c.exposure === 'Highly exposed' ? 0.8 : 0);
    r.pickCity = c => { if(o.interactive) FL.select({county: o.county && FL.counties(c).includes(o.county) ? o.county : FL.counties(c)[0], city: c.name}); };
    const show = (ev, d, kind, at) => FL.showTip(r, ev, d, kind, view, !!o.interactive, at);

    r.gC.selectAll('path').data(feats, f => f.properties.county).join('path')
      .attr('class', countyClass)
      .attr('d', path)
      .style('fill', countyFill)
      .attr('tabindex', f => !o.interactive ? null : (sel && f.properties.county !== o.county ? -1 : 0))
      .attr('role', o.interactive ? 'button' : null)
      .attr('aria-label', f => { if(!o.interactive) return null; const d = kBy.get(f.properties.county); return f.properties.county + ' County, ' + (d ? d.exposure.toLowerCase() + ', ' + FL.money(d.loss2829) + ' loss' : ''); })
      .on('focus', (ev, f) => { const d = kBy.get(f.properties.county); if(!d || FL._quiet || r.ptrDown) return; const c = path.centroid(f); show(ev, d, 'county', [c[0] * k + tx, c[1] * k + ty]); })
      .on('blur', () => FL.hideTip(r, true))
      .on('keydown', (ev, f) => { if(o.interactive && (ev.key === 'Enter' || ev.key === ' ')){ ev.preventDefault(); FL.select({county: f.properties.county, city: null}); FL.refocus('#explore-map path.fl-county.is-sel'); } });
    r.gC.selectAll('path.is-most-out').raise(); r.gC.selectAll('path.is-high').raise(); r.gC.selectAll('path.is-most').raise(); r.gC.selectAll('path.is-sel').raise();

    // zoomed into a county: only its own cities (neighbors' dots are not shown)
    const shown = c => sel ? inSel(c) : o.names ? o.names.cities.includes(c.name) : (o.focus ? o.focus.includes(c.exposure) : c.exposure === 'Most exposed');
    const cities = C.data.filter(c => c.lon != null && shown(c)).sort((a, b) => (b.pop2025 || 0) - (a.pop2025 || 0));
    const xy = c => proj([c.lon, c.lat]);
    const scr = c => { const p = xy(c); return [p[0] * k + tx, p[1] * k + ty]; };
    r.gP.selectAll('circle').data(cities, d => d.name).join('circle')
      .attr('class', cityClass)
      .attr('cx', c => xy(c)[0]).attr('cy', c => xy(c)[1])
      .attr('r', c => vr(c) / k * zr)
      .style('fill', cityFill);
    const visible = c => { const p = scr(c); return p[0] >= -4 && p[0] <= w + 4 && p[1] >= -4 && p[1] <= h + 4; };
    const hitList = cities.slice();
    if(sel) hitList.sort((a, b) => xy(a)[1] - xy(b)[1] || xy(a)[0] - xy(b)[0]);
    const focusable = !!(o.interactive && sel);
    // keyboard targets (mouse and touch use the snapping layer instead)
    r.gH.selectAll('circle').data(hitList, d => d.name).join('circle')
      .attr('class', 'fl-hit')
      .attr('cx', c => xy(c)[0]).attr('cy', c => xy(c)[1])
      .attr('r', c => Math.max(12, vr(c) * zr + 4) / k)
      .attr('tabindex', focusable ? 0 : null)
      .attr('role', focusable ? 'button' : null)
      .attr('aria-label', c => focusable ? c.name + ', ' + c.exposure.toLowerCase() + ', ' + FL.money(c.loss2829) + ' loss' : null)
      .on('focus', (ev, c) => { if(FL._quiet) return; const p = scr(c); FL.markHot(r, {c, x:p[0], y:p[1], rad:vr(c) * zr}); show(ev, c, 'city', p); })
      .on('blur', () => { FL.markHot(r, null); FL.hideTip(r, true); })
      .on('keydown', (ev, c) => { if(o.interactive && (ev.key === 'Enter' || ev.key === ' ')){ ev.preventDefault(); const nm = c.name; r.pickCity(c); FL.refocus(() => [...document.querySelectorAll('#explore-map .fl-hit')].find(x => x.__data__ && x.__data__.name === nm)); } });

    // ---- insets for the two dense metros, placed in the empty Gulf of Mexico (overview only) ----
    const insets = (!sel && !zoomed) ? FL.layoutInsets(proj, w, h) : null;
    const inInset = c => !!insets && insets.some(it => FL.inBox(c, it.bbox));
    const hit = {cities: [], labels: [], insets: []};
    cities.filter(c => visible(c) && !(insets && insets.some(it => { const p = scr(c); return p[0] >= it.x && p[0] <= it.x + it.w && p[1] >= it.y && p[1] <= it.y + it.h; }))).forEach(c => { const p = scr(c); hit.cities.push({c, x:p[0], y:p[1], rad:vr(c) * zr}); });

    // ---- direct labels: places the chapter names first, then the most exposed, then the largest ----
    const first = o.labelFirst || [];
    const pri = c => { const i = first.indexOf(c.name); return i < 0 ? 999 : i; };
    const byPri = (a, b) => pri(a) - pri(b) || (b.name === o.city) - (a.name === o.city) || (b.exposure === 'Most exposed') - (a.exposure === 'Most exposed') || (b.pop2025 || 0) - (a.pop2025 || 0);
    let cand;
    if(sel) cand = cities.slice();
    else if(o.names) cand = cities.filter(c => o.names.cities.includes(c.name));
    else if(o.focus) cand = cities.filter(c => o.focus.includes(c.exposure));
    else cand = cities.filter(c => c.exposure === 'Most exposed');
    cand = cand.filter(c => !inInset(c) && visible(c)).sort(o.names ? ((a, b) => o.names.order.indexOf(a.name) - o.names.order.indexOf(b.name)) : byPri);
    let items = cand.map(c => { const p = xy(c); return {key:c.name, c, text:c.name, x:p[0], y:p[1], off:vr(c) * zr + 4, most:c.exposure === 'Most exposed', rank:o.names ? o.names.order.indexOf(c.name) : 0}; });
    if(o.names && !sel){
      feats.filter(f => o.names.counties.includes(f.properties.county)).forEach(f => { const c = path.centroid(f); const t = f.properties.county + ' County'; items.push({key:'county:' + f.properties.county, text:t, x:c[0], y:c[1], off:-t.length * 4.3, most:false, county:true, rank:o.names.order.indexOf(f.properties.county)}); });
      items.sort((a, b) => a.rank - b.rank);
    }
    // other dots count as obstacles, so labels do not cover neighbouring places
    const dotBoxes = hit.cities.map(q => [q.x - q.rad - 1, q.y - q.rad - 1, q.x + q.rad + 1, q.y + q.rad + 1, q.c.name]);
    const boxes = insets ? insets.map(it => [it.x - 4, it.y - 4, it.x + it.w + 4, it.y + it.h + 4]) : [];
    const zbx = r.zbox.node().getBoundingClientRect(), sbx = r.svg.node().getBoundingClientRect();
    if(zbx.width && sbx.width){ const s = w / sbx.width; boxes.push([(zbx.left - sbx.left) * s - 4, (zbx.top - sbx.top) * s - 4, (zbx.right - sbx.left) * s + 4, (zbx.bottom - sbx.top) * s + 4]); }
    const hitBox = (bx, ignore) => boxes.some(q => !(bx[2] < q[0] || bx[0] > q[2] || bx[3] < q[1] || bx[1] > q[3])) || dotBoxes.some(q => q[4] !== ignore && !(bx[2] < q[0] || bx[0] > q[2] || bx[3] < q[1] || bx[1] > q[3]));
    const labels = [], max = sel ? (zoomed ? 24 : 14) : (o.names ? 10 : (zoomed ? 18 : 9));
    items.forEach(it => {
      if(labels.length >= max) return;
      const sy = it.y * k + ty, tw = it.text.length * 8.6;
      const tries = it.county ? [it.off] : [it.off, -it.off - tw];
      for(const off of tries){
        let sx = it.x * k + tx + off;
        if(it.county && sx + tw > w - 4) sx = w - 4 - tw;
        const bx = [sx - 2, sy - 13, sx + tw + 2, sy + 5];
        if(bx[2] > w || bx[0] < 0 || bx[1] < 0 || bx[3] > h || hitBox(bx, it.c && it.c.name)) continue;
        boxes.push(bx); labels.push(Object.assign({}, it, {sx, sy}));
        if(it.c) hit.labels.push({c:it.c, box:bx, x:it.x * k + tx, y:sy, rad:vr(it.c) * zr});
        break;
      }
    });
    r.gL.selectAll('text').data(labels, d => d.key).join('text')
      .attr('class', d => 'fl-lbl' + (d.most ? ' is-most' : ''))
      .attr('x', d => (d.sx - tx) / k)
      .attr('y', d => (d.sy - ty) / k + 5 / k)
      .attr('font-size', 16 / k).attr('stroke-width', 4 / k)
      .text(d => d.text);

    // locator boxes on the main map
    r.gB.selectAll('rect').data(insets || [], d => d.key).join('rect').attr('class', 'fl-locator')
      .attr('x', d => d.p0[0]).attr('y', d => d.p0[1]).attr('width', d => d.p1[0] - d.p0[0]).attr('height', d => d.p1[1] - d.p0[1]);

    // inset panels
    r.gI.attr('hidden', null);
    r.gI.selectAll('*').remove();
    if(insets){
      const T = FL.INSET_T;
      insets.forEach(it => {
        const m = it.m, ox = -it.p0[0] * m, oy = T - it.p0[1] * m;
        const P = c => { const q = xy(c); return [q[0] * m + ox, q[1] * m + oy]; };
        const gi = r.gI.append('g').attr('class', 'fl-inset').attr('transform', `translate(${it.x},${it.y})`);
        gi.append('rect').attr('class', 'fl-inset-bg').attr('width', it.w).attr('height', it.h);
        gi.append('text').attr('class', 'fl-inset-title').attr('x', 8).attr('y', 19).text(it.name);
        const cid = 'fl-clip-' + r.name + '-' + it.key;
        gi.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', T).attr('width', it.w).attr('height', it.h - T);
        const body = gi.append('g').attr('clip-path', `url(#${cid})`);
        const gc = body.append('g').attr('transform', `translate(${ox},${oy}) scale(${m})`);
        gc.selectAll('path').data(feats.filter(f => { const b = path.bounds(f); return !(b[1][0] < it.p0[0] || b[0][0] > it.p1[0] || b[1][1] < it.p0[1] || b[0][1] > it.p1[1]); }), f => f.properties.county).join('path')
          .attr('class', countyClass).attr('d', path).style('fill', countyFill);
        gc.selectAll('path.is-most-out').raise(); gc.selectAll('path.is-high').raise(); gc.selectAll('path.is-most').raise();
        const list = C.data.filter(c => c.lon != null && FL.inBox(c, it.bbox)).sort((a, b) => (cityLive(a) - cityLive(b)) || (a.exposure === 'Most exposed') - (b.exposure === 'Most exposed'));
        const ir = c => story ? baseR(c) * 1.15 + (cityLive(c) && rings && c.exposure === 'Highly exposed' ? 0.8 : 0) : Math.max(3, rs(c.pop2025 || 0) * 0.9);
        body.append('g').selectAll('circle').data(list, d => d.name).join('circle')
          .attr('class', cityClass).attr('cx', c => P(c)[0]).attr('cy', c => P(c)[1]).attr('r', ir).style('fill', cityFill);
        const H = {box:[it.x, it.y + T, it.x + it.w, it.y + it.h], cities:[]};
        list.forEach(c => { const p = P(c); if(p[1] >= T && p[1] <= it.h && p[0] >= 0 && p[0] <= it.w) H.cities.push({c, x:it.x + p[0], y:it.y + p[1], rad:ir(c)}); });
        hit.insets.push(H);
        // labels inside the inset, avoiding other dots
        const ib = [], il = [];
        const idots = list.map(c => { const p = P(c), rr = ir(c); return [p[0] - rr, p[1] - rr, p[0] + rr, p[1] + rr, c.name]; });
        list.filter(cityLive).sort(o.names ? ((a, b) => o.names.order.indexOf(a.name) - o.names.order.indexOf(b.name)) : byPri).forEach(c => {
          if(il.length >= 9) return;
          const p = P(c), tw = c.name.length * 8.6, off = ir(c) + 3;
          for(const side of [1, -1]){
            const sx = side > 0 ? p[0] + off : p[0] - off - tw;
            const bx = [sx - 2, p[1] - 13, sx + tw + 2, p[1] + 5];
            if(bx[0] < 2 || bx[2] > it.w - 2 || bx[1] < T + 2 || bx[3] > it.h - 24) continue;
            if(ib.some(q => !(bx[2] < q[0] || bx[0] > q[2] || bx[3] < q[1] || bx[1] > q[3]))) continue;
            if(idots.some(q => q[4] !== c.name && !(bx[2] < q[0] || bx[0] > q[2] || bx[3] < q[1] || bx[1] > q[3]))) continue;
            ib.push(bx); il.push({c, x:sx, y:p[1] + 5});
            hit.labels.push({c, inset:true, box:[it.x + bx[0], it.y + bx[1], it.x + bx[2], it.y + bx[3]], x:it.x + p[0], y:it.y + p[1], rad:ir(c)});
            break;
          }
        });
        body.append('g').selectAll('text').data(il).join('text').attr('class', d => 'fl-lbl' + (d.c.exposure === 'Most exposed' ? ' is-most' : ''))
          .attr('x', d => d.x).attr('y', d => d.y).attr('font-size', 16).attr('stroke-width', 4).text(d => d.c.name);
        const ppm = it.m * FL.pxPerMile(proj, it.bbox);
        const L = [1, 2, 5, 10, 20].find(v => v * ppm >= 36) || 20, len = L * ppm;
        gi.append('path').attr('class', 'fl-scale-line').attr('d', `M${it.w - 12 - len},${it.h - 14}v6h${len}v-6`);
        gi.append('text').attr('class', 'fl-scale-text').attr('x', it.w - 16 - len).attr('y', it.h - 7).attr('text-anchor', 'end').text(L + (L === 1 ? ' mile' : ' miles'));
      });
    }
    r.hit = hit;
    FL.markHot(r, null);

    // scale bar for the main map
    const ctr = proj.invert([(w / 2 - tx) / k, (h / 2 - ty) / k]);
    const pxPerMile = FL.pxPerMile(proj, [[ctr[0], ctr[1]], [ctr[0], ctr[1]]]) * k;
    const L = [0.5, 1, 2, 5, 10, 25, 50, 100].find(m => m * pxPerMile >= 48) || 100, len = L * pxPerMile;
    r.gS.selectAll('*').remove();
    const sy0 = h - 12, sx0 = 10;
    r.gS.append('rect').attr('class', 'fl-scale-bg').attr('x', sx0 - 6).attr('y', sy0 - 20).attr('width', len + 90).attr('height', 28);
    r.gS.append('path').attr('d', `M${sx0},${sy0 - 6}V${sy0}H${sx0 + len}V${sy0 - 6}`).attr('class', 'fl-scale-line');
    r.gS.append('text').attr('x', sx0 + len + 8).attr('y', sy0 + 1).attr('class', 'fl-scale-text').text(L + (L === 1 ? ' mile' : ' miles'));
  };
  FL.pxPerMile = (proj, b) => { const lon = (b[0][0] + b[1][0]) / 2, lat = (b[0][1] + b[1][1]) / 2; const p0 = proj([lon, lat]), p1 = proj([lon + 1, lat]); return Math.abs(p1[0] - p0[0]) / (69.17 * Math.cos(lat * Math.PI / 180)); };
  FL.INSET_T = 28;
  FL.layoutInsets = function(proj, w, h){
    const x0 = 8, x1 = proj([-83.2, 27.5])[0] - 14, y0 = proj([-84.5, 29.5])[1] + 10, y1 = h - 40;
    const W = x1 - x0, H = y1 - y0, T = FL.INSET_T, gap = 14;
    if(w < 520 || W < 160 || H < 160) return null;
    const S = FL.INSETS.map(it => { const p0 = proj([it.bbox[0][0], it.bbox[1][1]]), p1 = proj([it.bbox[1][0], it.bbox[0][1]]); return Object.assign({p0, p1, pw:p1[0] - p0[0], ph:p1[1] - p0[1]}, it); });
    const [a, b] = S;
    const side = Math.min((W - gap) / (a.pw + b.pw), (H - T) / Math.max(a.ph, b.ph));
    const stack = Math.min(W / Math.max(a.pw, b.pw), (H - 2 * T - gap) / (a.ph + b.ph));
    const m = Math.min(7, Math.max(side, stack));
    if(m < 2) return null;
    S.forEach(s => { s.m = m; s.w = Math.max(150, s.pw * m); s.h = T + s.ph * m; });
    if(side >= stack){ a.x = x0; b.x = x0 + a.w + gap; a.y = y1 - a.h; b.y = y1 - b.h; }
    else { a.x = x0; b.x = x0; a.y = y0; b.y = y0 + a.h + gap; }
    if(S.some(s => s.x + s.w > x1 + 6 || s.y < y0 - 2)) return null;
    return S;
  };

  FL.labelFirst = st => {
    if(st.county === 'Miami-Dade'){ const m = dash.data('mdMost'); return m.status === 'ok' ? m.data.map(d => d.name) : []; }
    if(st.labelGroup){ const b = dash.data('bigNames'); return b.status === 'ok' ? b.data.filter(d => d.group === st.labelGroup).map(d => d.name) : []; }
    return [];
  };
  dash.draw('storymap', FL.mapDrawer('story', () => { const st = FL.STEPS[FL.state.step]; return Object.assign({interactive:false, fillHeight:true, labelFirst:FL.labelFirst(st)}, st); }));
  dash.draw('map', FL.mapDrawer('explore', () => ({interactive:true, view:FL.state.view, county:FL.state.county, city:FL.state.city,
    label:'Map of ' + (FL.state.county ? FL.state.county + ' County' : 'Florida') + '. Most exposed places in crimson, highly exposed with crimson rings; gray shows ' + FL.VIEWS[FL.state.view].name + '. Use Tab to move between places.'})));

  FL.renderLegend = function(el, view, rings, note){
    el.replaceChildren();
    el.classList.remove('dash-skeleton');
    const V = FL.VIEWS[view];
    const key = (cls, text) => { const k = FL.el('span', {class:'fl-key'}); const sw = FL.el('span', {class:'fl-sw ' + cls, 'aria-hidden':'true'}); k.append(sw, document.createTextNode(text)); return k; };
    el.append(key('is-most', 'Most exposed'));
    if(rings) el.append(key('is-high', 'Highly exposed'));
    const ramp = FL.el('span', {class:'fl-key fl-ramp'});
    ramp.append(document.createTextNode('Gray, ' + V.ends[0]));
    FL.GRAYS.forEach(g => { const sw = FL.el('span', {class:'fl-sw', 'aria-hidden':'true'}); sw.style.background = g; ramp.append(sw); });
    ramp.append(document.createTextNode(V.ends[1]));
    const hk = key('is-hatch', 'No data'); hk.classList.add('fl-key-hatch');
    el.append(ramp, hk);
    if(note) el.append(FL.el('span', {class:'fl-key fl-legend-note'}, note));
  };
  dash.draw('storylegend', el => { const st = FL.STEPS[FL.state.step]; FL.renderLegend(el, st.view, !!(st.rings || st.county)); });
  dash.draw('legend', el => FL.renderLegend(el, FL.state.view, !!FL.state.county));
  dash.draw('storymaptitle', el => { el.textContent = FL.STEPS[FL.state.step].title; });
  dash.draw('maptitle', el => { el.textContent = (FL.state.county ? FL.state.county + ' County · crimson = most exposed, ring = highly exposed' : 'Florida · crimson = most exposed') + ' · gray = ' + FL.VIEWS[FL.state.view].name; });

  // ---------- explore: selection ----------
  FL.placeHash = st => st.city ? '#city=' + encodeURIComponent(st.city) : st.county ? '#county=' + encodeURIComponent(st.county) : '#explore';
  FL.select = function(s, opts){
    Object.assign(FL.state, s);
    ['map', 'detail', 'crumbs', 'maptitle'].forEach(n => dash.draw(n));
    if(!(opts && opts.fromHash)){
      const h = FL.placeHash(FL.state);
      if(location.hash !== h){ try{ history.pushState({fl:1}, '', h); }catch(e){} }
    }
  };

  dash.draw('crumbs', el => {
    el.replaceChildren();
    const st = FL.state;
    const link = (text, fn) => { const b = FL.el('button', {class:'fl-link', type:'button'}, text); b.addEventListener('click', fn); return b; };
    const sep = () => FL.el('span', {class:'fl-sep', 'aria-hidden':'true'}, '›');
    if(!st.county && !st.city){ el.append(FL.el('span', null, 'Florida')); return; }
    el.append(link('Florida', () => FL.select({county:null, city:null})));
    if(st.county){
      el.append(sep());
      if(st.city) el.append(link(st.county + ' County', () => FL.select({city:null})));
      else el.append(FL.el('span', null, st.county + ' County'));
    }
    if(st.city){ el.append(sep(), FL.el('span', null, st.city)); }
  });

  dash.draw('results', el => {
    el.replaceChildren();
    const q = FL.state.q.trim().toLowerCase();
    if(q.length < 2) return;
    const [C, K] = FL.ready('cities', 'counties');
    if(C.status !== 'ok' || K.status !== 'ok') return;
    const hits = [];
    K.data.forEach(d => { if((d.name + ' county').toLowerCase().includes(q)) hits.push({t:d.name + ' County', s:'County government', sel:{county:d.name, city:null}}); });
    C.data.forEach(d => { if(d.name.toLowerCase().includes(q)) hits.push({t:d.name, s:FL.counties(d).join(' / ') + ' County', sel:{county:FL.counties(d)[0], city:d.name}}); });
    hits.sort((a, b) => (a.t.toLowerCase().startsWith(q) ? 0 : 1) - (b.t.toLowerCase().startsWith(q) ? 0 : 1) || a.t.localeCompare(b.t));
    hits.slice(0, 8).forEach(hh => {
      const li = FL.el('li'); const b = FL.el('button', {type:'button'});
      b.append(document.createTextNode(hh.t + ' '), FL.el('small', null, hh.s));
      b.addEventListener('click', () => { FL.state.q = ''; document.querySelectorAll('#search').forEach(i => { i.value = ''; }); FL.select(hh.sel); dash.draw('results'); });
      li.append(b); el.append(li);
    });
    if(!hits.length) el.append(FL.el('li', {class:'fl-hint', style:'padding:6px 10px'}, 'No match'));
  });

  // ---------- detail panel ----------
  FL.kpi = (parent, value, label, src, field, name) => {
    const k = FL.el('div', {class:'fl-kpi'});
    const v = FL.mark(FL.el('div', {class:'fl-kpi-v'}, value), src, field, name);
    k.append(v, FL.el('div', {class:'fl-kpi-l'}, label)); parent.append(k);
  };
  FL.dl = (parent, rows) => {
    const dl = FL.el('dl', {class:'fl-dl'});
    rows.forEach(([label, text, src, field, name]) => {
      dl.append(FL.el('dt', null, label));
      const dd = FL.el('dd', null, text);
      if(src) FL.mark(dd, src, field, name);
      dl.append(dd);
    });
    parent.append(dl);
  };
  FL.section = (parent, title, open) => { const d = FL.el('details'); if(open) d.open = true; d.append(FL.el('summary', null, title)); parent.append(d); return d; };
  FL.safeLink = (href, text) => /^https?:\/\//.test(href || '') ? FL.el('a', {href, target:'_blank', rel:'noopener'}, text) : FL.el('span', null, text);

  FL.detailPlace = function(el, d, kind, C){
    const src = kind === 'county' ? 'counties' : 'cities';
    el.append(FL.el('h2', null, kind === 'county' ? d.name + ' County' : d.name));
    el.append(FL.el('p', {class:'fl-sub'}, kind === 'county' ? 'County government' : 'City in ' + FL.counties(d).join(' and ') + ' County'));
    const badge = FL.el('span', {class:'fl-badge'});
    badge.append(FL.swatch(d), FL.mark(FL.el('span', null, d.exposure), src, 'exposure', d.name));
    const S0 = FL.stats(), rk = S0 && S0[kind] && S0[kind].rank.get(d.name);
    if(rk){ badge.append(document.createTextNode(' · ' + FL.ordinal(rk) + ' of ' + S0[kind].n + ' ' + (kind === 'county' ? 'counties' : 'cities'))); }
    el.append(badge);

    const take = FL.el('p', {class:'fl-take'});
    if(d.note){ take.textContent = d.note; }
    else {
      take.append(document.createTextNode('Amendment 3 removes '));
      take.append(FL.mark(FL.el('b', null, FL.money(d.loss2829)), src, 'loss2829', d.name));
      take.append(document.createTextNode(' in FY2028-29'));
      if(d.lossShare != null){ take.append(document.createTextNode(', ')); take.append(FL.mark(FL.el('b', null, FL.pct(d.lossShare)), src, 'lossShare', d.name)); take.append(document.createTextNode(' of governmental revenue. ')); }
      else take.append(document.createTextNode('. No recent budget report to compare it with. '));
      if(d.psShare != null){ take.append(document.createTextNode('That equals ')); take.append(FL.mark(FL.el('b', null, FL.pct(d.psShare)), src, 'psShare', d.name)); take.append(document.createTextNode(' of its police, fire and emergency spending. ')); }
      take.append(document.createTextNode(d.dataTier === 'N' ? 'No online data site found.' : 'Online data: ' + d.dataAccess + '.'));
    }
    el.append(take);
    const why = FL.why(d, kind);
    if(why){ const p = FL.el('p', {class:'fl-why'}); p.append(FL.el('strong', null, why.label + ' '), document.createTextNode(why.text)); el.append(p); }
    if(!d.note) el.append(FL.spark(d));

    const kp = FL.el('div', {class:'fl-kpis'});
    FL.kpi(kp, FL.money(d.loss2829), 'Loss, FY2028-29', src, 'loss2829', d.name);
    FL.kpi(kp, FL.pct(d.lossShare), 'Loss, share of revenue', src, 'lossShare', d.name);
    FL.kpi(kp, FL.pct(d.propertyTaxShare), 'Property tax, share of revenue', src, 'propertyTaxShare', d.name);
    el.append(kp);

    if(kind === 'county') FL.cityList(el, d, C);
    if(kind === 'city') FL.prevNext(el, d, C);
    const S = FL.stats(), st = S && S[kind];
    if(st && !d.note){
      const peers = kind === 'county' ? 'counties' : 'cities';
      const cmp = FL.section(el, 'How it compares with other Florida ' + peers, true);
      const r = st.rank.get(d.name);
      cmp.append(FL.el('p', {class:'fl-note'}, r ? FL.ordinal(r) + ' most exposed of ' + st.n + ' scored ' + peers + '. The line on each bar marks the Florida median.' : 'Not ranked. The line on each bar marks the Florida median.'));
      const g = FL.el('div', {class:'fl-tip-grid fl-cmp'});
      const row = (label, v, txt, stat, medTxt, withBar) => { g.append(FL.el('span', {class:'fl-tip-l'}, label), FL.el('span', {class:'fl-tip-v'}, txt), withBar ? FL.bar(v, stat) : FL.el('span'), FL.el('span', {class:'fl-tip-m'}, v == null ? 'no data' : 'median ' + medTxt)); };
      const pc = FL.perCap(d);
      row('Loss per resident', pc, FL.dollars(pc), st.perCap, FL.dollars(st.perCap.med), true);
      row('Loss, share of revenue', d.lossShare, FL.pct(d.lossShare), st.lossShare, FL.pct(st.lossShare.med), true);
      row('Loss vs. public-safety spending', d.psShare, FL.pct(d.psShare), st.psShare, FL.pct(st.psShare.med), true);
      row('Property-tax reliance', d.propertyTaxShare, FL.pct(d.propertyTaxShare), st.tax, FL.pct(st.tax.med), true);
      row('Population, 2020–25', d.popChange, FL.signed(d.popChange), null, FL.signed(st.popChange.med), false);
      cmp.append(g);
    }

    const a3 = FL.section(el, 'Amendment 3 estimates', true);
    const rows = [
      ['State estimate, FY2027-28', FL.money(d.loss2728), src, 'loss2728', d.name],
      ['State estimate, FY2028-29', FL.money(d.loss2829), src, 'loss2829', d.name],
      ['State estimate, FY2029-30', FL.money(d.loss2930), src, 'loss2930', d.name],
      ['State estimate, FY2030-31', FL.money(d.loss3031), src, 'loss3031', d.name],
      ['State estimate, FY2031-32 (yearly)', FL.money(d.loss3132), src, 'loss3132', d.name]
    ];
    if(kind === 'county') rows.push(['FAC estimate, FY2028-29', FL.money(d.facImpact2829), src, 'facImpact2829', d.name]);
    FL.dl(a3, rows);
    if(d.localEstimate){
      const p = FL.el('p', {class:'fl-note'});
      p.append(document.createTextNode('Local officials: '), FL.mark(FL.el('span', null, d.localEstimate), src, 'localEstimate', d.name));
      if(d.localSource){ p.append(document.createTextNode(' ')); p.append(FL.safeLink(d.localSource, '(news report)')); }
      a3.append(p);
    }
    a3.append(FL.el('p', {class:'fl-note'}, 'State estimates: Florida EDR, July 10, 2026. They assume 2025 tax rates.'));

    const bud = FL.section(el, 'Budget');
    FL.dl(bud, [
      ['Governmental revenue', FL.money(d.govRevenue), src, 'govRevenue', d.name],
      ['Public-safety spending' + (d.psYear ? ' (FY' + d.psYear + ')' : ''), FL.money(d.psSpend), src, 'psSpend', d.name],
      ['Property tax revenue', FL.money(d.propertyTax), src, 'propertyTax', d.name],
      ['Operating margin', FL.pct(d.margin), src, 'margin', d.name],
      ['Budget year', d.budgetYear ? 'FY' + d.budgetYear : '—', src, 'budgetYear', d.name]
    ]);
    bud.append(FL.el('p', {class:'fl-note'}, 'Annual financial reports filed with the Florida Department of Financial Services, compiled by EDR. Public safety covers police, fire, emergency and related services in governmental funds.'));

    const ppl = FL.section(el, 'People');
    const prow = [
      ['Population, 2025', FL.int(d.pop2025), src, 'pop2025', d.name],
      ['Change since 2020', d.popChange == null ? '—' : (d.popChange >= 0 ? '+' : '') + FL.pct(d.popChange), src, 'popChange', d.name]
    ];
    if(kind === 'county') prow.push(['Net migration 2021–25, per 1,000', d.migrationRate == null ? '—' : d.migrationRate.toFixed(1), src, 'migrationRate', d.name]);
    else prow.push(['County net migration 2021–25, per 1,000', d.countyMigration == null ? '—' : d.countyMigration.toFixed(1), src, 'countyMigration', d.name]);
    FL.dl(ppl, prow);
    ppl.append(FL.el('p', {class:'fl-note'}, 'U.S. Census Bureau, Vintage 2025 estimates.'));

    const od = FL.section(el, 'Open data');
    const orow = [['Online data access', d.dataAccess, src, 'dataAccess', d.name]];
    if(kind === 'county') orow.push(['Cities with their own portal', FL.int(d.citiesWithPortal) + ' of ' + FL.int(d.cities), null]);
    FL.dl(od, orow);
    if(d.portalUrl){ const p = FL.el('p', {class:'fl-note'}); p.append(FL.safeLink(d.portalUrl, d.platform ? 'Open the ' + d.platform + ' site' : 'Open the data site')); od.append(p); }

    if(d.dataGaps) el.append(FL.el('p', {class:'fl-note'}, 'Data note: ' + d.dataGaps));

  };

  // the county's cities, most exposed first: hover or focus a row to find it on the map, select to open it
  FL.cityList = function(el, d, C){
    const list = C.filter(c => FL.counties(c).includes(d.name)).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    const cs = FL.section(el, 'Cities in this county (' + list.length + '), most exposed first', true);
    cs.classList.add('fl-citylist-wrap');
    if(!list.length){ cs.append(FL.el('p', {class:'fl-note'}, 'No incorporated cities.')); return; }
    cs.append(FL.el('p', {class:'fl-note'}, 'Bars show the share of revenue lost. Point at a city to find it on the map.'));
    const max = Math.max(0.2, ...list.map(c => c.lossShare || 0));
    const ul = FL.el('ul', {class:'fl-citylist'});
    list.forEach(c => {
      const li = FL.el('li'); const b = FL.el('button', {type:'button', class:'fl-cityrow', 'aria-label':c.name + ', ' + c.exposure.toLowerCase() + ', ' + (c.lossShare == null ? 'no budget data' : FL.pct(c.lossShare) + ' of revenue lost')});
      const bar = FL.el('span', {class:'fl-rowbar', 'aria-hidden':'true'}); const fill = FL.el('span', {class:'fl-rowbar-fill' + (c.exposure === 'Most exposed' ? ' is-most' : '')}); fill.style.width = c.lossShare == null ? '0' : Math.max(2, c.lossShare / max * 100) + '%'; bar.append(fill);
      b.append(FL.swatch(c), FL.el('span', {class:'fl-rowname'}, c.name), bar, FL.el('span', {class:'fl-rowval'}, c.lossShare == null ? 'no data' : FL.pct(c.lossShare)));
      b.addEventListener('mouseenter', () => FL.highlightCity('explore', c.name));
      b.addEventListener('focus', () => FL.highlightCity('explore', c.name));
      b.addEventListener('mouseleave', () => FL.clearHighlight('explore'));
      b.addEventListener('blur', () => FL.clearHighlight('explore'));
      b.addEventListener('click', () => FL.select({city: c.name}));
      li.append(b); ul.append(li);
    });
    cs.append(ul);
  };
  // previous / next city in the same county, in the same most-exposed-first order
  FL.prevNext = function(el, d, C){
    const county = FL.state.county || FL.counties(d)[0];
    const list = C.filter(c => FL.counties(c).includes(county)).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    const i = list.findIndex(c => c.name === d.name);
    if(i < 0 || list.length < 2) return;
    const nav = FL.el('nav', {class:'fl-prevnext', 'aria-label':'Other cities in ' + county + ' County'});
    const mk = (c, dir) => { const b = FL.el('button', {type:'button', class:'fl-btn fl-pn'}, dir < 0 ? '← ' + c.name : c.name + ' →'); b.setAttribute('aria-label', (dir < 0 ? 'Previous city: ' : 'Next city: ') + c.name); b.addEventListener('click', () => { FL.select({city:c.name}); FL.refocus(dir < 0 ? '.fl-pn-prev' : '.fl-pn-next'); }); b.classList.add(dir < 0 ? 'fl-pn-prev' : 'fl-pn-next'); return b; };
    if(i > 0) nav.append(mk(list[i - 1], -1));
    nav.append(FL.el('span', {class:'fl-pn-pos'}, (i + 1) + ' of ' + list.length + ' in ' + county));
    if(i < list.length - 1) nav.append(mk(list[i + 1], 1));
    el.append(nav);
  };

  dash.draw('detail', el => {
    const [C, K, S] = FL.ready('cities', 'counties', 'story');
    if(C.status === 'loading' || K.status === 'loading') return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if(C.status !== 'ok' || K.status !== 'ok'){ el.append(FL.el('p', {class:'fl-err'}, (C.status === 'error' || K.status === 'error') ? 'The place details could not load.' : '—')); return; }
    const st = FL.state;
    const city = st.city && C.data.find(c => c.name === st.city);
    const county = st.county && K.data.find(c => c.name === st.county);
    if(city) return FL.detailPlace(el, city, 'city', C.data);
    if(county) return FL.detailPlace(el, county, 'county', C.data);
    const s = S.status === 'ok' && S.data && S.data[0];
    el.append(FL.el('h2', null, 'Florida'));
    el.append(FL.el('p', {class:'fl-sub'}, '411 cities and 67 county governments'));
    const kp = FL.el('div', {class:'fl-kpis'});
    const sk = (field, fmt, label) => { const k = FL.el('div', {class:'fl-kpi'}); const v = FL.el('div', {class:'fl-kpi-v', 'data-source':'story', 'data-field':field, 'data-row':'0'}, s ? FL.fmt(fmt, s[field]) : '—'); k.append(v, FL.el('div', {class:'fl-kpi-l'}, label)); kp.append(k); };
    sk('total2829', 'money', 'Loss, FY2028-29');
    sk('mostAll', 'int', 'Most exposed places');
    sk('citiesNone', 'int', 'Cities with no data site');
    el.append(kp);
    el.append(FL.el('p', {class:'fl-take'}, 'Select a county on the map, or search, to see its loss, budget, population trend and open data. Then pick a city.'));
  });

  // ---------- table ----------
  FL.drawRows = function(el, id, cols){
    const ds = dash.data(id);
    el.replaceChildren();
    if(ds.status !== 'ok'){ const tr = FL.el('tr'); tr.append(FL.el('td', {colspan:String(cols.length), class:ds.status === 'error' ? 'fl-err' : ''}, ds.status === 'error' ? 'The table could not load.' : '—')); el.append(tr); return; }
    const [key, dir] = FL.state.sort[id];
    const rows = ds.data.slice().sort((a, b) => {
      const x = a[key], y = b[key];
      if(x == null && y == null) return 0; if(x == null) return 1; if(y == null) return -1;
      return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * dir;
    });
    rows.forEach(r => {
      const tr = FL.el('tr');
      cols.forEach(([f, fmt]) => {
        if(f === '__map'){
          const td = FL.el('td'); const b = FL.el('button', {type:'button', class:'fl-link', 'aria-label':'Show ' + r.name + (id === 'counties' ? ' County' : '') + ' on the map'}, 'Show on map');
          b.addEventListener('click', () => { FL.goExplore(); FL.select(id === 'counties' ? {county:r.name, city:null} : {county:FL.counties(r)[0], city:r.name}); });
          td.append(b); tr.append(td); return;
        }
        const v = r[f];
        const txt = fmt === 'money' ? FL.money(v) : fmt === 'pct' ? FL.pct(v) : fmt === 'int' ? FL.int(v) : fmt === 'score' ? (v == null ? '—' : v.toFixed(1)) : fmt === 'dec' ? (v == null ? '—' : v.toFixed(1)) : (v == null ? '—' : String(v));
        tr.append(FL.el('td', fmt && fmt !== 'text' ? {class:'num'} : null, txt));
      });
      el.append(tr);
    });
  };

  dash.draw('statewide', el => {
    const s = dash.data('story'); el.replaceChildren();
    if(s.status !== 'ok' || !s.data || !s.data[0]){ el.textContent = '—'; return; }
    const r = s.data[0];
    [['total2728','FY2027-28 (first year)'],['total2829','FY2028-29'],['total3132','FY2031-32, every year after']].forEach(([f, l]) => {
      const k = FL.el('div', {class:'fl-kpi'});
      k.append(FL.el('div', {class:'fl-kpi-v', 'data-source':'story', 'data-field':f, 'data-row':'0'}, FL.money(r[f])), FL.el('div', {class:'fl-kpi-l'}, l));
      el.append(k);
    });
    [['counties2829','County governments, FY2028-29'],['cities2829','Cities, FY2028-29']].forEach(([f, l]) => {
      const k = FL.el('div', {class:'fl-kpi'});
      k.append(FL.el('div', {class:'fl-kpi-v', 'data-source':'story', 'data-field':f, 'data-row':'0'}, FL.money(r[f])), FL.el('div', {class:'fl-kpi-l'}, l));
      el.append(k);
    });
  });
  FL.drawTotal = function(el, id, cols){
    const ds = dash.data(id); el.replaceChildren();
    if(ds.status !== 'ok') return;
    const tr = FL.el('tr');
    cols.forEach(c => {
      if(c === 'label') tr.append(FL.el('td', null, 'Florida total (' + ds.data.length + ')'));
      else if(c) tr.append(FL.el('td', {class:'num'}, FL.money(ds.data.reduce((a, r) => a + (typeof r[c] === 'number' ? r[c] : 0), 0))));
      else tr.append(FL.el('td'));
    });
    el.append(tr);
  };
  dash.draw('citytotal', el => FL.drawTotal(el, 'cities', ['label', null, null, null, 'loss2829', null, null, null, null, null]));
  dash.draw('countytotal', el => FL.drawTotal(el, 'counties', ['label', null, null, 'loss2829', 'facImpact2829', null, null, null, null, null]));
  dash.draw('cityrows', el => FL.drawRows(el, 'cities', [['name'],['county'],['exposure'],['score','score'],['loss2829','money'],['lossShare','pct'],['propertyTaxShare','pct'],['pop2025','int'],['dataAccess'],['__map']]));
  dash.draw('countyrows', el => FL.drawRows(el, 'counties', [['name'],['exposure'],['score','score'],['loss2829','money'],['facImpact2829','money'],['lossShare','pct'],['propertyTaxShare','pct'],['migrationRate','dec'],['dataAccess'],['__map']]));
})();


(function(){
  const FL = window.FL;
  const q = s => Array.from(document.querySelectorAll(s));
  const STEPNAMES = FL.STEPS.map(x => x.name), LAST = FL.STEPS.length - 1;
  FL.announce = t => { q('#fl-live').forEach(e => { e.textContent = ''; setTimeout(() => { e.textContent = t; }, 30); }); };
  FL.state.mode = 'story';
  const smooth = () => FL.motion() ? 'smooth' : 'auto';

  // ---- scrolling story: the chapter in the middle of the screen drives the map ----
  function setStep(i, quiet){
    i = Math.max(0, Math.min(LAST, i));
    if(i === FL.state.step && !quiet) return;
    FL.state.step = i;
    FL.hideAllTips();
    q('.fl-chapter').forEach(c => c.classList.toggle('is-active', Number(c.getAttribute('data-step')) === i));
    ['storymap', 'storylegend', 'storymaptitle'].forEach(n => dash.draw(n));
    q('#story-progress button').forEach((b, j) => { if(j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    q('#story-progress-label').forEach(e => { e.textContent = 'Chapter ' + (i + 1) + ' of ' + (LAST + 1) + ' · ' + STEPNAMES[i]; });
    if(!quiet) FL.announce('Chapter ' + (i + 1) + ' of ' + (LAST + 1) + ': ' + STEPNAMES[i]);
  }
  FL.setStep = setStep;
  const chapters = q('.fl-chapter');
  // phones and tablets pin the map on top, so the trigger line sits in the reading area below it
  const mqNarrow = window.matchMedia ? window.matchMedia('(max-width: 900px)') : {matches:false};
  let io = null;
  const observe = () => {
    if(!('IntersectionObserver' in window)) return;
    if(io) io.disconnect();
    io = new IntersectionObserver(entries => {
      entries.forEach(e => { if(e.isIntersecting) setStep(Number(e.target.getAttribute('data-step'))); });
    }, {rootMargin: mqNarrow.matches ? '-64% 0px -30% 0px' : '-45% 0px -45% 0px', threshold: 0});
    chapters.forEach(c => io.observe(c));
  };
  observe();
  if(mqNarrow.addEventListener) mqNarrow.addEventListener('change', observe);
  // chapter indicator: one button per chapter
  q('#story-progress').forEach(nav => {
    nav.replaceChildren();
    FL.STEPS.forEach((st, j) => {
      const b = FL.el('button', {type:'button', class:'fl-dot', 'aria-label':'Chapter ' + (j + 1) + ': ' + st.name}, String(j + 1));
      b.addEventListener('click', () => goChapter(j));
      nav.append(b);
    });
  });
  setStep(0, true);
  const storyInView = () => { const s = document.getElementById('story'); if(!s) return false; const r = s.getBoundingClientRect(); return r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5; };
  function goChapter(i){
    const c = chapters[i]; if(!c) return;
    if(mqNarrow.matches){
      const gph = (document.querySelector('.fl-graphic') || {}).offsetHeight || 0;
      window.scrollTo({top: c.getBoundingClientRect().top + window.scrollY - gph - 12, behavior: smooth()});
    } else c.scrollIntoView({behavior: smooth(), block: 'center'});
    setStep(i);
  }
  FL.goChapter = goChapter;

  // presentation clicker / keyboard: PageDown, PageUp, arrow right/left, space jump between chapters while the story is on screen
  document.addEventListener('keydown', ev => {
    if(ev.altKey || ev.ctrlKey || ev.metaKey || !storyInView()) return;
    const t = ev.target, tag = t && t.tagName;
    if(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    const fwd = ev.key === 'PageDown' || ev.key === 'ArrowRight' || (ev.key === ' ' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY');
    const back = ev.key === 'PageUp' || ev.key === 'ArrowLeft';
    if(fwd && FL.state.step < LAST){ ev.preventDefault(); goChapter(FL.state.step + 1); }
    else if(back && FL.state.step > 0){ ev.preventDefault(); goChapter(FL.state.step - 1); }
  });
  // Esc closes an open pop-up first
  document.addEventListener('keydown', ev => { if(ev.key === 'Escape' && FL.hideAllTips()){ ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);

  // ---- explore ----
  FL.goExplore = () => { const s = document.getElementById('explore'); if(s) s.scrollIntoView({behavior: smooth(), block: 'start'}); FL.state.mode = 'explore'; };
  q('[data-goto]').forEach(a => a.addEventListener('click', ev => { const id = a.getAttribute('data-goto'); const s = document.getElementById(id); if(s){ ev.preventDefault(); s.scrollIntoView({behavior: smooth(), block: 'start'}); try{ history.replaceState(null, '', '#' + id); }catch(e){} } }));
  const exploreEl = document.getElementById('explore');
  if('IntersectionObserver' in window && exploreEl){
    new IntersectionObserver(es => es.forEach(e => { FL.state.mode = e.isIntersecting ? 'explore' : (storyInView() ? 'story' : 'page'); }), {threshold: 0.15}).observe(exploreEl);
  }
  q('.fl-lens').forEach(b => b.addEventListener('click', () => {
    FL.state.view = b.getAttribute('data-view');
    q('.fl-lens').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    ['map', 'legend', 'maptitle'].forEach(n => dash.draw(n));
    FL.announce('Gray now shows ' + FL.VIEWS[FL.state.view].name);
  }));
  q('#search').forEach(i => {
    i.addEventListener('input', () => { FL.state.q = i.value; dash.draw('results'); });
    i.addEventListener('keydown', ev => { if(ev.key === 'Escape'){ i.value = ''; FL.state.q = ''; dash.draw('results'); } });
  });
  document.addEventListener('keydown', ev => {
    if(ev.key !== 'Escape' || (ev.target && ev.target.id === 'search')) return;
    const ex = document.getElementById('explore'); if(!ex) return;
    const a = document.activeElement, r = ex.getBoundingClientRect();
    const inEx = a && a !== document.body ? ex.contains(a) : (r.top < innerHeight * .5 && r.bottom > innerHeight * .5);
    if(!inEx) return;
    if(FL.state.city){ FL.select({city:null}); FL.refocus('#explore-map path.fl-county.is-sel'); }
    else if(FL.state.county){ const c = FL.state.county; FL.select({county:null}); FL.refocus(() => [...document.querySelectorAll('#explore-map path.fl-county')].find(x => x.__data__ && x.__data__.properties.county === c)); }
  });

  // ---- table ----
  q('#table-kind').forEach(s => s.addEventListener('change', () => {
    FL.state.table = s.value;
    q('#city-table-wrap').forEach(w => { w.hidden = s.value !== 'cities'; });
    q('#county-table-wrap').forEach(w => { w.hidden = s.value !== 'counties'; });
    ['cityrows', 'countyrows', 'citytotal', 'countytotal'].forEach(n => dash.draw(n));
  }));
  [['#city-table', 'cities', 'cityrows'], ['#county-table', 'counties', 'countyrows']].forEach(([sel, id, draw]) => {
    q(sel + ' th button').forEach(b => b.addEventListener('click', () => {
      const key = b.getAttribute('data-sort');
      const cur = FL.state.sort[id];
      const dir = cur[0] === key ? -cur[1] : (key === 'name' || key === 'county' || key === 'dataTier' ? 1 : -1);
      FL.state.sort[id] = [key, dir];
      q(sel + ' th').forEach(th => th.removeAttribute('aria-sort'));
      const th = b.closest('th'); if(th) th.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending');
      dash.draw(draw);
    }));
  });

  // ---- shareable links: #county=Name or #city=Name; Back and Forward move between places ----
  FL.fromHash = function(scroll){
    const h = decodeURIComponent((location.hash || '').slice(1));
    const m = h.match(/^(county|city)=(.+)$/);
    if(!m){ if(h === 'explore' && (FL.state.county || FL.state.city)) FL.select({county:null, city:null}, {fromHash:true}); return false; }
    const C = (window.__FLDATA || {}).cities || [], K = (window.__FLDATA || {}).counties || [];
    if(m[1] === 'county'){ if(!K.some(d => d.name === m[2])) return false; FL.select({county:m[2], city:null}, {fromHash:true}); }
    else { const c = C.find(d => d.name === m[2]); if(!c) return false; FL.select({county:FL.counties(c)[0], city:c.name}, {fromHash:true}); }
    if(scroll){ const ex = document.getElementById('explore'); if(ex) ex.scrollIntoView({block:'start'}); }
    return true;
  };
  window.addEventListener('popstate', () => FL.fromHash(true));
  window.addEventListener('hashchange', () => FL.fromHash(true));
  setTimeout(() => FL.fromHash(true), 0);

  // ---- theme: light by default, remembered ----
  const applyTheme = t => {
    document.documentElement.setAttribute('data-theme', t);
    q('#theme-toggle').forEach(b => { b.setAttribute('aria-pressed', String(t === 'dark')); b.textContent = t === 'dark' ? 'Light mode' : 'Dark mode'; });
  };
  let saved = null; try { saved = localStorage.getItem('fl-theme'); } catch(e) {}
  applyTheme(saved === 'dark' ? 'dark' : 'light');
  q('#theme-toggle').forEach(b => b.addEventListener('click', () => {
    const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(t); try { localStorage.setItem('fl-theme', t); } catch(e) {}
  }));
})();


(function(){
  const S = window.__FLSRC; if(!S) return;
  const money = {t:'money'}, int = {t:'int'}, txt = {t:'text'};
  const DEF = {
    'data-edr': {rows:S.edr, key:2, cols:[['County',txt],['Type',txt],['Government',txt],['FY2027-28',money],['FY2028-29',money],['FY2029-30',money],['FY2030-31',money],['FY2031-32',money]]},
    'data-fac': {rows:S.fac, key:0, cols:[['County',txt],['Exemption, FY2027-28',money],['Exemption, FY2028-29',money],['Non-homestead cap, FY2027-28',money],['Non-homestead cap, FY2028-29',money],['Total impact, FY2027-28',money],['Total impact, FY2028-29',money]]},
    'data-dfs': {rows:S.dfs, key:1, cols:[['Type',txt],['Government',txt],['Fiscal year',txt],['Governmental fund revenue',money],['General fund revenue',money],['Property tax, governmental funds',money],['Governmental fund spending',money],['Population reported',int]]},
    'data-ps': {rows:S.ps || [], key:1, cols:[['Type',txt],['Government',txt],['Fiscal year',txt],['Public safety',money],['Law enforcement',money],['Fire control',money],['All governmental spending',money]]},
    'data-census-county': {rows:S.cc, key:0, cols:[['County',txt],['Population, April 2020',int],['Population, July 2025',int],['Net migration 2021',int],['Net migration 2022',int],['Net migration 2023',int],['Net migration 2024',int],['Net migration 2025',int],['Domestic migration 2024',int],['Domestic migration 2025',int],['International migration 2025',int],['Natural change 2025',int]]},
    'data-census-city': {rows:S.cy, key:0, cols:[['City',txt],['Population, April 2020',int],['Population, July 2023',int],['Population, July 2025',int]]}
  };
  const fmt = (v, c) => v == null ? null : c.t === 'money' ? '$' + d3.format(',')(v) : c.t === 'int' ? d3.format(',')(v) : String(v);
  const state = {};
  document.querySelectorAll('[data-count]').forEach(el => { const d = DEF[el.getAttribute('data-count')]; if(d) el.textContent = '· ' + d.rows.length + ' rows'; });
  function build(id){
    const d = DEF[id], table = document.querySelector('[data-srctable="' + id + '"]');
    if(!d || !table) return;
    const st = state[id] || (state[id] = {key:null, dir:1});
    const thead = table.tHead, tbody = table.tBodies[0];
    thead.replaceChildren(); tbody.replaceChildren();
    const tr = document.createElement('tr');
    d.cols.forEach(([label, c], i) => {
      const th = document.createElement('th'); th.scope = 'col';
      if(c.t !== 'text') th.className = 'num';
      if(st.key === i) th.setAttribute('aria-sort', st.dir > 0 ? 'ascending' : 'descending');
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.addEventListener('click', () => { st.dir = st.key === i ? -st.dir : (c.t === 'text' ? 1 : -1); st.key = i; build(id); table.querySelectorAll('th button')[i].focus(); });
      th.append(b); tr.append(th);
    });
    thead.append(tr);
    let rows = d.rows.slice();
    if(st.key != null){ const k = st.key; rows.sort((a, b) => { const x = a[k], y = b[k]; if(x == null && y == null) return 0; if(x == null) return 1; if(y == null) return -1; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * st.dir; }); }
    const frag = document.createDocumentFragment();
    rows.forEach(r => {
      const row = document.createElement('tr');
      d.cols.forEach(([, c], i) => {
        const cell = document.createElement(i === d.key ? 'th' : 'td');
        if(i === d.key) cell.scope = 'row';
        if(c.t !== 'text') cell.className = 'num';
        const v = fmt(r[i], c);
        if(v == null){ cell.textContent = 'No data'; cell.classList.add('fl-nodata'); } else cell.textContent = v;
        row.append(cell);
      });
      frag.append(row);
    });
    tbody.append(frag); table.dataset.built = '1';
  }
  document.querySelectorAll('details.fl-srcdata').forEach(det => det.addEventListener('toggle', () => { if(det.open && !det.querySelector('table').dataset.built) build(det.id); }));
  const openData = id => { const det = document.getElementById(id); if(!det || det.tagName !== 'DETAILS') return false; det.open = true; if(!det.querySelector('table').dataset.built) build(id); det.scrollIntoView({block:'start', behavior: FL.motion() ? 'smooth' : 'auto'}); det.querySelector('summary').focus({preventScroll:true}); return true; };
  document.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a[href^="#data-"]'); if(!a) return;
    if(openData(a.getAttribute('href').slice(1))){ ev.preventDefault(); try{ history.replaceState(null, '', a.getAttribute('href')); }catch(e){} }
  });
  window.addEventListener('beforeprint', () => document.querySelectorAll('details.fl-srcdata').forEach(det => { if(!det.querySelector('table').dataset.built) build(det.id); det.dataset.wasOpen = det.open ? '1' : ''; det.open = true; }));
  window.addEventListener('afterprint', () => document.querySelectorAll('details.fl-srcdata').forEach(det => { det.open = det.dataset.wasOpen === '1'; }));
  const h = (location.hash || '').slice(1);
  if(h.indexOf('data-') === 0) setTimeout(() => openData(h), 300);
})();

window.__flStart();
