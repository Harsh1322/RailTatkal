var TatkalLogic = (function () {
  var SLOT_LIMITS = {
    '10:00': ['1A', '2A', '3A', '3E'],
    '11:00': ['SL']
  };
  var CLASS_FEES = { '1A': 400, '2A': 300, '3A': 200, '3E': 200, 'SL': 100 };
  var OUTCOMES = [
    'SLOT_HELD', 'FEE_PAID', 'BOOKING_IN_PROGRESS', 'AWAITING_TICKET_PAYMENT',
    'COMPLETED', 'WL_NOT_CONFIRMED', 'TICKET_REFUND_PENDING', 'FAILED',
    'REFUND_PENDING', 'REFUNDED', 'EXPIRED', 'CANCELLED_UNPAID',
    'CANCELLED_BY_CUSTOMER'
  ];

  function requireString(value, name) {
    if (typeof value !== 'string' || !value.trim()) throw new Error(name + ' is required');
    return value.trim();
  }

  function calculateTatkalDate(journeyDate, slot) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(requireString(journeyDate, 'Journey date'));
    if (!m) throw new Error('Journey date must use YYYY-MM-DD');
    var date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (date.getFullKey) return date;
    if (date.getFullYear() !== Number(m[1]) || date.getMonth() !== Number(m[2]) - 1 ||
        date.getDate() !== Number(m[3])) throw new Error('Invalid journey date');
    date.setDate(date.getDate() - 1);
    if (typeof Utilities !== 'undefined') {
      return Utilities.formatDate(date, 'Asia/Kolkata', 'yyyy-MM-dd');
    }
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0');
  }

  function validateBooking(input) {
    var train = requireString(input.trainNumber, 'Train number');
    var from = requireString(input.from, 'From station');
    var to = requireString(input.to, 'To station');
    var journeyDate = requireString(input.journeyDate, 'Journey date');
    var slot = requireString(input.slot, 'Slot');
    var travelClass = requireString(input.travelClass, 'Class');

    if (train.indexOf(' ') !== -1) throw new Error('Train number must not contain spaces');
    if (from.toUpperCase() === to.toUpperCase()) throw new Error('From and To stations must be different');
    if (!SLOT_LIMITS[slot]) throw new Error('Invalid booking slot');
    if (SLOT_LIMITS[slot].indexOf(travelClass) === -1) {
      throw new Error(travelClass + ' is not available for the ' + slot + ' slot');
    }
    if (!Array.isArray(input.passengers) || input.passengers.length < 1 || input.passengers.length > 4) {
      throw new Error('Enter between 1 and 4 passengers');
    }

    var passengers = input.passengers.map(function (p) {
      var name = requireString(p.name, 'Passenger name');
      var age = Number(p.age);
      var gender = requireString(p.gender, 'Passenger gender').toUpperCase();
      if (!Number.isInteger(age) || age < 1 || age > 120) throw new Error('Passenger age must be between 1 and 120');
      if (['M', 'F', 'T'].indexOf(gender) === -1) throw new Error('Passenger gender must be M, F, or T');
      return { name: name, age: age, gender: gender };
    });

    var feePerPassenger = CLASS_FEES[travelClass];
    return {
      trainNumber: train,
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      journeyDate: journeyDate,
      tatkalDate: calculateTatkalDate(journeyDate, slot),
      slot: slot,
      travelClass: travelClass,
      passengers: passengers,
      acceptWlRac: input.acceptWlRac === true,
      feePerPassenger: feePerPassenger,
      serviceFee: feePerPassenger * passengers.length
    };
  }

  function validateRoute(train, from, to) {
    if (!train || !Array.isArray(train.route)) throw new Error('Train route data is unavailable');
    var stations = train.route.map(function (station) {
      return String(typeof station === 'string' ? station : station.code).toUpperCase();
    });
    var fromIndex = stations.indexOf(String(from).toUpperCase());
    var toIndex = stations.indexOf(String(to).toUpperCase());
    if (fromIndex < 0 || toIndex < 0) throw new Error('One or both stations are not on this train');
    if (toIndex <= fromIndex) throw new Error('To station must come after From station');
    return true;
  }

  function dateKey(date) {
    if (typeof date === 'string') return date;
    if (typeof Utilities !== 'undefined') return Utilities.formatDate(date, 'Asia/Kolkata', 'yyyy-MM-dd');
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0');
  }

  return {
    SLOT_LIMITS: SLOT_LIMITS,
    CLASS_FEES: CLASS_FEES,
    OUTCOMES: OUTCOMES,
    calculateTatkalDate: calculateTatkalDate,
    validateBooking: validateBooking,
    validateRoute: validateRoute,
    dateKey: dateKey
  };
})();
