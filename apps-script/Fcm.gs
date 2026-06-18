/**
 * FCM HTTP v1 sender
 * Kirim push notification ke HP bapak via Firebase Cloud Messaging
 */

function sendFcmNotification(payload) {
  const props = PropertiesService.getScriptProperties();
  const projectId = props.getProperty("FCM_PROJECT_ID");
  const deviceToken = props.getProperty("FCM_DEVICE_TOKEN");

  const accessToken = getFcmAccessToken();

  const message = {
    message: {
      token: deviceToken,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: {
        orderRef: payload.orderRef || "",
        click_action: "OPEN_BOOKING",
      },
      android: {
        priority: "high",
        notification: {
          channel_id: "jemputpak_booking",
          sound: "default",
        },
      },
    },
  };

  const res = UrlFetchApp.fetch(
    "https://fcm.googleapis.com/v1/projects/" + projectId + "/messages:send",
    {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + accessToken },
      payload: JSON.stringify(message),
      muteHttpExceptions: true,
    }
  );

  if (res.getResponseCode() !== 200) {
    console.error("FCM error:", res.getContentText());
  }
}

function getFcmAccessToken() {
  const props = PropertiesService.getScriptProperties();
  const email = props.getProperty("FCM_CLIENT_EMAIL");
  const key = props.getProperty("FCM_PRIVATE_KEY").replace(/\\n/g, "\n");

  const now = Math.floor(Date.now() / 1000);
  const header = Utilities.base64EncodeWebSafe(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = Utilities.base64EncodeWebSafe(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );

  const signatureInput = header + "." + claim;
  const signature = Utilities.base64EncodeWebSafe(
    Utilities.computeRsaSha256Signature(signatureInput, key)
  );
  const jwt = signatureInput + "." + signature;

  const tokenRes = UrlFetchApp.fetch("https://oauth2.googleapis.com/token", {
    method: "post",
    payload: {
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    },
    muteHttpExceptions: true,
  });

  return JSON.parse(tokenRes.getContentText()).access_token;
}
