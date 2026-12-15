# Plan: Tùy chọn hiển thị tọa độ x/y dạng số thực (tắt làm tròn) cho monitor

## Mục tiêu
Thêm một tùy chọn gốc (native setting, không dùng addon) cho phép bật/tắt việc làm tròn
tọa độ x/y của sprite. Khi bật:
- Monitor `x position` / `y position` trên sân khấu hiển thị **giá trị float thô** (bỏ cả
  `limitPrecision` lẫn `toFixed(6)`).
- (Tùy chọn) Áp dụng luôn cho ô x/y trong bảng thông số nhân vật (sprite info panel).

Khi tắt: giữ nguyên hành vi mặc định của Scratch.

## Quyết định đã chốt (từ trao đổi)
1. Cơ chế: **chỉ chỉnh mã nguồn** + setting native trong `tw-settings-modal` (không tạo addon,
   tránh `pull.js` ghi đè).
2. Độ chính xác khi bật: **raw hoàn toàn** — bỏ `limitPrecision` (snap near-integer) và bỏ
   `toFixed(6)` trong monitor-adapter.
3. Sprite info panel: **có option riêng** (`include_sprite_info`) để người dùng tự chọn áp dụng
   hay chỉ monitor sân khấu.

## Luồng dữ liệu hiện tại (3 điểm làm tròn)
1. `scratch-vm/src/blocks/scratch3_motion.js:290-309` — `getX`/`getY` gọi `limitPrecision()`
   (snap về số nguyên nếu lệch < 1e-9).
2. `scratch-gui/src/lib/utils/monitor-adapter.js:32-34` — `Number(value.toFixed(6))` (giới hạn
   6 chữ số thập phân). Đây là điểm "giới hạn số chữ số" chính.
3. `scratch-gui/src/components/sprite-info/sprite-info.jsx:120,143` — `Math.round(this.props.x/y)`.

Cờ dùng chung: `vm.runtime.showRawCoordinates` (boolean). VM đọc trực tiếp; GUI đọc qua `vm`
(monitor-adapter) hoặc qua module settings (sprite-info).

---

## Các bước triển khai

### 1. VM: thêm cờ runtime
File: `scratch-vm/src/engine/runtime.js` (khối constructor, sau `runtimeOptions` ~dòng 489-494)
```js
this.runtimeOptions = {
    maxClones: Runtime.MAX_CLONES,
    miscLimits: true,
    fencing: true,
    caseSensitiveLists: false
};

// mistwarp: khi true, monitor x/y hiển thị giá trị float thô (không làm tròn)
this.showRawCoordinates = false;
```

### 2. VM: bỏ làm tròn trong getX/getY
File: `scratch-vm/src/blocks/scratch3_motion.js` (dòng 290-309)
```js
getX (args, util) {
    return this.limitPrecision(util.target.x);
}

getY (args, util) {
    return this.limitPrecision(util.target.y);
}

// ...

// This corresponds to snapToInteger in Scratch 2
limitPrecision (coordinate) {
    // mistwarp: giữ nguyên float thô khi bật tùy chọn
    if (this.runtime.showRawCoordinates) return coordinate;
    const rounded = Math.round(coordinate);
    const delta = coordinate - rounded;
    const limitedCoord = (Math.abs(delta) < 1e-9) ? rounded : coordinate;
    return limitedCoord;
}
```
Ghi chú: `this.runtime` có sẵn trên block instance. Monitor cập nhật mỗi frame qua
`monitorBlocks.runAllMonitored()` (runtime.js:2877) nên đổi cờ sẽ phản ánh ngay.

### 3. GUI: module settings mới
File mới: `scratch-gui/src/lib/mw-coordinate-settings.js` (mô phỏng
`scratch-gui/src/lib/mw-stage-controls/settings.js`)
```js
import EventTarget from '../addons/event-target.js';

const STORAGE_PREFIX = 'mw:coordinate-display:';

const DEFINITIONS = [
    {
        id: 'raw_coordinates',
        default: false,
        label: 'Hiển thị tọa độ x/y dạng số thực',
        help: 'Tắt làm tròn tọa độ x/y của sprite trên các monitor sân khấu. Giá trị thập phân thô sẽ được hiển thị đầy đủ.'
    },
    {
        id: 'include_sprite_info',
        default: false,
        label: 'Áp dụng cả cho bảng thông số nhân vật',
        help: 'Khi bật (và tùy chọn trên đang bật), ô x/y trong bảng thông số nhân vật cũng hiển thị giá trị thô thay vì số nguyên.'
    }
];

const defaults = {};
for (const d of DEFINITIONS) defaults[d.id] = d.default;

const events = new EventTarget();

const getSetting = id => {
    let stored;
    try {
        stored = localStorage.getItem(STORAGE_PREFIX + id);
    } catch (e) {
        return defaults[id] || false;
    }
    if (stored === 'true') return true;
    if (stored === 'false') return false;
    return defaults[id] || false;
};

const setSetting = (id, value) => {
    try {
        localStorage.setItem(STORAGE_PREFIX + id, value ? 'true' : 'false');
    } catch (e) {
        void e;
    }
    const event = new CustomEvent('change');
    event.settingId = id;
    event.value = value;
    events.dispatchEvent(event);
};

const onSettingChanged = listener => {
    events.addEventListener('change', listener);
    return () => events.removeEventListener('change', listener);
};

// Đẩy cờ xuống VM runtime
const applyToVm = vm => {
    if (!vm || !vm.runtime) return;
    vm.runtime.showRawCoordinates = !!getSetting('raw_coordinates');
};

export {DEFINITIONS, getSetting, setSetting, onSettingChanged, applyToVm};
```

### 4. GUI: component setting dùng chung (self-contained)
File mới: `scratch-gui/src/components/tw-settings-modal/coordinate-boolean-setting.jsx`
(mô phỏng `stage-control-boolean-setting.jsx`)
```jsx
import PropTypes from 'prop-types';
import React from 'react';
import {getSetting, setSetting} from '../../lib/mw-coordinate-settings';
import {BooleanSetting} from './setting.jsx';

class CoordinateBooleanSetting extends React.Component {
    constructor (props) {
        super(props);
        this.handleChange = this.handleChange.bind(this);
        this.state = {value: getSetting(props.settingId)};
    }
    handleChange (e) {
        const value = e.target.checked;
        setSetting(this.props.settingId, value);
        this.setState({value});
    }
    render () {
        return (
            <BooleanSetting
                value={this.state.value}
                onChange={this.handleChange}
                label={this.props.label}
                help={this.props.help}
            />
        );
    }
}

CoordinateBooleanSetting.propTypes = {
    settingId: PropTypes.string.isRequired,
    label: PropTypes.node.isRequired,
    help: PropTypes.node
};

export default CoordinateBooleanSetting;
```

### 5. GUI: gắn 2 setting vào settings modal
File: `scratch-gui/src/components/tw-settings-modal/settings-modal.jsx`
- Import component mới (cạnh dòng import `StageControlBooleanSetting` ~dòng 39):
  ```js
  import CoordinateBooleanSetting from './coordinate-boolean-setting.jsx';
  ```
- Thêm header message mới trong `messages` (cạnh `headerStage` ~dòng 103):
  ```js
  headerCoordinates: {
      defaultMessage: 'Coordinates',
      id: 'mw.settings.coordinatesHeader'
  },
  ```
- Thêm 2 label/help vào `settingDefinitions` (hoặc dùng `FormattedMessage` trực tiếp). Đề xuất
  thêm vào `settingDefinitions`:
  ```js
  rawCoordinates: {
      label: {defaultMessage: 'Show raw x/y coordinates (no rounding)', id: 'mw.settingsModal.rawCoordinates'},
      help: {defaultMessage: 'Displays the sprite\'s exact floating-point x/y on stage monitors instead of rounding to integers or 6 decimals.', id: 'mw.settingsModal.rawCoordinatesHelp'}
  },
  includeSpriteInfo: {
      label: {defaultMessage: 'Also apply to sprite info panel', id: 'mw.settingsModal.includeSpriteInfo'},
      help: {defaultMessage: 'When enabled, the x/y fields in the sprite info panel also show raw values instead of rounded integers.', id: 'mw.settingsModal.includeSpriteInfoHelp'}
  },
  ```
- Thêm section mới vào `pageConfigurations.editor.sections` (ví dụ ngay sau section
  `headerStage`):
  ```js
  {
      headerMessage: 'headerCoordinates',
      settings: [
          {
              component: CoordinateBooleanSetting,
              props: () => ({
                  settingId: 'raw_coordinates',
                  label: <FormattedMessage {...settingDefinitions.rawCoordinates.label} />,
                  help: <FormattedMessage {...settingDefinitions.rawCoordinates.help} />
              })
          },
          {
              component: CoordinateBooleanSetting,
              props: () => ({
                  settingId: 'include_sprite_info',
                  label: <FormattedMessage {...settingDefinitions.includeSpriteInfo.label} />,
                  help: <FormattedMessage {...settingDefinitions.includeSpriteInfo.help} />
              })
          }
      ]
  }
  ```
Section mới tự động được `getSettingsPageText` (dòng ~1150) đưa vào tìm kiếm vì đã có
`headerMessage` + label/help.

### 6. GUI: bỏ `toFixed(6)` trong monitor-adapter
File: `scratch-gui/src/lib/utils/monitor-adapter.js` (dòng 31-34)
```js
// If value is a number, round it to six decimal places (unless raw mode is on)
if (typeof value === 'number' &&
    !(vm && vm.runtime && vm.runtime.showRawCoordinates)) {
    value = Number(value.toFixed(6));
}
```

### 7. GUI: áp cờ lúc khởi động + khi đổi setting
File: `scratch-gui/src/lib/components/tw-state-manager-hoc.jsx`
- Import (đầu file):
  ```js
  import {applyToVm as applyCoordinateSettingsToVm, onSettingChanged as onCoordinateSettingChanged} from '../mw-coordinate-settings';
  ```
- Trong `componentDidMount` (khối đã có `this.props.vm`, cạnh xử lý urlParams ~dòng 360):
  ```js
  applyCoordinateSettingsToVm(this.props.vm);
  this.removeCoordinateSettingListener = onCoordinateSettingChanged(() => {
      applyCoordinateSettingsToVm(this.props.vm);
  });
  ```
- Trong `componentWillUnmount`:
  ```js
  if (this.removeCoordinateSettingListener) this.removeCoordinateSettingListener();
  ```

### 8. GUI (tùy chọn): sprite info panel
File: `scratch-gui/src/containers/sprite-info.jsx` — đọc setting và truyền prop:
```jsx
import {getSetting} from '../../lib/mw-coordinate-settings';
// trong render():
<SpriteInfoComponent
    {...this.props}
    rawCoordinates={getSetting('raw_coordinates') && getSetting('include_sprite_info')}
    ...
/>
```
File: `scratch-gui/src/components/sprite-info/sprite-info.jsx`
- Thêm `rawCoordinates: PropTypes.bool` vào propTypes.
- Dòng 120 & 143:
  ```jsx
  value={this.props.disabled ? '' : (this.props.rawCoordinates ? this.props.x : Math.round(this.props.x))}
  // y tương tự với this.props.y
  ```
- `shouldComponentUpdate` (dòng 51-55): khi `rawCoordinates` bật, so sánh trực tiếp
  `this.props.x !== nextProps.x` (và y) thay vì `Math.round(...)` để cập nhật khi phần thập
  phân đổi.

---

## Edge cases / rủi ro
- Float thô có thể hiển thị số "xấu" (vd `0.30000000000000004`). Đây là hệ quả mong muốn của
  "raw hoàn toàn"; đã được người dùng chấp nhận.
- Monitor chỉ re-render khi giá trị đổi; cơ chế `MONITORS_UPDATE` chạy mỗi frame nên cờ đổi sẽ
  phản ánh ngay. Sprite info panel đọc `getSetting` lúc render (không subscribe) — sẽ cập nhật ở
  lần render kế tiếp (x/y đổi liên tục khi sprite chạy); nếu cần tức thì, có thể subscribe
  `onSettingChanged` trong container.
- Không đụng `runtimeOptions`/redux nên không ảnh hưởng serialize project.
- Reporter `x position`/`y position` dùng trong script (khi chạy compiled) vốn đã trả float thô;
  phạm vi plan này chỉ lo monitor + sprite info.

## Validation
- `scratch-vm`: chạy lint/test của package (`scratch-vm/package.json`).
- `scratch-gui`: chạy lint/build (`scratch-gui/package.json`); kiểm tra eslint react/prop-types.
- Thủ công:
  1. Tạo sprite, dùng khối `go to x/y` với số thập phân (vd 12.345678).
  2. Bật monitor x/y. Mặc định (tắt setting): hiển thị dạng gọn/số nguyên như cũ.
  3. Mở Settings → mục Coordinates, bật "raw" → monitor hiển thị đủ chữ số thập phân.
  4. Bật thêm "sprite info panel" → ô x/y trong bảng nhân vật cũng hiện raw.
  5. Tắt setting → trở lại hành vi mặc định; reload trang → setting được giữ (localStorage) và
     vẫn áp dụng đúng ngay từ lúc mở editor.