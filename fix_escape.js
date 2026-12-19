const fs = require('fs');
const content = fs.readFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', 'utf8');
const fixed = content.replace(/\.replace\(\/'\/g, ''''\);/g, ".replace(/'/g, '&apos;');");
fs.writeFileSync('C:\\Coding Stuff\\mistwarp_code\\scratch-gui\\TurboWS\\Extensions\\BeaBeaCodingAgent.js', fixed);
console.log('Fixed');