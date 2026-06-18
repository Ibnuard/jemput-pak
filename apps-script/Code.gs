/**
 * JemputPak - Google Apps Script Backend (router)
 *
 * Sheet "Bookings" header row 1 (19 kolom):
 *   A timestamp | B name | C wa | D schedule
 *   E pickup | F pickupDetail | G dropoff | H dropoffDetail
 *   I pickupCoord | J dropoffCoord
 *   K deadheadKm | L tripKm | M totalKm
 *   N total | O dp | P sisa | Q status
 *   R orderRef | S paidAt
 *
 * Deploy: Deploy > New deployment > Web app
 *   - Execute as: Me
 *   - Who has access: Anyone
 *
 * Script Properties (Project Settings > Script Properties):
 *   PAKASIR_SLUG         - slug proyek Pakasir
 *   PAKASIR_API_KEY      - API key proyek Pakasir
 *   FCM_PROJECT_ID       - project id Firebase
 *   FCM_CLIENT_EMAIL     - service account client_email
 *   FCM_PRIVATE_KEY      - service account private_key (termasuk \n)
 *   FCM_DEVICE_TOKEN     - FCM token HP bapak
 */

const SHEET_NAME = "Bookings";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    // Pakasir webhook punya field { order_id, status, amount, project, ... }
    if (data && data.order_id && data.status && data.project) {
      return handlePakasirWebhook(data);
    }

    return handleBooking(data);
  } catch (err) {
    return jsonOut({ success: false, error: err.message });
  }
}

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;

  if (action === "status") {
    return handleStatusQuery(e.parameter.order_id);
  }

  if (action === "history") {
    return handleHistoryQuery(e.parameter.wa);
  }

  return jsonOut({ status: "JemputPak API is running" });
}

function normalizePhone(input) {
  var digits = String(input || "").replace(/\D/g, "");
  if (digits.indexOf("62") === 0) digits = "0" + digits.slice(2);
  else if (digits.indexOf("8") === 0) digits = "0" + digits;
  return digits;
}

function handleStatusQuery(orderId) {
  if (!orderId) {
    return jsonOut({ success: false, error: "order_id wajib diisi" });
  }

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  var lastRow = sheet.getLastRow();
  var orderRefCol = 18;

  for (var i = 2; i <= lastRow; i++) {
    var ref = sheet.getRange(i, orderRefCol).getValue();
    if (ref === orderId) {
      var row = sheet.getRange(i, 1, 1, 19).getValues()[0];
      return jsonOut({
        success: true,
        booking: rowToBooking(row),
      });
    }
  }

  return jsonOut({ success: false, error: "Pesanan tidak ditemukan" });
}

function handleHistoryQuery(wa) {
  if (!wa) {
    return jsonOut({ success: false, error: "wa wajib diisi" });
  }

  var normalized = normalizePhone(wa);
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  var lastRow = sheet.getLastRow();
  var results = [];

  for (var i = 2; i <= lastRow; i++) {
    var rowWa = normalizePhone(sheet.getRange(i, 3).getValue());
    if (rowWa === normalized) {
      var row = sheet.getRange(i, 1, 1, 19).getValues()[0];
      results.push(rowToBooking(row));
    }
  }

  results.reverse();

  return jsonOut({ success: true, bookings: results });
}

function rowToBooking(row) {
  return {
    timestamp: row[0],
    name: row[1],
    wa: row[2],
    schedule: row[3],
    pickup: row[4],
    pickupDetail: row[5],
    dropoff: row[6],
    dropoffDetail: row[7],
    pickupCoord: row[8],
    dropoffCoord: row[9],
    deadheadKm: row[10],
    tripKm: row[11],
    totalKm: row[12],
    total: row[13],
    dp: row[14],
    sisa: row[15],
    status: row[16],
    orderRef: row[17],
    paidAt: row[18],
  };
}

function handleBooking(data) {
  const sheet =
    SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);

  const orderRef = "JP-" + Date.now();

  sheet.appendRow([
    new Date().toISOString(),
    data.name,
    data.wa,
    data.schedule,
    data.pickup,
    data.pickupDetail || "",
    data.dropoff,
    data.dropoffDetail || "",
    data.pickupCoord,
    data.dropoffCoord,
    data.deadheadKm,
    data.tripKm,
    data.totalKm,
    data.total,
    data.dp,
    data.sisa,
    "pending",
    orderRef,
    "",
  ]);

  return jsonOut({ success: true, orderRef: orderRef });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(
    JSON.stringify(obj)
  ).setMimeType(ContentService.MimeType.JSON);
}

