/* Ôn tập hằng ngày theo kiểu "lặp lại ngắt quãng":
 * bài làm đúng thì lâu hơn mới gặp lại (1, 2, 4, 8, 16 ngày), làm sai thì ngày mai gặp lại ngay.
 * Mỗi bài tập có khoá dạng "rook:p:3" (bài Xe, luyện tập, bài số 3) hoặc "rook:q:0" (kiểm tra).
 */
(function (global) {
  'use strict';
  const INTERVALS = [1, 1, 2, 4, 8, 16];

  function dayStr(d) {
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  }
  function addDays(day, n) {
    const d = new Date(day + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return dayStr(d);
  }
  const today = () => dayStr(new Date());

  /* Ghi kết quả một bài tập vào sổ ôn tập */
  function record(items, key, correct, day) {
    day = day || today();
    const it = items[key] || { box: 0, due: day };
    it.box = correct ? Math.min(it.box + 1, INTERVALS.length - 1) : 0;
    it.due = addDays(day, correct ? INTERVALS[it.box] : 1);
    it.seen = (it.seen || 0) + 1;
    if (!correct) it.miss = (it.miss || 0) + 1;
    items[key] = it;
    return it;
  }

  /* Chọn n bài để ôn hôm nay: bài đến hạn trước (bài sai nhiều lên đầu), thiếu thì lấy bài lâu chưa gặp */
  function pick(items, n, day, valid) {
    day = day || today();
    const keys = Object.keys(items).filter(k => !valid || valid(k));
    const byPriority = (a, b) => (items[a].due < items[b].due ? -1 : items[a].due > items[b].due ? 1 : (items[a].box - items[b].box) || ((items[b].miss || 0) - (items[a].miss || 0)));
    const due = keys.filter(k => items[k].due <= day).sort(byPriority);
    const rest = keys.filter(k => items[k].due > day).sort(byPriority);
    return due.concat(rest).slice(0, n);
  }

  function dueCount(items, day, valid) {
    day = day || today();
    return Object.keys(items).filter(k => (!valid || valid(k)) && items[k].due <= day).length;
  }

  /* Cập nhật chuỗi ngày ôn tập liên tiếp */
  function streak(st, day) {
    day = day || today();
    st = st || { last: '', days: 0 };
    if (st.last === day) return st;
    st.days = st.last === addDays(day, -1) ? st.days + 1 : 1;
    st.last = day;
    return st;
  }

  const api = { record, pick, dueCount, streak, today, addDays, INTERVALS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Review = api;
})(this);
