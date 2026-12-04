function getTrainList() {
  var props = PropertiesService.getScriptProperties();
  var cache = CacheService.getScriptCache();
  var cached = cache.get('train_list');
  if (cached) return JSON.parse(cached);

  var apiUrl = props.getProperty('TRAIN_DATA_API_URL');
  var apiKey = props.getProperty('TRAIN_DATA_API_KEY');
  var fallbackJson = props.getProperty('TRAIN_DATA_FALLBACK_JSON');
  var trains = [];

  if (apiUrl) {
    try {
      var headers = apiKey ? { 'Authorization': 'Bearer ' + apiKey } : {};
      var response = UrlFetchApp.fetch(apiUrl, { method: 'get', headers: headers, muteHttpExceptions: true });
      if (response.getResponseCode() >= 200 && response.getResponseCode() < 300) {
        var parsed = JSON.parse(response.getContentText());
        trains = Array.isArray(parsed) ? parsed : (parsed.trains || []);
      }
    } catch (error) {
      Logger.log('Train API lookup failed: ' + error);
    }
  }

  if (!trains.length && fallbackJson) {
    try { trains = JSON.parse(fallbackJson); } catch (error) { Logger.log(error); }
  }

  if (trains.length) cache.put('train_list', JSON.stringify(trains), 21600);
  return trains;
}

function getTrainDetails(trainNumber) {
  var trains = getTrainList();
  for (var i = 0; i < trains.length; i++) {
    if (String(trains[i].number) === String(trainNumber)) return trains[i];
  }
  throw new Error('Train not found');
}

