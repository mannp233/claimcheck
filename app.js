import { examples } from './examples.js';
import { checkAnswer } from './checker.js';

const $ = selector => document.querySelector(selector);
const output = $('section');
function add(parent, tag, text, cls = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  parent.append(el);
  return el;
}

function review() {
  output.replaceChildren();
  try {
    const {counts, claims} = checkAnswer($('#policy').value, $('#answer').value);
    const heading = add(output, 'h2', 'Claim review');
    for (const [key, n] of Object.entries(counts))
      add(heading, 'span', n + ' ' + key, key);
    for (const c of claims) {
      const card = add(output, 'article', '');
      add(card, 'strong', c.verdict, c.verdict);
      add(card, 'h3', c.claim);
      add(card, 'p', c.reason);
      for (const e of c.evidence) {
        const label = c.verdict === 'unsupported' ? 'Related passage' : 'Evidence';
        add(card, 'blockquote', label + ' · §' + e.id + '   “' + e.text + '”');
      }
    }
  } catch (e) { output.textContent = e.message; }
}

$('form').onsubmit = e => { e.preventDefault(); review(); };
$('form').oninput = () => {
  output.replaceChildren();
  $('nav .active')?.classList.remove('active');
};
for (const [name, policy, answer] of examples) {
  const button = add($('nav'), 'button', name);
  button.onclick = () => {
    $('nav .active')?.classList.remove('active');
    button.classList.add('active');
    $('#policy').value = policy;
    $('#answer').value = answer;
    review();
  };
}
$('nav button').click();
