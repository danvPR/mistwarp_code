const fs = require('fs');

const translations = JSON.parse(fs.readFileSync('C:/Users/nbaoh/AppData/Local/Temp/kilo/vi-translations-output.json', 'utf8'));
const defaults = JSON.parse(fs.readFileSync('src/lib/tw-translations/default-messages.json', 'utf8'));

// Find keys where translation equals English (fallback)
const englishFallback = {};
for (const [key, viText] of Object.entries(translations)) {
    const enText = defaults[key];
    if (viText === enText) {
        englishFallback[key] = enText;
    }
}

// Group by prefix
const groups = {};
for (const key of Object.keys(englishFallback)) {
    const prefix = key.substring(0, key.indexOf('.'));
    if (!groups[prefix]) groups[prefix] = [];
    groups[prefix].push(key);
}

console.log('English fallback keys by prefix:');
for (const [prefix, keys] of Object.entries(groups).sort((a,b) => b[1].length - a[1].length)) {
    console.log(prefix + ': ' + keys.length);
}
console.log('Total English fallback:', Object.keys(englishFallback).length);

// Save for later
fs.writeFileSync('C:/Users/nbaoh/AppData/Local/Temp/kilo/english-fallback.json', JSON.stringify(englishFallback, null, 2));
