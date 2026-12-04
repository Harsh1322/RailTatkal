function createRazorpayOrder(booking) {
  var props = PropertiesService.getScriptProperties();
  var keyId = props.getProperty('PG_KEY_ID') || props.getProperty('RAZORPAY_KEY_ID');
  var keySecret = props.getProperty('PG_KEY_SECRET') || props.getProperty('RAZORPAY_KEY_SECRET');
  if (!keyId || !keySecret) throw new Error('Payment gateway is not configured');

  var amountPaise = booking.serviceFee * 100;
  var response = UrlFetchApp.fetch('https://api.razorpay.com/v1/orders', {
    method: 'post',
    headers: { 'Authorization': 'Basic ' + Utilities.base64Encode(keyId + ':' + keySecret) },
    contentType: 'application/json',
    payload: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: booking.bookingId,
      notes: { bookingId: booking.bookingId }
    }),
    muteHttpExceptions: true
  });
  var code = response.getResponseCode();
  var body = JSON.parse(response.getContentText());
  if (code < 200 || code >= 300) throw new Error(body.error && body.error.description ? body.error.description : 'Unable to create payment order');
  return body;
}

function verifyRazorpaySignature(payload, signature) {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('PG_KEY_SECRET') || props.getProperty('RAZORPAY_KEY_SECRET');
  if (!secret) throw new Error('Payment gateway secret is not configured');
  var expected = Utilities.computeHmacSha256Signature(payload, secret)
    .map(function (byte) { return ('0' + (byte & 255).toString(16)).slice(-2); }).join('');
  return expected === String(signature).toLowerCase();
}

function refundRazorpayPayment(paymentId, amountPaise) {
  var props = PropertiesService.getScriptProperties();
  var keyId = props.getProperty('PG_KEY_ID') || props.getProperty('RAZORPAY_KEY_ID');
  var keySecret = props.getProperty('PG_KEY_SECRET') || props.getProperty('RAZORPAY_KEY_SECRET');
  if (!keyId || !keySecret) throw new Error('Payment gateway is not configured');

  var payload = amountPaise ? JSON.stringify({ amount: amountPaise }) : '{}';
  var response = UrlFetchApp.fetch('https://api.razorpay.com/v1/payments/' + encodeURIComponent(paymentId) + '/refund', {
    method: 'post',
    headers: { 'Authorization': 'Basic ' + Utilities.base64Encode(keyId + ':' + keySecret) },
    contentType: 'application/json',
    payload: payload,
    muteHttpExceptions: true
  });
  if (response.getResponseCode() >= 300) throw new Error('Refund failed: ' + response.getContentText());
  return JSON.parse(response.getContentText());
}

function verifyRazorpayWebhookSignature(payload, signature, secret) {
  var expectedBytes = Utilities.computeHmacSha256Signature(payload, secret);
  var expected = expectedBytes
    .map(function (byte) { return ('0' + (byte & 255).toString(16)).slice(-2); }).join('');
  return expected === String(signature).toLowerCase();
}
