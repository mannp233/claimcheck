import { checkAnswer } from './checker.js';
import { examples } from './examples.js';
const args = process.argv.slice(2);
try {
  if (!args.length) {
    for (const [name, policy, answer] of examples) {
      console.log('\n' + name);
      for (const c of checkAnswer(policy, answer).claims)
        console.log('  ' + c.verdict + ' | ' + c.claim + '\n    ' + c.reason);
    }
  } else {
    if (args.length !== 2) throw Error('Usage: node cli.js "policy" "answer"');
    console.log(JSON.stringify(checkAnswer(...args), null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
