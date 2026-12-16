const int potPin = 1;
const int btn1Pin = 2;
const int btn2Pin = 4;
const int btn3Pin = 5;
const int led1Pin = 12;
const int led2Pin = 13;
const int led3Pin = 14;

void setup() {
  Serial.begin(9600);
  pinMode(potPin, INPUT);
  pinMode(btn1Pin, INPUT_PULLUP);
  pinMode(btn2Pin, INPUT_PULLUP);
  pinMode(btn3Pin, INPUT_PULLUP);
  pinMode(led1Pin, OUTPUT);
  pinMode(led2Pin, OUTPUT);
  pinMode(led3Pin, OUTPUT);
  digitalWrite(led1Pin, LOW);
  digitalWrite(led2Pin, LOW);
  digitalWrite(led3Pin, LOW);
}

void loop() {
  if (Serial.available() > 0) {
    char incoming = Serial.read();

    if (incoming == 'r') {
      int potValue = analogRead(potPin);
      int b1 = digitalRead(btn1Pin) == LOW ? 1 : 0;
      int b2 = digitalRead(btn2Pin) == LOW ? 1 : 0;
      int b3 = digitalRead(btn3Pin) == LOW ? 1 : 0;

      Serial.print(potValue);
      Serial.print(",");
      Serial.print(b1);
      Serial.print(",");
      Serial.print(b2);
      Serial.print(",");
      Serial.println(b3);
    } else if (incoming == 'A') {
      digitalWrite(led1Pin, HIGH);
    } else if (incoming == 'a') {
      digitalWrite(led1Pin, LOW);
    } else if (incoming == 'B') {
      digitalWrite(led2Pin, HIGH);
    } else if (incoming == 'b') {
      digitalWrite(led2Pin, LOW);
    } else if (incoming == 'C') {
      digitalWrite(led3Pin, HIGH);
    } else if (incoming == 'c') {
      digitalWrite(led3Pin, LOW);
    }
  }
}