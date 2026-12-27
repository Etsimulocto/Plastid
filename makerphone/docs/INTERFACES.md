# Interface and protocol baseline

## Host / handset serial (SIMULATED PROTOCOL CONTRACT)

MakerPhone Lab 0.1.0 proposes **115200 baud, newline-delimited JSON**. The current application can request a Web Serial connection in Chromium/Edge; firmware implementation is not yet demonstrated. These messages are *examples from the simulator*, not a verified on-device protocol.

Host → device:

```json
{"op":"hello","app":"MakerPhone Lab","version":"0.1.0"}
{"op":"diag.run","id":"..."}
{"op":"input","control":"keypad","key":"2"}
{"op":"input","control":"stickL","key":"up"}
{"op":"display.test"}
{"op":"modem.status"}
```

Device → host:

```json
{"type":"hello","board":"esp32s3","fw":"0.1.0"}
{"type":"status","component":"modem","state":"ready"}
{"type":"diag","component":"display","state":"pass","detail":"..."}
{"type":"log","level":"INFO","message":"..."}
{"type":"button","control":"keypad","key":"2"}
```

**Pending**: formal schema/version negotiation, request/response IDs, maximum frame size, errors/timeouts, reconnect, transport safety and firmware-side test fixtures.

## Physical interfaces (UNVERIFIED)

| Interface | Target / candidate | Status |
| --- | --- | --- |
| Display | SPI 2.4-inch TFT | controller, voltage and pins TBD |
| Keypad | 3×4 matrix | connector and GPIO assignment TBD |
| Left analog joystick | Y axis = volume up/down; X axis = cycle directly through top-level Phone screens (previous/next) without opening Settings; push switch = answer incoming / hang up active call / open dialer while idle | Controller GPIO/ADC and switch levels TBD; debouncing and long-press protection required |
| Right analog joystick | X/Y axes = four-direction menu navigation; push switch = confirm/OK | Controller GPIO/ADC and switch levels TBD; center dead zone and hysteresis required |
| Cellular | separate LTE modem via suitable link | model, AT interface, voltage, SIM and antenna TBD |
| Bob | separate audio module requirement | wiring/interface and placement TBD |
| USB-C | service/firmware and host diagnostic access | topology TBD |
| Dock | four magnetic contacts | **no pin assignment yet**; electrical safety before use |
| microSD | base archive | capacity, file format and recovery protocol TBD |

**Safety**: no suggested wiring or dock pinout should be interpreted as tested. Do not connect a LiPo, modem supply or magnetic power contacts from this document alone.

## Rev 0 control mapping — user-approved concept (2026-12-26)

**The large ESP32-S3 development board is the Phone controller.** The full-size analog joysticks are **temporary bench parts**, not final mechanical choices. Left joystick **up/down = volume +/−**, **left/right = previous/next top-level Phone screen without entering a Settings menu**, and **click = context-aware Answer (incoming), Hang Up (active), or Dialer (idle)**. Recommend **hold-to-hang-up** to avoid dropped calls; exact duration to be tested. Left/right screen switching operates at the top level and preserves the current menu selection when practical; an active call screen must remain reachable with one movement or via short click context, and incoming-call prompts must take priority. Right joystick **up/down/left/right = menu navigation; click = OK**. A separate pair of physical answer/end buttons is not needed for the first test plate. This is only a design mapping; **the firmware and physical operation have not been implemented or verified**. Joystick modules may use 3.3V supply; confirm actual board labels and joystick output voltage before connecting ESP32 GPIO.
