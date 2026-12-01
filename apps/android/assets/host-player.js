"use strict";
(() => {
  // packages/shared/src/playback-driver.ts
  var PlaybackDriver = class {
    current = null;
    commandId = "";
    desired = "IDLE";
    waitingForTransition = false;
    endedArmed = false;
    canReportProgress = false;
    apply(state, api) {
      var _a;
      this.desired = state.desiredState;
      if (!state.current) {
        if (this.current) api.stopVideo();
        this.current = null;
        this.endedArmed = false;
        this.canReportProgress = false;
        return;
      }
      const changed = ((_a = this.current) == null ? void 0 : _a.id) !== state.current.id;
      if (!changed && this.commandId === state.commandId) return;
      this.commandId = state.commandId;
      this.current = state.current;
      const load = () => {
        this.endedArmed = false;
        this.canReportProgress = false;
        this.waitingForTransition = true;
        api.setVolume(state.volume);
        state.muted ? api.mute() : api.unMute();
        if (state.desiredState === "PLAYING") api.loadVideoById(state.current.videoId);
        else {
          api.pauseVideo();
          api.cueVideoById({ videoId: state.current.videoId, startSeconds: state.requestedPositionSeconds ?? state.positionSeconds });
        }
      };
      if (changed) {
        load();
        return;
      }
      switch (state.commandAction) {
        case "LOAD":
          load();
          break;
        case "PLAY":
          api.playVideo();
          break;
        case "PAUSE":
          this.endedArmed = false;
          api.pauseVideo();
          break;
        case "STOP":
          this.endedArmed = false;
          this.canReportProgress = false;
          api.stopVideo();
          break;
        case "REPLAY":
          this.endedArmed = false;
          api.seekTo(0, true);
          api.playVideo();
          break;
        case "SEEK":
          api.seekTo(state.requestedPositionSeconds ?? 0, true);
          break;
        case "VOLUME":
          api.setVolume(state.volume);
          break;
        case "MUTE":
          state.muted ? api.mute() : api.unMute();
          break;
      }
    }
    observe(code, actualState, videoId) {
      if (!this.current || videoId !== this.current.videoId || code !== actualState) return null;
      if (this.waitingForTransition) {
        if (![-1, 3, 5].includes(code)) return null;
        this.waitingForTransition = false;
      }
      if (code === 0) {
        if (!this.endedArmed) return this.desired === "STOPPED" ? { state: "IDLE", item: this.current } : null;
        this.endedArmed = false;
        this.canReportProgress = false;
      }
      if (code === 1) {
        this.endedArmed = true;
        this.canReportProgress = true;
      }
      if (code === 2 || code === 5) {
        this.canReportProgress = false;
        this.endedArmed = false;
      }
      const states = { "-1": this.desired === "STOPPED" ? "IDLE" : "LOADING", 0: "ENDED", 1: "PLAYING", 2: "PAUSED", 3: "BUFFERING", 5: "PAUSED" };
      return states[code] ? { state: states[code], item: this.current } : null;
    }
  };

  // apps/android/player/index.ts
  var status = document.querySelector("#status");
  var play = document.querySelector("#play");
  var driver = new PlaybackDriver();
  var token = "";
  var player;
  var ready = false;
  var busy = false;
  var apiLoading = false;
  var apiReady = false;
  var latest;
  var request = async (path, body) => {
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 7e3);
    try {
      const r = await fetch(`/api/v1${path}`, { method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${token}`, ...body ? { "Content-Type": "application/json" } : {} }, ...body ? { body: JSON.stringify(body) } : {}, signal: controller.signal });
      if (!r.ok) throw new Error("M\u1EA5t k\u1EBFt n\u1ED1i v\u1EDBi TV Host.");
      return await r.json();
    } finally {
      clearTimeout(deadline);
    }
  };
  async function report(state, error) {
    if (!player || !driver.current) return;
    const item = driver.current;
    await request("/player/report", { state, videoId: item.videoId, queueItemId: item.id, positionSeconds: Math.max(0, player.getCurrentTime() || 0), durationSeconds: Math.max(0, player.getDuration() || 0), ...error ? { error } : {} }).catch(() => {
    });
  }
  play.disabled = true;
  play.addEventListener("click", () => {
    if (driver.current) player == null ? void 0 : player.playVideo();
  });
  function createPlayer(state) {
    if (player || !state.current || !apiReady || !/^[A-Za-z0-9_-]{11}$/.test(state.current.videoId)) return;
    player = new window.YT.Player("youtube-player", { videoId: state.current.videoId, width: "100%", height: "100%", playerVars: { origin: location.origin, playsinline: 1, controls: 1, autoplay: 0 }, events: {
      onReady: () => {
        ready = true;
        if (latest) driver.apply(latest, player);
        status.textContent = "Tr\xECnh ph\xE1t s\u1EB5n s\xE0ng.";
      },
      onStateChange: (e) => {
        if (!player) return;
        const observed = driver.observe(e.data, player.getPlayerState(), player.getVideoData().video_id ?? "");
        if (observed) {
          status.textContent = observed.state;
          void report(observed.state);
        }
      },
      onError: (e) => {
        if (!driver.current) return;
        status.textContent = `YouTube kh\xF4ng ph\xE1t \u0111\u01B0\u1EE3c video (m\xE3 ${e.data}). C\xF3 th\u1EC3 ch\u1ECDn B\xE0i ti\u1EBFp theo tr\xEAn \u0111i\u1EC7n tho\u1EA1i.`;
        void report("ERROR", `YouTube ${e.data}`);
      },
      onAutoplayBlocked: () => {
        status.textContent = "YouTube y\xEAu c\u1EA7u thao t\xE1c: nh\u1EA5n Cho ph\xE9p ph\xE1t video.";
        void report("PAUSED");
      }
    } });
  }
  window.onYouTubeIframeAPIReady = () => {
    apiReady = true;
    if (latest) createPlayer(latest);
  };
  function ensurePlayer(state) {
    latest = state;
    if (!state.current) {
      play.disabled = true;
      if (ready && player) driver.apply(state, player);
      status.textContent = "Ph\xF2ng ch\u01B0a c\xF3 b\xE0i \u0111ang ph\xE1t. Ch\u1ECDn b\xE0i tr\xEAn \u0111i\u1EC7n tho\u1EA1i r\u1ED3i nh\u1EA5n Ph\xE1t.";
      return;
    }
    if (!/^[A-Za-z0-9_-]{11}$/.test(state.current.videoId)) {
      play.disabled = true;
      status.textContent = "Video ID kh\xF4ng h\u1EE3p l\u1EC7. H\xE3y x\xF3a b\xE0i n\xE0y v\xE0 ch\u1ECDn l\u1EA1i tr\xEAn \u0111i\u1EC7n tho\u1EA1i.";
      return;
    }
    play.disabled = !ready;
    if (apiReady) {
      createPlayer(state);
      if (ready && player) {
        play.disabled = false;
        driver.apply(state, player);
      }
      return;
    }
    if (apiLoading) return;
    apiLoading = true;
    status.textContent = "\u0110ang t\u1EA3i tr\xECnh ph\xE1t YouTube\u2026";
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      status.textContent = "Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c YouTube. Ki\u1EC3m tra Internet c\u1EE7a TV Box.";
    };
    document.head.append(script);
    setTimeout(() => {
      if (!ready && (latest == null ? void 0 : latest.current)) status.textContent = "YouTube ch\u01B0a s\u1EB5n s\xE0ng. Ki\u1EC3m tra Internet v\xE0 Android System WebView.";
    }, 2e4);
  }
  async function start() {
    const r = await fetch("/player/bootstrap");
    if (!r.ok) throw new Error("Kh\xF4ng kh\u1EDFi t\u1EA1o \u0111\u01B0\u1EE3c player.");
    token = (await r.json()).token;
    const sync = async () => {
      if (busy) return;
      busy = true;
      try {
        const state = await request("/state");
        ensurePlayer(state.player);
        if (driver.canReportProgress) await report("PLAYING");
      } catch {
        status.textContent = "M\u1EA5t k\u1EBFt n\u1ED1i v\u1EDBi TV Host. \u0110ang th\u1EED l\u1EA1i\u2026";
      } finally {
        busy = false;
      }
    };
    await sync();
    setInterval(() => void sync(), 1e3);
  }
  void start().catch((e) => {
    status.textContent = e.message;
  });
})();
