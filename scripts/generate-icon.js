const fs = require('fs');
const path = require('path');

async function main() {
  const pngToIco = (await import('png-to-ico')).default;
  const pngPath = path.join(__dirname, '..', 'assets', 'icon.png');
  const icoPath = path.join(__dirname, '..', 'assets', 'icon.ico');
  const buf = await pngToIco(pngPath);
  fs.writeFileSync(icoPath, buf);
  console.log(`Generated ${icoPath} (${buf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
