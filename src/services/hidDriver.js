const DEVICE_FILTERS = [
  {
    vendorId: 0x36ae,
    usagePage: 0xff00,
    usage: 0x02,
  },
];

export class HIDDriver {
  constructor() {
    this.device = null;
  }

  async connect() {
    if (!("hid" in navigator)) {
      throw new Error("WebHID is not supported.");
    }

    const devices = await navigator.hid.requestDevice({
      filters: DEVICE_FILTERS
    });

    if (!devices.length) {
      throw new Error("No device selected.");
    }

    const device = devices[0];

    console.log("DEVICE INFORMATION:", {
      productName: device.productName,
      vendorId: `0x${device.vendorId.toString(16)}`,
      productId: `0x${device.productId.toString(16)}`,
    });

    console.log(
      "COMPLETE HID REPORT INFORMATION:",
      JSON.stringify(
        device.collections.map((collection) => ({
          usagePage: collection.usagePage,
          usage: collection.usage,

          inputReports: collection.inputReports.map((report) => ({
            reportId: report.reportId,
            items: report.items.map((item) => ({
              reportSize: item.reportSize,
              reportCount: item.reportCount,
            })),
          })),

          outputReports: collection.outputReports.map((report) => ({
            reportId: report.reportId,
            items: report.items.map((item) => ({
              reportSize: item.reportSize,
              reportCount: item.reportCount,
            })),
          })),

          featureReports: collection.featureReports.length,
        })),
        null,
        2,
      ),
    );

    if (!device.opened) {
      await device.open();
    }

    this.device = device;

    return {
      name: device.productName,
      vendorId: device.vendorId,
      productId: device.productId,
    };
  }

  async readDeviceInfo() {
    if (!this.device?.opened) {
      throw new Error("Keyboard is not connected.");
    }

    const device = this.device;

    const responsePromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        device.removeEventListener("inputreport", handleResponse);
        reject(new Error("Device information request timed out."));
      }, 2000);

      const handleResponse = (event) => {
        if (event.reportId !== 0) return;

        clearTimeout(timeout);
        device.removeEventListener("inputreport", handleResponse);

        const response = new Uint8Array(
          event.data.buffer,
          event.data.byteOffset,
          event.data.byteLength,
        );

        resolve(Array.from(response));
      };

      device.addEventListener("inputreport", handleResponse);
    });

    const report = new Uint8Array(64);

    report[0] = 6;
    report[1] = 5;

    await device.sendReport(0, report);

    const response = await responsePromise;

    console.log("DEVICE INFO RESPONSE:", response);

    return response;
  }

  async setKeyColor(keyIndex, r, g, b) {
    if (!this.device?.opened) {
      throw new Error("Keyboard is not connected.");
    }

    // Validate the key index and RGB values.
    if (!Number.isInteger(keyIndex) || keyIndex < 0 || keyIndex > 118) {
      throw new Error("Invalid keyboard matrix index.");
    }

    const colors = [r, g, b];

    if (colors.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) {
      throw new Error("RGB values must be between 0 and 255.");
    }

    // Calculate the RGB position in the keyboard matrix.
    const offset = keyIndex * 3;

    // Build the command payload.
    const payload = new Uint8Array(63);

    payload[0] = 20;
    payload[1] = 3;

    payload[2] = offset & 0xff;
    payload[3] = (offset >> 8) & 0xff;

    payload[7] = r;
    payload[8] = g;
    payload[9] = b;

    // Wrap the payload in a 64-byte HID report.
    const report = new Uint8Array(64);

    report[0] = 6;
    report.set(payload, 1);

    // Send the RGB command.
    await this.device.sendReport(0, report);
    console.log("RGB report bytes:", Array.from(report));

    console.log("RGB command sent:", {
      keyIndex,
      offset,
      color: { r, g, b },
    });
  }

  async readLightConfig() {
    if (!this.device?.opened) {
      throw new Error("Keyboard is not connected.");
    }

    const device = this.device;
    let timeout;

    let resolveResponse;

    const responsePromise = new Promise((resolve) => {
      resolveResponse = resolve;
    });

    const handleResponse = (event) => {
      if (event.reportId !== 0) return;

      const response = Array.from(
        new Uint8Array(
          event.data.buffer,
          event.data.byteOffset,
          event.data.byteLength,
        ),
      );

      resolveResponse(response);
    };

    device.addEventListener("inputreport", handleResponse);

    try {
      const report = new Uint8Array(64);
      report[0] = 6;
      report[1] = 10;

      console.log("Sending light config request:", Array.from(report));

      await device.sendReport(0, report);

      const response = await Promise.race([
        responsePromise,
        new Promise((_, reject) => {
          timeout = setTimeout(() => {
            reject(new Error("Light config request timed out."));
          }, 2000);
        }),
      ]);

      console.log("LIGHT CONFIG RESPONSE:", response);

      return response;
    } catch (error) {
      console.error("Light config request failed:", error);
      throw error;
    } finally {
      clearTimeout(timeout);
      device.removeEventListener("inputreport", handleResponse);
    }
  }

  disconnect() {
    if (this.device?.opened) {
      this.device.close();
    }

    this.device = null;
  }

  isConnected() {
    return Boolean(this.device?.opened);
  }
}

