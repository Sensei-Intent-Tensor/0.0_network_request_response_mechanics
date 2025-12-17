# Google Apps Script Implementation

## Network Tensor System for Google Sheets

This folder contains the Google Apps Script implementation of the Network Tensor system, designed for data enrichment and web scraping workflows within Google Sheets.

---

## 📁 Structure

```
google-apps-script/
├── config/
│   └── NetworkTensorConfig.gs    # Complete tensor configuration
├── core/
│   └── NetworkTensorExecutor.gs  # Execution engine
├── examples/
│   └── enrichment_examples.gs    # Usage examples
└── legacy/
    ├── irfan_dba_engine.gs       # Original DBA engine
    ├── range_handler.gs          # Range handling utilities
    ├── read_write_coupler.gs     # Read/write operations
    └── crm_automation.gs         # CRM automation scripts
```

---

## 🚀 Quick Start

### 1. Create a new Google Apps Script project

1. Open Google Sheets
2. Go to Extensions → Apps Script
3. Create new script files for each `.gs` file

### 2. Copy the files

Copy in this order:
1. `config/NetworkTensorConfig.gs`
2. `core/NetworkTensorExecutor.gs`
3. `examples/enrichment_examples.gs`

### 3. Run an example

```javascript
// In your sheet, create an "Enrich" tab with URLs in column A
// Then run:
exampleTitleScraper();
```

---

## 📖 Configuration Guide

### Basic Configuration

```javascript
var config = getNetworkTensorConfig();

// Set base URL
config.requestTensor.resource.baseUrl = "https://api.example.com";

// Set authentication
config.requestTensor.authentication.type = "bearer";
config.requestTensor.authentication.token = "your-token-here";

// Adjust rate limiting
config.transportTensor.throttle.requestsPerSecond = 5;
```

### Scraping Configuration

```javascript
var config = getScrapingConfig([
  { name: "title", pattern: "<title>([^<]+)</title>", flags: "i" },
  { name: "price", pattern: '\\$([\\d,]+\\.\\d{2})', flags: "g" }
]);
```

### API Configuration

```javascript
var config = getApiConfig(
  "https://api.example.com",
  "your-bearer-token"
);
```

---

## 🔧 Tensor Components

### Request Tensor (T_request)

Controls how requests are formed:

| Property | Description | Default |
|----------|-------------|---------|
| `resource.baseUrl` | Base URL for requests | `""` |
| `resource.dynamicEndpoint` | Use template interpolation | `true` |
| `intent.method` | HTTP method | `"GET"` |
| `headers.static` | Static headers | `{"Content-Type": "application/json"}` |
| `authentication.type` | Auth type | `"none"` |

### Transport Tensor (T_transport)

Controls transmission mechanics:

| Property | Description | Default |
|----------|-------------|---------|
| `engine.provider` | Fetch provider | `UrlFetchApp` |
| `timing.timeout` | Request timeout (ms) | `30000` |
| `timing.maxRetries` | Max retry attempts | `3` |
| `throttle.enabled` | Enable rate limiting | `true` |
| `throttle.requestsPerSecond` | Max requests/second | `10` |

### Transform Tensor (T_transform)

Controls response processing:

| Property | Description | Default |
|----------|-------------|---------|
| `parser.regexExtract.enabled` | Use regex extraction | `true` |
| `parser.regexExtract.patterns` | RegEx patterns | `[{title pattern}]` |
| `normalizer.normalizeCase` | Case normalization | `"lower"` |
| `normalizer.decodeEntities` | Decode HTML entities | `true` |

### Error Tensor (T_error)

Controls error handling:

| Property | Description | Default |
|----------|-------------|---------|
| `recovery.network.strategy` | Network error strategy | `"retry"` |
| `recovery.rateLimit.strategy` | Rate limit strategy | `"waitAndRetry"` |
| `recovery.validation.strategy` | Validation error strategy | `"useDefault"` |

---

## 📊 Usage Patterns

### Pattern 1: Simple URL Enrichment

```javascript
function enrichUrls() {
  var sheet = SpreadsheetApp.getActiveSheet();
  var urls = sheet.getRange("A2:A").getValues().flat().filter(u => u);
  
  var executor = new NetworkTensorExecutor(getScrapingConfig());
  
  urls.forEach(function(url, i) {
    var result = executor.execute({ url: url });
    sheet.getRange(i + 2, 2).setValue(
      result.success ? result.data.title : "Error"
    );
  });
}
```

### Pattern 2: Batch Processing

```javascript
function batchProcess() {
  var urls = getUrlsFromSheet();
  var inputData = urls.map(url => ({ url: url }));
  
  var results = executeBatch(inputData, getScrapingConfig());
  writeResultsToSheet(results);
}
```

### Pattern 3: Conditional Processing

```javascript
function conditionalEnrich() {
  var sheet = SpreadsheetApp.getActiveSheet();
  var executor = new NetworkTensorExecutor();
  
  var data = sheet.getDataRange().getValues();
  
  data.forEach(function(row, i) {
    if (i === 0) return; // Skip header
    if (row[1]) return;  // Skip if already has result
    
    var result = executor.execute({ url: row[0] });
    if (result.success) {
      sheet.getRange(i + 1, 2).setValue(result.data.title);
    }
  });
}
```

---

## 🔄 Legacy Migration

The `legacy/` folder contains original implementations that have been refactored into the new tensor system:

| Legacy File | New Equivalent | Notes |
|-------------|----------------|-------|
| `irfan_dba_engine.gs` | `NetworkTensorExecutor` | DBA name extraction |
| `range_handler.gs` | Integrated into executor | Range management |
| `read_write_coupler.gs` | Integrated into executor | Sheet I/O |
| `crm_automation.gs` | Can use executor | Email validation |

### Migration Example

**Old (legacy):**
```javascript
var result = stepFourTaskExtractContent(
  stepThreeTaskFetchHTML(url)
);
```

**New (tensor):**
```javascript
var executor = new NetworkTensorExecutor();
var result = executor.execute({ url: url });
var extracted = result.data;
```

---

## 📈 Metrics & Monitoring

```javascript
var executor = new NetworkTensorExecutor();

// Run some requests...

var metrics = executor.getMetrics();
Logger.log("Total Requests: " + metrics.totalRequests);
Logger.log("Success Rate: " + (metrics.successRate * 100) + "%");
Logger.log("Avg Latency: " + metrics.averageLatency + "ms");
Logger.log("Consecutive Errors: " + metrics.consecutiveErrors);
```

---

## ⚠️ Limitations

1. **Google Apps Script Quotas**
   - URL Fetch: 20,000 calls/day
   - Execution time: 6 minutes max
   - Use `executeBatch` for large datasets

2. **Rate Limiting**
   - Default: 10 requests/second
   - Adjust based on target site policies

3. **Error Handling**
   - Circuit breaker triggers after 3 consecutive errors
   - Use `executor.reset()` to clear state

---

## 🔗 Related

- [Main Documentation](../README.md)
- [Network Tensor Theory](../docs/NETWORK_TENSOR_THEORY.md)
- [React + Vite Implementation](../react-vite/README.md)
