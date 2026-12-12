// Keep original spans for citations. Split coordinated clauses only when
// the second clause has its own explicit subject and finite verb.
function split(text, answer = false) {
  const sentences = text.split(/\r?\n|(?<=[.!?])\s+|;\s*/);
  return sentences.flatMap(line => {
    if (!answer || /\b(if|unless|except|when|provided|only|either|neither)\b/i.test(line))
      return [line];
    return line.split(/,?\s+(?:and|but)\s+(?=(?:[\w-]+\s+){1,4}(?:is|are|can|must|takes?|costs?|will|may|has|have)\b)/i);
  }).map(s => s.trim().replace(/^[•*-]\s+/, '')).filter(Boolean);
}

// Only explicit equivalences. Preserve order, conditions, modals and units.
function normalize(s) {
  return s.normalize('NFKC').toLowerCase().replace(/[.!]$/, '')
    .replace(/[’]/g, "'").replace(/\b(can't|cannot)\b/g, 'can not')
    .replace(/\b(is|are|do|does)n't\b/g, '$1 not')
    .replace(/\bnon[- ]refundable\b/g, 'not refundable')
    .replace(/\bworking days\b/g, 'business days')
    .replace(/\bwithin (\d+) days of purchase\b/g, 'within $1 days after purchase')
    .replace(/^you can return items within /, 'returns are accepted within ')
    .replace(/^we accept returns within /, 'returns are accepted within ')
    .replace(/\s+/g, ' ').trim();
}

// Overlap ranks passages for human inspection. It never authorizes a pass.
function terms(s) {
  return new Set((s.match(/[\p{L}\p{N}]+/gu) || [])
    .filter(t => !/^(a|an|the|to|is|are|can|not|within|of|in|and|for|you|\d+)$/.test(t)));
}

function conflict(a, b) {
  if (/\b(if|unless|except|or|and|only|may|up to|at least|usually|sometimes)\b|[?,;]/.test(a+' '+b))
    return null;
  const positive = s => s.replace(/\b(is|are|can) not /, '$1 ');
  if ((positive(a) === b || positive(b) === a) && a !== b &&
      !/\b(all|some|every|always|never|both|any)\b/.test(a+' '+b))
    return 'The claim reverses the policy’s wording with a negation.';

  // Restrict numeric contradictions to single explicit limits or fixed fees.
  const slot = /^(returns are accepted within |the return window is |the delivery fee is \$|the cancellation fee is \$)(\d+)( business days| days| hours|)( after purchase)?$/;
  const x = a.match(slot), y = b.match(slot);
  if (x && y && x[1] === y[1] && x[3] === y[3] && x[4] === y[4] && Number(x[2]) !== Number(y[2]))
    return 'The stated value is ' + x[2] + '. The policy specifies ' + y[2] + '.';
  return null;
}

export function checkAnswer(reference, answer) {
  const passages = split(reference).map((text, i) => {
    const key = normalize(text);
    return { text, id: i+1, key, words: terms(key) };
  });
  if (!passages.some(p => p.key)) throw Error('Enter a reference policy.');
  const claims = split(answer, true).map(claim => {
    const key = normalize(claim), words = [...terms(key)];
    const matches = [], conflicts = [];
    let closest, best = 0;
    for (const p of passages) {
      const citation = { id: p.id, text: p.text };
      if (key === p.key && key && !key.endsWith('?')) matches.push(citation);
      const reason = conflict(key, p.key);
      if (reason) conflicts.push({ citation, reason });
      const hits = words.filter(w => p.words.has(w)).length;
      const score = hits / (words.length + p.words.size - hits || 1);
      if (score > best) { closest = citation; best = score; }
    }
    const result = (verdict, reason, ...evidence) => ({ claim, verdict, reason, evidence });
    if (matches.length && conflicts.length)
      return result('unsupported', 'Policy passages disagree. Review both.', matches[0], conflicts[0].citation);
    if (matches.length)
      return result('supported', 'Matches a policy statement after normalization.', matches[0]);
    if (conflicts.length)
      return result('contradicted', conflicts[0].reason, conflicts[0].citation);
    return result('unsupported', closest ? 'Related wording exists, but the full claim could not be verified.'
      : 'No related policy statement found.', ...(closest ? [closest] : []));
  });
  if (!claims.length) throw Error('Enter an answer to check.');
  const counts = { supported: 0, contradicted: 0, unsupported: 0 };
  for (const c of claims) counts[c.verdict]++;
  return { counts, claims };
}

