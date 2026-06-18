/**
 * Pakasir webhook handler + transaction create
 * Webhook URL: URL deployment Apps Script ini (set di dashboard Pakasir > Edit Proyek)
 *
 * Script Properties:
 *   PAKASIR_SLUG      - slug proyek Pakasir
 *   PAKASIR_API_KEY   - API key proyek Pakasir
 */

function handlePakasirWebhook(data) {
  if (data.status !== "completed") {
    return jsonOut({
      success: true,
      message: "Status bukan completed, diabaikan",
    });
  }

  const props = PropertiesService.getScriptProperties();
  const slug = props.getProperty("PAKASIR_SLUG");
  const apiKey = props.getProperty("PAKASIR_API_KEY");

  // Verifikasi via Transaction Detail API
  var verifyUrl =
    "https://app.pakasir.com/api/transactiondetail" +
    "?project=" +
    slug +
    "&amount=" +
    data.amount +
    "&order_id=" +
    data.order_id +
    "&api_key=" +
    apiKey;

  var verifyRes = UrlFetchApp.fetch(verifyUrl, { muteHttpExceptions: true });
  var verified = JSON.parse(verifyRes.getContentText());

  if (
    !verified.transaction ||
    verified.transaction.status !== "completed" ||
    verified.transaction.amount !== data.amount
  ) {
    return jsonOut({ success: false, error: "Verifikasi gagal" });
  }

  // Update sheet
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  var lastRow = sheet.getLastRow();
  var orderRefCol = 18; // R
  var statusCol = 17; // Q
  var paidAtCol = 19; // S

  for (var i = 2; i <= lastRow; i++) {
    var ref = sheet.getRange(i, orderRefCol).getValue();
    if (ref === data.order_id) {
      sheet.getRange(i, statusCol).setValue("paid");
      sheet
        .getRange(i, paidAtCol)
        .setValue(data.completed_at || new Date().toISOString());

      var name = sheet.getRange(i, 2).getValue();
      var schedule = sheet.getRange(i, 4).getValue();
      var pickup = sheet.getRange(i, 5).getValue();
      var dropoff = sheet.getRange(i, 7).getValue();
      var dp = sheet.getRange(i, 15).getValue();

      sendFcmNotification({
        title: "DP masuk! " + name,
        body:
          "Rp" +
          Number(dp).toLocaleString("id") +
          " — " +
          pickup +
          " → " +
          dropoff +
          " (" +
          schedule +
          ")",
        orderRef: ref,
      });

      break;
    }
  }

  return jsonOut({ success: true });
}

function createPakasirTransaction(orderRef, amount) {
  var props = PropertiesService.getScriptProperties();
  var slug = props.getProperty("PAKASIR_SLUG");
  var apiKey = props.getProperty("PAKASIR_API_KEY");

  var res = UrlFetchApp.fetch(
    "https://app.pakasir.com/api/transactioncreate/qris",
    {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({
        project: slug,
        order_id: orderRef,
        amount: amount,
        api_key: apiKey,
      }),
      muteHttpExceptions: true,
    },
  );

  return JSON.parse(res.getContentText());
}
