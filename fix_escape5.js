const fs = require('fs');
const content = fs.readFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', 'utf8');
const idx = content.indexOf("&apos;");
if (idx >= 0) {
  console.log('Found at:', idx);
  console.log('Context:', content.substring(idx - 30, idx + 30));
  // Replace with proper quoted string
  const before = content.substring(0, idx);
  const after = content.substring(idx + 6); // skip &apos;
  const fixed = before + '"&apos;"' + after;
  fs.writeFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', fixed);
  console.log('Fixed!');
} else {
  console.log('Not found');
}