/* Small, deterministic teaching views. No network access or user data storage. */
(function (root) {
  'use strict';
  function byteView(value) {
    if (!Number.isInteger(value) || value < 0 || value > 65535) throw new RangeError('uint16 required');
    const hi = value >>> 8, lo = value & 255;
    const hex = n => n.toString(16).padStart(2, '0');
    return {big: hex(hi) + ' ' + hex(lo), little: hex(lo) + ' ' + hex(hi), binary: value.toString(2).padStart(16, '0')};
  }
  function frameProgress(received) {
    if (!Number.isInteger(received) || received < 0 || received > 20) throw new RangeError('0..20 required');
    return {header: Math.min(received, 2), body: Math.max(0, received - 2), complete: received === 20};
  }
  function merklePath(index) {
    if (!Number.isInteger(index) || index < 0 || index > 3) throw new RangeError('0..3 required');
    return {leaf: 'ABCD'[index], sibling: 'ABCD'[index ^ 1],
      branch: index < 2 ? 'CD' : 'AB',
      firstSide: index % 2 ? 'left' : 'right', secondSide: index < 2 ? 'right' : 'left'};
  }
  function utxoPlan(indices, payment) {
    const values = [70000, 40000, 25000], fee = 1500;
    if (!Array.isArray(indices) || indices.some(i => !Number.isInteger(i) || i < 0 || i > 2)
        || new Set(indices).size !== indices.length
        || !Number.isInteger(payment) || payment < 1 || payment > 135000) {
      throw new RangeError('distinct input indices and integer payment in 1..135000 required');
    }
    const total = indices.reduce((sum, i) => sum + values[i], 0);
    const remainder = total - payment - fee;
    return {total, payment, fee, sufficient: remainder >= 0,
      change: Math.max(0, remainder), shortfall: Math.max(0, -remainder), consumed: indices.length};
  }
  function powProbability(target, attempts) {
    if (!Number.isInteger(target) || target < 0 || target > 65535
        || !Number.isInteger(attempts) || attempts < 0 || attempts > 1000000) {
      throw new RangeError('16-bit target and bounded integer attempts required');
    }
    const probability = (target + 1) / 65536;
    const success = attempts === 0 ? 0 : probability === 1 ? 1
      : -Math.expm1(attempts * Math.log1p(-probability));
    return {probability, expected: 1 / probability, success};
  }
  function miningPower(rate, efficiency, overhead) {
    if (!Number.isFinite(rate) || rate < 1 || rate > 100000
        || !Number.isFinite(efficiency) || efficiency < 1 || efficiency > 1000
        || !Number.isFinite(overhead) || overhead < 1 || overhead > 3) {
      throw new RangeError('bounded positive engineering inputs required');
    }
    const deviceWatts = rate * efficiency;
    const facilityWatts = deviceWatts * overhead;
    return {deviceWatts, facilityWatts, dailyKwh: facilityWatts * 24 / 1000};
  }
  const api = {byteView, frameProgress, merklePath, utxoPlan, powProbability, miningPower};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root.document) return;
  root.document.querySelectorAll('[data-mining-power-lab]').forEach(lab => {
    const rate = lab.querySelector('[data-mining-rate]');
    const eff = lab.querySelector('[data-mining-eff]');
    const overhead = lab.querySelector('[data-mining-overhead]');
    const output = lab.querySelector('[data-mining-power-output]');
    function update() {
      try {
        const p = miningPower(rate.valueAsNumber, eff.valueAsNumber, overhead.valueAsNumber);
        output.textContent = `הספק מכשיר: ${p.deviceWatts.toLocaleString('en-US')} W. הספק מתקן: ${p.facilityWatts.toLocaleString('en-US')} W. אנרגיה ליממה: ${p.dailyKwh.toLocaleString('en-US')} kWh.`;
      } catch (error) {
        output.textContent = 'יש להזין קצב 1–100,000, צריכה 1–1,000 ומכפיל 1–3.';
      }
    }
    [rate, eff, overhead].forEach(input => input.addEventListener('input', update));
    update(); lab.classList.add('lab-ready');
  });
  root.document.querySelectorAll('[data-pow-lab]').forEach(lab => {
    const target = lab.querySelector('[data-pow-target]');
    const attempts = lab.querySelector('[data-pow-attempts]');
    const output = lab.querySelector('[data-pow-output]');
    function update() {
      try {
        const p = powProbability(target.valueAsNumber, attempts.valueAsNumber);
        output.textContent = `סיכוי לניסיון: ${(100*p.probability).toFixed(4)}%. תוחלת: ${p.expected.toFixed(2)} ניסיונות. סיכוי להצלחה אחת לפחות: ${(100*p.success).toFixed(2)}%.`;
      } catch (error) {
        output.textContent = 'יש להזין יעד שלם בין 0 ל־65,535 ומספר ניסיונות שלם בין 0 למיליון.';
      }
    }
    target.addEventListener('input', update); attempts.addEventListener('input', update);
    update(); lab.classList.add('lab-ready');
  });
  root.document.querySelectorAll('[data-utxo-lab]').forEach(lab => {
    const amount = lab.querySelector('[data-payment]'), output = lab.querySelector('output');
    const choices = Array.from(lab.querySelectorAll('[data-utxo-index]'));
    function update() {
      try {
        const selected = choices.filter(c => c.checked).map(c => Number(c.dataset.utxoIndex));
        const p = utxoPlan(selected, amount.valueAsNumber);
        output.textContent = p.sufficient
          ? `נצרכים ${p.consumed} פלטים בשלמותם, בסך ${p.total.toLocaleString('en-US')} סאטושי. נוצרים תשלום של ${p.payment.toLocaleString('en-US')} ועודף של ${p.change.toLocaleString('en-US')}; עמלה קבועה במעבדה: 1,500. ${p.change === 0 ? 'אין צורך בפלט עודף.' : ''}`
          : `נבחרו ${p.total.toLocaleString('en-US')} סאטושי; חסרים ${p.shortfall.toLocaleString('en-US')} לתשלום ולעמלה. אין מעבר מצב תקף.`;
      } catch (error) {
        output.textContent = 'יש להזין סכום שלם בין 1 ל־135,000 סאטושי.';
      }
    }
    choices.forEach(c => c.addEventListener('change', update));
    amount.addEventListener('input', update); update(); lab.classList.add('lab-ready');
  });
  root.document.querySelectorAll('[data-merkle-lab]').forEach(lab => {
    const input = lab.querySelector('input'), output = lab.querySelector('output');
    function update() {
      const i = input.valueAsNumber;
      if (!Number.isInteger(i) || i < 0 || i > 3) { output.textContent = 'יש לבחור מיקום 0–3.'; return; }
      const p = merklePath(i), side = x => x === 'left' ? 'משמאל' : 'מימין';
      output.textContent = `${p.leaf} במיקום ${i}: הוכחה כוללת L(${p.sibling}) ${side(p.firstSide)}, ואז ${p.branch} ${side(p.secondSide)}. שני תקצירים, 64 בתים.`;
    }
    input.addEventListener('input', update); update(); lab.classList.add('lab-ready');
  });
  root.document.querySelectorAll('[data-byte-lab]').forEach(lab => {
    const input = lab.querySelector('input'), output = lab.querySelector('output');
    function update() {
      const n = input.valueAsNumber;
      if (!Number.isInteger(n) || n < 0 || n > 65535) { output.textContent = 'יש לבחור מספר שלם בין 0 ל־65535.'; return; }
      const value = byteView(n);
      output.textContent = `${n} | BE: ${value.big} | LE: ${value.little} | bits: ${value.binary}`;
    }
    input.addEventListener('input', update); update(); lab.classList.add('lab-ready');
  });
  root.document.querySelectorAll('[data-frame-lab]').forEach(lab => {
    const input = lab.querySelector('input'), output = lab.querySelector('output');
    const cells = Array.from(lab.querySelectorAll('[data-byte-index]'));
    function update() {
      const n = input.valueAsNumber, state = frameProgress(n);
      output.textContent = `התקבלו ${n} מתוך 20 בתים. כותרת: ${state.header}/2; גוף: ${state.body}/18. ${state.complete ? 'מסגרת שלמה; אפשר לפענח את הגוף.' : 'ממתינים להמשך; אין עדיין גוף שלם.'}`;
      cells.forEach((cell, i) => cell.classList.toggle('received', i < n));
    }
    input.addEventListener('input', update); update(); lab.classList.add('lab-ready');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
