# Plastid Phone — physical keypad first test

**Status:** Source committed, not yet compiled/flashed or proven on the user's hardware.
This is an isolated bench sketch for the **large ESP32-S3-WROOM-1 N16R8 Phone board** only.
Do not use the separate HappyJarz ESP32 board. Ports (such as COM7) can change.

## Wiring (continuity-mapped keypad contacts)
| Keypad contact | Signal | ESP32-S3 GPIO |
|---|---|---|
|1|Column 1|4|
|2|Column 2|5|
|3|Column 3|6|
|4|Row 1|7|
|5|Row 2|8|
|6|Row 3|9|
|7|Row 4|10|
|8|Likely unused|Leave unconnected|

The connector numbering is **the orientation used during the multimeter test, from the back left-to-right**. Verify the orientation again on the real assembly. Matrix is passive; **do not connect keypad to 3V3, 5V or GND**. Leave TFT and joystick wiring disconnected for this first test. Power the ESP32 through USB only.

## Upload manually with Arduino IDE
1. Ensure the intended **Phone** board is identified; unplug other ESP32s if necessary.
2. Back up its existing firmware if important before uploading. Uploading this replaces the existing sketch.
3. Use Arduino IDE with Espressif **esp32** boards installed, and select **ESP32S3 Dev Module** (only if it matches your board).
4. Open `plastid/firmware/Plastid_Keypad_Bench/Plastid_Keypad_Bench.ino`.
5. Select the **Phone's** COM port. Enable **USB CDC On Boot** if using native USB serial (the PC app expects this). For N16R8 board configure Flash Size 16MB and PSRAM OPI if appropriate for the actual verified hardware.
6. Upload. If the native USB port changes after reset, select the **new** COM port in Edge's chooser.
7. Close Arduino IDE's Serial Monitor before connecting the browser; only one application can hold the COM port.

## Test through Plastid PC
```powershell
cd $HOME\Plastid
git pull origin setup/makerphone-lab
.\plastid\START_PLASTID_PC.bat
```

Open `http://127.0.0.1:8765/plastid_lab.html` in Edge, refresh hard (Ctrl+Shift+R), click **Connect USB**, then manually select the verified **Phone** serial port (not HappyJarz). Firmware sends `{"type":"button","control":"keypad","key":"5","action":"press"}` when you press 5. The physical-key label under the virtual keypad updates, the matching key flashes briefly, and the Phone dial input receives 5. Check **Logs** to see `KEYPAD HARDWARE` events. The PC simulator does **not** place a real call or communicate with a phone network.

Press keys **one at a time** (matrix has no diodes; multiple simultaneous keys may ghost). Debounce is ~25ms. The app does not re-send physical key events to the board, preventing USB feedback loops.

If no events: verify USB CDC On Boot, USB port and data cable, GPIO labels versus physical position, keypad orientation, and correct board COM port; check Arduino Serial Monitor at 115200 with browser disconnected. Do not flash another ESP32 to diagnose the problem.
