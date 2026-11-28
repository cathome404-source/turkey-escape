// input.js — keyboard + mouse state, with edge detection so a jump or a
// restart fires once per press, not once per frame.
var TE = window.TE || (window.TE = {});

TE.input = (function () {
  const keys = {};      // currently held, by e.code
  const pressed = {};   // pressed this frame only, cleared by endFrame()
  let mouseX = 0;
  let mouseY = 0;
  let clicked = false;  // mouse clicked this frame only

  const CODE_ALIASES = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "jump", KeyW: "jump", Space: "jump",
    ArrowDown: "hide", KeyH: "hide",
    ShiftLeft: "dash", ShiftRight: "dash",
    Enter: "start",
    KeyR: "restart",
    KeyM: "mute",
  };

  function onKeyDown(e) {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault(); // stop the page scrolling on arrows/space
    }
    const action = CODE_ALIASES[e.code];
    if (action && !keys[e.code]) pressed[action] = true;
    keys[e.code] = true;
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function onMouseMove(e) {
    const r = e.target.getBoundingClientRect();
    mouseX = (e.clientX - r.left) * (TE.config.W / r.width);
    mouseY = (e.clientY - r.top) * (TE.config.H / r.height);
  }

  function onMouseDown(e) {
    onMouseMove(e);
    clicked = true;
  }

  return {
    attach(canvas) {
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      canvas.addEventListener("mousemove", onMouseMove);
      canvas.addEventListener("mousedown", onMouseDown);
    },
    held(action) {
      for (const code in CODE_ALIASES) {
        if (CODE_ALIASES[code] === action && keys[code]) return true;
      }
      return false;
    },
    wasPressed(action) {
      return !!pressed[action];
    },
    mouse() {
      return { x: mouseX, y: mouseY, clicked };
    },
    endFrame() {
      for (const k in pressed) delete pressed[k];
      clicked = false;
    },
  };
})();
