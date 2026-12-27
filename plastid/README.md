# Plastid — Pi app, full simulator and device workspaces

**Current name: Plastid.** The product consists of Phone + Pod + Base. See [root README](../README.md) and [architecture/status](ARCHITECTURE.md).

## Existing Pi hardware verification

The connected ESP32-S3 development board has **16 MB flash, 8 MB PSRAM**; firmware v0.1.0 provides a tested USB JSON identity handshake on `/dev/ttyACM0` at 115200 baud. Its older project identity is tolerated for migration; it does not make the board a finished phone or prove any cellular/audio/docking features. Preserve the original flash backup on the Pi.

## Pull updates

```bash
cd ~/Plastid
git pull origin setup/makerphone-lab
```

The **full Plastid browser app** is now committed as `plastid_lab.html` on this branch. Do not confuse it with the smaller `pi_bench.py`, which is only a bench/diagnostics interface.

### Full app with optional visual UI editor and Base/Pod studio

With the full app in the repository, on the Raspberry Pi:

```bash
cd ~/Plastid
python3 plastid/install_ui_editor.py
python3 plastid/install_base_pod.py
python3 plastid/pi_bridge_server.py --port /dev/ttyACM0
```

Open **http://127.0.0.1:8765** locally. Refresh with Ctrl+Shift+R after integration. Stop other processes occupying the same port/serial device before starting the bridge.

The historical `restore_full_app.py` is a **legacy recovery helper** for older local copies. The source is now committed. **Do not run restore over a newer locally customized Pi HTML** unless you intend to replace that app version and have made a backup. Historical command for reference:

```bash
python3 plastid/restore_full_app.py
```

**Base & Pod studio** (`base_pod_studio.js` + `install_base_pod.py`) adds simulated docking states, a 128×64 Pod concept screen, button actions, simulated call state, routing selections and demo diagnostics/backups. **It does not charge devices, place calls, route real audio, transfer data or connect hardware.** The installer makes a backup of the HTML before changing it. Editor customization uses browser-local state, not physical display firmware.

### Minimal serial bench (alternative)

```bash
sudo apt install python3-serial git
cd ~/Plastid
python3 plastid/pi_bench.py --port /dev/ttyACM0
```

This separate bench supplies firmware identity, status and diagnostics plus *simulated* handset menus. It is **not** the full app and should never overwrite/replace the full app.

## Design principles

- Base controls docked Phone and Pod; undocked behavior follows user-configured alerts.
- Phone owns cellular calls and modem; Pod is a remote microphone/speaker and notification endpoint.
- Base is the preferred place for editing contacts/messages, diagnostics, large-screen maps and numbered written directions.
- Offline maps, Phone tethering, Bluetooth voice, battery/solar power, physical docks and robust backups are **proposed**, not verified.

**Security:** keep Pi app bound to localhost `127.0.0.1` until authentication and network security are engineered. Do not put API keys or personal contacts in this repository.

## Raspberry Pi desktop icon and one-click launcher

A spiral-themed Plastid launcher icon (SVG recreation of the approved design) and desktop/menu shortcut are provided in `plastid/`.

```bash
cd ~/Plastid
git pull origin setup/makerphone-lab
python3 plastid/install_desktop.py
```

This installs **Plastid.desktop** to `~/Desktop` and the app menu, installs `~/.local/share/icons/plastid.svg`, and creates `~/.local/bin/plastid-launch`. Double-click **Plastid**; on some Pi desktops select **Allow Launching** on first use. If the existing full app is running, the launcher opens it in the browser; otherwise it tries to start `plastid/pi_bridge_server.py --port /dev/ttyACM0` and then opens `http://127.0.0.1:8765`. It **does not replace the full HTML app or flash firmware**. The bridge must already be installed for the app to launch.

Troubleshooting: `~/.local/state/plastid/launcher.log`. The SVG is a vector adaptation intended for small Linux desktop icons, not pixel-identical to the generated artwork.

## Windows PC — full Plastid Lab, no Raspberry Pi required

The `plastid_lab.html` browser app, UI editor, and Base/Pod simulation scripts are **committed** to this branch. On a Windows PC with Python 3 and Git:

```powershell
cd $HOME
git clone --branch setup/makerphone-lab --single-branch https://github.com/Etsimulocto/Plastid.git Plastid
cd .\Plastid
.\plastid\START_PLASTID_PC.bat
```

If the repository already exists, use `cd $HOME\Plastid; git pull origin setup/makerphone-lab` instead of cloning.

The launcher starts a local-only HTTP server and opens **http://127.0.0.1:8765/plastid_lab.html** in the default browser. **Use Microsoft Edge or Chrome**: the app's **Connect USB** button uses browser Web Serial, with a manual port chooser. There is **no Pi serial bridge**, no pip requirements, and **no flash operation**. Browser-side Auto-connect can retry a **previously authorized single** serial port after checking the Plastid firmware identity; it cannot grant permission automatically.

**Protect other devices:** The user's HappyJarz stand may also show up with Espressif USB VID:PID `303A:1001`; identical IDs do not distinguish devices. Windows was last observed with **COM5 = 4 MB flash / 2 MB PSRAM** and **COM7 = 16 MB flash / 8 MB PSRAM** (read-only esptool reports). These assignments are not permanent and do not prove the purpose of each connected device. Identify your Plastid board before connecting in Web Serial, or temporarily unplug unrelated ESP32 devices. Do not send Plastid commands to a HappyJarz stand.

**Important limitations:** Phone keypad input and TFT text-page sync are **physically bench-tested** on the Windows-connected ESP32-S3 Phone, but many app features, Base/Pod functionality, both 5-way navigation controls and all calls/audio are still **simulated**. The ESP32 firmware provides the real keypad and SPI TFT drivers; the browser sends JSON commands. No actual Android calling, Bluetooth voice, SIM/modem, or final-product power/docking has been implemented.

If port 8765 is already being used by an SSH tunnel or another server, stop that process, or run:

```powershell
python plastid\launch_plastid_pc.py --port 8766
```

Pi and Windows now share the same **source interface** on this branch; they use different USB transports (Pi local bridge versus Windows Edge Web Serial) until a unified transport chooser is implemented.

### Built-in GUI editing and joystick control simulation (2026-12-26)

The full PC lab includes both the existing **Visual UI editor** (fonts, colors, text size, keypad sizing, contrast and preview width) and the new **Screen & Controls Editor** in `screen_editor.js`. This adds a user-customizable top-level Phone screen carousel, per-screen display names, visibility toggles, move-up/down order, live preview, layout JSON export/import and reset. The screen layout is saved **locally in the browser** under `plastid-screen-layout-v2`, separately from contacts/messages and the appearance theme. The Home screen cannot be removed.

**LEFT joystick:** left/right cycle the enabled screens directly (no menu required); up/down change preview volume in 5% steps; click contextually opens Dialer, answers a simulated incoming call or requests a second click to end a simulated active call. **RIGHT joystick:** up/down moves menu focus; left/right changes a highlighted quick setting (brightness, text size, ringtone or volume); click chooses/open the highlighted item. Built-in quick screens are **Display** and **Sound**, and can be reordered or hidden. Some other screens open the existing PC app panes. Incoming calls and audio controls in this stage are **simulation only**; no real telephone, OS volume or display-backlight control occurs.

Keyboard test shortcuts (with focus outside an input): `I J K L` = LEFT joystick, arrow keys = RIGHT joystick, `C` = LEFT click, Enter = RIGHT click, Escape = back. The two virtual phone buttons in the legacy simulator remain bench UI controls; Rev 0 physical Plate needs no separate Call/End buttons.

**Hardware input caveat:** Real joystick motion, panel brightness, OS/audio volume, and Android dialing are not yet wired into firmware or phone services. This update changes browser UI behavior only. Never confuse a connected HappyJarz ESP32 with the Plastid controller.

Windows update:

```powershell
cd $HOME\Plastid
git pull origin setup/makerphone-lab
.\plastid\START_PLASTID_PC.bat
```

Pi source update (if a Pi checkout exists):

```bash
cd ~/Plastid
git pull origin setup/makerphone-lab
```

**Pi warning:** this committed HTML is currently built around browser Web Serial on Windows, whereas the older Pi installer used a local Python serial bridge. The two transports are not yet unified; backing up a customized Pi app and testing its original launch method is required before replacing that Pi runtime. Do not run restore/install scripts merely to update the docs.

### Pinout & Wiring Lab — added 2026-12-26

Open **Pinout & Wiring** in the full Plastid app's tab bar. The new `plastid/wiring_lab.js` adds a per-signal planning register for the large ESP32-S3-WROOM-1 Phone controller, the 2.4-inch SPI TFT + SD, 3×4 phone keypad, two analog sticks and an optional eight-channel breakout. Each signal has an initially **blank/unassigned GPIO**, wire-color entry, physical test status (Planned/Wired/Tested), and notes. Separate per-device power/ground records and assembly notes are editable.

The app checks duplicate GPIO assignments, joystick axes on non-ADC GPIOs, native USB GPIO19/20, boot strapping GPIO0/45/46, octal-PSRAM GPIO35/36/37, onboard LED GPIO48 and potential UART 43/44. These are **heuristic warnings only**, not validated wiring instructions. TFT module controller, header orientation and voltage/power requirements are **unverified**. Verify on bench before connecting. SPI sharing may legitimately require an intentional duplicate GPIO and will still be flagged until reviewed.

Plans auto-save to this browser's localStorage under `plastid-wiring-plan-v1`. **Export JSON** makes a portable backup; **Export CSV** produces the signal list; **Import JSON** restores an existing plan. This workspace never accesses USB, flashes firmware, tests physical continuity, or changes the GPIO allocation in ESP32 firmware.

From Windows PowerShell, update and start:

```powershell
cd $HOME\Plastid
git pull origin setup/makerphone-lab
.\plastid\START_PLASTID_PC.bat
```


### Live 3×4 keypad text entry (2026-12-27)

The PC app now supports **old-phone multi-tap** text composition through both the physical ESP32-S3 USB keypad and the simulated keypad. No new firmware upload is needed beyond the already-tested `Plastid_Keypad_Bench` sketch. Open **Messages** → **Start keypad typing**. The incoming hardware key events feed the same handler as mouse clicks on the virtual keypad. While text mode is active, keypresses edit the **Compose test message** textarea rather than navigating to the Phone dialer. In the default abc mode, tap `2` once/twice/three times for a/b/c; pause about one second to accept a letter, or press another key. `7` and `9` have four letters. `0` inserts a space; `1` and `*` cycle punctuation; `#` switches abc → ABC → 123. Use **⌫ Delete** to erase characters and **Finish typing** to return the physical keypad to dialing mode. Incoming USB hardware events are not echoed back to the board. **Save draft** is local only; it never sends an SMS.

If another program holds the serial port, **close Arduino IDE's Serial Monitor before connecting Plastid Lab**. This update is browser-side and does not need an Arduino upload. The current firmware reports key-press edges only, so multi-tap relies on separate quick presses rather than holding down a button.


### Automatic authorized Phone connection (2026-12-27)

On Windows Edge/Chrome, **Auto-connect Phone** is enabled by default. After the user has granted Web Serial access through **Connect USB** at least once, Plastid attempts to connect on page launch or when a device is plugged in, **only if exactly one previously authorized serial port is available**. The app probes that serial port with the read-only `hello` command, waits for `board=esp32s3`, `project=Plastid`, and a `plastid-` firmware identifier, and only then marks the Phone online. If verification fails, it closes the port and leaves the app in simulation mode. When more than one previously authorized serial port is visible, the app **will not guess**, since HappyJarz or other ESP32 devices may share USB IDs; click **Connect USB** and select the verified Phone manually. Browsers cannot silently grant access to a new USB device: one initial permission click is required. Manual Disconnect pauses automatic reconnection until the user reconnects or toggles the Auto-connect control. The checkbox preference is browser-local and survives reloads.

Close Arduino IDE's Serial Monitor before using Plastid because it can occupy the COM port. **No firmware change is needed** beyond the working Plastid keypad sketch.


### Windows hardware milestone and live TFT workflow — 2026-12-27

**Bench verified:** large Phone ESP32-S3 N16R8, 3×4 physical keypad, 2.4-inch ILI9341-compatible SPI TFT at **320×240 landscape**, display backlight, boot text, fast keypad reaction with **Serial Monitor closed**, and v0.6 JSON `hello` reply under Arduino Serial Monitor. The PC app was observed sending content to the physical TFT through **Sync TFT**; initial question marks were traced to an incorrect browser text-cleanup regex and fixed. The user subsequently requested automatic screen changes; app-side debounce + deduplicated USB page updates were committed. **Do not confuse a browser simulation click or “simulation checks complete” with a hardware diagnostic pass.**

**Important distinction:** the physical screen displays concise **page title and four text lines** provided by the PC. It does **not** mirror the entire Canvas pixel-for-pixel. The Visual UI Editor now prepares `display.theme` messages for screen background/text/accent colors, high contrast and two bitmap text scales. These **require firmware v0.7 and are not yet physically verified**; the last confirmed running version was v0.6. Browser-only settings include CSS font family, app/panel styling, preview width and keypad button sizing.

**Daily PC launch**, using PowerShell (do not run Git clone on an existing checkout):

```powershell
cd $HOME\Plastid
git pull origin setup/makerphone-lab
.\plastid\START_PLASTID_PC.bat
```

Keep the local server terminal open; browse to **http://127.0.0.1:8765/plastid_lab.html** in Edge and refresh with Ctrl+Shift+R after changes. If Edge says `ERR_CONNECTION_REFUSED`, start the local server; that error means the page could not reach the HTTP server, not that the TFT or ESP32 is necessarily broken. Close Arduino Serial Monitor before **Connect USB** so only one program owns the COM port. Check the USB status switches from **SIMULATION MODE/OFFLINE** to **PLASTID PHONE CONNECTED** before treating physical input or TFT tests as verified. If multiple serial devices are authorized, choose the correctly identified Phone manually—never guess based on COM number alone.

**Physical wiring used:** keypad columns C1–C3 → GPIO4,5,6 and rows R1–R4 → GPIO7,8,9,10 (the GPIO labels on the ESP32 header are **not in a sequential physical order**). TFT: MOSI GPIO11, SCK GPIO12, MISO GPIO13, CS GPIO14, DC GPIO15, RESET GPIO16; VCC/GND and confirmed module LED backlight to appropriate 3.3V/GND. TFT touchscreen pins are not yet wired. See [TFT/keypad firmware README](firmware/Plastid_Keypad_TFT_Bench/README.md) for detailed pin descriptions and safe flashing.

**Firmware flashing currently uses Arduino IDE**, not a Plastid app button. For the large N16R8 Phone choose ESP32S3 Dev Module, USB CDC On Boot **Enabled**, Flash Size **16MB**, PSRAM **OPI**, and confirm the real Phone port. Install Adafruit GFX Library and Adafruit ILI9341. Git pull **does not** flash the board. Arduino sketchbook/libraries should stay outside protected OneDrive locations if library installation is denied. A one-click verified firmware uploader (Arduino CLI / prebuilt binaries with board identity safeguards) is a **future task**, not yet available.

**Outstanding hardware and software tests:** compile and upload v0.7 with the saved Arduino settings, test theme adjustments on the real display, reconfirm automatic page sync and multi-tap USB input, inspect PC/firmware failures separately. No cellular modem, Bluetooth audio, haptic feedback, battery/charging or SD card integration is confirmed.


### Pinout & Wiring tab: actual Phone bench map (December 27, 2026)

The app's `wiring_lab.js` now documents the actual 14-position TFT header in its photographed order, verified SPI assignments (MOSI 11, SCK 12, MISO 13, CS 14, DC 15, RESET 16), backlight LED and VCC on the **tested module's** 3.3V supply, and all 7 tested 3×4 keypad GPIOs (4–10). Existing browser wiring notes, colors and nonblank assignments are preserved; only previously blank verified signal assignments are populated. A **Restore verified TFT + keypad GPIO map** button updates the app's planning records after checking potential conflicts; it never touches device firmware.

Touch input has its own unassigned `T_IRQ/T_DO/T_DIN/T_CS/T_CLK` rows for the planned **December 28** test. Both mini-joystick sections stay unassigned until the modules expected **December 30** have been inspected; do not guess their pins or analog/digital interface. Actual touch and joysticks are not yet verified. Saved plans use browser localStorage; export JSON before moving browsers or clearing data.
