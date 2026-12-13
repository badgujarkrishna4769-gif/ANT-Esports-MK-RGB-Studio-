
import { useState } from "react";
import { HIDDriver } from "./services/hidDriver";
import "./App.css";

const driver = new HIDDriver();

// Only enter indexes that have been verified on your keyboard.
// Add the remaining key indexes after testing the physical key mapping.
const KEY_INDEX_MAP = {
  esc: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8,  9: 9, 0: 10, minus: 11, equal: 12, backspace: 13, 
  tab: 15, q: 16, w: 17, e: 18, r: 19, t: 20, y: 21, u: 22, i: 23, o: 24, p: 25, bracketLeft: 26, bracketRight: 27, backslash: 28, 
  caps: 30, a: 31, s: 32, d: 33, f: 34, g: 35, h: 36, j: 37, k: 38, l: 39, semicolon: 40, quote: 41, enter: 43,
  shiftLeft: 45, z: 47, x: 48, c: 49, v: 50, b: 51, n: 52, m: 53, comma: 54, period: 55, slash: 56, shiftRight: 58,
  ctrlLeft: 60, win: 61, altLeft: 62, space: 66, altRight: 70, menu: 71, ctrlRight: 72, fn: 73
};

const rows = [
  [
    ["esc", "Esc", "~", 1.1],
    ["1", "1 !", "F1", 1],
    ["2", "2 @", "F2", 1],
    ["3", "3 #", "F3", 1],
    ["4", "4 $", "F4", 1],
    ["5", "5 %", "F5", 1],
    ["6", "6 ^", "F6", 1],
    ["7", "7 &", "F7", 1],
    ["8", "8 *", "F8", 1],
    ["9", "9 (", "F9", 1],
    ["0", "0 )", "F10", 1],
    ["minus", "- _", "F11", 1],
    ["equal", "= +", "F12", 1],
    ["backspace", "← Back", "", 2.1],
  ],
  [
    ["tab", "Tab", "☼", 1.6],
    ["q", "Q", "", 1],
    ["w", "W", "", 1],
    ["e", "E", "", 1],
    ["r", "R", "", 1],
    ["t", "T", "", 1],
    ["y", "Y", "Prtsc", 1],
    ["u", "U", "Scrlk", 1],
    ["i", "I", "Pause", 1],
    ["o", "O", "", 1],
    ["p", "P", "", 1],
    ["bracketLeft", "[ {", "⚙", 1],
    ["bracketRight", "] }", "⚙", 1],
    ["backslash", "\\ |", "EFFECT", 1.6],
  ],
  [
    ["caps", "Capslock", "", 1.9],
    ["a", "A", "", 1],
    ["s", "S", "", 1],
    ["d", "D", "", 1],
    ["f", "F", "—", 1],
    ["g", "G", "", 1],
    ["h", "H", "Ins", 1],
    ["j", "J", "Home", 1],
    ["k", "K", "PgUp", 1],
    ["l", "L", "", 1],
    ["semicolon", "; :", "Speed -", 1],
    ["quote", "' \"", "Speed +", 1],
    ["enter", "Enter ↵", "", 2.2],
  ],
  [
    ["shiftLeft", "⇧ Shift", "", 2.4],
    ["z", "Z", "◂", 1],
    ["x", "X", "▷", 1],
    ["c", "C", "▹", 1],
    ["v", "V", "□", 1],
    ["b", "B", "", 1],
    ["n", "N", "Del", 1],
    ["m", "M", "End", 1],
    ["comma", ", <", "PgDn", 1],
    ["period", ". >", "", 1],
    ["slash", "/ ?", "↑", 1],
    ["shiftRight", "⇧ Shift", "", 2.4],
  ],
  [
    ["ctrlLeft", "Ctrl", "", 1.2],
    ["win", "Win", "♙", 1.2],
    ["altLeft", "Alt", "", 1.2],
    ["space", "ANT ESPORTS", "", 5.5],
    ["altRight", "Alt", "←", 1.2],
    ["menu", "▤", "↓", 1.2],
    ["ctrlRight", "Ctrl", "→", 1.2],
    ["fn", "Fn", "", 1.2],
  ],
];

function App() {
  const [connected, setConnected] = useState(false);
  const [device, setDevice] = useState(null);
  const [error, setError] = useState("");
  const [selectedColor, setSelectedColor] = useState("#ff304f");
  const [keyColors, setKeyColors] = useState({});
  const [selectedKey, setSelectedKey] = useState(null);
  const [applying, setApplying] = useState(false);

  async function connectKeyboard() {
    try {
      setError("");
      const info = await driver.connect();
      await driver.readLightConfig();

      setDevice(info);
      setConnected(true);
    } catch (err) {
      setError(err.message);
      console.error(err);
    }
  }

  async function disconnectKeyboard() {
    try {
      await driver.disconnect();
      setConnected(false);
      setDevice(null);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleWheelClick(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);

    let hue = Math.atan2(y, x) * (180 / Math.PI) + 90;
    hue = (hue + 360) % 360;

    setSelectedColor(`hsl(${hue}, 100%, 50%)`);
  }

  async function handleKeyClick(keyId) {
    setSelectedKey(keyId);
    setError("");

    if (!connected) {
      setError("Connect your keyboard before applying colours.");
      return;
    }

    const keyIndex = KEY_INDEX_MAP[keyId];

    if (keyIndex === undefined) {
      setError(
        `The RGB index for "${keyId}" has not been mapped yet.`
      );
      return;
    }

    const hex = selectedColor.startsWith("#")
      ? selectedColor
      : hslToHex(selectedColor);

    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);

    try {
      setApplying(true);

      await driver.setKeyColor(keyIndex, r, g, b);

      setKeyColors((previous) => ({
        ...previous,
        [keyId]: hex,
      }));
    } catch (err) {
      setError(err.message);
      console.error("Failed to apply key colour:", err);
    } finally {
      setApplying(false);
    }
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">MK</span>
          <div>
            <h1>MK RGB Studio</h1>
            <p>Keyboard lighting control</p>
          </div>
        </div>

        <div className="connection">
          <span className={`status-dot ${connected ? "online" : ""}`} />
          <span>{connected ? "Connected" : "Disconnected"}</span>

          {!connected ? (
            <button className="connect-btn" onClick={connectKeyboard}>
              Connect Keyboard
            </button>
          ) : (
            <button className="disconnect-btn" onClick={disconnectKeyboard}>
              Disconnect
            </button>
          )}
        </div>
      </header>

      <section className="editor">
        <div className="section-heading">
          <div>
            <span className="eyebrow">LIGHTING EDITOR</span>
            <h2>Customize your keyboard</h2>
            <p>Select a key and choose the colour you want to apply.</p>
          </div>
          {device && (
            <span className="device-name">{device.name}</span>
          )}
        </div>

        <div className="keyboard-frame">
          <div className="keyboard">
            {rows.map((row, rowIndex) => (
              <div className="keyboard-row" key={rowIndex}>
                {row.map(([id, label, secondary, flex]) => (
                  <button
                    key={id}
                    className={[
                      "key",
                      id === "space" ? "space-key" : "",
                      selectedKey === id ? "selected" : "",
                    ].join(" ")}
                    style={{
                      flex,
                      backgroundColor: keyColors[id] || undefined,
                    }}
                    onClick={() => handleKeyClick(id)}
                    title={
                      KEY_INDEX_MAP[id] !== undefined
                        ? `${label} · Index ${KEY_INDEX_MAP[id]}`
                        : `${label} · Index not mapped`
                    }
                    disabled={applying}
                  >
                    <span className="key-label">{label}</span>
                    {secondary && (
                      <span className="key-secondary">{secondary}</span>
                    )}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section className="color-panel">
          <div className="color-heading">
            <div>
              <span className="eyebrow">COLOR PICKER</span>
              <h3>Choose your colour</h3>
            </div>
            <div className="current-color">
              <span
                className="color-preview"
                style={{ backgroundColor: selectedColor }}
              />
              <span>{selectedColor}</span>
            </div>
          </div>

          <div className="picker-content">
            <div
              className="color-wheel"
              onClick={handleWheelClick}
              role="button"
              tabIndex={0}
              aria-label="Choose a colour from the colour wheel"
            >
              <div className="wheel-center">
                <span>RGB</span>
              </div>
            </div>

            <div className="color-options">
              <label htmlFor="color-input">Custom colour</label>
              <input
                id="color-input"
                type="color"
                value={
                  selectedColor.startsWith("#")
                    ? selectedColor
                    : hslToHex(selectedColor)
                }
                onChange={(event) => setSelectedColor(event.target.value)}
              />

              <div className="selected-key-info">
                <span>Selected key</span>
                <strong>{selectedKey || "None"}</strong>
              </div>

              <button
                className="apply-btn"
                onClick={() => selectedKey && handleKeyClick(selectedKey)}
                disabled={!selectedKey || !connected || applying}
              >
                {applying ? "Applying..." : "Apply to selected key"}
              </button>

              <p className="picker-hint">
                Choose a colour, then click a key on the keyboard.
              </p>
            </div>
          </div>
        </section>

        {error && <p className="error-message">{error}</p>}
      </section>
    </main>
  );
}

function hslToHex(hsl) {
  const [h, s, l] = hsl.match(/[\d.]+/g).map(Number);
  const saturation = s / 100;
  const lightness = l / 100;
  const a = saturation * Math.min(lightness, 1 - lightness);

  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color =
      lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };

  return `#${f(0)}${f(8)}${f(4)}`;
}

export default App;
