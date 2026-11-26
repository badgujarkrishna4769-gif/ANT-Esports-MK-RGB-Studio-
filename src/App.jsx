import { useState } from "react";
import { HIDDriver } from "./services/hidDriver";

const driver = new HIDDriver();

function App() {
  const [connected, setConnected] = useState(false);
  const [device, setDevice] = useState(null);
  const [error, setError] = useState("");

  
  async function connectKeyboard() {
    try {
      setError("");

      const info = await driver.connect();

      await driver.readLightConfig();

      console.log("Device PID:", driver.device.productId.toString(16));
      
      setDevice(info);
      setConnected(true);
    } catch (err) {
      setError(err.message);
      console.error(err);
    }
  }

  async function disconnectKeyboard() {
    await driver.disconnect();

    setConnected(false);
    setDevice(null);
  }

  async function testDeviceInfo() {
    try {
      const response = await driver.readDeviceInfo();

      console.log("Read-only test successful:", response);
    } catch (error) {
      console.error("Device info test failed:", error);
    }
  }

  async function testRGB() {
    try {
      console.log("Starting RGB test...");

      await driver.setKeyColor(0, 255, 0, 0);

      console.log("ESC: RED command sent");

      await new Promise((resolve) => setTimeout(resolve, 150));

      await driver.setKeyColor(43, 0, 255, 0);

      console.log("Q: GREEN command sent");

      await new Promise((resolve) => setTimeout(resolve, 150));

      await driver.setKeyColor(44, 0, 0, 255);

      console.log("W: BLUE command sent");
    } catch (error) {
      console.error("RGB test failed:", error);
    }
  }

  async function testDeviceInfo() {
    try {
      const response = await driver.readDeviceInfo();
      console.log("READ DEVICE INFO:", response);
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <main style={{ padding: "40px" }}>
      <h1>MK RGB Studio</h1>

      <p>{connected ? "Keyboard connected!" : "No keyboard connected"}</p>

      {!connected ? (
        <button onClick={connectKeyboard}>Connect Keyboard</button>
      ) : (
        <button onClick={disconnectKeyboard}>Disconnect</button>
      )}

      {device && (
        <div>
          <p>Device: {device.name}</p>
          <p>Vendor ID: {device.vendorId.toString(16)}</p>
          <p>Product ID: {device.productId.toString(16)}</p>
          <button onClick={testDeviceInfo}>Test Device Communication</button>
          <button onClick={testRGB}>Test RGB - ESC Red</button>
          <button onClick={testDeviceInfo}>Read Device Info</button>
        </div>
      )}

      {error && <p style={{ color: "red" }}>{error}</p>}
    </main>
  );
}

export default App;
