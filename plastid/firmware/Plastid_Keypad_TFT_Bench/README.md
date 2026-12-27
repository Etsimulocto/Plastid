# Plastid — first landscape TFT + keypad test

This is a **new, separate** firmware sketch. The proven `Plastid_Keypad_Bench` sketch remains unchanged. Uploading replaces the sketch *on the chosen ESP32*, so verify the board identity first.

## Verified status / next session (2026-12-27)

- **Last version confirmed running on hardware: v0.6.** Arduino Serial Monitor at 115200 showed `{"type":"hello","board":"esp32s3","fw":"plastid-keypad-tft-bench-0.6","project":"Plastid","protocol":1}` and periodic keypad status replies.
- Physical phone keypad and TFT display operate together. User confirmed fast independent keypad response **without Serial Monitor open** after correcting Arduino ESP32S3 USB settings and uploading. Screen backlight, graphics and physical `Sync TFT` text changes work.
- The browser's initial `????????` was a bad text-normalization regex; fixed on PC side, not a TFT hardware problem.
- **v0.7 is source-only until verified on the user's board.** It implements `display.theme` with RGB565 background/text/accent, high contrast and bitmap font scale 1/2; the browser UI Editor is wired to send changes automatically, but exact live behavior still requires a fresh test.
- Do **not** call the app a full framebuffer mirror: physical content is a distinct page-title/four-line UI. Phone/Pod/Base cellular, navigation-button, touch, audio and battery functions remain untested or simulated.
- Known bench issue: Arduino IDE occasionally resets ESP32S3 board menu selections. **Recheck USB CDC On Boot = Enabled, Flash Size = 16MB, PSRAM = OPI before every deliberate firmware upload.** Sketchbook/library installation under OneDrive can encounter protected-folder problems; use a normal local sketchbook folder without disabling Windows security.
- Daily app editing (PC HTML/JS or colors already supported in firmware) does **not** require Arduino. Firmware protocol/driver changes do. A safe one-click Arduino CLI-based uploader has been proposed but not implemented.

## Wiring
ESP32-S3 N16R8 **Phone board**, 3.3V logic. Keypad remains as already tested: C1/C2/C3 → GPIO4/5/6; R1/R2/R3/R4 → GPIO7/8/9/10. Passive keypad does not need 3V3, 5V or GND. Keypad contact 8 not connected.

Red 2.4" SPI TFT presumed ILI9341 (controller marking unverified):
- VCC→3V3, GND→GND
- CS→GPIO14, RESET→GPIO16, DC→GPIO15
- SDI(MOSI)→GPIO11, SCK→GPIO12, SDO(MISO)→GPIO13
- LED→3V3 **only on the board already confirmed compatible by its working backlight test**
- T_IRQ, T_DO, T_DIN, T_CS, T_CLK disconnected (touch later)
- Do not connect any display input to 5V. Physically follow printed ESP32 GPIO labels: header pins are not sequential.

## Arduino IDE 2 steps
1. Close Plastid's USB connection, and close the Arduino Serial Monitor before uploading.
2. Pull the branch on PC:
   ```powershell
   cd $HOME\Plastid
   git pull origin setup/makerphone-lab
   ```
3. In Arduino IDE, choose **File > Open** and browse to:
   `C:\Users\quart\Plastid\plastid\firmware\Plastid_Keypad_TFT_Bench\Plastid_Keypad_TFT_Bench.ino`
4. Go to **Tools > Manage Libraries** (Library Manager). Install **Adafruit GFX Library** and **Adafruit ILI9341** by Adafruit. Accept dependency installation prompts.
5. Select **ESP32S3 Dev Module**, **USB CDC On Boot: Enabled**, **Flash Size: 16MB**, **PSRAM: OPI**, and the physically verified **Phone COM port**. Do NOT select the HappyJarz or Ozobot board and do not assume COM7 is permanent.
6. Click **✓ Verify** first. If the sketch compiles, click **→ Upload**. The sketch replaces currently installed keypad firmware on the Phone. No upload is performed automatically by Git pull.
7. TFT should show **PLASTID PHONE / DISPLAY ONLINE / 320 x 240**. Pressing the physical keypad adds its character to the on-screen key history. **This is only a local test pattern; PC app pixels are not yet mirrored to TFT.**
8. To use Plastid Lab, **close Arduino Serial Monitor** so the COM port is free. Start `plastid/START_PLASTID_PC.bat` in PowerShell, open `http://127.0.0.1:8765/plastid_lab.html` in Edge. After prior browser permission, Auto-connect can recognize this `Plastid` firmware when only one authorized port is visible. Verify 12 keys in app.

## Troubleshooting
- Screen lit but blank: check TFT CS/DC/RESET/MOSI/SCK wiring, cable orientation and actual controller type, then check serial boot messages. The driver assumes ILI9341, not confirmed by the PCB printing alone.
- Screen shows an image but rotated opposite direction: change `display.setRotation(1)` to `3` and re-upload. Both are landscape.
- Display works but keypad fails: check rows are **GPIO7, GPIO8, GPIO9, GPIO10**, physically nonconsecutive on this board.
- App cannot open USB: close Arduino Serial Monitor and any other program holding COM; verify board's new COM port after upload.
- If compile error mentions `Adafruit_ILI9341.h` or `Adafruit_GFX.h`, install those libraries through Arduino Library Manager, then Verify again.

**Current evidence (2026-12-27):** firmware v0.6 was compiled, uploaded and identified by an actual Phone ESP32-S3, with working local keypad and real TFT. The physical screen responded to PC-originated page-sync requests. The subsequent v0.7 theme functionality is committed but **not yet verified on the board**. GitHub edits do not install firmware automatically.

## Faster key response (firmware 0.3)

The initial TFT demo repainted all 76,800 pixels when any keypad button was pressed. On conservative 10MHz breadboard SPI that blocked keypad scanning and caused missed rapid presses. Firmware 0.3 prints key USB events first and updates only the last-key and key-history rectangles, leaving the rest of the screen unchanged. The keypad GPIOs, ILI9341 pins and SPI clock are unchanged. Pull the branch, reopen the **same** `Plastid_Keypad_TFT_Bench.ino` in Arduino IDE, **Verify**, then **Upload** to the verified Phone COM port. This is a firmware change: a Git pull or PC app restart alone will not change the screen. Unplugging/replugging the board does not erase firmware.

The 25ms software debounce is unchanged, and brief pauses may still be necessary for separate very short mechanical press/release cycles. This fix has not yet been compiled or tested on the physical TFT.


## Keypad instant only while Serial Monitor is open (firmware 0.4)

This symptom suggests native USB CDC/JTAG transmit calls can delay the loop when no desktop program is reading serial output, independent of the TFT redraw. Version 0.4 guards serial writes, skips them when the host is unavailable or TX space is insufficient, and configures the ESP32-S3 hardware CDC transmit timeout to zero. This preserves quick local keypad input and the physical display even with Serial Monitor closed, while still sending key events when a host has the port open. Verify on real hardware; no tests were run in the user's Arduino IDE remotely.

Pull the branch, reopen `Plastid_Keypad_TFT_Bench.ino`, compile (✓), upload (→) to the **verified Phone board**, then test with Serial Monitor **closed**. In the desktop app reconnect and test USB events; if the firmware refuses to identify, capture the Hello/status log because the nonblocking transmit gate may be too restrictive for that selected USB mode.


## Physical TFT integration with Plastid Lab (firmware 0.5)

The PC app now sends `{"op":"display.page","title":"HOME","line1":"...","line2":"...","line3":"...","line4":"..."}` over the **verified Plastid Phone USB serial port** after connection and when a page changes. It is a compact **text layout**, **not** a pixel-perfect canvas mirror; it does not change the simulator's editable screen styling. An explicit **Sync TFT** button appears immediately below the 320×240 preview. This first pass renders Home, Phone dialer, Messages, Contacts, Settings, and Diagnostics summaries on the actual ILI9341.

**Both sides must update.** Git pull downloads the changed PC app and `.ino` sketch, but the TFT won't understand the new commands until the updated sketch is compiled and uploaded to the **verified Phone ESP32-S3**. Open the serial-free Plastid Lab app in Edge after closing Arduino Serial Monitor. Only one program can use the COM port at once. The PC app's existing firmware verification continues to protect against connecting the wrong board.

Known limits: app's custom canvas themes/pixel sprites are **not mirrored**; physical touch and nav switches are not wired; when no USB host is connected the TFT starts in the local key-test display. If screen synchronization does not appear, first verify PC USB says connected, then click **Sync TFT** and inspect Logs for USB messages. If keypad remains slower with Serial Monitor closed, that performance issue is still **not resolved/verified** by this change.


## Live Visual UI Editor appearance sync (firmware 0.7)

The connected PC app now sends two compact messages, only when their content changes:
- `display.theme` with `bg` (TFT screen background), `fg` (screen text), `accent`, `scale` ("1" or "2"), and `contrast` ("0"/"1").
- `display.page` with the current page title and four lines of text.

The on-device firmware converts #RRGGBB to RGB565 and draws the UI in landscape. High contrast forces black background, white text, and yellow accent. The phone's font size is mapped to the Adafruit GFX bitmap font scale (1 below 18px, 2 at 18px+), **not** a true browser CSS font. Font-family selection, desktop app colors and panels, preview width and keypad button size remain PC-only. The screen is a physical text-layout view, **not** a pixel-for-pixel HTML Canvas mirror.

**Update both layers:** Pull `setup/makerphone-lab`, verify and upload `Plastid_Keypad_TFT_Bench.ino` v0.7 to the verified Plastid Phone ESP32-S3 with **USB CDC On Boot: Enabled**, Flash Size 16MB, OPI PSRAM. Do not upload to HappyJarz. Close Serial Monitor, start Plastid PC app, reconnect USB, then adjust Screen background, Screen text color, Accent color, Phone preview text size, or High contrast in Visual UI Editor. Changes should appear on the TFT automatically after ~250ms debounce. `Sync TFT` remains a manual retry. Firmware and live USB behavior have not been verified on the user's hardware in this commit.
