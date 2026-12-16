let port;
let connectButton;
let videoSelect;
let urlInput;
let loadButton;

let ytHolder;
let ytPlayer = null;
let ytApiReady = false;
let pendingVideoId = "";

let localVid = null;
let useLocalVideo = true;
let activeLocalFile = "";

const LOCAL_VIDEOS = [
  "Kirby Air Ride _ City Trial (Two Rounds) #2.mp4",
  "Showing off enemy AI _ Part 2 _ Pikmin 2.mp4"
];

const PINS = {
  pot: 1,
  btn1: 2,
  btn2: 4,
  btn3: 5,
  led1: 12,
  led2: 13,
  led3: 14
};

let potVal = 0;
let prevPotVal = null;
let btnState = { 1: 0, 2: 0, 3: 0 };
let prevBtnState = { 1: 0, 2: 0, 3: 0 };
let ledState = { 1: false, 2: false, 3: false };

let isPaused = true;
let currentSec = 0;
let totalSec = 180;
let activeVideoId = "";
let statusNote = "Select a local video or load a YouTube URL";
let isScrubbingBar = false;

const PLAY_BTN = { x: 38, y: 192, w: 156, h: 34 };
const BAR = { x: 60, y: 392, w: 780, h: 22 };

function setup() {
  createCanvas(900, 660);

  let apiTag = createElement('script');
  apiTag.attribute('src', 'https://www.youtube.com/iframe_api');
  apiTag.attribute('async', 'true');
  document.head.appendChild(apiTag.elt);

  port = createSerial();

  connectButton = createButton('Connect Serial');
  connectButton.position(24, 18);
  connectButton.mousePressed(toggleSerial);

  videoSelect = createSelect();
  videoSelect.position(155, 18);
  videoSelect.option('-- Choose Local Video (assets/) --', '');
  for (let i = 0; i < LOCAL_VIDEOS.length; i++) {
    videoSelect.option(LOCAL_VIDEOS[i], LOCAL_VIDEOS[i]);
  }
  videoSelect.changed(onMenuVideoSelected);

  urlInput = createInput('');
  urlInput.attribute('placeholder', 'Or paste YouTube URL...');
  urlInput.position(415, 18);
  urlInput.size(310, 24);

  loadButton = createButton('Load URL');
  loadButton.position(742, 18);
  loadButton.mousePressed(loadVideoFromBar);

  ytHolder = createDiv('');
  ytHolder.position(210, 88);
  ytHolder.size(480, 270);
  ytHolder.style('background', '#090c12');
  ytHolder.style('border', '2px solid #2b3548');
  ytHolder.style('border-radius', '10px');
  ytHolder.style('overflow', 'hidden');
  ytHolder.style('display', 'flex');
  ytHolder.style('align-items', 'center');
  ytHolder.style('justify-content', 'center');
  ytHolder.style('color', '#9fb0cc');
  ytHolder.style('font-family', 'monospace');
  ytHolder.style('font-size', '13px');
  ytHolder.style('text-align', 'center');
  ytHolder.style('padding', '0');
  ytHolder.style('box-sizing', 'border-box');
  ytHolder.html('<div id="yt-player-frame">Pick a video from the menu or load a YouTube URL</div>');

  if (LOCAL_VIDEOS.length > 0) {
    videoSelect.selected(LOCAL_VIDEOS[0]);
    loadLocalVideo(LOCAL_VIDEOS[0], false);
  }
}

function onMenuVideoSelected() {
  let chosen = videoSelect.value();
  if (chosen && chosen.length > 0) {
    loadLocalVideo(chosen, true);
  }
}

function loadLocalVideo(filename, autoPlay) {
  useLocalVideo = true;
  activeLocalFile = filename;
  activeVideoId = "";
  currentSec = 0;

  if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
    ytPlayer.pauseVideo();
  }

  if (localVid) {
    localVid.remove();
    localVid = null;
  }

  ytHolder.html('');
  let encodedPath = encodeURI('assets/' + filename);
  localVid = createVideo(encodedPath, function () {
    let d = localVid.duration();
    if (d > 0) {
      totalSec = d;
    }
    if (autoPlay) {
      localVid.play();
      isPaused = false;
      statusNote = "Playing: " + filename;
    } else {
      isPaused = true;
      statusNote = "Ready: " + filename;
    }
  });

  localVid.size(476, 266);
  localVid.attribute('playsinline', '');
  localVid.style('display', 'block');
  localVid.style('object-fit', 'contain');
  localVid.style('background', '#000');
  localVid.parent(ytHolder);
}

window.onYouTubeIframeAPIReady = function () {
  ytApiReady = true;
  if (pendingVideoId !== "") {
    createOrLoadPlayer(pendingVideoId);
    pendingVideoId = "";
  }
};

function createOrLoadPlayer(vidId) {
  useLocalVideo = false;
  activeLocalFile = "";

  if (localVid) {
    localVid.pause();
    localVid.remove();
    localVid = null;
  }

  if (!ytApiReady || typeof YT === 'undefined' || !YT.Player) {
    pendingVideoId = vidId;
    statusNote = "Loading YouTube API...";
    return;
  }

  if (ytPlayer && typeof ytPlayer.loadVideoById === 'function') {
    ytPlayer.loadVideoById(vidId);
    isPaused = false;
    statusNote = "Loaded YT ID: " + vidId;
    return;
  }

  ytHolder.html('<div id="yt-player-frame"></div>');
  let safeOrigin = window.location.origin && window.location.origin.startsWith('http')
    ? window.location.origin
    : 'http://localhost:3000';

  ytPlayer = new YT.Player('yt-player-frame', {
    width: '476',
    height: '266',
    videoId: vidId,
    playerVars: {
      enablejsapi: 1,
      playsinline: 1,
      rel: 0,
      origin: safeOrigin
    },
    events: {
      onReady: function (event) {
        let d = event.target.getDuration();
        if (d > 0) {
          totalSec = d;
        }
        event.target.playVideo();
        isPaused = false;
        statusNote = "Playing YT video";
      },
      onStateChange: function (event) {
        if (event.data === YT.PlayerState.PLAYING) {
          isPaused = false;
          let d = event.target.getDuration();
          if (d > 0) {
            totalSec = d;
          }
          statusNote = "Playing YT video";
        } else if (event.data === YT.PlayerState.PAUSED) {
          isPaused = true;
          statusNote = "Paused";
        }
      },
      onError: function (event) {
        statusNote = "YT Player Error (" + event.data + ")";
      }
    }
  });
}

function toggleSerial() {
  if (!port.opened()) {
    port.open(9600);
  } else {
    port.close();
  }
}

function parseYouTubeId(raw) {
  let match = raw.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : "";
}

function loadVideoFromBar() {
  let id = parseYouTubeId(trim(urlInput.value()));
  if (id.length === 11) {
    activeVideoId = id;
    currentSec = 0;
    statusNote = "Loaded YT ID: " + id;
    createOrLoadPlayer(id);
  } else {
    statusNote = "Invalid YouTube URL";
  }
}

function setPausedState(nextPaused) {
  isPaused = nextPaused;

  if (useLocalVideo && localVid) {
    if (isPaused) {
      localVid.pause();
      statusNote = "Paused local video";
    } else {
      localVid.play();
      statusNote = "Playing local video";
    }
    return;
  }

  if (ytPlayer && typeof ytPlayer.pauseVideo === 'function' && typeof ytPlayer.playVideo === 'function') {
    if (isPaused) {
      ytPlayer.pauseVideo();
      statusNote = "Paused";
    } else {
      ytPlayer.playVideo();
      statusNote = "Playing YT video";
    }
  } else {
    statusNote = isPaused ? "Paused" : "Playing";
  }
}

function seekVideoTo(sec) {
  currentSec = constrain(sec, 0, totalSec);

  if (useLocalVideo && localVid) {
    localVid.time(currentSec);
    return;
  }

  if (ytPlayer && typeof ytPlayer.seekTo === 'function') {
    ytPlayer.seekTo(currentSec, true);
  }
}

function isOverPlayBtn() {
  return mouseX >= PLAY_BTN.x && mouseX <= PLAY_BTN.x + PLAY_BTN.w &&
         mouseY >= PLAY_BTN.y && mouseY <= PLAY_BTN.y + PLAY_BTN.h;
}

function isOverProgressBar() {
  return mouseX >= BAR.x && mouseX <= BAR.x + BAR.w &&
         mouseY >= BAR.y - 10 && mouseY <= BAR.y + BAR.h + 10;
}

function scrubFromMouse() {
  let ratio = constrain((mouseX - BAR.x) / BAR.w, 0, 1);
  seekVideoTo(ratio * totalSec);
  statusNote = "Mouse scrubbed to " + formatTime(currentSec);
}

function mousePressed() {
  if (isOverPlayBtn()) {
    setPausedState(!isPaused);
    return;
  }

  if (isOverProgressBar()) {
    isScrubbingBar = true;
    scrubFromMouse();
  }
}

function mouseDragged() {
  if (isScrubbingBar) {
    scrubFromMouse();
  }
}

function mouseReleased() {
  isScrubbingBar = false;
}

function pollSerial() {
  if (!port.opened()) {
    return;
  }

  let line = port.readUntil('\n');
  if (line != null && line.length > 0) {
    let parts = split(trim(line), ',');
    if (parts.length >= 4) {
      potVal = constrain(Number(parts[0]), 0, 4095);
      btnState[1] = Number(parts[1]) === 1 ? 1 : 0;
      btnState[2] = Number(parts[2]) === 1 ? 1 : 0;
      btnState[3] = Number(parts[3]) === 1 ? 1 : 0;

      if (prevPotVal !== null && (useLocalVideo || activeVideoId !== "")) {
        let delta = potVal - prevPotVal;
        if (abs(delta) > 10) {
          let jumpSec = (delta / 4095) * totalSec * 2.5;
          seekVideoTo(currentSec + jumpSec);
          statusNote = delta > 0 ? "Pot scrubbing forward" : "Pot scrubbing backward";
        }
      }
      prevPotVal = potVal;
    }
    port.write('r');
  } else if (frameCount % 10 === 0) {
    port.write('r');
  }
}

function handlePinButtons() {
  let p1 = btnState[1] === 1 && prevBtnState[1] === 0;
  let p2 = btnState[2] === 1 && prevBtnState[2] === 0;
  let p3 = btnState[3] === 1 && prevBtnState[3] === 0;

  if (p1) {
    setPausedState(!isPaused);
    statusNote = isPaused ? "GPIO 2 paused video" : "GPIO 2 resumed video";
  }

  if (p2) {
    seekVideoTo(currentSec + 10);
    statusNote = "GPIO 4 fast-forwarded +10s";
  }

  if (p3) {
    seekVideoTo(currentSec - 10);
    statusNote = "GPIO 5 rewound -10s";
  }

  prevBtnState[1] = btnState[1];
  prevBtnState[2] = btnState[2];
  prevBtnState[3] = btnState[3];

  ledState[1] = btnState[1] === 1;
  ledState[2] = btnState[2] === 1;
  ledState[3] = btnState[3] === 1;

  if (port.opened()) {
    port.write(ledState[1] ? 'A' : 'a');
    port.write(ledState[2] ? 'B' : 'b');
    port.write(ledState[3] ? 'C' : 'c');
  }
}

function syncPlaybackClock() {
  if (isScrubbingBar) {
    return;
  }

  if (useLocalVideo && localVid) {
    let d = localVid.duration();
    if (d > 0) {
      totalSec = d;
    }
    let t = localVid.time();
    if (typeof t === 'number' && !isNaN(t)) {
      currentSec = t;
    }
    return;
  }

  if (activeVideoId === "") {
    return;
  }

  if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function' && typeof ytPlayer.getPlayerState === 'function') {
    let st = ytPlayer.getPlayerState();
    if (st === 1) {
      isPaused = false;
      currentSec = ytPlayer.getCurrentTime();
    } else if (st === 2) {
      isPaused = true;
      currentSec = ytPlayer.getCurrentTime();
    }
    let d = ytPlayer.getDuration();
    if (d > 0) {
      totalSec = d;
    }
  } else if (!isPaused) {
    currentSec = min(totalSec, currentSec + deltaTime / 1000);
  }
}

function draw() {
  pollSerial();
  handlePinButtons();
  syncPlaybackClock();

  background(16, 20, 29);

  noStroke();
  fill(24, 31, 45);
  rect(20, 62, 860, 576, 14);

  stroke(46, 59, 84);
  strokeWeight(1.5);
  noFill();
  rect(20, 62, 860, 576, 14);

  noStroke();
  fill(226, 234, 248);
  textSize(13);
  text("SERIAL: " + (port.opened() ? "ONLINE" : "OFFLINE"), 38, 96);
  text("GPIO 1 POT: " + potVal, 38, 118);
  text("PLAYER: " + (isPaused ? "PAUSED" : "PLAYING"), 38, 140);
  text("SOURCE: " + (useLocalVideo ? "LOCAL ASSET" : "YOUTUBE"), 38, 162);
  text("NOTE: " + statusNote, 38, 182);

  let hoverPlay = isOverPlayBtn();
  cursor(hoverPlay || isOverProgressBar() || isScrubbingBar ? HAND : ARROW);

  fill(hoverPlay ? color(30, 136, 229) : color(37, 99, 235));
  stroke(hoverPlay ? color(125, 211, 252) : color(59, 130, 246));
  strokeWeight(1.5);
  rect(PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h, 8);

  noStroke();
  fill(255);
  textSize(13);
  textAlign(CENTER, CENTER);
  text(isPaused ? "PLAY VIDEO (MOUSE)" : "PAUSE VIDEO (MOUSE)", PLAY_BTN.x + PLAY_BTN.w / 2, PLAY_BTN.y + PLAY_BTN.h / 2);
  textAlign(LEFT, BASELINE);

  fill(38, 48, 68);
  stroke(isOverProgressBar() || isScrubbingBar ? color(125, 211, 252) : color(52, 66, 94));
  strokeWeight(1.5);
  rect(BAR.x, BAR.y, BAR.w, BAR.h, 11);

  let ratio = totalSec > 0 ? constrain(currentSec / totalSec, 0, 1) : 0;
  let fillW = BAR.w * ratio;
  noStroke();
  fill(56, 189, 248);
  rect(BAR.x, BAR.y, fillW, BAR.h, 11);

  stroke(248, 250, 252);
  strokeWeight(3);
  line(BAR.x + fillW, BAR.y - 5, BAR.x + fillW, BAR.y + BAR.h + 5);

  noStroke();
  fill(195, 208, 230);
  textSize(13);
  text(formatTime(currentSec) + " / " + formatTime(totalSec) + "  (Click/Drag bar to scrub)", BAR.x, BAR.y + 42);
  text("Potentiometer Scrub (GPIO 1): " + nf(ratio * 100, 1, 0) + "%", BAR.x + 520, BAR.y + 42);

  drawPinChannel(60, 456, "PAUSE / PLAY", PINS.btn1, PINS.led1, btnState[1] === 1, ledState[1]);
  drawPinChannel(330, 456, "FAST FORWARD +10s", PINS.btn2, PINS.led2, btnState[2] === 1, ledState[2]);
  drawPinChannel(600, 456, "REWIND -10s", PINS.btn3, PINS.led3, btnState[3] === 1, ledState[3]);
}

function drawPinChannel(x, y, roleTitle, btnPinNum, ledPinNum, pressed, ledLit) {
  fill(pressed ? color(31, 56, 78) : color(29, 37, 54));
  stroke(pressed ? color(56, 189, 248) : color(52, 66, 94));
  strokeWeight(pressed ? 2.5 : 1.5);
  rect(x, y, 240, 156, 10);

  noStroke();
  fill(241, 245, 249);
  textSize(14);
  text(roleTitle, x + 16, y + 28);

  fill(148, 163, 184);
  textSize(12);
  text("BTN -> GPIO " + btnPinNum + "   |   LED -> GPIO " + ledPinNum, x + 16, y + 50);

  fill(pressed ? color(52, 211, 153) : color(71, 85, 105));
  ellipse(x + 28, y + 84, 18, 18);
  fill(226, 232, 240);
  textSize(13);
  text("BTN Pin " + btnPinNum + ": " + (pressed ? "ACTIVE" : "RELEASED"), x + 48, y + 89);

  fill(ledLit ? color(250, 204, 21) : color(71, 85, 105));
  ellipse(x + 28, y + 118, 18, 18);
  fill(226, 232, 240);
  text("LED Pin " + ledPinNum + ": " + (ledLit ? "LIT" : "DARK"), x + 48, y + 123);
}

function formatTime(sec) {
  let s = max(0, floor(sec));
  let mins = floor(s / 60);
  let rem = s % 60;
  return nf(mins, 2) + ":" + nf(rem, 2);
}