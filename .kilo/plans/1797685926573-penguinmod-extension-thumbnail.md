# Plan: Add Individual PenguinMod Extension Thumbnails from PenguinMod Website

## Problem
All ~60 built-in PenguinMod extensions currently use the same generic PM logo icon (`penguinmod.svg`). The user wants each extension to display its actual thumbnail/image from the PenguinMod website/wiki.

## Current State
- **File**: `scratch-gui/src/lib/libraries/extensions/index.jsx`
- **Lines 638-1149**: ~60 PenguinMod built-in extensions all use `iconURL: penguinmodIcon`
- **Icon**: Single shared SVG at `scratch-gui/src/lib/libraries/extensions/penguinmod/penguinmod.svg`

## PenguinMod Thumbnail Sources
1. **PenguinMod Wiki - Extension Thumbnails Category**: https://wiki.penguinmod.com/wiki/Category:Extension_thumbnails (229 files)
2. **PenguinMod-ExtensionsGallery GitHub**: https://github.com/PenguinMod/PenguinMod-ExtensionsGallery (user-submitted extensions, not built-in)
3. **extensions.penguinmod.com**: PenguinMod Extra Extensions gallery (user-submitted, not built-in)

## Available Thumbnails for Built-in Extensions (from Wiki)

| Extension | Extension ID | Wiki Thumbnail File | URL |
|-----------|-------------|---------------------|-----|
| Motion Expansion | pmMotionExpansion | Added-Motion.svg | https://wiki.penguinmod.com/wiki/File:Added-Motion.svg |
| Tweening | jgTween | Tweening thumbnail | https://wiki.penguinmod.com/wiki/Tweening |
| Multiple Timers | jgTimers | Multiple_Timers thumbnail | https://wiki.penguinmod.com/wiki/Multiple_Timers |
| JSON | jgJSON | JSON.png / JSON_vector_logo.svg | https://wiki.penguinmod.com/wiki/File:JSON.png |
| GamePad | gamepadExtension | GamePad thumbnail | https://wiki.penguinmod.com/wiki/GamePad |
| Clipping & Blending | xelttalivClippingBlending | Clipping_&_Blending | https://wiki.penguinmod.com/wiki/Clipping_%26_Blending |
| 3D Rendering | jg3d | 3D_Math.svg | https://wiki.penguinmod.com/wiki/File:3D_Math.svg |
| Files | twFiles | Files thumbnail | https://wiki.penguinmod.com/wiki/Files |
| Canvas Effects | theshovelCanvasEffects | Canvas_Effects.svg | https://wiki.penguinmod.com/wiki/File:Canvas_Effects.svg |
| Animated Text | scratchLabAnimatedText | Animated_Text_TurboWarp.svg | https://wiki.penguinmod.com/wiki/File:Animated_Text_TurboWarp.svg |
| Prism | jgPrism | Prism thumbnail | https://wiki.penguinmod.com/wiki/Prism |
| Pen+ | (not built-in) | Pen+.svg | N/A |
| CloudLink | (not built-in) | CloudLink.svg | N/A |

**Note**: Most JW/JG extensions (JavaScript Runner, Interfaces, Array Type, Vector Type, Lambda Functions, Big Numbers, Physics Engine, Pointers, Integer Type, XML Processing, etc.) do NOT have individual thumbnails on the wiki.

## Solution Approach

### Phase 1: Download Available Thumbnails
For extensions with wiki thumbnails:
1. Download the thumbnail images from wiki.penguinmod.com
2. Save to `scratch-gui/src/lib/libraries/extensions/penguinmod/` folder
3. Import and reference in `index.jsx`

### Phase 2: Create Generic Thumbnails for Missing Extensions
For extensions without wiki thumbnails:
1. Create simple SVG thumbnails following PenguinMod style (600x300 or 309x160)
2. Use category-based designs (e.g., "Expansion" series share a theme)
3. Save to same folder

### Phase 3: Update Extension Definitions
Replace `iconURL: penguinmodIcon` with individual `iconURL` imports for each extension.

## Files to Modify
1. **New files**: Thumbnail images in `scratch-gui/src/lib/libraries/extensions/penguinmod/`
2. **Modified**: `scratch-gui/src/lib/libraries/extensions/index.jsx` - import and assign individual icons

## Implementation Details

### Step 1: Create thumbnail mapping
Create a mapping object in index.jsx:
```javascript
const pmThumbnails = {
    pmMotionExpansion: 'Added-Motion.svg',
    pmOperatorsExpansion: 'Operators-Expansion.svg',  // create new
    pmSensingExpansion: 'Sensing-Expansion.svg',      // create new
    pmControlsExpansion: 'Controls-Expansion.svg',    // create new
    pmEventsExpansion: 'Events-Expansion.svg',        // create new
    pmInlineBlocks: 'Inline-Blocks.svg',              // create new
    twFiles: 'Files.svg',                             // download from wiki
    jgFiles: 'Files-Legacy.svg',                      // create new
    jgEasySave: 'Easy-Save.svg',                      // create new
    jgStorage: 'Storage.svg',                         // create new
    jgWebsiteRequests: 'Website-Requests.svg',        // create new
    jgIframe: 'Iframe.svg',                           // create new
    jgJSON: 'JSON.png',                               // download from wiki
    jgScripts: 'Scripts.svg',                         // create new
    jgJavascript: 'Javascript-Runner.svg',            // create new
    jgInterfaces: 'Interfaces.svg',                   // create new
    jgTween: 'Tweening.svg',                          // download from wiki
    jgAnimation: 'Animation.svg',                     // create new
    theshovelCanvasEffects: 'Canvas-Effects.svg',     // download from wiki
    theshovelColorPicker: 'Color-Picker.svg',         // create new
    theshovelCustomStyles: 'Custom-Styles.svg',       // create new
    xelttalivClippingBlending: 'Clipping-Blending.svg', // download from wiki
    gsaCanvas: 'Canvas-Drawing.svg',                  // create new
    jgRuntime: 'Runtime-Controls.svg',                // create new
    jgPrism: 'Prism.svg',                             // download from wiki
    JgPermissionBlocks: 'Permissions.svg',            // create new
    jgDebugging: 'Debugging.svg',                     // create new
    jgTimers: 'Multiple-Timers.svg',                  // download from wiki
    jgPackagerApplications: 'Packager-Apps.svg',      // create new
    jgExtendedAudio: 'Extended-Audio.svg',            // create new
    jgClones: 'Clone-Communication.svg',              // create new
    jgTailgating: 'Tailgating.svg',                   // create new
    jgPathfinding: 'Pathfinding.svg',                 // create new
    jg3d: '3D-Math.svg',                              // download from wiki
    jwUnite: 'Unite.svg',                             // create new
    jwPostLit: 'postLit.svg',                         // create new
    jwVector: 'Vector-Type.svg',                      // create new
    jwArray: 'Array-Type.svg',                        // create new
    jwTargets: 'Targets.svg',                         // create new
    jwPsychic: 'Physics-Engine.svg',                  // create new
    jwLambda: 'Lambda-Functions.svg',                 // create new
    jwNum: 'Big-Numbers.svg',                         // create new
    jwColor: 'Color-Utils.svg',                       // create new
    jwStorage: 'Extra-Storage.svg',                   // create new
    jwDate: 'Date-Type.svg',                          // create new
    jwScope: 'Scoped-Variables.svg',                  // create new
    jwXML: 'XML-Processing.svg',                      // create new
    jwPointer: 'Pointers.svg',                        // create new
    jwInt: 'Integer-Type.svg',                        // create new
    gsaColorUtils: 'Color-Utils-GSA.svg',             // create new
    gsaTempVars: 'Temp-Variables.svg',                // create new
    theshovelLzString: 'LZ-Compress.svg',             // create new
    gamepadExtension: 'GamePad.svg',                  // download from wiki
    scratchLabAnimatedText: 'Animated-Text.svg',      // download from wiki
    jgScratchAuthenticate: 'Scratch-Auth.svg',        // create new
};
```

### Step 2: Import thumbnails dynamically or individually
```javascript
// Import available wiki thumbnails
import pmMotionExpansionIcon from './penguinmod/Added-Motion.svg';
import pmJSONIcon from './penguinmod/JSON.png';
import pmTweeningIcon from './penguinmod/Tweening.svg';
// ... etc

// Import created thumbnails
import pmOperatorsExpansionIcon from './penguinmod/Operators-Expansion.svg';
// ... etc
```

### Step 3: Assign in extension definitions
```javascript
{
    name: 'Operators Expansion',
    extensionId: 'pmOperatorsExpansion',
    iconURL: pmOperatorsExpansionIcon,  // instead of penguinmodIcon
    ...
}
```

## Validation
1. Build succeeds without errors
2. Extension Library opens and shows PenguinMod section
3. Each PenguinMod extension displays its unique thumbnail
4. No console errors for missing images
5. Thumbnails are appropriately sized (recommend 309x160 or 600x300)

## Open Questions
1. **Image format**: SVG preferred (scalable), PNG acceptable. Wiki has both.
2. **Image dimensions**: Wiki uses 309x160 for most, 600x300 for some. Recommend standardizing to 309x160 (matches existing extension icons like music.png).
3. **Licensing**: Wiki thumbnails are CC-BY-SA or similar. PenguinMod-ExtensionsGallery is MIT. Need to verify licensing for each image used.
4. **Fallback**: Should extensions without thumbnails use the PM logo or a generated placeholder?

## Recommended Next Steps
1. Download the ~12 available wiki thumbnails for built-in extensions
2. Create ~48 missing thumbnails as simple SVGs (can batch-create with a script)
3. Update index.jsx with imports and assignments
4. Test in Extension Library