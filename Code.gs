var SHEET_NAMES = {
  BOOKINGS: 'Bookings',
  PAYMENTS: 'Payments',
  EVENTS: 'Events',
  TICKET_FILES: 'TicketFiles'
};

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Tatkal Booking Scheduler')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(request) {
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('RAZORPAY_WEBHOOK_SECRET');
    var signature = request.headers && request.headers['X-Razorpay-Signature'];
    if (!secret || !signature) return jsonResponse({ ok: false, error: 'Webhook is not configured' }, 401);
    if (!verifyRazorpayWebhookSignature(request.postData.contents, signature, secret)) {
      return jsonResponse({ ok: false, error: 'Invalid webhook signature' }, 401);
    }
    var event = JSON.parse(request.postData.contents);
    if (event.event === 'payment.captured') {
      var payment = event.payload && event.payload.payment && event.payload.payment.entity;
      if (payment) recordCapturedPayment(payment);
    }
    return jsonResponse({ ok: true });
  } catch (error) {
    Logger.log(error);
    return jsonResponse({ ok: false, error: error.message || String(error) }, 400);
  }
}

function jsonResponse(value, status) {
  var output = ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
  return output;
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function setupPilot() {
  var ss = getDatabase();
  createSheet(ss, 'Config', ['key','value']);
  createSheet(ss, 'Stations', ['code','name']);
  createSheet(ss, 'Trains', ['trainNo','trainName','runDays','classes','originCode','destCode']);
  createSheet(ss, 'TrainStops', ['trainNo','seq','stationCode','dayOffset','arrival','departure']);
  createSheet(ss, 'Slots', ['slotKey','tatkalDate','time','bookingId','status','heldAt']);
  createSheet(ss, 'Passengers', ['bookingId','seq','name','age','gender','berthPreference']);
  createSheet(ss, 'Notifications', ['id','bookingId','template','toPhone','status','sentAt','error']);
  createSheet(ss, 'AuditLog', ['timestamp','actor','bookingId','action','from','to']);
  createSheet(ss, SHEET_NAMES.BOOKINGS, [
    'bookingId','slotKey','tatkalDate','slot','journeyDate','trainNumber','from','to','travelClass',
    'passengersJson','acceptWlRac','phone','email','status','serviceFee','paymentOrderId',
    'paymentId','holdExpiresAt','createdAt','updatedAt','pnr','ticketCost','operatorNotes'
  ]);
  createSheet(ss, SHEET_NAMES.PAYMENTS, [
    'paymentId','bookingId','orderId','amount','currency','status','signatureValid','providerEvent','createdAt'
  ]);
  createSheet(ss, SHEET_NAMES.EVENTS, [
    'eventId','bookingId','eventType','details','createdAt'
  ]);
  createSheet(ss, SHEET_NAMES.TICKET_FILES, [
    'bookingId','driveFileId','fileUrl','releasedAt'
  ]);
  return 'Pilot sheets created';
}

function neutralizeFormula(value) {
  var text = String(value == null ? '' : value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function getFormOptions() {
  var props = PropertiesService.getScriptProperties();
  return {
    ok: true,
    data: {
      slots: [
        { time: '10:00', classes: ['1A','2A','3A','3E'], label: '10:00 AM - AC' },
        { time: '11:00', classes: ['SL'], label: '11:00 AM - Sleeper' }
      ],
      fees: { '1A': 400, '2A': 300, '3A': 200, '3E': 200, 'SL': 100 },
      holdMinutes: Number(props.getProperty('HOLD_MINUTES') || 15)
    }
  };
}

function computeBooking(payload) {
  try {
    var booking = TatkalLogic.validateBooking({
      trainNumber: payload.trainNo || payload.trainNumber,
      from: payload.fromStation || payload.from,
      to: payload.toStation || payload.to,
      journeyDate: payload.journeyDate,
      slot: payload.slot,
      travelClass: payload.class || payload.travelClass,
      passengers: payload.passengers
    });
    var train = getTrainDetails(booking.trainNumber);
    TatkalLogic.validateRoute(train, booking.from, booking.to);
    return { ok: true, data: booking };
  } catch (error) {
    return { ok: false, error: { code: 'INVALID_INPUT', message: error.message || String(error) } };
  }
}

function searchStations(q) {
  var query = String(q || '').trim().toUpperCase();
  var trains = getTrainList();
  var seen = {};
  var stations = [];
  trains.forEach(function (train) {
    (train.route || []).forEach(function (station) {
      var code = typeof station === 'string' ? station : (station.code || '');
      var name = typeof station === 'string' ? station : (station.name || station.code || '');
      code = String(code).toUpperCase();
      if (code && !seen[code] && (!query || code.indexOf(query) >= 0 || String(name).toUpperCase().indexOf(query) >= 0)) {
        seen[code] = true;
        stations.push({ code: code, name: name });
      }
    });
  });
  return { ok: true, data: stations.slice(0, 20) };
}

function getDatabase() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (!id) throw new Error('SHEET_ID is not configured');
  return SpreadsheetApp.openById(id);
}

function createSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  var protection = sheet.protect();
  protection.setDescription('Tatkal pilot restricted data');
  return sheet;
}

function getConfig() {
  var props = PropertiesService.getScriptProperties();
  var keyId = props.getProperty('PG_KEY_ID') || props.getProperty('RAZORPAY_KEY_ID') || '';
  return {
    razorpayKeyId: keyId,
    slots: ['10:00', '11:00'],
    holdMinutes: 15
  };
}

function searchTrains(from, to) {
  var normalizedFrom = String(from || '').trim().toUpperCase();
  var normalizedTo = String(to || '').trim().toUpperCase();
  if (!normalizedFrom || !normalizedTo) return [];
  return getTrainList().filter(function (train) {
    if (!train.route) return false;
    var codes = train.route.map(function (station) {
      return String(typeof station === 'string' ? station : station.code).toUpperCase();
    });
    var fromIndex = codes.indexOf(normalizedFrom);
    var toIndex = codes.indexOf(normalizedTo);
    return fromIndex >= 0 && toIndex > fromIndex;
  }).map(function (train) {
    return { number: String(train.number), name: train.name || '', route: train.route };
  });
}

function createBooking(input) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var booking = TatkalLogic.validateBooking(input);
    var train = getTrainDetails(booking.trainNumber);
    TatkalLogic.validateRoute(train, booking.from, booking.to);

    var phone = String(input.phone || '').replace(/\D/g, '');
    if (phone.length < 10) throw new Error('A valid phone number is required');
    var email = String(input.email || '').trim();
    var bookingId = 'TTK-' + Utilities.getUuid().replace(/-/g, '').substring(0, 12).toUpperCase();
    var slotKey = booking.tatkalDate + '|' + booking.slot;
    var sheet = getDatabase().getSheetByName(SHEET_NAMES.BOOKINGS);
    if (!sheet) throw new Error('Bookings sheet not initialized. Run setupPilot().');

    var slotExists = false;
    var values = sheet.getDataRange().getValues();
    var nowForSlot = new Date();
    for (var i = 1; i < values.length; i++) {
      if (values[i][1] === slotKey) {
        var status = values[i][13];
        var holdExpires = values[i][17];
        var holdExpired = holdExpires instanceof Date && holdExpires.getTime() <= nowForSlot.getTime();
        if (!['EXPIRED', 'FAILED', 'REFUNDED', 'CANCELLED_UNPAID', 'CANCELLED_BY_CUSTOMER'].includes(status) &&
            (holdExpired === false || status !== 'SLOT_HELD')) {
          slotExists = true;
          break;
        }
      }
    }
    if (slotExists) throw new Error('This slot is already held');

    var now = new Date();
    var holdExpires = new Date(now.getTime() + 15 * 60000);
    var row = [
      bookingId, slotKey, booking.tatkalDate, booking.slot, booking.journeyDate,
      booking.trainNumber, booking.from, booking.to, booking.travelClass,
      JSON.stringify(booking.passengers), booking.acceptWlRac, phone, email,
      'SLOT_HELD', booking.serviceFee, '', '', holdExpires, now, now, '', '', ''
    ];
    sheet.appendRow(row);
    var order = createRazorpayOrder(Object.assign({}, booking, { bookingId: bookingId }));
    updateBooking(bookingId, { paymentOrderId: order.id, status: 'SLOT_HELD' });
    logEvent(bookingId, 'PAYMENT_ORDER_CREATED', JSON.stringify({ orderId: order.id }));
    sendWhatsAppNotification({ phone: phone }, 'booking_hold_created',
      [bookingId, booking.tatkalDate, booking.slot]);

    return {
      bookingId: bookingId,
      amount: order.amount,
      currency: order.currency,
      orderId: order.id,
      holdExpiresAt: holdExpires.toISOString(),
      serviceFee: booking.serviceFee
    };
  } finally {
    lock.releaseLock();
  }
}

function verifyCheckout(payload) {
  var required = ['bookingId', 'razorpayOrderId', 'razorpayPaymentId', 'razorpaySignature'];
  for (var i = 0; i < required.length; i++) {
    if (!payload[required[i]]) throw new Error(required[i] + ' is required');
  }
  if (!verifyRazorpaySignature(payload.razorpayOrderId + '|' + payload.razorpayPaymentId, payload.razorpaySignature)) {
    throw new Error('Payment signature is invalid');
  }
  var booking = getBooking(payload.bookingId);
  if (!booking) throw new Error('Booking not found');
  if (booking.paymentOrderId !== payload.razorpayOrderId) throw new Error('Payment order does not match booking');
  updateBooking(payload.bookingId, { paymentId: payload.razorpayPaymentId, status: 'FEE_PAID' });
  appendPayment({
    paymentId: payload.razorpayPaymentId,
    bookingId: payload.bookingId,
    orderId: payload.razorpayOrderId,
    amount: booking.serviceFee,
    currency: 'INR',
    status: 'paid',
    signatureValid: true,
    providerEvent: 'checkout'
  });
  logEvent(payload.bookingId, 'SERVICE_FEE_PAID', 'Payment signature verified');
  sendWhatsAppNotification({ phone: booking.phone }, 'booking_payment_received',
    [payload.bookingId, booking.serviceFee]);
  return getBookingStatus(payload.bookingId);
}

function getBookingStatus(bookingId) {
  var booking = getBooking(bookingId);
  if (!booking) throw new Error('Booking not found');
  return {
    bookingId: booking.bookingId,
    status: booking.status,
    tatkalDate: booking.tatkalDate,
    slot: booking.slot,
    trainNumber: booking.trainNumber,
    from: booking.from,
    to: booking.to,
    travelClass: booking.travelClass,
    holdExpiresAt: booking.holdExpiresAt,
    pnr: booking.status === 'COMPLETED' ? booking.pnr : '',
    ticketCost: booking.ticketCost,
    passengerCount: booking.passengers.length
  };
}

function getBooking(bookingId) {
  var sheet = getDatabase().getSheetByName(SHEET_NAMES.BOOKINGS);
  var values = sheet ? sheet.getDataRange().getValues() : [];
  for (var i = 1; i < values.length; i++) {
    if (values[i][0] === bookingId) {
      return {
        bookingId: values[i][0], slotKey: values[i][1], tatkalDate: values[i][2],
        slot: values[i][3], journeyDate: values[i][4], trainNumber: values[i][5],
        from: values[i][6], to: values[i][7], travelClass: values[i][8],
        passengers: JSON.parse(values[i][9] || '[]'), acceptWlRac: values[i][10],
        phone: String(values[i][11]), email: values[i][12], status: values[i][13],
        serviceFee: Number(values[i][14]), paymentOrderId: values[i][15],
        paymentId: values[i][16], holdExpiresAt: values[i][17], pnr: values[i][20],
        ticketCost: Number(values[i][21])
      };
    }
  }
  return null;
}

function findBookingRow(bookingId) {
  var sheet = getDatabase().getSheetByName(SHEET_NAMES.BOOKINGS);
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) if (values[i][0] === bookingId) return i + 1;
  throw new Error('Booking not found');
}

function updateBooking(bookingId, changes) {
  var sheet = getDatabase().getSheetByName(SHEET_NAMES.BOOKINGS);
  var row = findBookingRow(bookingId);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var now = new Date();
  var nowColumn = headers.indexOf('updatedAt') + 1;
  sheet.getRange(row, nowColumn).setValue(now);
  Object.keys(changes).forEach(function (key) {
    var column = headers.indexOf(key) + 1;
    if (column > 0) sheet.getRange(row, column).setValue(changes[key]);
  });
}

function appendPayment(payment) {
  var sheet = getDatabase().getSheetByName(SHEET_NAMES.PAYMENTS);
  sheet.appendRow([
    payment.paymentId, payment.bookingId, payment.orderId, payment.amount,
    payment.currency, payment.status, payment.signatureValid,
    payment.providerEvent, new Date()
  ]);
}

function logEvent(bookingId, eventType, details) {
  var sheet = getDatabase().getSheetByName(SHEET_NAMES.EVENTS);
  sheet.appendRow([Utilities.getUuid(), bookingId, eventType, details, new Date()]);
}

function recordCapturedPayment(payment) {
  var bookingId = payment.notes && payment.notes.bookingId;
  if (!bookingId) return;
  var booking = getBooking(bookingId);
  if (!booking) return;
  updateBooking(bookingId, { paymentId: payment.id, status: 'FEE_PAID' });
  appendPayment({
    paymentId: payment.id,
    bookingId: bookingId,
    orderId: payment.order_id,
    amount: Number(payment.amount) / 100,
    currency: payment.currency,
    status: payment.status,
    signatureValid: true,
    providerEvent: 'payment.captured'
  });
  logEvent(bookingId, 'SERVICE_FEE_PAID', 'Payment captured by webhook');
}

function expireHeldBookings() {
  var sheet = getDatabase().getSheetByName(SHEET_NAMES.BOOKINGS);
  if (!sheet) return 0;
  var values = sheet.getDataRange().getValues();
  var now = new Date();
  var expired = 0;
  for (var i = 1; i < values.length; i++) {
    var status = values[i][13];
    var holdExpires = values[i][17];
    if (status === 'SLOT_HELD' &&
        holdExpires instanceof Date && holdExpires.getTime() <= now.getTime()) {
      updateBooking(values[i][0], { status: 'EXPIRED' });
      logEvent(values[i][0], 'HOLD_EXPIRED', 'Service fee was not paid before hold expiry');
      expired++;
    }
  }
  return expired;
}

function adminUpdateBooking(adminSecret, bookingId, changes) {
  var props = PropertiesService.getScriptProperties();
  var expected = props.getProperty('ADMIN_SECRET');
  if (!expected || adminSecret !== expected) throw new Error('Unauthorized');
  var allowed = ['status', 'pnr', 'ticketCost', 'operatorNotes'];
  var sanitized = {};
  Object.keys(changes || {}).forEach(function (key) {
    if (allowed.indexOf(key) >= 0) sanitized[key] = changes[key];
  });
  var booking = getBooking(bookingId);
  if (!booking) throw new Error('Booking not found');
  if (sanitized.status && TatkalLogic.OUTCOMES.indexOf(sanitized.status) === -1) {
    throw new Error('Invalid booking status');
  }
  updateBooking(bookingId, sanitized);
  logEvent(bookingId, 'ADMIN_STATUS_UPDATED', JSON.stringify(sanitized));

  if (sanitized.status === 'FAILED') {
    refundBookingIfPaid(bookingId, 'Booking failed or no ticket obtained');
  }
  sendWhatsAppNotification({ phone: booking.phone }, 'booking_status_updated',
    [bookingId, sanitized.status || booking.status]);
  return getBookingStatus(bookingId);
}

function refundBookingIfPaid(bookingId, reason) {
  var booking = getBooking(bookingId);
  if (!booking || !booking.paymentId) return { skipped: true };
  var refund = refundRazorpayPayment(booking.paymentId);
  logEvent(bookingId, 'SERVICE_FEE_REFUND_TRIGGERED',
    JSON.stringify({ reason: reason, refundId: refund.id || '' }));
  return refund;
}

function adminReleaseTicket(adminSecret, bookingId, sourceFileId) {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_SECRET') || adminSecret !== props.getProperty('ADMIN_SECRET')) {
    throw new Error('Unauthorized');
  }
  var booking = getBooking(bookingId);
  if (!booking) throw new Error('Booking not found');
  if (!sourceFileId) throw new Error('Ticket source file ID is required');
  var source = DriveApp.getFileById(sourceFileId);
  var folderId = props.getProperty('TICKET_RELEASE_FOLDER_ID');
  var folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();
  var copy = source.makeCopy(bookingId + '-ticket.pdf', folder);
  copy.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.VIEW);
  var sheet = getDatabase().getSheetByName(SHEET_NAMES.TICKET_FILES);
  sheet.appendRow([bookingId, copy.getId(), copy.getUrl(), new Date()]);
  updateBooking(bookingId, { status: 'COMPLETED' });
  logEvent(bookingId, 'PNR_AND_TICKET_RELEASED', copy.getUrl());
  sendWhatsAppNotification({ phone: booking.phone }, 'ticket_released', [bookingId, copy.getUrl()]);
  return { status: 'COMPLETED', fileUrl: copy.getUrl() };
}
