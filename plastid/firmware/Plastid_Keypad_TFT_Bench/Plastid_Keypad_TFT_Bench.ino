/*
 * PLASTID PHONE — Rev 0 Keypad + ILI9341 landscape TFT bench sketch
 *
 * Purpose: keep the previously tested 3x4 keypad and ADD a simple TFT
 * display check (320x240 landscape). No modem, audio, SD, or touchscreen.
 *
 * Hardware: LARGE ESP32-S3 N16R8 PHONE board only. NOT HappyJarz.
 * Uploading this sketch replaces the currently running keypad sketch.
 * The original Plastid_Keypad_Bench sketch remains in its own folder.
 *
 * Passive keypad (no keypad power/GND):
 *   C1=GPIO4, C2=GPIO5, C3=GPIO6
 *   R1=GPIO7, R2=GPIO8, R3=GPIO9, R4=GPIO10
 *   keypad contact 8 = leave disconnected
 *
 * TFT pins (the separate display's printed labels):
 *   VCC -> 3V3 (verify actual display power requirements first)
 *   GND -> GND
 *   CS  -> GPIO14
 *   RESET -> GPIO16
 *   DC -> GPIO15
 *   SDI(MOSI) -> GPIO11
 *   SCK -> GPIO12
 *   SDO(MISO) -> GPIO13
 *   LED -> 3V3 (only for the confirmed matching module/backlight circuit)
 *   T_IRQ, T_DO, T_DIN, T_CS, T_CLK -> disconnected for first test
 *
 * Arduino Library Manager:
 *   "Adafruit GFX Library"
 *   "Adafruit ILI9341"
 *   Install requested dependencies when prompted.
 * Board: ESP32S3 Dev Module, USB CDC On Boot: Enabled.
 */

#include <Arduino.h>
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ILI9341.h>

static constexpr uint8_t TFT_SCK=12;
static constexpr uint8_t TFT_MISO=13;
static constexpr uint8_t TFT_MOSI=11;
static constexpr uint8_t TFT_CS=14;
static constexpr uint8_t TFT_DC=15;
static constexpr uint8_t TFT_RESET=16;

Adafruit_ILI9341 display(TFT_CS,TFT_DC,TFT_RESET);

static const uint8_t ROWS[4]={7,8,9,10};
static const uint8_t COLS[3]={4,5,6};
static const char KEYS[4][3]={
  {'1','2','3'},
  {'4','5','6'},
  {'7','8','9'},
  {'*','0','#'}
};
static bool stable[4][3]={};
static bool candidate[4][3]={};
static uint32_t changedAt[4][3]={};
static uint32_t nextScan=0, nextStatus=0;
static char rx[256];
static size_t rxUsed=0;
static char history[23]="";
static uint8_t historyLength=0;
static char lastKey='-';
static bool displayDirty=false;
static bool remotePage=false;
static char pageTitle[28]="HOME";
static char pageLines[4][44]={{0}};
static char remoteDial[36]="";
// Runtime theme colors use RGB565, matching Adafruit ILI9341 pixels.
static uint16_t themeBg=ILI9341_NAVY;
static uint16_t themeFg=ILI9341_WHITE;
static uint16_t themeAccent=ILI9341_CYAN;
static uint8_t themeScale=1;
static bool themeHighContrast=false;

// JSON string fields are intentionally limited to printable ASCII for this
// small bench protocol. The PC normalizes Unicode before sending.
bool readTextField(const char* src,const char* key,char* dest,size_t cap){
  char token[32];
  snprintf(token,sizeof(token),"\"%s\"",key);
  const char* p=strstr(src,token);
  if(!p) return false;
  p+=strlen(token);
  while(*p==' '||*p=='\t')++p;
  if(*p++!=':')return false;
  while(*p==' '||*p=='\t')++p;
  if(*p++!='"')return false;
  size_t n=0;
  while(*p && *p!='"'){
    char c=*p++;
    if(c=='\\' && *p){
      c=*p++;
      if(c=='n'||c=='r'||c=='t')c=' ';
    }
    if(c>=32 && c<=126 && n+1<cap)dest[n++]=c;
  }
  dest[n]='\0';
  return true;
}
uint16_t parseRgb565(const char* rgb,uint16_t fallback){
  if(strlen(rgb)!=7||rgb[0]!='#')return fallback;
  uint32_t value=0;
  for(uint8_t i=1;i<7;i++){
    const char c=rgb[i];
    const uint8_t digit=(c>='0'&&c<='9')?c-'0':((c|32)>='a'&&(c|32)<='f')?(c|32)-'a'+10:255;
    if(digit>15)return fallback;
    value=(value<<4)|digit;
  }
  return display.color565((value>>16)&255,(value>>8)&255,value&255);
}
void paintRemote(); // Explicit forward declaration for Arduino/C++ toolchains.
void themeContent(const char* data){
  char value[16];
  if(readTextField(data,"bg",value,sizeof(value)))themeBg=parseRgb565(value,themeBg);
  if(readTextField(data,"fg",value,sizeof(value)))themeFg=parseRgb565(value,themeFg);
  if(readTextField(data,"accent",value,sizeof(value)))themeAccent=parseRgb565(value,themeAccent);
  if(readTextField(data,"scale",value,sizeof(value))){
    const int n=atoi(value);
    if(n>=1&&n<=2)themeScale=(uint8_t)n;
  }
  if(readTextField(data,"contrast",value,sizeof(value)))themeHighContrast=(value[0]=='1');
  if(themeHighContrast){
    themeBg=ILI9341_BLACK;
    themeFg=ILI9341_WHITE;
    themeAccent=ILI9341_YELLOW;
  }
  if(remotePage)paintRemote();
}
void paintRemote(){
  display.fillScreen(themeBg);
  display.fillRect(0,0,320,32,themeAccent);
  display.setTextWrap(false);
  display.setTextColor(themeFg);
  display.setTextSize(2);
  display.setCursor(12,8);
  display.print("PLASTID");
  display.setTextSize(1);
  display.setCursor(204,13);
  display.print("USB / LIVE");
  display.drawFastHLine(9,48,302,themeAccent);
  display.setTextColor(themeFg);
  display.setTextSize(2);
  display.setCursor(11,58);
  display.print(pageTitle);
  display.setTextSize(themeScale);
  const uint8_t maxChars=(themeScale==2)?26:43;
  for(uint8_t i=0;i<4;i++){
    display.setCursor(12,98+i*27);
    for(uint8_t j=0;j<maxChars&&pageLines[i][j];j++)display.print(pageLines[i][j]);
  }
  display.drawFastHLine(9,217,302,themeAccent);
  display.setTextColor(themeFg);
  display.setTextSize(1);
  display.setCursor(12,227);
  display.print("320x240 LANDSCAPE");
}
void remoteContent(const char* data){
  readTextField(data,"title",pageTitle,sizeof(pageTitle));
  for(uint8_t i=0;i<4;i++){
    char field[8];
    snprintf(field,sizeof(field),"line%d",(int)i+1);
    pageLines[i][0]='\0';
    readTextField(data,field,pageLines[i],sizeof(pageLines[i]));
  }
  remotePage=true;
  paintRemote();
}

void paint() {
  // These graphics are local demo content, not yet a remote PC screen mirror.
  display.fillScreen(ILI9341_NAVY);
  display.fillRect(0,0,320,34,ILI9341_DARKCYAN);
  display.setTextWrap(false);
  display.setTextColor(ILI9341_WHITE);
  display.setTextSize(2);
  display.setCursor(12,9);
  display.print("PLASTID PHONE");
  display.drawRoundRect(9,45,302,185,9,ILI9341_CYAN);
  display.setTextSize(2);
  display.setTextColor(ILI9341_YELLOW);
  display.setCursor(19,60);
  display.print("DISPLAY ONLINE");
  display.setTextSize(1);
  display.setTextColor(ILI9341_GREEN);
  display.setCursor(19,93);
  display.print("320 x 240 / LANDSCAPE");
  display.setTextSize(2);
  display.setTextColor(ILI9341_WHITE);
  display.setCursor(19,119);
  display.print("LAST KEY: ");
  display.print(lastKey);
  display.drawFastHLine(19,148,280,ILI9341_DARKCYAN);
  display.setTextSize(2);
  display.setTextColor(ILI9341_CYAN);
  display.setCursor(19,163);
  display.print(history);
  display.setTextColor(ILI9341_WHITE);
  display.setTextSize(1);
  display.setCursor(19,208);
  display.print("USB keypad events -> Plastid Lab");
}

// Update just the variable text fields, not the full 320x240 framebuffer.
void paintDynamic() {
  display.fillRect(139,117,32,21,ILI9341_NAVY);
  display.setTextWrap(false);
  display.setTextColor(ILI9341_WHITE);
  display.setTextSize(2);
  display.setCursor(139,119);
  display.print(lastKey);
  display.fillRect(18,161,283,22,ILI9341_NAVY);
  display.setTextColor(ILI9341_CYAN);
  display.setTextSize(2);
  display.setCursor(19,163);
  display.print(history);
}

// Never let USB CDC serial output stall local keypad and display operation.
// Serial may be absent or its transmit buffer full when no PC app is listening.
// In that case, discard telemetry; the keypad still works offline.
// Small non-blocking serial queue. A complete hello JSON line is longer than
// one USB CDC TX packet; requiring one packet of free space dropped it forever.
// Keep the UI/keypad fast even if no PC has opened the serial port.
static constexpr size_t TX_CAPACITY=768;
static char txQueue[TX_CAPACITY];
static size_t txHead=0,txTail=0,txCount=0;
void drainTx(){
  if(!Serial){txHead=txTail=txCount=0;return;}
  int room=Serial.availableForWrite();
  while(room>0 && txCount){
    const size_t contiguous=TX_CAPACITY-txTail;
    size_t n=min((size_t)room,min(contiguous,txCount));
    size_t written=Serial.write((const uint8_t*)&txQueue[txTail],n);
    if(!written)break;
    txTail=(txTail+written)%TX_CAPACITY;
    txCount-=written;
    room-=(int)written;
  }
}
void emitIfReady(const char* message) {
  if(!Serial) return;
  drainTx();
  const size_t length=strlen(message);
  if(length>TX_CAPACITY-txCount)return; // Drop entire event, never partial JSON.
  for(size_t i=0;i<length;i++){
    txQueue[txHead]=message[i];
    txHead=(txHead+1)%TX_CAPACITY;
  }
  txCount+=length;
  drainTx();
}

void onPress(char key) {
  lastKey=key;
  if(historyLength>=22) {
    memmove(history,history+1,historyLength-1);
    --historyLength;
  }
  history[historyLength++]=key;
  history[historyLength]='\0';
  displayDirty=!remotePage;
  // On the remotely controlled page, keypresses go to the host, which decides
  // which screen to show. The local TFT remains usable when USB is closed.
  if(remotePage && !Serial){remotePage=false;paint();}
  char message[110];
  snprintf(message,sizeof(message),"{\"type\":\"button\",\"control\":\"keypad\",\"key\":\"%c\",\"action\":\"press\"}\n",key);
  emitIfReady(message);
}

void hello() {
  emitIfReady("{\"type\":\"hello\",\"board\":\"esp32s3\",\"fw\":\"plastid-keypad-tft-bench-0.7\",\"project\":\"Plastid\",\"protocol\":1}\n");
}
void status() {
  char message[124];
  snprintf(message,sizeof(message),"{\"type\":\"status\",\"component\":\"keypad\",\"state\":\"ready\",\"uptime_ms\":%lu}\n",(unsigned long)millis());
  emitIfReady(message);
}
void command(const char* s) {
  if(strstr(s,"\"hello\"")) hello();
  else if(strstr(s,"\"display.theme\"")) {
    themeContent(s);
    emitIfReady("{\"type\":\"display\",\"component\":\"theme\",\"state\":\"updated\"}\n");
  }else if(strstr(s,"\"display.page\"")) {
    remoteContent(s);
    emitIfReady("{\"type\":\"display\",\"component\":\"display\",\"state\":\"updated\"}\n");
  }else if(strstr(s,"\"display.test\"")) {
    paint();
    emitIfReady("{\"type\":\"diag\",\"component\":\"display\",\"state\":\"pass\",\"detail\":\"test pattern command submitted to display (not optical verification)\"}\n");
  }else if(strstr(s,"\"keypad.scan\"")||strstr(s,"\"diag.run\"")) {
    emitIfReady("{\"type\":\"diag\",\"component\":\"keypad\",\"state\":\"pass\",\"detail\":\"scanner running; keypresses must be tested physically\"}\n");
  }else if(strstr(s,"\"status\"")) status();
  else emitIfReady("{\"type\":\"error\",\"code\":\"unsupported\"}\n");
}
void readHost() {
  while(Serial.available()) {
    const char c=(char)Serial.read();
    if(c=='\n'){rx[rxUsed]='\0';if(rxUsed)command(rx);rxUsed=0;}
    else if(c!='\r'){if(rxUsed<sizeof(rx)-1)rx[rxUsed++]=c;else rxUsed=0;}
  }
}
void scanKeypad() {
  bool sampled[4][3]={};
  for(uint8_t r=0;r<4;r++) {
    pinMode(ROWS[r],OUTPUT);
    digitalWrite(ROWS[r],LOW);
    delayMicroseconds(75);
    for(uint8_t c=0;c<3;c++)sampled[r][c]=(digitalRead(COLS[c])==LOW);
    pinMode(ROWS[r],INPUT_PULLUP);
  }
  const uint32_t now=millis();
  for(uint8_t r=0;r<4;r++)for(uint8_t c=0;c<3;c++) {
    const bool value=sampled[r][c];
    if(value!=candidate[r][c]) {candidate[r][c]=value;changedAt[r][c]=now;}
    if(value!=stable[r][c]&&(uint32_t)(now-changedAt[r][c])>=25) {
      stable[r][c]=value;
      if(value)onPress(KEYS[r][c]);
    }
  }
  // Report all key edges before performing the smaller display refresh.
  if(displayDirty){displayDirty=false;paintDynamic();}
}
void setup() {
  Serial.begin(115200);
#if ARDUINO_USB_MODE && ARDUINO_USB_CDC_ON_BOOT
  // ESP32-S3 native USB CDC/JTAG: never wait for a disconnected serial reader.
  Serial.setTxTimeoutMs(0);
#endif
  for(uint8_t c=0;c<3;c++)pinMode(COLS[c],INPUT_PULLUP);
  for(uint8_t r=0;r<4;r++)pinMode(ROWS[r],INPUT_PULLUP);
  SPI.begin(TFT_SCK,TFT_MISO,TFT_MOSI,TFT_CS);
  display.begin(10000000);   // 10 MHz for conservative breadboard SPI test
  display.setRotation(1);     // Landscape 320 x 240
  paint();
  delay(350);
  hello();
  status();
}
void loop() {
  drainTx();
  readHost();
  const uint32_t now=millis();
  if((int32_t)(now-nextScan)>=0){nextScan=now+5;scanKeypad();}
  if((int32_t)(now-nextStatus)>=0){nextStatus=now+10000;status();}
}
