(() => {
  'use strict';

  window.dinoInput = function dinoInput(handlers) {
    const interactive = 'button, a[href], input, textarea, select, summary, [role="button"], [contenteditable]:not([contenteditable="false"])';
    const keys = {
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right',
      ArrowUp: 'primary', Space: 'primary',
      Enter: 'confirm', NumpadEnter: 'confirm',
      Escape: 'back',
      KeyP: 'menu'
    };
    const confirmCodes = ['Space', 'Enter', 'NumpadEnter', 'ArrowUp'];
    const backCodes = ['Escape'];

    let padKey = '';
    let wasConnected = false;
    let side = 0;
    let downHeld = false;
    let crossDown = false;
    let circleDown = false;
    let menuDown = false;
    let albumDown = false;
    let currentCross = false;
    let currentCircle = false;
    let waitForNeutral = false;
    let waitForConfirmRelease = false;
    let waitForBackRelease = false;
    let sleeping = document.hidden;
    let animation;
    let disposed = false;

    const heldKeys = new Set();
    const blockedKeys = new Set();

    const call = (name, ...args) => handlers[name]?.(...args);
    const pressed = (pad, index) => {
      const button = pad?.buttons?.[index];
      return typeof button === 'number' ? button > 0.5 : !!(button?.pressed || button?.value > 0.5);
    };

    function getActivePad() {
      if (typeof navigator.getGamepads !== 'function') return null;
      try {
        const pads = navigator.getGamepads();
        if (!pads) return null;
        return Array.from(pads).find(item => item && item.connected !== false) || null;
      } catch {
        return null;
      }
    }

    function isPadConfirmHeld() {
      if (currentCross) return true;
      const pad = getActivePad();
      return Boolean(pad && (pressed(pad, 0) || pressed(pad, 12)));
    }

    function isPadBackHeld() {
      if (currentCircle) return true;
      const pad = getActivePad();
      return Boolean(pad && pressed(pad, 1));
    }

    function consumeConfirm() {
      if (isPadConfirmHeld()) {
        waitForConfirmRelease = true;
        crossDown = true;
      }
      for (const code of confirmCodes) {
        if (heldKeys.has(code)) blockedKeys.add(code);
      }
    }

    function consumeBack() {
      if (isPadBackHeld()) {
        waitForBackRelease = true;
        circleDown = true;
      }
      for (const code of backCodes) {
        if (heldKeys.has(code)) blockedKeys.add(code);
      }
    }

    function waitForRelease() {
      if (getActivePad()) waitForNeutral = true;
      for (const code of heldKeys) blockedKeys.add(code);
    }

    function setConnected(value) {
      if (wasConnected === value) return;
      wasConnected = value;
      call('connected', value);
      if (!value) call('disconnect');
    }

    function resetEdges() {
      side = 0;
      downHeld = false;
      crossDown = false;
      circleDown = false;
      menuDown = false;
      albumDown = false;
      currentCross = false;
      currentCircle = false;
    }

    function readPad(pad) {
      const key = pad.index + ':' + pad.id;
      if (key !== padKey) {
        padKey = key;
        resetEdges();
      }
      setConnected(true);
      const x = Number(pad.axes?.[0]) || 0;
      const leftButton = pressed(pad, 14);
      const rightButton = pressed(pad, 15);
      let nextSide = 0;
      if (leftButton || rightButton) {
        nextSide = Number(rightButton) - Number(leftButton);
      } else if (x < -0.55 || (side < 0 && x < -0.30)) {
        nextSide = -1;
      } else if (x > 0.55 || (side > 0 && x > 0.30)) {
        nextSide = 1;
      }
      const y = Number(pad.axes?.[1]) || 0;
      const down = pressed(pad, 13) || y > 0.55 || (downHeld && y > 0.30);
      const cross = pressed(pad, 0) || pressed(pad, 12);
      const circle = pressed(pad, 1);
      const options = pressed(pad, 9);
      const triangle = pressed(pad, 3);
      currentCross = cross;
      currentCircle = circle;

      if (waitForConfirmRelease && !cross) waitForConfirmRelease = false;
      if (waitForBackRelease && !circle) waitForBackRelease = false;

      if (waitForNeutral) {
        if (!nextSide && !down && !cross && !circle && !options && !triangle) waitForNeutral = false;
      } else {
        if (triangle && !albumDown) {
          call('album');
        } else if (options && !menuDown) {
          call('menu');
        } else if (circle && !circleDown && !waitForBackRelease) {
          call('back');
        } else if (cross && !crossDown && !waitForConfirmRelease) {
          call('primary');
        }
        if (nextSide && nextSide !== side) call(nextSide < 0 ? 'left' : 'right');
        else if (down && !downHeld) call('down');
      }
      side = nextSide;
      downHeld = down;
      crossDown = cross || waitForConfirmRelease;
      circleDown = circle || waitForBackRelease;
      menuDown = options;
      albumDown = triangle;
    }

    function poll() {
      if (disposed) return;
      if (!sleeping && typeof navigator.getGamepads === 'function') {
        const pad = getActivePad();
        if (pad) {
          readPad(pad);
        } else {
          padKey = '';
          waitForConfirmRelease = false;
          waitForBackRelease = false;
          resetEdges();
          setConnected(false);
        }
      }
      animation = requestAnimationFrame(poll);
    }

    function trackKeydown(event) {
      heldKeys.add(event.code);
    }

    function keydown(event) {
      heldKeys.add(event.code);
      if (blockedKeys.has(event.code)) {
        event.preventDefault();
        return;
      }
      if (event.defaultPrevented || sleeping || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.target?.closest?.(interactive)) return;
      const action = keys[event.code];
      if (!action) return;
      event.preventDefault();
      if (!event.repeat) {
        if (action === 'confirm') {
          if (handlers.confirm) call('confirm');
          else call('menu');
        } else if (action === 'back') {
          if (handlers.back) call('back');
          else call('menu');
        } else {
          call(action);
        }
      }
    }

    function keyup(event) {
      heldKeys.delete(event.code);
      blockedKeys.delete(event.code);
    }

    function sleep() {
      sleeping = true;
      waitForNeutral = true;
      heldKeys.clear();
      blockedKeys.clear();
      resetEdges();
    }
    function wake() { sleeping = document.hidden; }
    function visibility() { if (document.hidden) sleep(); else wake(); }
    function unplug(event) {
      if (padKey !== event.gamepad.index + ':' + event.gamepad.id) return;
      padKey = '';
      waitForConfirmRelease = false;
      waitForBackRelease = false;
      resetEdges();
      setConnected(false);
    }

    window.addEventListener('keydown', trackKeydown, true);
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup, true);
    window.addEventListener('blur', sleep);
    window.addEventListener('focus', wake);
    window.addEventListener('gamepaddisconnected', unplug);
    document.addEventListener('visibilitychange', visibility);
    animation = requestAnimationFrame(poll);

    function dispose() {
      disposed = true;
      cancelAnimationFrame(animation);
      window.removeEventListener('keydown', trackKeydown, true);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup, true);
      window.removeEventListener('blur', sleep);
      window.removeEventListener('focus', wake);
      window.removeEventListener('gamepaddisconnected', unplug);
      document.removeEventListener('visibilitychange', visibility);
    }
    dispose.consumeConfirm = consumeConfirm;
    dispose.consumeBack = consumeBack;
    dispose.waitForRelease = waitForRelease;
    window.SerenoInput = { consumeConfirm, consumeBack, waitForRelease };
    return dispose;
  };
})();
