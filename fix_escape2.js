const fs = require('fs');
const content = fs.readFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', 'utf8');
// Find and replace the broken escape sequence
const fixed = content.replace(/\.replace\(\/'\/g, ''''\);/g, ".replace(/'/g, '&apos;');");
if (fixed === content) {
  console.log('No changes made - pattern not found');
} else {
  fs.writeFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', fixed);
  console.log('Fixed!');
}