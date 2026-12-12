export const limits = { policy: 30000, answer: 6000, passages: 250, claims: 60 };
const scoped = /\b(if|unless|except|when|provided|only|either|neither|subject to|excluding|while|until|after|before|for|without)\b/i;

function validate(text, name, max) {
  if (typeof text !== 'string' || !/\p{L}/u.test(text))
    throw new TypeError('Enter a ' + name + ' containing words.');
  if (text.length > max) throw new RangeError('Limit the ' + name + ' to ' + max + ' characters.');
}

// Carry headings into the decision, without making up a citation.
// A heading stays in force for the remainder of the plain-text section.
function split(text, answer = false) {
  const parts = [];
  let heading = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[•*-]\s+/, '');
    if (!line) continue;
    if (/:$|^#{1,6}\s/.test(line)) heading = true;
    for (const sentence of line.split(/(?<=[.!?])\s+/)) {
      const clauses = scoped.test(sentence) ? [sentence] :
        sentence.split(/;\s*|,?\s+(?:and|but)\s+(?=(?:[\w-]+\s+){1,4}(?:is|are|can|must|takes?|costs?|will|may|has|have)\b)/i);
      for (const clause of clauses) {
        const value = clause.trim();
        if (value) parts.push({text: value, heading});
      }
    }
  }
  const max = answer ? limits.claims : limits.passages;
  if (parts.length > max) throw new RangeError('Use at most ' + max + (answer ? ' claims.' : ' policy passages.'));
  return parts;
}

function normalize(s) {
  return s.normalize('NFC').toLowerCase().replace(/[.!]$/, '')
    .replace(/[’]/g, "'").replace(/\b(can't|cannot)\b/g, 'can not')
    .replace(/\b(is|are|do|does)n't\b/g, '$1 not')
    .replace(/\bnon[- ]refundable\b/g, 'not refundable')
    .replace(/\bworking days\b/g, 'business days')
    .replace(/\bwithin (\d+) days of purchase\b/g, 'within $1 days after purchase')
    .replace(/^you can return items within /, 'returns are accepted within ')
    .replace(/^we accept returns within /, 'returns are accepted within ')
    .replace(/\s+/g, ' ').trim();
}

// Classify once per span. Explicit fields keep prices separate from time limits.
function describe(part, index) {
  const key = normalize(part.text);
  const words = new Set((key.match(/[\p{L}\p{N}]+/gu) || [])
    .filter(t => !/^(a|an|the|to|is|are|can|not|within|of|in|and|for|you|\d+)$/.test(t)));
  const field = key.match(/^(returns are accepted within |the return window is )(\d{1,6})( business days| days| hours)( after purchase)?$/)
    || key.match(/^(the (?:delivery|cancellation) fee is \$)(\d{1,9}(?:\.\d{1,2})?)$/);
  const simple = !scoped.test(key) &&
    !/\b(or|and|may|up to|at least|usually|sometimes|all|some|every|always|never|both|any)\b|[?,;]/.test(key);
  const positive = simple ? key.replace(/\b(is|are|can) not /, '$1 ') : null;
  return { key, words, field, positive, heading: part.heading, citation: {id: index+1, text: part.text} };
}

function conflict(a, b) {
  if (a.key === b.key) return null;
  if (a.positive && a.positive === b.positive)
    return 'The claim reverses the policy’s wording with a negation.';
  const x = a.field, y = b.field;
  if (!x || !y || x[1] !== y[1] || x[3] !== y[3] || x[4] !== y[4]) return null;
  if (Number(x[2]) === Number(y[2])) return null;
  // A narrower promise can be compatible with a wider window.
  if (x[1].includes('within') && Number(x[2]) < Number(y[2])) return null;
  return 'The stated value is ' + x[2] + '. The policy specifies ' + y[2] + '.';
}

function verify(a, passages) {
  const result = (verdict, reason, ...evidence) =>
    ({ claim: a.citation.text, verdict, reason, evidence });
  if (a.heading || a.key.includes('?') || !/\p{L}/u.test(a.key))
    return result('unsupported', 'Review this fragment, heading or question in context.');

  let match, mismatch, closest, best = 0;
  const words = [...a.words];
  for (const p of passages) {
    if (!p.heading) {
      if (a.key === p.key) match ??= p.citation;
      const reason = conflict(a, p);
      if (reason) mismatch ??= {citation: p.citation, reason};
    }
    // Similarity ranks review suggestions only.
    const hits = words.filter(w => p.words.has(w)).length;
    const score = hits / (words.length + p.words.size - hits || 1);
    if (score > best) { closest = p; best = score; }
  }
  if (match && mismatch)
    return result('unsupported', 'Policy passages disagree. Review both.', match, mismatch.citation);
  if (match) return result('supported', 'Matches a policy statement after normalization.', match);
  if (mismatch) return result('contradicted', mismatch.reason, mismatch.citation);
  if (!closest) return result('unsupported', 'No related policy statement found.');
  return result('unsupported', closest.heading ? 'A heading may limit this passage. Review its scope.'
    : 'Related wording exists, but the full claim could not be verified.', closest.citation);
}

export function checkAnswer(reference, answer) {
  validate(reference, 'reference policy', limits.policy);
  validate(answer, 'reply', limits.answer);
  const passages = split(reference).map(describe);
  const claims = split(answer, true).map(describe).map(a => verify(a, passages));
  const counts = { supported: 0, contradicted: 0, unsupported: 0 };
  for (const c of claims) counts[c.verdict]++;
  return { counts, claims };
}
