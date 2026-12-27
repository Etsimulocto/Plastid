#include <Arduino.h>
// Plastid Phone Rev 0: physical 3x4 keypad bench scanner.
// Only scans GPIO4..GPIO10. No display, modem, radio, or other device control.
// Keypad connector as continuity-mapped by Architect (rear-view orientation):
// contact 1=C1 GPIO4; 2=C2 GPIO5; 3=C3 GPIO6
// contact 4=R1 GPIO7; 5=R2 GPIO8; 6=R3 GPIO9; 7=R4 GPIO10
// contact 8=not connected (leave disconnected).
// Passive switch matrix: NO direct power or ground to keypad.
// This sketch REPLACES current firmware if uploaded; back up first.
static const uint8_t ROWS[4]={7,8,9,10};
static const uint8_t COLS[3]={4,5,6};
static const char KEYS[4][3]={{'1','2','3'},{'4','5','6'},{'7','8','9'},{'*','0','#'}};
static bool stable[4][3]={};
static bool candidate[4][3]={};
static uint32_t changedAt[4][3]={};
static uint32_t nextScan=0, nextStatus=0;
static char rx[256];
static size_t rxUsed=0;

void hello() {
  Serial.println("{\"type\":\"hello\",\"board\":\"esp32s3\",\"fw\":\"plastid-keypad-bench-0.1\",\"project\":\"Plastid\",\"protocol\":1}");
}
void status() {
  Serial.printf("{\"type\":\"status\",\"component\":\"keypad\",\"state\":\"ready\",\"uptime_ms\":%lu}\n",(unsigned long)millis());
}
void command(const char* s) {
  if(strstr(s,"\"hello\"")) hello();
  else if(strstr(s,"\"keypad.scan\"") || strstr(s,"\"diag.run\"")) {
    Serial.println("{\"type\":\"diag\",\"component\":\"keypad\",\"state\":\"pass\",\"detail\":\"scanner running; press keys for electrical verification\"}");
  } else if(strstr(s,"\"status\"")) status();
  else Serial.println("{\"type\":\"error\",\"code\":\"unsupported\"}");
}
void readHost() {
  while(Serial.available()) {
    char c=(char)Serial.read();
    if(c=='\n'){rx[rxUsed]=0;if(rxUsed)command(rx);rxUsed=0;}
    else if(c!='\r'){if(rxUsed<sizeof(rx)-1)rx[rxUsed++]=c;else rxUsed=0;}
  }
}
void scanKeypad() {
  bool sampled[4][3]={};
  // Only one row is driven LOW at a time. Others are high-impedance
  // INPUT_PULLUP to avoid shorting GPIO outputs during multi-key presses.
  for(uint8_t r=0;r<4;r++) {
    pinMode(ROWS[r],OUTPUT);
    digitalWrite(ROWS[r],LOW);
    delayMicroseconds(75);
    for(uint8_t c=0;c<3;c++)sampled[r][c]=(digitalRead(COLS[c])==LOW);
    pinMode(ROWS[r],INPUT_PULLUP);
  }
  uint32_t now=millis();
  for(uint8_t r=0;r<4;r++)for(uint8_t c=0;c<3;c++) {
    bool value=sampled[r][c];
    if(value!=candidate[r][c]) {candidate[r][c]=value;changedAt[r][c]=now;}
    if(value!=stable[r][c] && (uint32_t)(now-changedAt[r][c])>=25) {
      stable[r][c]=value;
      // Report press edges only. Key combinations can produce ghost keys
      // on diode-less matrix hardware; test one key at a time on this bench.
      if(value)Serial.printf("{\"type\":\"button\",\"control\":\"keypad\",\"key\":\"%c\",\"action\":\"press\"}\n",KEYS[r][c]);
    }
  }
}
void setup() {
  Serial.begin(115200);
  for(uint8_t c=0;c<3;c++)pinMode(COLS[c],INPUT_PULLUP);
  for(uint8_t r=0;r<4;r++)pinMode(ROWS[r],INPUT_PULLUP);
  delay(350);
  hello();status();
}
void loop() {
  readHost();
  uint32_t now=millis();
  if((int32_t)(now-nextScan)>=0){nextScan=now+5;scanKeypad();}
  if((int32_t)(now-nextStatus)>=0){nextStatus=now+10000;status();}
}
