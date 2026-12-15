const fs = require('fs');
const content = fs.readFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', 'utf8');
const idx = content.indexOf("'''");
if (idx >= 0) {
  // Show the exact bytes
  console.log('Bytes:', Buffer.from(content.substring(idx - 5, idx + 10)).toString('hex'));
  // Replace directly by position
  const before = content.substring(0, idx);
  const after = content.substring(idx + 3); // skip the three quotes
  const fixed = before + '&apos;' + after;
  fs.writeFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', fixed);
  console.log('Fixed by position!');
} else {
  console.log('Not found');
}