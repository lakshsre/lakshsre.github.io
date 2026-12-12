// The More product work covers must not show course or assignment headers.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { assert, run, ROOT } = require('./harness');

run('covers: no course or assignment text on deck covers', async () => {
  const dir = path.join(ROOT, 'images/decks');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.webp'))) {
    const png = path.join(require('os').tmpdir(), f + '.png');
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open(${JSON.stringify(path.join(dir, f))}); im=im.resize((im.width*3, im.height*3)); im.save(${JSON.stringify(png)})`]);
    const text = execFileSync('tesseract', [png, '-', '--psm', '6'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
    assert(!/assign|PM20|batch|course|ICPM|fundamentals/i.test(text), f + ' shows: ' + text.replace(/\s+/g, ' ').slice(0, 160));
  }
});
