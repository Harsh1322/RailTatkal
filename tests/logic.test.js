const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('Logic.gs', 'utf8');
const context = vm.createContext({});
vm.runInContext(source, context);
const logic = context.TatkalLogic;

test('calculates Tatkal date as the prior calendar day', () => {
  assert.equal(logic.calculateTatkalDate('2026-12-12', '10:00'), '2026-12-11');
});

test('validates 10 AM AC booking and computes fee', () => {
  const booking = logic.validateBooking({
    trainNumber: '12951',
    from: 'ndls',
    to: 'bct',
    journeyDate: '2026-12-12',
    slot: '10:00',
    travelClass: '3A',
    passengers: [{ name: 'Asha', age: 32, gender: 'F' }, { name: 'Ravi', age: 35, gender: 'M' }],
    acceptWlRac: true
  });
  assert.equal(booking.tatkalDate, '2026-12-11');
  assert.equal(booking.serviceFee, 400);
  assert.equal(booking.from, 'NDLS');
});

test('rejects sleeper in 10 AM slot', () => {
  assert.throws(() => logic.validateBooking({
    trainNumber: '12951',
    from: 'NDLS',
    to: 'BCT',
    journeyDate: '2026-12-12',
    slot: '10:00',
    travelClass: 'SL',
    passengers: [{ name: 'Asha', age: 32, gender: 'F' }]
  }), /not available/);
});

test('rejects reverse and off-route journeys', () => {
  assert.throws(() => logic.validateRoute({ route: ['NDLS', 'BCT'] }, 'BCT', 'NDLS'),
    /must come after/);
  assert.throws(() => logic.validateRoute({ route: ['NDLS', 'BCT'] }, 'NDLS', 'PUNE'),
    /not on this train/);
});

test('rejects passenger count outside 1 to 4', () => {
  const base = {
    trainNumber: '12951', from: 'NDLS', to: 'BCT', journeyDate: '2026-12-12',
    slot: '11:00', travelClass: 'SL'
  };
  assert.throws(() => logic.validateBooking({ ...base, passengers: [] }), /between 1 and 4/);
  assert.throws(() => logic.validateBooking({
    ...base,
    passengers: Array.from({ length: 5 }, (_, i) => ({ name: 'P' + i, age: 30, gender: 'M' }))
  }), /between 1 and 4/);
});
