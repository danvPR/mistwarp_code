# Plan: Change TurboWorkshop to TurboShare and Add project.json to Upload

## Goal
1. Change all "TurboWorkshop" button text to "Tải lên TurboShare" (Vietnamese) / "Upload to TurboShare" (English) in:
   - File menu dropdown
   - Navigation bar button
2. Include `project.json` in the data sent to TurboShare when uploading

## Files to Modify

### 1. Source Code Changes

#### `src/components/menu-bar/menu-bar.jsx` (line 1935)
- Update `defaultMessage` for `tw.menuBar.uploadTurboworkshop` from "Upload to TurboWorkshop" to "Upload to TurboShare"

#### `src/components/menu-bar/tw-save-status.jsx` (lines 93, 119)
- Update `downloadLabel` message from "Upload to TurboWorkshop" to "Upload to TurboShare"
- Update `uploadWorkshopDetail` message from "Uploads this project to TurboWorkshop." to "Uploads this project to TurboShare."

#### `src/lib/mw/upload-to-workshop.js`
- After getting `sb3Blob`, also call `vm.saveProjectSb3DontZip()` to get project files
- Extract `project.json` from the returned object
- Add `projectJson` field to the `postMessage` payload sent to TurboShare

### 2. Translation Files

#### `src/lib/tw-translations/default-messages.json`
- Line 279: `tw.menuBar.uploadTurboworkshop` → "Upload to TurboShare"
- Line 351: `mw.saveStatus.downloadLabel` → "Upload to TurboShare"
- Line 356: `mw.saveStatus.uploadWorkshopDetail` → "Uploads this project to TurboShare."

#### `src/lib/tw-translations/generated-translations.json`
- Line 4480: `tw.menuBar.uploadTurboworkshop` → "Tải lên TurboShare"
- Line 4538: `mw.saveStatus.downloadLabel` → "Tải lên TurboShare"
- Line 4543: `mw.saveStatus.uploadWorkshopDetail` → "Tải lên dự án này lên TurboShare."

#### `translate-vi-final.js` (line 884)
- Update "Đang tải lên TurboWorkshop..." → "Đang tải lên TurboShare..."

### 3. Test Updates

#### `test/unit/util/upload-to-workshop.test.js`
- Update test expectations to include `projectJson` in the payload
- Mock `vm.saveProjectSb3DontZip()` to return project.json

## Data Flow Changes

### Current Payload to TurboWorkshop:
```javascript
{
    type: 'DANV_IMPORT_PROJECT',
    title: title,
    sb3Buffer: sb3ArrayBuffer,
    fileName: `${title}.sb3`,
    thumbDataUrl: thumbDataUrl
}
```

### New Payload to TurboShare:
```javascript
{
    type: 'DANV_IMPORT_PROJECT',
    title: title,
    sb3Buffer: sb3ArrayBuffer,
    fileName: `${title}.sb3`,
    thumbDataUrl: thumbDataUrl,
    projectJson: projectJsonString  // NEW: project.json content as string
}
```

## Implementation Steps

1. **Update translation files** (English and Vietnamese)
2. **Update source components** (menu-bar.jsx, tw-save-status.jsx)
3. **Modify upload-to-workshop.js** to include project.json
4. **Update test file** to match new payload format
5. **Run tests** to verify changes work correctly

## Validation
- Run existing tests: `npm test -- test/unit/util/upload-to-workshop.test.js`
- Verify button text changes in UI
- Verify project.json is included in upload payload