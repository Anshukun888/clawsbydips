/**
 * CLAWSBYDIPS BOOKINGS AND REVENUE
 *
 * Website booking  ->  "New bookings"  ->  set Status to Confirmed  ->  "Confirmed"  ->  "Dashboard"
 *
 * Setup steps are in LAUNCH-GUIDE.md. Run setup() once.
 */

// Who gets an email for each booking. Leave "" for no email.
// Several people: "one@gmail.com, two@gmail.com"
var ALERT_EMAILS = { everyBooking: "", Hadigaun: "", Chakrapath: "", Pulchowk: "" };

var BRANCHES = ["Hadigaun", "Chakrapath", "Pulchowk"];
var TIMES = ["9:00 am", "10:00 am", "11:00 am", "12:00 pm", "1:00 pm", "2:00 pm", "3:00 pm", "4:00 pm", "5:00 pm", "6:00 pm"];
// The names must match the services and classes in the website's config.js.
var SERVICES = ["Gel extension", "Builder gel", "Acrylic", "French", "Chrome", "Nail art", "Extension removal", "Manicure", "Pedicure",
  "Lash extensions", "Lash lift", "Global hair colour", "Highlights", "Hair botox", "Bridal makeup", "Newari makeup", "Party makeup",
  "Facial", "Waxing", "Threading", "Bridal package", "Nail extension course", "10-day beginner nail course", "Master course for working abroad",
  "Lash course", "Manicure and pedicure course", "Hair course", "Self makeup class"];

var DASH = "Dashboard", NEW = "New bookings", OK = "Confirmed", OFF = "Cancelled", PRICES = "Prices", CALC = "Calc";
var HEADERS = ["Booked at", "Status", "Branch", "Name", "Phone", "Service", "Date", "Time", "Price (Rs)", "Nail set", "Note", "Type", "ID"];
var COL = { at: 0, status: 1, branch: 2, name: 3, phone: 4, service: 5, date: 6, time: 7, price: 8, look: 9, note: 10, type: 11, id: 12 };
// Each status lives in one tab. Change a status and the row moves to its tab.
var HOME = { "New": NEW, "Confirmed": OK, "No-show": OK, "Cancelled": OFF };
var ZONE = "Asia/Kathmandu", RS = '"Rs "#,##0', RSD = '"Rs "#,##0;-"Rs "#,##0;"-"';
var INK = "#16181c", PINK = "#c92a72", AQUA = "#2498ba", SLATE = "#57616b", PEARL = "#f1f4f5", LINE = "#cfd7da", SOFT = "#565d65";

/* ------------------------------------------------------------------ menu */

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Clawsbydips")
    .addItem("Add a walk-in", "addWalkIn").addItem("Sort bookings by date", "sortBookings").addSeparator()
    .addItem("Fill with sample bookings", "addSample").addItem("Clear sample bookings", "clearSample").addToUi();
}

/** A customer who came without booking: a ready row in Confirmed. Fill in the rest. */
function addWalkIn() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(OK), row = blank_();
  row[COL.at] = new Date(); row[COL.status] = "Confirmed"; row[COL.date] = today_(); row[COL.type] = "Walk-in"; row[COL.id] = newId_("W");
  sh.appendRow(row);
  ss.setActiveSheet(sh); sh.setActiveRange(sh.getRange(sh.getLastRow(), COL.branch + 1));
}

function sortBookings() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  [NEW, OK, OFF].forEach(function (n) {
    var sh = ss.getSheetByName(n), rows = sh.getLastRow() - 1;
    if (rows > 1) sh.getRange(2, 1, rows, HEADERS.length).sort([{ column: COL.date + 1, ascending: false }]);
  });
}

/* ------------------------------------------------- moving and filling rows */

/** Runs by itself whenever somebody edits the Sheet. */
function onEdit(e) {
  var sh = e.range.getSheet(), name = sh.getName();
  if ([NEW, OK, OFF].indexOf(name) < 0) return;
  var first = Math.max(2, e.range.getRow()), last = e.range.getLastRow(), from = e.range.getColumn() - 1, to = e.range.getLastColumn() - 1;
  if (last < 2) return;
  for (var r = first; r <= Math.min(last, sh.getLastRow()); r++) tidy_(sh, r, name, from <= COL.service && to >= COL.service);
  if (from <= COL.status && to >= COL.status) move_(name);
}

/** Completes a row somebody typed by hand, and fills in the price. */
function tidy_(sh, r, tab, serviceChanged) {
  var range = sh.getRange(r, 1, 1, HEADERS.length), v = range.getValues()[0];
  var set = function (c, x) { v[c] = x; sh.getRange(r, c + 1).setValue(x); };
  if (!v[COL.name] && !v[COL.service]) return;
  if (!v[COL.status]) set(COL.status, tab === NEW ? "New" : tab === OK ? "Confirmed" : "Cancelled");
  if (!v[COL.at]) set(COL.at, new Date());
  if (!v[COL.id]) set(COL.id, newId_("H"));
  if (v[COL.service] && (v[COL.price] === "" || serviceChanged)) { var p = priceList_()[v[COL.service]]; if (p) set(COL.price, p); }
}

/** Sends every row whose status belongs in another tab to that tab. */
function move_(tab) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(tab), lock = null;
  try { lock = LockService.getDocumentLock(); lock.waitLock(15000); } catch (err) { lock = null; } // two people confirming at once
  try {
    var n = sh.getLastRow() - 1; if (n < 1) return;
    var rows = sh.getRange(2, 1, n, HEADERS.length).getValues(), prices = null, moved = {}, noPrice = 0;
    for (var i = n - 1; i >= 0; i--) { // from the bottom, so deleting a row does not shift the ones still to check
      var row = rows[i], goal = HOME[row[COL.status]];
      if (!goal || goal === tab) continue;
      if (goal === OK) {
        if (row[COL.price] === "") { prices = prices || priceList_(); row[COL.price] = prices[row[COL.service]] || ""; }
        if (row[COL.price] === "") noPrice++;
        if (!row[COL.date]) row[COL.date] = today_(); // a class has no visit date: count it on the day it is confirmed
      }
      ss.getSheetByName(goal).appendRow(row.map(function (x, c) { return c === COL.phone || c === COL.time || c === COL.id ? asText_(x) : typeof x === "string" ? text_(x) : x; }));
      sh.deleteRow(i + 2);
      moved[goal] = (moved[goal] || 0) + 1;
    }
    var said = Object.keys(moved).map(function (k) { return moved[k] + " moved to " + k; }).join(", ");
    if (said) ss.toast(said + (noPrice ? ". Add the price there, or it will not count as revenue." : "."), "Clawsbydips", noPrice ? 12 : 5);
  } finally { if (lock) lock.releaseLock(); }
}

function priceList_() {
  var sh = book_().getSheetByName(PRICES), out = {}, n = sh.getLastRow() - 3;
  if (n > 0) sh.getRange(4, 1, n, 2).getValues().forEach(function (r) { if (r[0] && r[1] !== "") out[r[0]] = r[1]; });
  return out;
}
function book_() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("SHEET_ID"));
}
function blank_() { return HEADERS.map(function () { return ""; }); }
function today_() { return Utilities.parseDate(Utilities.formatDate(new Date(), ZONE, "yyyy-MM-dd"), ZONE, "yyyy-MM-dd"); }
function newId_(p) { return p + new Date().getTime().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

/** Stops text typed by a visitor from running as a spreadsheet formula. */
function text_(s) { return /^[=+\-@'\t\r]/.test(s) ? "'" + s : s; }
function asText_(s) { return s === "" || s == null ? "" : "'" + s; }

/* --------------------------------------------------- the website sends here */

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var b = check_(JSON.parse(e.postData.contents));
    lock.waitLock(20000);
    // The website retries if the connection drops, so ignore a booking already saved.
    var cache = CacheService.getScriptCache();
    if (cache.get(b.id)) return reply_({ ok: true });
    var row = blank_();
    row[COL.at] = new Date(); row[COL.status] = "New"; row[COL.branch] = b.branch; row[COL.name] = text_(b.name); row[COL.phone] = asText_(b.phone);
    row[COL.service] = text_(b.service); row[COL.date] = b.date ? Utilities.parseDate(b.date, ZONE, "yyyy-MM-dd") : ""; row[COL.time] = asText_(b.time);
    row[COL.price] = priceList_()[b.service] || ""; row[COL.look] = text_(b.look); row[COL.note] = text_(b.note); row[COL.type] = b.type; row[COL.id] = asText_(b.id);
    book_().getSheetByName(NEW).appendRow(row);
    cache.put(b.id, "1", 21600);
    lock.releaseLock();
    try { email_(b); } catch (err) { console.error("Email not sent: " + err); }
    return reply_({ ok: true });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: String(err.message || err) });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

/** Opening the web app link in a browser shows this. */
function doGet() { return ContentService.createTextOutput("Clawsbydips bookings are connected."); }

function check_(d) {
  var cut = function (v, n) { return String(v == null ? "" : v).trim().slice(0, n); };
  var b = {
    id: cut(d.id, 30), type: d.type === "Class" ? "Class" : "Appointment", branch: cut(d.branch, 40),
    service: cut(d.service, 80), date: cut(d.date, 10), time: cut(d.time, 10), look: cut(d.look, 160),
    name: cut(d.name, 80), phone: cut(d.phone, 20), note: cut(d.note, 400)
  };
  if (BRANCHES.indexOf(b.branch) < 0) throw new Error("Unknown branch");
  if (!b.id || !b.name || !b.service) throw new Error("Missing details");
  if (!/^[0-9+()\-\s]{7,20}$/.test(b.phone)) throw new Error("Bad phone number");
  if (b.type === "Appointment" && (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !/^\d{1,2}:\d{2} (am|pm)$/.test(b.time))) throw new Error("Bad date or time");
  if (b.type === "Class") { b.date = ""; b.time = ""; }
  return b;
}

function email_(b) {
  var to = [ALERT_EMAILS.everyBooking, ALERT_EMAILS[b.branch]].filter(Boolean).join(",");
  if (!to) return;
  MailApp.sendEmail(to,
    (b.type === "Class" ? "Class enquiry: " : "New booking: ") + b.branch + ", " + b.service + (b.date ? ", " + b.date + " " + b.time : ""),
    ["Name: " + b.name, "Phone: " + b.phone, "Branch: " + b.branch, "Service: " + b.service,
      b.date && "Date: " + b.date, b.time && "Time: " + b.time, b.look && "Nail set: " + b.look, b.note && "Note: " + b.note,
      "", "Call the customer if their WhatsApp message hasn't arrived."].filter(function (x) { return x === "" || x; }).join("\n"));
}
function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ------------------------------------------------------------------- setup */

/** Run this once from the editor. It builds every tab. Running it again keeps your bookings and prices. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(ZONE);
  PropertiesService.getScriptProperties().setProperty("SHEET_ID", ss.getId());
  BRANCHES.forEach(function (b) { // tabs from the first version of this script held bookings: keep them, renamed
    var old = ss.getSheetByName(b); if (old && old.getRange("A1").getValue() === "Booked at") old.setName(b + " (old)");
  });
  [DASH, NEW, OK].concat(BRANCHES, [OFF, PRICES, CALC]).forEach(function (n, i) { if (!ss.getSheetByName(n)) ss.insertSheet(n, i); });
  [NEW, OK, OFF].forEach(function (n) { buildList_(ss.getSheetByName(n)); });
  buildPrices_(ss.getSheetByName(PRICES));
  buildCalc_(ss.getSheetByName(CALC));
  buildDash_(ss.getSheetByName(DASH), ss.getSheetByName(CALC));
  BRANCHES.forEach(function (b) { buildBranch_(ss.getSheetByName(b), b); });
  ss.getSheetByName(CALC).hideSheet();
  var first = ss.getSheetByName("Sheet1"); if (first && first.getLastRow() === 0) ss.deleteSheet(first);
  ss.setActiveSheet(ss.getSheetByName(DASH));
}

function head_(range) { range.setFontWeight("bold").setBackground(INK).setFontColor("#ffffff").setVerticalAlignment("middle"); }
function widths_(sh, list) { list.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); }); }
function rule_() { return SpreadsheetApp.newConditionalFormatRule(); }
function list_(values) { return SpreadsheetApp.newDataValidation().requireValueInList(values, true).build(); }

function buildList_(sh) {
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]); head_(sh.getRange(1, 1, 1, HEADERS.length));
  sh.setFrozenRows(1); sh.setRowHeight(1, 34); widths_(sh, [150, 110, 105, 150, 115, 190, 120, 85, 95, 260, 220, 105, 120]);
  sh.getRange("A2:A").setNumberFormat("d mmm yyyy, h:mm am/pm"); sh.getRange("E2:E").setNumberFormat("@"); sh.getRange("G2:G").setNumberFormat("ddd d mmm yyyy");
  sh.getRange("A2:A").setHorizontalAlignment("left"); sh.getRange("G2:G").setHorizontalAlignment("left"); sh.getRange("H2:H").setNumberFormat("@"); sh.getRange("I2:I").setNumberFormat("#,##0"); sh.getRange("M2:M").setNumberFormat("@").setFontColor("#8a9299");
  sh.getRange("B2:B").setDataValidation(list_(["New", "Confirmed", "No-show", "Cancelled"])).setFontWeight("bold");
  sh.getRange("C2:C").setDataValidation(list_(BRANCHES)); sh.getRange("H2:H").setDataValidation(list_(TIMES));
  sh.getRange("F2:F").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(sh.getParent().getSheetByName(PRICES).getRange("A4:A100"), true).setAllowInvalid(true).build());
  sh.getRange("G2:G").setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
  sh.getRange("I2:I").setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).build());
  var st = sh.getRange("B2:B"), br = sh.getRange("C2:C"), rules = [];
  rules.push(rule_().whenFormulaSatisfied('=AND($D2<>"",$I2="")').setBackground("#ffd3dc").setRanges([sh.getRange("I2:I")]).build());
  [["New", "#ffe7b0"], ["Confirmed", "#cdebd3"], ["No-show", "#f6cfc9"], ["Cancelled", "#e2e5e7"]].forEach(function (x) { rules.push(rule_().whenTextEqualTo(x[0]).setBackground(x[1]).setRanges([st]).build()); });
  [["Hadigaun", "#f9dfe9"], ["Chakrapath", "#d8eff5"], ["Pulchowk", "#e4e7ea"]].forEach(function (x) { rules.push(rule_().whenTextEqualTo(x[0]).setBackground(x[1]).setRanges([br]).build()); });
  sh.setConditionalFormatRules(rules);
}

function buildPrices_(sh) {
  sh.getRange("A1").setValue("Prices").setFontSize(18).setFontWeight("bold");
  sh.getRange("A2").setValue("Type each price in the yellow column. New bookings then get their price by themselves. Change a single booking's price in its own row.").setFontColor(SOFT);
  sh.getRange("A3:C3").setValues([["Service or class", "Price (Rs)", "Note"]]); head_(sh.getRange("A3:C3")); sh.setFrozenRows(3); widths_(sh, [290, 120, 260]);
  if (sh.getLastRow() < 4) sh.getRange(4, 1, SERVICES.length, 1).setValues(SERVICES.map(function (s) { return [s]; }));
  sh.getRange("B4:B100").setNumberFormat("#,##0").setBackground("#fff8d6").setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).build());
}

/* ------------------------------------------------- dashboard formulas
   Revenue = Price of every row in "Confirmed" with status Confirmed and a visit date up to today.
   No-shows and cancelled visits are left out. Later visits are "booked ahead". */

var R = { status: "Confirmed!$B$2:$B", branch: "Confirmed!$C$2:$C", service: "Confirmed!$F$2:$F", date: "Confirmed!$G$2:$G", time: "Confirmed!$H$2:$H", price: "Confirmed!$I$2:$I" };
var PICK = "Calc!$B$1", YEAR = "Calc!$B$2", TODAY = "Calc!$B$3", WEEK = "Calc!$B$4", MONTH = "Calc!$B$5";
function when_(from, to, branch, service) {
  return R.status + ',"Confirmed",' + R.date + ',">="&' + from + ',' + R.date + ',"<"&' + to + ',' + R.date + ',"<="&' + TODAY + ',' + R.branch + ',' + branch + (service ? ',' + R.service + ',' + service : '');
}
function rev_(from, to, branch, service) { return 'SUMIFS(' + R.price + ',' + when_(from, to, branch || PICK, service) + ')'; }
function visits_(from, to, branch, service) { return 'COUNTIFS(' + when_(from, to, branch || PICK, service) + ')'; }
function y_(add) { return 'DATE(' + YEAR + (add ? '+(' + add + ')' : '') + ',1,1)'; }

function buildCalc_(sh) {
  sh.clear();
  sh.getRange("A1:B5").setFormulas([
    ['="Branch"', '=IF(Dashboard!$C$3="All branches","*",Dashboard!$C$3)'], ['="Year"', '=IF(Dashboard!$G$3="This year",YEAR(TODAY()),VALUE(Dashboard!$G$3))'],
    ['="Today"', '=TODAY()'], ['="Week starts (Sunday)"', '=TODAY()-WEEKDAY(TODAY())+1'], ['="Month starts"', '=DATE(YEAR(TODAY()),MONTH(TODAY()),1)']]);
  sh.getRange("B3:B5").setNumberFormat("d mmm yyyy");
  // every service with its revenue; column G ranks them and breaks ties
  var rows = []; for (var r = 2; r <= 81; r++) rows.push(['=IFERROR(INDEX(Prices!$A:$A,ROW()+2)&"","")', '=IF($D' + r + '="",0,' + rev_(y_(), y_(1), PICK, '$D' + r) + ')', '=IF($D' + r + '="",0,' + visits_(y_(), y_(1), PICK, '$D' + r) + ')', '=IF($E' + r + '>0,$E' + r + '-ROW()/1000000,0)']);
  sh.getRange("D1:G1").setValues([["Service", "Revenue", "Visits", "Rank"]]); sh.getRange(2, 4, 80, 4).setFormulas(rows);
  // month by branch, for the stacked chart
  sh.getRange("J1:M1").setValues([["Month"].concat(BRANCHES)]);
  var m = []; for (var i = 1; i <= 12; i++) { var a = 'DATE(' + YEAR + ',' + i + ',1)', z = 'DATE(' + YEAR + ',' + (i + 1) + ',1)'; m.push(['=TEXT(' + a + ',"mmm")'].concat(BRANCHES.map(function (b) { return '=' + rev_(a, z, '"' + b + '"'); }))); }
  sh.getRange(2, 10, 12, 4).setFormulas(m);
}

function title_(sh, row, text) { sh.getRange(row, 2).setFormula(text).setFontSize(14).setFontWeight("bold"); sh.setRowHeight(row, 30); }
function cols_(sh, row, names) { var g = sh.getRange(row, 2, 1, names.length); g.setValues([names]); head_(g); sh.getRange(row, 3, 1, names.length - 1).setHorizontalAlignment("right"); }
function total_(range) { range.setFontWeight("bold").setBackground(PEARL); }

function buildDash_(sh, calc) {
  sh.getCharts().forEach(function (c) { sh.removeChart(c); });
  sh.clear(); sh.setHiddenGridlines(true); widths_(sh, [22, 112, 112, 92, 92, 92, 92, 92, 92, 92, 92, 92, 92, 22]);
  sh.getRange("A1:N90").setFontColor(INK).setVerticalAlignment("middle");

  sh.getRange("B1").setValue("Clawsbydips").setFontSize(22).setFontWeight("bold"); sh.setRowHeight(1, 46);
  sh.getRange("B2").setFormula('=IF(COUNTIF(Confirmed!$M$2:$M,"SAMPLE*")>0,"SAMPLE DATA. These bookings and prices are made up. Clear them from the Clawsbydips menu.","Live numbers from the Confirmed tab, up to today.")').setFontColor(SOFT);
  sh.getRange("B3").setValue("Branch").setFontWeight("bold"); sh.getRange("F3").setValue("Year").setFontWeight("bold").setHorizontalAlignment("right");
  sh.getRange("C3:D3").merge(); sh.getRange("G3:H3").merge(); sh.setRowHeight(3, 32);
  var years = ["This year"]; for (var y = 2025; y <= 2036; y++) years.push(String(y));
  sh.getRange("C3").setValue("All branches").setDataValidation(list_(["All branches"].concat(BRANCHES)));
  sh.getRange("G3").setValue("This year").setDataValidation(list_(years));
  ["C3:D3", "G3:H3"].forEach(function (a) { sh.getRange(a).setBackground("#fff8d6").setFontWeight("bold").setHorizontalAlignment("center"); });
  sh.getRange("J3").setValue("Change the yellow boxes to filter.").setFontColor(SOFT);

  // six cards
  var nextWeek = WEEK + '+7', lastWeek = WEEK + '-7', nextMonth = 'EDATE(' + MONTH + ',1)', lastMonth = 'EDATE(' + MONTH + ',-1)';
  var ahead = R.status + ',"Confirmed",' + R.date + ',">"&' + TODAY + ',' + R.branch + ',' + PICK, money = ',"#,##0")';
  var cards = [
    ['="This week"', '=' + rev_(WEEK, nextWeek), '="Last week Rs "&TEXT(' + rev_(lastWeek, WEEK) + money, RS],
    ['="This month"', '=' + rev_(MONTH, nextMonth), '="Last month Rs "&TEXT(' + rev_(lastMonth, MONTH) + money, RS],
    ['="Year "&' + YEAR, '=' + rev_(y_(), y_(1)), '="Year before Rs "&TEXT(' + rev_(y_(-1), y_()) + money, RS],
    ['="Average per visit"', '=IFERROR($F$6/' + visits_(y_(), y_(1)) + ',0)', '=TEXT(' + visits_(y_(), y_(1)) + ',"#,##0")&" visits in "&' + YEAR, RS],
    ['="Booked ahead"', '=SUMIFS(' + R.price + ',' + ahead + ')', '=COUNTIFS(' + ahead + ')&" visits still to come"', RS],
    ['="To confirm"', "=COUNTIFS('New bookings'!$B$2:$B,\"New\",'New bookings'!$C$2:$C," + PICK + ')', '=COUNTIFS(' + R.status + ',"Confirmed",' + R.price + ',"",' + R.branch + ',' + PICK + ')&" confirmed with no price"', "0"]
  ];
  cards.forEach(function (c, i) {
    var col = 2 + i * 2;
    [5, 6, 7].forEach(function (r, k) { sh.getRange(r, col, 1, 2).merge().setBackground(PEARL).setHorizontalAlignment("left"); sh.getRange(r, col).setFormula(c[k]); });
    sh.getRange(5, col).setFontWeight("bold").setFontColor(SOFT); sh.getRange(6, col).setFontSize(18).setFontWeight("bold").setNumberFormat(c[3]).setFontColor(i === 5 ? PINK : INK); sh.getRange(7, col).setFontSize(9).setFontColor(SOFT);
    sh.getRange(5, col, 3, 2).setBorder(null, true, null, null, null, null, "#ffffff", SpreadsheetApp.BorderStyle.SOLID_THICK);
  });
  sh.setRowHeight(5, 28); sh.setRowHeight(6, 38); sh.setRowHeight(7, 26);

  // four answers
  var facts = [
    ['="Best month"', '=IF(MAX($C$14:$C$25)=0,"No revenue yet",TEXT(INDEX($B$14:$B$25,MATCH(MAX($C$14:$C$25),$C$14:$C$25,0)),"mmmm")&", Rs "&TEXT(MAX($C$14:$C$25),"#,##0"))'],
    ['="Top service"', '=IF($D$46=0,"No revenue yet",$B$46&", Rs "&TEXT($D$46,"#,##0"))'],
    ['="Top branch"', '=IF(MAX($C$62:$C$64)=0,"No revenue yet",INDEX($B$62:$B$64,MATCH(MAX($C$62:$C$64),$C$62:$C$64,0))&", Rs "&TEXT(MAX($C$62:$C$64),"#,##0"))'],
    ['="Busiest day"', '=IF(MAX($M$82:$M$88)=0,"No visits yet",INDEX($B$82:$B$88,MATCH(MAX($M$82:$M$88),$M$82:$M$88,0))&", "&MAX($M$82:$M$88)&" visits")']
  ];
  facts.forEach(function (f, i) {
    var col = 2 + i * 3;
    [9, 10].forEach(function (r, k) { sh.getRange(r, col, 1, 3).merge(); sh.getRange(r, col).setFormula(f[k]); });
    sh.getRange(9, col).setFontColor(SOFT); sh.getRange(10, col).setFontSize(12).setFontWeight("bold").setFontColor(PINK);
  });

  // by month: rows 14 to 25
  title_(sh, 12, '="Revenue by month, "&' + YEAR); cols_(sh, 13, ["Month", "Revenue", "Visits", "Average", "Change", "Share"]);
  var rows = [];
  for (var i = 1; i <= 12; i++) {
    var r = 13 + i, a = '$B' + r, z = 'EDATE($B' + r + ',1)', later = a + '>' + TODAY, before = i === 1 ? rev_('DATE(' + YEAR + '-1,12,1)', '$B14') : 'C' + (r - 1);
    rows.push(['=DATE(' + YEAR + ',' + i + ',1)', '=IF(' + later + ',"",' + rev_(a, z) + ')', '=IF(' + later + ',"",' + visits_(a, z) + ')', '=IF(N(D' + r + ')=0,"",C' + r + '/D' + r + ')',
      '=IF(' + later + ',"",IF(' + z + '>' + TODAY + ',"so far",IFERROR(C' + r + '/' + before + '-1,"")))', '=IF(N(C' + r + ')=0,"",C' + r + '/SUM($C$14:$C$25))']);
  }
  rows.push(['="Total"', '=SUM(C14:C25)', '=SUM(D14:D25)', '=IFERROR(C26/D26,"")', '=""', '=IF(C26=0,"",SUM(G14:G25))']);
  sh.getRange(14, 2, 13, 6).setFormulas(rows); sh.getRange("B14:B25").setNumberFormat("mmm yyyy").setHorizontalAlignment("left"); money_(sh, 14, 26); sh.getRange("F14:G26").setNumberFormat("0%"); total_(sh.getRange("B26:G26"));

  // last 12 weeks: rows 30 to 41
  title_(sh, 28, '="Revenue by week, last 12 weeks"'); cols_(sh, 29, ["Week from", "Revenue", "Visits", "Average", "Change"]);
  rows = [];
  for (i = 0; i < 12; i++) {
    r = 30 + i; a = '$B' + r; z = '$B' + r + '+7';
    rows.push(['=' + WEEK + '-' + (11 - i) * 7, '=' + rev_(a, z), '=' + visits_(a, z), '=IF(D' + r + '=0,"",C' + r + '/D' + r + ')', i === 11 ? '="so far"' : '=IFERROR(C' + r + '/' + (i ? 'C' + (r - 1) : rev_('$B30-7', '$B30')) + '-1,"")']);
  }
  sh.getRange(30, 2, 12, 5).setFormulas(rows); sh.getRange("B30:B41").setNumberFormat("d mmm").setHorizontalAlignment("left"); money_(sh, 30, 41); sh.getRange("F30:F41").setNumberFormat("0%");

  // services: rows 46 to 55, everything else 56, total 57
  title_(sh, 44, '="Which service earns most, "&' + YEAR); cols_(sh, 45, ["Service", "", "Revenue", "Visits", "Average", "Share"]);
  rows = [];
  for (i = 1; i <= 10; i++) {
    r = 45 + i; var at = 'MATCH(LARGE(Calc!$G$2:$G$81,' + i + '),Calc!$G$2:$G$81,0)', has = 'LARGE(Calc!$G$2:$G$81,' + i + ')>0';
    rows.push(['=IF(' + has + ',INDEX(Calc!$D$2:$D$81,' + at + '),"")', '=""', '=IF(' + has + ',INDEX(Calc!$E$2:$E$81,' + at + '),0)', '=IF(' + has + ',INDEX(Calc!$F$2:$F$81,' + at + '),0)', '=IF(E' + r + '=0,"",D' + r + '/E' + r + ')', '=IF($D$57=0,"",D' + r + '/$D$57)']);
  }
  rows.push(['="All other services"', '=""', '=D57-SUM(D46:D55)', '=E57-SUM(E46:E55)', '=IF(E56=0,"",D56/E56)', '=IF($D$57=0,"",D56/$D$57)']);
  rows.push(['="Total"', '=""', '=' + rev_(y_(), y_(1)), '=' + visits_(y_(), y_(1)), '=IF(E57=0,"",D57/E57)', '=IF($D$57=0,"",1)']);
  sh.getRange(46, 2, 12, 6).setFormulas(rows); sh.getRange("C45:C57").clearContent(); sh.getRange("B45:C57").mergeAcross(); sh.getRange("D46:D57").setNumberFormat(RS); sh.getRange("E46:E57").setNumberFormat("#,##0"); sh.getRange("F46:F57").setNumberFormat(RS); sh.getRange("G46:G57").setNumberFormat("0%"); total_(sh.getRange("B57:G57"));

  // branches: rows 62 to 64. Always all three, whatever the filter says
  title_(sh, 60, '="The three branches, "&' + YEAR); cols_(sh, 61, ["Branch", "Revenue", "Visits", "Average", "Share", "No-shows"]);
  rows = BRANCHES.map(function (b, k) { r = 62 + k; return ['="' + b + '"', '=' + rev_(y_(), y_(1), '$B' + r), '=' + visits_(y_(), y_(1), '$B' + r), '=IF(D' + r + '=0,"",C' + r + '/D' + r + ')', '=IF($C$65=0,"",C' + r + '/$C$65)', '=COUNTIFS(' + R.status + ',"No-show",' + R.date + ',">="&' + y_() + ',' + R.date + ',"<"&' + y_(1) + ',' + R.branch + ',$B' + r + ')']; });
  rows.push(['="Total"', '=SUM(C62:C64)', '=SUM(D62:D64)', '=IF(D65=0,"",C65/D65)', '=IF(C65=0,"",SUM(F62:F64))', '=SUM(G62:G64)']);
  sh.getRange(62, 2, 4, 6).setFormulas(rows); money_(sh, 62, 65); sh.getRange("F62:F65").setNumberFormat("0%"); total_(sh.getRange("B65:G65"));

  // years: rows 70 to 74
  title_(sh, 68, '="Revenue by year"'); cols_(sh, 69, ["Year", "Revenue", "Visits", "Average", "Change"]);
  rows = [];
  for (i = 0; i < 5; i++) { r = 70 + i; a = 'DATE($B' + r + ',1,1)'; z = 'DATE($B' + r + '+1,1,1)'; rows.push(['=' + YEAR + '-' + (4 - i), '=' + rev_(a, z), '=' + visits_(a, z), '=IF(D' + r + '=0,"",C' + r + '/D' + r + ')', '=IF($B' + r + '=YEAR(' + TODAY + '),"so far",IFERROR(C' + r + '/' + (i ? 'C' + (r - 1) : '0') + '-1,""))']); }
  sh.getRange(70, 2, 5, 5).setFormulas(rows); sh.getRange("B70:B74").setNumberFormat("0").setHorizontalAlignment("left"); money_(sh, 70, 74); sh.getRange("F70:F74").setNumberFormat("0%");

  // busy times: rows 82 to 88
  title_(sh, 79, '="When clients come, visits in "&' + YEAR); sh.getRange("B80").setValue("Darker means busier. Use it to plan staff.").setFontColor(SOFT);
  cols_(sh, 81, ["Day"].concat(TIMES, ["Total"]));
  var who = '(((' + R.branch + '=' + PICK + ')+(' + PICK + '="*"))>0)', base = '(' + R.status + '="Confirmed")*(' + R.date + '<=' + TODAY + ')*(YEAR(' + R.date + ')=' + YEAR + ')*' + who;
  rows = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(function (d, k) {
    var day = base + '*(WEEKDAY(' + R.date + ')=' + (k + 1) + ')';
    return ['="' + d + '"'].concat(TIMES.map(function (t, j) { return '=SUMPRODUCT(' + day + '*(' + R.time + '="' + t + '"))'; }), ['=SUMPRODUCT(' + day + ')']);
  });
  sh.getRange(82, 2, 7, 12).setFormulas(rows); sh.getRange("C82:L88").setNumberFormat("0;;").setHorizontalAlignment("center"); sh.getRange("M82:M88").setFontWeight("bold");
  sh.setConditionalFormatRules([
    rule_().setGradientMinpoint("#ffffff").setGradientMaxpoint("#ee8db5").setRanges([sh.getRange("C82:L88")]).build(),
    rule_().whenFormulaSatisfied('=AND(N($C14)>0,$C14=MAX($C$14:$C$25))').setBackground("#f9dfe9").setRanges([sh.getRange("B14:G25")]).build()
  ].concat([14, 30, 70].map(function (a) { // falls in red
    return rule_().whenFormulaSatisfied("=AND(ISNUMBER($F" + a + "),$F" + a + "<0)").setFontColor("#b3261e").setRanges([sh.getRange("F" + a + ":F" + (a === 70 ? 74 : a + 11))]).build();
  })));
  ["F14:F25", "F30:F41", "F70:F74"].forEach(function (a) { sh.getRange(a).setHorizontalAlignment("right"); });
  ["B14:G26", "B30:F41", "B46:G57", "B62:G65", "B70:F74", "B82:M88"].forEach(function (a) { sh.getRange(a).setBorder(null, null, true, null, null, true, LINE, SpreadsheetApp.BorderStyle.SOLID); });

  // charts sit beside their tables
  var chart = function (type, ranges, row, height, title, options) {
    var b = sh.newChart().setChartType(type).setNumHeaders(1).setPosition(row, 9, 0, 0).setOption("title", title).setOption("width", 460).setOption("height", height).setOption("legend", { position: "none" }).setOption("colors", [PINK]);
    ranges.forEach(function (g) { b.addRange(g); }); Object.keys(options || {}).forEach(function (k) { b.setOption(k, options[k]); });
    sh.insertChart(b.build());
  };
  var T = Charts.ChartType;
  chart(T.COLUMN, [sh.getRange("B13:C25")], 12, 315, "Revenue by month (Rs)");
  chart(T.COLUMN, [sh.getRange("B29:C41")], 28, 300, "Revenue by week (Rs)", { colors: [AQUA] });
  chart(T.BAR, [sh.getRange("B45:B55"), sh.getRange("D45:D55")], 44, 300, "Top 10 services (Rs)");
  chart(T.COLUMN, [calc.getRange("J1:M13")], 60, 370, "Revenue by month and branch (Rs)", { isStacked: true, legend: { position: "top" }, colors: [PINK, AQUA, SLATE] });
  lock_(sh, ["C3:D3", "G3:H3"]);
}
function money_(sh, a, z) { sh.getRange("C" + a + ":C" + z).setNumberFormat(RSD); sh.getRange("D" + a + ":D" + z).setNumberFormat("#,##0"); sh.getRange("E" + a + ":E" + z).setNumberFormat(RS); }

/** One tab per branch: what is coming up, in time order. Staff only read it. */
function buildBranch_(sh, b) {
  sh.clear(); widths_(sh, [130, 90, 160, 120, 200, 100, 260, 240]); sh.setHiddenGridlines(true);
  sh.getRange("A1").setValue(b).setFontSize(20).setFontWeight("bold"); sh.setRowHeight(1, 42);
  var mine = ',' + R.branch + ',"' + b + '"', on = R.status + ',"Confirmed"' + mine;
  sh.getRange("A2").setFormula('="Today: "&COUNTIFS(' + on + ',' + R.date + ',' + TODAY + ')&" visits.   Booked ahead: "&COUNTIFS(' + on + ',' + R.date + ',">"&' + TODAY + ")&\".   Waiting to confirm: \"&COUNTIFS('New bookings'!$B$2:$B,\"New\",'New bookings'!$C$2:$C,\"" + b + '")&".   This month so far: Rs "&TEXT(' + rev_(MONTH, 'EDATE(' + MONTH + ',1)', '"' + b + '"') + ',"#,##0")').setFontWeight("bold").setFontColor(PINK);
  sh.getRange("A3").setValue("Updates by itself from the Confirmed tab. Change a booking there, not here.").setFontColor(SOFT);
  sh.getRange("A4:H4").setValues([["Date", "Time", "Name", "Phone", "Service", "Price (Rs)", "Nail set", "Note"]]); head_(sh.getRange("A4:H4")); sh.setFrozenRows(4);
  sh.getRange("A5").setFormula('=ARRAYFORMULA(IFERROR(ARRAY_CONSTRAIN(SORT(FILTER({Confirmed!$G$2:$H,Confirmed!$D$2:$F,Confirmed!$I$2:$K,IFERROR(TIMEVALUE(Confirmed!$H$2:$H),0)},Confirmed!$C$2:$C="' + b + '",Confirmed!$B$2:$B="Confirmed",Confirmed!$G$2:$G>=TODAY()),1,TRUE,9,TRUE),500,8),"Nothing booked yet"))');
  sh.getRange("A5:A").setNumberFormat("ddd d mmm").setHorizontalAlignment("left"); sh.getRange("F5:F").setNumberFormat("#,##0"); sh.getRange("D5:D").setNumberFormat("@"); sh.getRange("B5:B").setNumberFormat("@");
  sh.setConditionalFormatRules([rule_().whenFormulaSatisfied("=$A5=TODAY()").setBackground("#f9dfe9").setRanges([sh.getRange("A5:H")]).build()]);
  lock_(sh, []);
}

/** Warns before somebody types over a formula. */
function lock_(sh, free) {
  try {
    sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach(function (p) { p.remove(); });
    var p = sh.protect().setDescription("Formulas"); if (free.length) p.setUnprotectedRanges(free.map(function (a) { return sh.getRange(a); })); p.setWarningOnly(true);
  } catch (err) { console.error("Protection not set: " + err); }
}

/* ------------------------------------------------------------- sample data */

/** Made-up bookings, to see how everything works. Every sample ID starts with SAMPLE. */
function addSample() {
  clearSample();
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ps = ss.getSheetByName(PRICES), seed = 20270101;
  var rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
  var weighted = function (list) { var t = 0, x; list.forEach(function (i) { t += i[1]; }); x = rnd() * t; for (var i = 0; i < list.length; i++) { x -= list[i][1]; if (x <= 0) return list[i][0]; } return list[0][0]; };
  var made = { "Gel extension": 2500, "Builder gel": 2200, "Acrylic": 2800, "French": 1500, "Chrome": 1800, "Nail art": 1200, "Extension removal": 500, "Manicure": 900, "Pedicure": 1200, "Lash extensions": 2500, "Lash lift": 1800, "Global hair colour": 4500, "Highlights": 5000, "Hair botox": 6000, "Bridal makeup": 15000, "Newari makeup": 8000, "Party makeup": 3500, "Facial": 2000, "Waxing": 1500, "Threading": 200, "Bridal package": 35000, "Nail extension course": 25000, "10-day beginner nail course": 15000, "Master course for working abroad": 60000, "Lash course": 18000, "Manicure and pedicure course": 12000, "Hair course": 30000, "Self makeup class": 8000 };
  var n = ps.getLastRow() - 3, list = ps.getRange(4, 1, n, 3).getValues();
  ps.getRange(4, 2, n, 2).setValues(list.map(function (r) { return r[1] === "" && made[r[0]] ? [made[r[0]], "Sample price"] : [r[1], r[2]]; }));
  var price = priceList_(), day = 864e5, now = today_().getTime(), c = 0;
  var mix = [["Gel extension", 26], ["Pedicure", 11], ["Lash extensions", 9], ["French", 8], ["Chrome", 8], ["Nail art", 7], ["Manicure", 7], ["Builder gel", 6], ["Lash lift", 5], ["Global hair colour", 4], ["Party makeup", 4], ["Facial", 4], ["Threading", 4], ["Waxing", 3], ["Hair botox", 2], ["Extension removal", 3], ["Bridal makeup", 1.4], ["Newari makeup", 1], ["Nail extension course", .8], ["Bridal package", .5]];
  var people = ["Sita", "Asmita", "Priya", "Rojina", "Anju", "Sabina", "Kabita", "Nisha", "Puja", "Riya", "Sneha", "Binita"];
  var row = function (when, status) {
    var s = weighted(mix), r = blank_(); c++;
    r[COL.at] = new Date(Math.min(when, now) - Math.ceil(rnd() * 5) * day + 36e5 * 6); r[COL.status] = status; r[COL.branch] = weighted([["Hadigaun", 38], ["Chakrapath", 27], ["Pulchowk", 35]]);
    r[COL.name] = pick(people) + " (sample)"; r[COL.phone] = "'98000" + String(10000 + c).slice(-5); r[COL.service] = s; r[COL.date] = new Date(when); r[COL.time] = "'" + weighted(TIMES.map(function (t, i) { return [t, [3, 5, 8, 7, 9, 10, 11, 12, 9, 5][i]]; }));
    r[COL.price] = price[s] || ""; r[COL.type] = /course|class/.test(s) ? "Class" : "Appointment"; r[COL.id] = "SAMPLE-" + c; return r;
  };
  var ok = [], fresh = [], off = [];
  for (var d = -425; d <= 9; d++) {
    var when = now + d * day, date = new Date(when + 6 * 36e5), busy = [.8, .9, 1, 1, 1.05, 1, .9, .8, 1.15, 1.35, 1.5, 1.45][date.getUTCMonth()] * (d < -60 ? .75 + (d + 425) / 1100 : 1.1) * (date.getUTCDay() === 6 ? 1.7 : date.getUTCDay() === 5 ? 1.3 : 1), k = Math.round(busy * 1.5 + rnd() * 1.4 - .5) * (d > 0 ? 1 - d / 14 : 1);
    for (var j = 0; j < k; j++) { var x = rnd(); if (x < .05) off.push(row(when, "Cancelled")); else ok.push(row(when, d < 0 && x < .09 ? "No-show" : "Confirmed")); }
  }
  for (j = 0; j < 7; j++) fresh.push(row(now + Math.ceil(rnd() * 8) * day, "New"));
  [[NEW, fresh], [OK, ok], [OFF, off]].forEach(function (p) { var sh = ss.getSheetByName(p[0]), at = sh.getLastRow() + 1; if (sh.getMaxRows() < at + p[1].length) sh.insertRowsAfter(sh.getMaxRows(), at + p[1].length - sh.getMaxRows()); sh.getRange(at, 1, p[1].length, HEADERS.length).setValues(p[1]); });
  ss.getSheetByName(DASH).getRange("G3").setValue(String(new Date(now - 60 * day).getFullYear())); // a full year to look at, even in January
}

/** Removes only the sample rows and sample prices. Real ones stay. */
function clearSample() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  [NEW, OK, OFF].forEach(function (n) {
    var sh = ss.getSheetByName(n), k = sh.getLastRow() - 1; if (k < 1) return;
    var all = sh.getRange(2, 1, k, HEADERS.length), keep = all.getValues().filter(function (r) { return String(r[COL.id]).indexOf("SAMPLE") !== 0; });
    if (keep.length === k) return;
    all.clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, HEADERS.length).setValues(keep.map(function (r) { return r.map(function (x, c) { return c === COL.phone || c === COL.time || c === COL.id ? asText_(x) : typeof x === "string" ? text_(x) : x; }); }));
  });
  ss.getSheetByName(DASH).getRange("G3").setValue("This year");
  var ps = ss.getSheetByName(PRICES), m = ps.getLastRow() - 3;
  if (m > 0) { var g = ps.getRange(4, 2, m, 2); g.setValues(g.getValues().map(function (r) { return r[1] === "Sample price" ? ["", ""] : r; })); }
}
