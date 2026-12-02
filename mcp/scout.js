// Scouting logic over parsed players: role scores, search, squads, similar players.
// Pure functions on the data returned by `slim`, so they can be tested without saves.

// Attributes that matter for each role: key ones count double. Eligibility is the
// position rating (1..20) for the listed positions.
const ROLES = {
  GK: { positions: ['GK'], key: ['handling', 'reflexes', 'one_on_ones', 'positioning', 'aerial_reach', 'command_of_area'], sec: ['communication', 'kicking', 'concentration', 'decisions', 'agility', 'anticipation', 'composure'] },
  CB: { positions: ['DC'], key: ['tackling', 'marking', 'heading', 'positioning', 'jumping_reach', 'anticipation', 'concentration', 'strength'], sec: ['decisions', 'composure', 'bravery', 'pace', 'acceleration', 'passing'] },
  FB: { positions: ['DL', 'DR', 'WBL', 'WBR'], key: ['pace', 'acceleration', 'stamina', 'work_rate', 'tackling', 'positioning'], sec: ['crossing', 'dribbling', 'teamwork', 'decisions', 'marking', 'anticipation', 'concentration', 'passing'] },
  DM: { positions: ['DM'], key: ['tackling', 'anticipation', 'positioning', 'concentration', 'decisions', 'teamwork'], sec: ['work_rate', 'marking', 'passing', 'composure', 'stamina', 'strength'] },
  CM: { positions: ['MC'], key: ['passing', 'decisions', 'first_touch', 'teamwork', 'work_rate', 'vision'], sec: ['technique', 'anticipation', 'stamina', 'composure', 'off_the_ball', 'tackling'] },
  AM: { positions: ['AMC'], key: ['passing', 'vision', 'technique', 'first_touch', 'dribbling', 'decisions'], sec: ['off_the_ball', 'composure', 'flair', 'acceleration', 'agility', 'long_shots', 'finishing', 'anticipation'] },
  W: { positions: ['AML', 'AMR', 'ML', 'MR'], key: ['acceleration', 'pace', 'dribbling', 'crossing', 'technique', 'flair'], sec: ['first_touch', 'off_the_ball', 'agility', 'work_rate', 'decisions', 'passing'] },
  ST: { positions: ['ST'], key: ['finishing', 'composure', 'off_the_ball', 'first_touch', 'anticipation', 'acceleration'], sec: ['pace', 'dribbling', 'heading', 'decisions', 'technique', 'strength', 'jumping_reach'] },
};

// Detailed FM tactical roles (usable in roleScore / search_players without bloating default role lists).
const TACTICAL_ROLES = {
  SK: { positions: ['GK'], key: ['reflexes', 'one_on_ones', 'rushing_out', 'kicking', 'passing', 'anticipation', 'decisions'], sec: ['handling', 'command_of_area', 'communication', 'composure', 'concentration', 'first_touch', 'agility', 'acceleration'] },
  CD: { positions: ['DC'], key: ['tackling', 'marking', 'heading', 'positioning', 'jumping_reach', 'strength'], sec: ['anticipation', 'concentration', 'decisions', 'composure', 'bravery', 'pace'] },
  BPD: { positions: ['DC'], key: ['tackling', 'marking', 'positioning', 'passing', 'composure', 'decisions', 'heading'], sec: ['first_touch', 'technique', 'vision', 'anticipation', 'concentration', 'jumping_reach', 'strength', 'pace'] },
  WB: { positions: ['DL', 'DR', 'WBL', 'WBR'], key: ['pace', 'acceleration', 'stamina', 'work_rate', 'crossing', 'dribbling', 'off_the_ball'], sec: ['tackling', 'positioning', 'first_touch', 'technique', 'teamwork', 'anticipation', 'decisions', 'agility'] },
  IWB: { positions: ['DL', 'DR', 'WBL', 'WBR'], key: ['passing', 'decisions', 'first_touch', 'positioning', 'tackling', 'teamwork', 'work_rate'], sec: ['composure', 'anticipation', 'concentration', 'stamina', 'technique', 'vision', 'marking', 'acceleration'] },
  DLP: { positions: ['DM', 'MC'], key: ['passing', 'vision', 'first_touch', 'technique', 'composure', 'decisions', 'teamwork'], sec: ['anticipation', 'positioning', 'off_the_ball', 'balance', 'tackling', 'concentration'] },
  BWM: { positions: ['DM', 'MC'], key: ['tackling', 'work_rate', 'stamina', 'aggression', 'bravery', 'teamwork'], sec: ['marking', 'anticipation', 'positioning', 'concentration', 'strength', 'pace', 'acceleration'] },
  A: { positions: ['DM'], key: ['tackling', 'marking', 'positioning', 'anticipation', 'concentration', 'decisions'], sec: ['composure', 'teamwork', 'strength', 'heading', 'passing', 'work_rate'] },
  SV: { positions: ['DM'], key: ['work_rate', 'stamina', 'off_the_ball', 'tackling', 'passing', 'anticipation', 'pace'], sec: ['finishing', 'long_shots', 'first_touch', 'decisions', 'positioning', 'composure', 'acceleration', 'strength'] },
  BBM: { positions: ['MC'], key: ['stamina', 'work_rate', 'passing', 'tackling', 'off_the_ball', 'teamwork'], sec: ['decisions', 'anticipation', 'first_touch', 'dribbling', 'finishing', 'positioning', 'strength', 'pace'] },
  MEZ: { positions: ['MC'], key: ['passing', 'dribbling', 'off_the_ball', 'technique', 'work_rate', 'acceleration'], sec: ['vision', 'first_touch', 'decisions', 'composure', 'flair', 'long_shots', 'stamina', 'balance'] },
  AP: { positions: ['MC', 'AMC', 'AML', 'AMR'], key: ['passing', 'vision', 'technique', 'first_touch', 'decisions', 'composure', 'flair'], sec: ['dribbling', 'off_the_ball', 'teamwork', 'anticipation', 'agility', 'balance'] },
  SS: { positions: ['AMC'], key: ['finishing', 'off_the_ball', 'anticipation', 'composure', 'dribbling', 'acceleration', 'pace'], sec: ['first_touch', 'decisions', 'work_rate', 'stamina', 'agility', 'balance', 'passing'] },
  IF: { positions: ['AML', 'AMR'], key: ['dribbling', 'finishing', 'acceleration', 'pace', 'off_the_ball', 'technique'], sec: ['first_touch', 'composure', 'anticipation', 'agility', 'flair', 'passing', 'long_shots'] },
  IW: { positions: ['AML', 'AMR', 'ML', 'MR'], key: ['dribbling', 'passing', 'crossing', 'acceleration', 'pace', 'technique'], sec: ['first_touch', 'vision', 'off_the_ball', 'decisions', 'agility', 'flair', 'work_rate'] },
  AF: { positions: ['ST'], key: ['finishing', 'dribbling', 'first_touch', 'off_the_ball', 'composure', 'acceleration', 'pace'], sec: ['anticipation', 'decisions', 'technique', 'agility', 'balance', 'work_rate'] },
  PF: { positions: ['ST'], key: ['work_rate', 'stamina', 'aggression', 'bravery', 'off_the_ball', 'pace', 'acceleration'], sec: ['finishing', 'composure', 'anticipation', 'decisions', 'teamwork', 'strength', 'first_touch'] },
  DLF: { positions: ['ST'], key: ['first_touch', 'passing', 'technique', 'off_the_ball', 'decisions', 'composure', 'teamwork'], sec: ['finishing', 'vision', 'anticipation', 'strength', 'balance', 'dribbling'] },
  TF: { positions: ['ST'], key: ['heading', 'jumping_reach', 'strength', 'bravery', 'balance', 'first_touch'], sec: ['finishing', 'off_the_ball', 'composure', 'anticipation', 'teamwork', 'passing'] },
};

const ALL_ROLES = { ...ROLES, ...TACTICAL_ROLES };

// Best-XI slots used to compare squads (display order).
const XI = [['GK', 1], ['FB', 2], ['CB', 2], ['DM', 1], ['CM', 1], ['AM', 1], ['W', 2], ['ST', 1]];
// Fill order: specialist slots first, so a natural striker is not used up on the
// wing before the striker slot is filled.
const FILL_ORDER = ['GK', 'CB', 'FB', 'ST', 'DM', 'CM', 'AM', 'W'];

const YEAR_MS = 365.25 * 24 * 3600 * 1000;
const VALUE_CAP = 300000000;

const fold = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Keeps the fields the tools use and computes ages; drops unnamed records.
function slim(parsed, file) {
  const date = parsed.version.current_date;
  const now = date ? new Date(date) : new Date();
  const players = [];
  for (const p of parsed.players) {
    if (!p.name || !p.attributes || !p.current_ability) continue;
    players.push({
      uid: p.uid,
      name: p.name,
      age: p.date_of_birth ? Math.floor(((now - new Date(p.date_of_birth)) / YEAR_MS) * 10) / 10 : null,
      dob: p.date_of_birth,
      ca: p.current_ability,
      pa: p.potential_ability,
      nation: p.nation_name || null,
      nationUid: p.nation_uid,
      club: p.club ? p.club.name || p.club.short_name : null,
      clubShort: p.club ? p.club.short_name || null : null,
      // null = no value stored; the 300m cap is "very high or not for sale", not a price.
      value: p.valuation_unverified == null || p.valuation_unverified >= VALUE_CAP ? null : p.valuation_unverified,
      notForSale: p.valuation_unverified >= VALUE_CAP,
      // For a player on loan, wage and contract are those of his parent club (what a
      // buyer takes over); loanFrom says where to buy him and when the loan ends.
      wage: p.loan_from ? p.loan_from.weekly_wage : p.contract ? p.contract.weekly_wage : null,
      contractEnd: p.loan_from ? p.loan_from.ends : p.contract ? p.contract.ends : null,
      loanFrom: p.loan_from ? { club: p.loan_from.club_name, until: p.contract.ends, loanWage: p.contract.weekly_wage } : null,
      height: p.height_cm,
      foot: p.preferred_foot,
      best: p.best_position,
      positions: p.positions,
      attributes: p.attributes,
      personality: p.personality || null,
      reputation: p.reputation || null,
      lastFee: p.last_transfer ? p.last_transfer.fee : null,
    });
  }
  return {
    file,
    title: parsed.title,
    version: parsed.version,
    layout: { name: parsed.layout.name, confidence: parsed.layout.confidence },
    warnings: parsed.warnings,
    players,
  };
}

function roleScore(p, role) {
  const r = ALL_ROLES[role];
  if (!r) return 0;
  let sum = 0, n = 0;
  for (const k of r.key) { sum += 2 * (p.attributes[k] || 0); n += 2; }
  for (const k of r.sec) { sum += p.attributes[k] || 0; n += 1; }
  return sum / n;
}

const roleRating = (p, role) => {
  const r = ALL_ROLES[role];
  return r ? Math.max(...r.positions.map((x) => (p.positions && p.positions[x]) || 0)) : 0;
};

// Looks up any visible, hidden, or personality attribute (1-20) on a player.
function getAttr(p, key) {
  const k = String(key).trim().toLowerCase().replace(/\s+/g, '_');
  if (p.attributes && p.attributes[k] != null) return p.attributes[k];
  if (p.personality && p.personality[k] != null) return p.personality[k];
  return null;
}

// Roles a player can play (rating >= min), best score first.
function rolesOf(p, min = 15) {
  return Object.keys(ROLES).filter((r) => roleRating(p, r) >= min)
    .map((r) => ({ role: r, score: roleScore(p, r) })).sort((a, b) => b.score - a.score);
}

// Median value for each CA (window +-2), to judge whether a price is high or low.
function valueMedians(players) {
  const byCa = new Map();
  for (const p of players) if (p.value > 0) (byCa.get(p.ca) || byCa.set(p.ca, []).get(p.ca)).push(p.value);
  // Capped players are the most expensive ones; leaving them out would understate
  // the usual price of strong players, so count them at the cap.
  for (const p of players) if (p.notForSale) (byCa.get(p.ca) || byCa.set(p.ca, []).get(p.ca)).push(VALUE_CAP);
  const med = {};
  for (let ca = 1; ca <= 200; ca++) {
    const vals = [];
    for (let c = ca - 2; c <= ca + 2; c++) if (byCa.has(c)) vals.push(...byCa.get(c));
    if (vals.length) { vals.sort((a, b) => a - b); med[ca] = vals[vals.length >> 1]; }
  }
  return med;
}

function context(data) {
  if (!data.medians) Object.defineProperty(data, 'medians', { value: valueMedians(data.players), enumerable: false });
  return data;
}

// Price relative to the usual price for the player's CA (1 = typical, 0.3 = cheap).
function priceIndex(data, p) {
  const m = context(data).medians[p.ca];
  return p.value > 0 && m ? p.value / m : null;
}

// No club and no contract. A player with a contract but no club name plays for a
// club the parser could not resolve; he is not free.
const isFreeAgent = (p) => !p.club && p.wage == null && !p.contractEnd;

function sameClub(p, club) {
  return p.club && fold(p.club) === fold(club);
}

// A club's reputation: the median current reputation (0-10000) of its 15 most
// reputable players. Players compare it with their own when deciding to move.
function clubReputation(data, club) {
  if (!data.clubReps) {
    const by = new Map();
    for (const p of data.players) if (p.club && p.reputation) (by.get(p.club) || by.set(p.club, []).get(p.club)).push(p.reputation.current);
    const reps = new Map();
    for (const [c, v] of by) { const top = v.sort((a, b) => b - a).slice(0, 15); reps.set(c, top[top.length >> 1]); }
    Object.defineProperty(data, 'clubReps', { value: reps, enumerable: false });
  }
  return data.clubReps.get(club) ?? null;
}

// How far above the buying club's reputation a player or his club may be and still
// be likely to accept. An estimate from the save, not FM's own rule.
const REP_MARGIN = 100;

function likelyToSign(data, p, buyerRep) {
  const seller = p.loanFrom ? p.loanFrom.club : p.club;
  if ((p.reputation ? p.reputation.current : 0) > buyerRep + REP_MARGIN) return false;
  if (!seller) return true;
  const sellerRep = clubReputation(data, seller);
  return sellerRep == null || sellerRep <= buyerRep + REP_MARGIN;
}

// Club by full or short name ("Man Utd"), exact match first, then partial.
function findClubName(data, query) {
  const q = fold(query);
  const clubs = new Map();
  for (const p of data.players) if (p.club && !clubs.has(p.club)) clubs.set(p.club, p.clubShort);
  const entries = [...clubs.entries()];
  const hit = entries.find(([n, s]) => fold(n) === q || fold(s) === q) || entries.find(([n, s]) => fold(n).includes(q) || fold(s).includes(q));
  return hit ? hit[0] : null;
}

function findPlayers(data, query) {
  const q = fold(query);
  if (/^\d+$/.test(q)) return data.players.filter((p) => String(p.uid) === q);
  const exact = data.players.filter((p) => fold(p.name) === q);
  if (exact.length) return exact.sort((a, b) => b.ca - a.ca);
  return data.players.filter((p) => fold(p.name).includes(q)).sort((a, b) => b.ca - a.ca);
}

const SORTS = {
  ca: (data, p) => p.ca,
  pa: (data, p) => p.pa,
  value: (data, p) => (p.value == null ? -Infinity : -p.value),
  potential_gap: (data, p) => p.pa - p.ca,
  bargain: (data, p) => { const i = priceIndex(data, p); return i == null ? (p.club ? -Infinity : 1) : -i; },
};

// Filters and ranks players. `role` restricts to players rated >= min_rating there
// and makes role score available for sorting.
function search(data, f = {}) {
  const role = f.role && ALL_ROLES[f.role] ? f.role : null;
  const minRating = f.min_rating ?? 15;
  const club = f.club ? findClubName(data, f.club) : null;
  const exclude = f.exclude_club ? findClubName(data, f.exclude_club) : null;
  const nation = f.nation ? fold(f.nation) : null;
  const buyer = f.realistic_for ? findClubName(data, f.realistic_for) : null;
  const buyerRep = buyer ? clubReputation(data, buyer) : null;
  const contractCap = f.contract_until
    ? (/^\d{4}$/.test(String(f.contract_until).trim()) ? `${String(f.contract_until).trim()}-12-31` : String(f.contract_until).trim())
    : null;
  const foot = f.foot ? String(f.foot).toLowerCase() : null;
  const minAttrs = f.min_attrs ? Object.entries(f.min_attrs) : [];
  const maxAttrs = f.max_attrs ? Object.entries(f.max_attrs) : [];

  // Build ordered predicates so we can diagnose bottlenecks when 0 players match.
  const filters = [];
  if (club) filters.push(['club', (p) => p.club === club]);
  if (exclude) filters.push(['exclude_club', (p) => p.club !== exclude]);
  if (nation) filters.push(['nation', (p) => fold(p.nation) === nation]);
  if (role) filters.push([`role=${role}`, (p) => roleRating(p, role) >= minRating]);
  if (f.positions) filters.push(['positions', (p) => f.positions.some((x) => (p.positions[x] || 0) >= minRating)]);
  if (f.min_ca != null) filters.push([`min_ca>=${f.min_ca}`, (p) => p.ca >= f.min_ca]);
  if (f.max_ca != null) filters.push([`max_ca<=${f.max_ca}`, (p) => p.ca <= f.max_ca]);
  if (f.min_pa != null) filters.push([`min_pa>=${f.min_pa}`, (p) => p.pa >= f.min_pa]);
  if (f.min_age != null) filters.push([`min_age>=${f.min_age}`, (p) => p.age != null && p.age >= f.min_age]);
  if (f.max_age != null) filters.push([`max_age<=${f.max_age}`, (p) => p.age != null && p.age < f.max_age + 1]);
  if (f.free_agents_only) filters.push(['free_agents_only', (p) => isFreeAgent(p)]);
  if (f.max_value != null) filters.push([`max_value<=${f.max_value}`, (p) => isFreeAgent(p) || (p.value != null && p.value <= f.max_value)]);
  if (f.min_value != null) filters.push([`min_value>=${f.min_value}`, (p) => p.value != null && p.value >= f.min_value]);
  if (f.max_wage != null) filters.push([`max_wage<=${f.max_wage}`, (p) => p.wage == null || p.wage <= f.max_wage]);
  if (f.max_price_index != null) filters.push([`max_price_index<=${f.max_price_index}`, (p) => { const i = priceIndex(data, p); return i != null && i <= f.max_price_index; }]);
  if (contractCap) filters.push([`contract_until<=${contractCap}`, (p) => p.contractEnd != null && p.contractEnd <= contractCap]);
  if (foot) filters.push([`foot=${foot}`, (p) => {
    const pf = (p.foot || '').toLowerCase();
    return foot === 'either' ? pf === 'either' : pf === foot || pf === 'either';
  }]);
  if (f.min_height != null) filters.push([`min_height>=${f.min_height}`, (p) => p.height != null && p.height >= f.min_height]);
  if (buyerRep != null) filters.push([`realistic_for=${buyer}`, (p) => p.club !== buyer && likelyToSign(data, p, buyerRep)]);
  for (const [k, v] of minAttrs) filters.push([`${k}>=${v}`, (p) => { const a = getAttr(p, k); return a != null && a >= v; }]);
  for (const [k, v] of maxAttrs) filters.push([`${k}<=${v}`, (p) => { const a = getAttr(p, k); return a != null && a <= v; }]);

  let rows = data.players;
  let bottleneck = null;
  for (const [name, fn] of filters) {
    const before = rows.length;
    rows = rows.filter(fn);
    if (rows.length === 0 && before > 0 && !bottleneck) {
      bottleneck = { filter: name, before, after: 0 };
      break;
    }
  }

  const sort = f.sort || (role ? 'role' : 'ca');
  const key = sort === 'role' && role ? (p) => roleScore(p, role) : (p) => (SORTS[sort] || SORTS.ca)(data, p);
  rows = rows.map((p) => ({ p, k: key(p) })).sort((a, b) => b.k - a.k || b.p.ca - a.p.ca).map((x) => x.p);
  return { total: rows.length, club, exclude, buyer, buyerRep, bottleneck, rows: rows.slice(0, Math.min(f.limit || 20, 100)) };
}

// Best XI by slot: each player is used once; specialist slots are filled first.
function bestXI(data, club) {
  const squad = data.players.filter((p) => p.club === club).sort((a, b) => b.ca - a.ca);
  const used = new Set();
  const picked = {};
  const count = Object.fromEntries(XI);
  for (const role of FILL_ORDER) {
    const picks = [];
    // Natural players for the slot (rating 18+) first, then the rest, each by CA.
    const natural = (p) => (roleRating(p, role) >= 18 ? 1 : 0);
    for (const p of [...squad].sort((a, b) => natural(b) - natural(a) || b.ca - a.ca)) {
      if (picks.length >= count[role]) break;
      if (!used.has(p.uid) && roleRating(p, role) >= 15) { used.add(p.uid); picks.push(p); }
    }
    picked[role] = picks;
  }
  const slots = XI.map(([role]) => ({ role, players: picked[role] }));
  const all = slots.flatMap((s) => s.players);
  return { club, slots, average: all.length ? all.reduce((s, p) => s + p.ca, 0) / all.length : 0 };
}

const GK_ONLY = ['handling', 'aerial_reach', 'command_of_area', 'communication', 'kicking', 'throwing', 'one_on_ones', 'reflexes', 'eccentricity', 'rushing_out', 'tendency_to_punch'];
const NOT_STYLE = ['left_foot', 'right_foot', 'consistency', 'dirtiness', 'important_matches', 'injury_proneness', 'versatility'];

// Players like `ref`: by CA/PA/age profile, or by playing style (correlation of the
// attribute profiles, which ignores overall level) among players of a similar level.
function similar(data, ref, f = {}) {
  const mode = f.mode || 'profile';
  const keys = Object.keys(ref.attributes).filter((k) => !NOT_STYLE.includes(k) && (ref.best === 'GK' || !GK_ONLY.includes(k)));
  const centred = (p) => { const v = keys.map((k) => p.attributes[k] || 0); const m = v.reduce((a, b) => a + b, 0) / v.length; return v.map((x) => x - m); };
  const rv = centred(ref);
  const norm = (v) => Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  const corr = (v) => v.reduce((s, x, i) => s + x * rv[i], 0) / (norm(v) * norm(rv));
  const minCa = f.min_ca ?? (mode === 'attributes' ? ref.ca - 20 : null);
  const dist = (p) => (mode === 'attributes'
    ? 1 - corr(centred(p))
    : Math.abs(p.ca - ref.ca) / 10 + Math.abs(p.pa - ref.pa) / 10 + Math.abs((p.age ?? 99) - (ref.age ?? 99)) / 2);
  const rows = data.players.filter((p) => p.uid !== ref.uid
    && (f.max_value == null || isFreeAgent(p) || (p.value != null && p.value <= f.max_value))
    && (f.max_age == null || (p.age != null && p.age < f.max_age + 1))
    && (minCa == null || p.ca >= minCa)
    && (f.exclude_club == null || !sameClub(p, f.exclude_club))
    && (mode !== 'attributes' || (ref.best === 'GK') === (p.best === 'GK')))
    .map((p) => ({ p, d: dist(p) })).sort((a, b) => a.d - b.d).slice(0, Math.min(f.limit || 15, 50));
  return rows.map((r) => ({ ...r.p, similarity: mode === 'attributes' ? 1 - r.d : null }));
}

const DIFF_SKIP_ATTRS = new Set(['left_foot', 'right_foot']);

// Compares players between two saves (matched by uid) to track CA and attribute development.
function diffSaves(oldData, newData, opts = {}) {
  const clubName = opts.club ? (findClubName(newData, opts.club) || findClubName(oldData, opts.club)) : null;
  if (opts.club && !clubName) return { club: null, rows: [], total: 0 };

  const oldByUid = new Map();
  for (const p of oldData.players) oldByUid.set(p.uid, p);

  let targetUids = null;
  if (opts.names && opts.names.length) {
    targetUids = new Set();
    for (const q of opts.names) {
      const hit = findPlayers(newData, q)[0];
      if (hit) targetUids.add(hit.uid);
    }
  }

  const belongsToClub = (p) => p.club === clubName || (p.loanFrom && p.loanFrom.club === clubName);
  const rows = [];
  for (const np of newData.players) {
    if (targetUids && !targetUids.has(np.uid)) continue;
    if (clubName && !belongsToClub(np)) continue;
    const op = oldByUid.get(np.uid);
    if (!op) continue;

    const caDiff = np.ca - op.ca;
    if (opts.min_ca_change != null && Math.abs(caDiff) < opts.min_ca_change) continue;

    const changes = [];
    for (const [k, v] of Object.entries(np.attributes || {})) {
      if (DIFF_SKIP_ATTRS.has(k)) continue;
      if (np.best !== 'GK' && GK_ONLY.includes(k)) continue;
      const ov = op.attributes && op.attributes[k];
      if (ov != null && v !== ov) changes.push({ key: k, from: ov, to: v, diff: v - ov });
    }
    if (np.personality && op.personality) {
      for (const [k, v] of Object.entries(np.personality)) {
        const ov = op.personality[k];
        if (ov != null && v !== ov) changes.push({ key: k, from: ov, to: v, diff: v - ov });
      }
    }
    changes.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff) || b.diff - a.diff);

    if (!targetUids && caDiff === 0 && changes.length === 0) continue;
    rows.push({
      uid: np.uid,
      name: np.name,
      age: np.age,
      best: np.best,
      club: np.club,
      loanedOut: Boolean(clubName && np.loanFrom && np.loanFrom.club === clubName && np.club !== clubName),
      oldCa: op.ca,
      newCa: np.ca,
      pa: np.pa,
      caDiff,
      changes,
    });
  }

  rows.sort((a, b) => b.caDiff - a.caDiff || b.changes.length - a.changes.length || b.newCa - a.newCa);
  const limit = Math.min(opts.limit || 30, 100);
  return { club: clubName, total: rows.length, rows: rows.slice(0, limit) };
}

module.exports = { ROLES, TACTICAL_ROLES, ALL_ROLES, XI, REP_MARGIN, fold, slim, isFreeAgent, clubReputation, likelyToSign, roleScore, roleRating, rolesOf, getAttr, valueMedians, priceIndex, findClubName, findPlayers, search, bestXI, similar, diffSaves };
