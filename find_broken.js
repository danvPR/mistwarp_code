const fs = require('fs');
const content = fs.readFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', 'utf8');
const idx = content.indexOf("'''");
if (idx >= 0) {
  console.log('Found at:', idx);
  console.log('Context:', content.substring(idx - 30, idx + 30));
} else {
  console.log('Not found');
}