function sendWhatsAppNotification(booking, templateName, parameters) {
  var props = PropertiesService.getScriptProperties();
  var phoneId = props.getProperty('WA_PHONE_NUMBER_ID') || props.getProperty('WHATSAPP_PHONE_ID');
  var token = props.getProperty('WA_ACCESS_TOKEN') || props.getProperty('WHATSAPP_TOKEN');
  var phone = String(booking.phone || '').replace(/\D/g, '');
  if (!phoneId || !token) {
    Logger.log('WhatsApp not configured; notification skipped for ' + templateName);
    return { skipped: true };
  }

  var components = parameters && parameters.length ? [{
    type: 'body',
    parameters: parameters.map(function (value) { return { type: 'text', text: String(value) }; })
  }] : [];

  var response = UrlFetchApp.fetch('https://graph.facebook.com/v21.0/' + phoneId + '/messages', {
    method: 'post',
    headers: { 'Authorization': 'Bearer ' + token },
    contentType: 'application/json',
    payload: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone,
      type: 'template',
      template: { name: templateName, language: { code: 'en' }, components: components }
    }),
    muteHttpExceptions: true
  });
  if (response.getResponseCode() >= 300) throw new Error('WhatsApp API failed: ' + response.getContentText());
  return JSON.parse(response.getContentText());
}
